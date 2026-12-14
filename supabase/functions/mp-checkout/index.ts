// ARCANA AI · Edge Function `mp-checkout` (preparada, sin desplegar)
// ---------------------------------------------------------------------------
// Crea una suscripción de Mercado Pago (preapproval) para el usuario con
// sesión y devuelve la URL de checkout alojada (init_point) para redirigir.
// SEGURIDAD: el access token vive SOLO como secreto de Supabase
// (MERCADO_PAGO_ACCESS_TOKEN). Si el plan no tiene precio cargado en la
// tabla `plans` (price_cents NULL), responde 409: no se inventan montos.
//
// Activación (propietario): ver supabase/README.md — crear la aplicación
// en Mercado Pago Developers, cargar el token y desplegar esta función.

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

  // 3) Crear la suscripción en Mercado Pago (preapproval clásico).
  const appUrl = (Deno.env.get("APP_PUBLIC_URL") ?? "https://arcana-ashen-beta.vercel.app").replace(/\/$/, "");
  const res = await fetch("https://api.mercadopago.com/preapproval", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mpToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      payer_email: user.email,
      reason: `ARCANA AI · Plan ${plan.name}`,
      external_reference: `${user.id}:${planId}`,
      notification_url: `${supabaseUrl}/functions/v1/mp-webhook`,
      back_url: `${appUrl}/#/camino`,
      auto_recurring: {
        currency_id: plan.currency ?? "UYU",
        transaction_amount: plan.price_cents / 100,
        frequency: 1,
        frequency_type: "months",
        billing_day_proportional: true,
      },
      status: "pending",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[mp-checkout]", res.status, detail.slice(0, 200));
    return json({ error: "Mercado Pago no pudo iniciar la suscripción. Intenta de nuevo en unos minutos." }, 502);
  }

  const preapproval = await res.json();
  const initPoint: string | undefined = preapproval?.init_point;
  if (!initPoint) {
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
