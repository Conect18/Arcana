// ARCANA AI · Edge Function `mp-webhook` (preparada, sin desplegar)
// ---------------------------------------------------------------------------
// Recibe notificaciones de Mercado Pago (webhooks/IPN), verifica la firma
// HMAC, consulta el estado REAL en la API de Mercado Pago y recién ahí
// activa/baja el plan del usuario. Nunca confía en el redirect del navegador.
//
// Secretos requeridos (solo servidor):
//   MERCADO_PAGO_ACCESS_TOKEN, MP_WEBHOOK_SECRET
// La suscripción llega con external_reference = "<userId>:<planId>".
// verify_jwt debe ser false para esta función (Mercado Pago no envía JWT):
// la autenticación aquí es la firma HMAC de la notificación.

import { createClient } from "jsr:@supabase/supabase-js@2";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

interface MpResource {
  id?: number | string;
  status?: string;
  external_reference?: string;
  transaction_amount?: number;
  currency_id?: string;
  date_approved?: string;
  next_payment_date?: string;
  payer_email?: string;
}

async function fetchMp(token: string, path: string): Promise<MpResource | null> {
  const res = await fetch(`https://api.mercadopago.com${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return (await res.json()) as MpResource;
}

function parseExternalReference(ref?: string): { userId: string; planId: string } | null {
  if (!ref || !ref.includes(":")) return null;
  const [userId, planId] = ref.split(":");
  if (!userId || !["plus", "pro"].includes(planId)) return null;
  return { userId, planId };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const mpToken = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN") ?? "";
  const webhookSecret = Deno.env.get("MP_WEBHOOK_SECRET") ?? "";
  if (!supabaseUrl || !serviceKey || !mpToken || !webhookSecret) {
    return json({ error: "Servidor sin configurar." }, 503);
  }

  const url = new URL(req.url);
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  // Identificadores de la notificación (webhook: body/query; IPN: query).
  const dataId =
    ((body.data as Record<string, unknown> | undefined)?.id as string | undefined) ??
    url.searchParams.get("data.id") ??
    url.searchParams.get("id") ??
    "";
  const topic =
    (body.type as string | undefined) ??
    url.searchParams.get("topic") ??
    url.searchParams.get("type") ??
    "";

  // 1) Verificación de firma HMAC-SHA256 (manifest oficial de Mercado Pago).
  const signature = req.headers.get("x-signature") ?? "";
  const requestId = req.headers.get("x-request-id") ?? "";
  const tsMatch = signature.match(/ts=([^,]+)/);
  const v1Match = signature.match(/v1=([a-f0-9]+)/);
  if (dataId && tsMatch && v1Match && requestId) {
    const manifest = `id:${dataId};request-id:${requestId};ts:${tsMatch[1]};`;
    const expected = await hmacHex(webhookSecret, manifest);
    if (expected !== v1Match[1]) {
      return json({ error: "Firma inválida." }, 401);
    }
  } else if (dataId) {
    // Sin firma verificable no se aplica ningún cambio.
    return json({ error: "Firma ausente." }, 401);
  }
  if (!dataId) return json({ ok: true }); // ping sin datos: nada que procesar

  const admin = createClient(supabaseUrl, serviceKey);
  const isPayment = topic.toLowerCase().includes("payment");
  const resource = await fetchMp(
    mpToken,
    isPayment ? `/v1/payments/${dataId}` : `/preapproval/${dataId}`,
  );
  if (!resource) return json({ ok: true }); // no encontrado: no reintentar en loop

  // 2) Pagos: registrar en payments y activar si está aprobado.
  if (isPayment) {
    const parsed = parseExternalReference(resource.external_reference);
    const userId = parsed?.userId ?? "";
    const planId = parsed?.planId ?? "";
    const statusMap: Record<string, string> = {
      approved: "approved",
      rejected: "rejected",
      cancelled: "refunded",
      refunded: "refunded",
      charged_back: "charged_back",
    };
    const mapped = statusMap[resource.status ?? ""] ?? "pending";
    if (userId) {
      await admin.from("payments").upsert(
        {
          user_id: userId,
          provider: "mercado_pago",
          provider_payment_id: String(resource.id),
          status: mapped,
          amount_cents: resource.transaction_amount
            ? Math.round(resource.transaction_amount * 100)
            : null,
          currency: resource.currency_id ?? "UYU",
          plan: planId || null,
        },
        { onConflict: "provider,provider_payment_id" },
      );
      if (mapped === "approved" && planId) {
        await admin.from("subscriptions").upsert(
          {
            user_id: userId,
            plan: planId,
            status: "active",
            provider: "mercado_pago",
            provider_subscription_id: String(resource.id),
          },
          { onConflict: "user_id" },
        );
        await admin.from("profiles").update({ plan: planId }).eq("id", userId);
      }
    }
    return json({ ok: true });
  }

  // 3) Suscripción (preapproval): authorized/cancelled manda.
  const parsed = parseExternalReference(resource.external_reference);
  if (!parsed) return json({ ok: true });
  const { userId, planId } = parsed;

  if (resource.status === "authorized" || resource.status === "pending") {
    await admin.from("subscriptions").upsert(
      {
        user_id: userId,
        plan: planId,
        status: resource.status === "authorized" ? "active" : "incomplete",
        provider: "mercado_pago",
        provider_subscription_id: String(dataId),
        current_period_end: resource.next_payment_date ?? null,
      },
      { onConflict: "user_id" },
    );
    if (resource.status === "authorized") {
      await admin.from("profiles").update({ plan: planId }).eq("id", userId);
    }
  } else if (resource.status === "cancelled" || resource.status === "paused") {
    await admin.from("subscriptions").upsert(
      {
        user_id: userId,
        plan: planId,
        status: resource.status === "cancelled" ? "canceled" : "past_due",
        provider: "mercado_pago",
        provider_subscription_id: String(dataId),
      },
      { onConflict: "user_id" },
    );
    if (resource.status === "cancelled") {
      await admin.from("profiles").update({ plan: "gratuita" }).eq("id", userId);
    }
  }

  return json({ ok: true });
});
