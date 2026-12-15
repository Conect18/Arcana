// ARCANA AI · Edge Function `mp-checkout` (desplegada)
// ---------------------------------------------------------------------------
// Crea una suscripción de Mercado Pago (preapproval, pago pendiente) para el
// usuario con sesión y devuelve la URL de checkout alojada (init_point).
// SEGURIDAD: el access token vive SOLO como secreto de Supabase
// (MERCADO_PAGO_ACCESS_TOKEN). Si el plan no tiene precio cargado en la
// tabla `plans` (price_cents NULL), responde 409: no se inventan montos.
//
// Las notificaciones de Suscripciones no tienen `notification_url` propio:
// se configuran en el panel de la aplicación de Mercado Pago (ver
// supabase/README.md). `billing_day_proportional` solo es válido junto con
// `billing_day`, así que no se envía (el primer cobro es al adherirse).

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

// Diagnóstico seguro ante rechazos de Mercado Pago (sin exponer secretos ni
// datos personales): verifica salud del token y permisos de Suscripciones.
async function logMpDiagnostics(token: string, status: number, requestId: string) {
  const safeGet = async (path: string): Promise<Record<string, unknown>> => {
    try {
      const res = await fetch(`https://api.mercadopago.com${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const out: Record<string, unknown> = { status: res.status };
      if (res.ok && path === "/users/me") {
        const u = await res.json().catch(() => null);
        if (u) {
          out.site_id = u.site_id ?? null;
          out.country_id = u.country_id ?? null;
          out.user_type = u.user_type ?? null;
          out.tags = Array.isArray(u.tags) ? u.tags : null;
        }
      } else if (!res.ok) {
        out.body = (await res.text().catch(() => "")).slice(0, 300);
      }
      return out;
    } catch (e) {
      return { error: String(e) };
    }
  };
  const diag = {
    status,
    requestId: requestId || null,
    token: {
      length: token.length,
      production: token.startsWith("APP_USR-"),
      test: token.startsWith("TEST-"),
      hasWhitespace: /\s/.test(token),
    },
    usersMe: await safeGet("/users/me"),
    preapprovalSearch: await safeGet("/preapproval/search?limit=1"),
  };
  console.error("[mp-checkout][diag]", JSON.stringify(diag));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const mpToken = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN") ?? "";
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return json({ error: "Servidor sin configurar (faltan variables de Supabase)." }, 500);
  }
  if (!mpToken) {
    return json({ error: "Pagos todavía no habilitados en el servidor (falta la conexión con Mercado Pago)." }, 503);
  }

  // 1) Sesión requerida.
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData?.user;
  if (userError || !user?.email) {
    return json({ error: "Debes iniciar sesión para suscribirte." }, 401);
  }

  // 2) Plan válido y con precio real cargado.
  let planId = "";
  try {
    const body = await req.json();
    planId = typeof body?.plan === "string" ? body.plan : "";
  } catch {
    return json({ error: "Solicitud inválida." }, 400);
  }
  if (!["plus", "pro"].includes(planId)) {
    return json({ error: "Plan no válido para suscripción." }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: plan } = await admin
    .from("plans")
    .select("id,name,price_cents,currency")
    .eq("id", planId)
    .maybeSingle();
  if (!plan?.price_cents) {
    return json({ error: "Ese plan todavía no tiene precio publicado. Vuelve pronto." }, 409);
  }

  // 3) Crear la suscripción en Mercado Pago (preapproval pendiente).
  const appUrl = (Deno.env.get("APP_PUBLIC_URL") ?? "https://arcana-ashen-beta.vercel.app").replace(/\/$/, "");
  const res = await fetch("https://api.mercadopago.com/preapproval", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mpToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reason: `ARCANA AI - Plan ${plan.name}`.slice(0, 60),
      external_reference: `${user.id}:${planId}`,
      payer_email: user.email,
      back_url: `${appUrl}/#/camino`,
      auto_recurring: {
        currency_id: plan.currency ?? "UYU",
        transaction_amount: plan.price_cents / 100,
        frequency: 1,
        frequency_type: "months",
      },
      status: "pending",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const requestId = res.headers.get("x-request-id") ?? res.headers.get("x-correlation-id") ?? "";
    console.error("[mp-checkout] Mercado Pago rechazó el preapproval", res.status, detail.slice(0, 500));
    await logMpDiagnostics(mpToken, res.status, requestId);
    return json({ error: "Mercado Pago no pudo iniciar la suscripción. Intenta de nuevo en unos minutos." }, 502);
  }

  const preapproval = await res.json();
  const initPoint: string | undefined = preapproval?.init_point;
  if (!initPoint) {
    console.error("[mp-checkout] Respuesta sin init_point", JSON.stringify(preapproval).slice(0, 300));
    return json({ error: "Mercado Pago no devolvió la URL de pago." }, 502);
  }

  // 4) Registrar la suscripción pendiente (el plan se activa SOLO vía webhook).
  await admin.from("subscriptions").upsert(
    {
      user_id: user.id,
      plan: planId,
      status: "incomplete",
      provider: "mercado_pago",
      provider_subscription_id: String(preapproval.id ?? ""),
    },
    { onConflict: "user_id" },
  );

  return json({ init_point: initPoint });
});
