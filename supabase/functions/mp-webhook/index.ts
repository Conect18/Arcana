// ARCANA AI · Edge Function `mp-webhook` (desplegada)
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
//
// Topics de Suscripciones (docs oficiales MP):
//   subscription_preapproval          → GET /preapproval/{id}
//   subscription_authorized_payment   → GET /authorized_payments/{id}
//   subscription_preapproval_plan     → no afecta usuarios (se ignora)
//   payment                           → GET /v1/payments/{id}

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

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

interface MpPreapproval {
  id?: number | string;
  status?: string;
  external_reference?: string;
  next_payment_date?: string;
}

interface MpPayment {
  id?: number | string;
  status?: string;
  external_reference?: string;
  transaction_amount?: number | string;
  currency_id?: string;
  date_approved?: string;
}

interface MpAuthorizedPayment {
  id?: number | string;
  preapproval_id?: number | string;
  external_reference?: string;
  transaction_amount?: number | string;
  currency_id?: string;
  status?: string;
  payment?: { id?: number | string; status?: string };
}

async function fetchMp<T>(token: string, path: string): Promise<{ status: number; data: T | null }> {
  try {
    const res = await fetch(`https://api.mercadopago.com${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[mp-webhook] MP error", path, res.status, detail.slice(0, 200));
      return { status: res.status, data: null };
    }
    return { status: res.status, data: (await res.json()) as T };
  } catch (e) {
    console.error("[mp-webhook] fetch failed", path, String(e));
    return { status: 0, data: null };
  }
}

function parseExternalReference(ref?: string): { userId: string; planId: string } | null {
  if (!ref || !ref.includes(":")) return null;
  const [userId, planId] = ref.split(":");
  if (!userId || !["plus", "pro"].includes(planId)) return null;
  return { userId, planId };
}

function toCents(value: number | string | undefined, fallback?: number | string): number | null {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

type Admin = ReturnType<typeof createClient>;

async function handlePreapproval(admin: Admin, mpToken: string, preapprovalId: string): Promise<number> {
  const res = await fetchMp<MpPreapproval>(mpToken, `/preapproval/${preapprovalId}`);
  if (!res.data) return res.status >= 500 || res.status === 0 ? 502 : 200;
  const pre = res.data;
  const parsed = parseExternalReference(pre.external_reference);
  if (!parsed) return 200;
  const { userId, planId } = parsed;
  const subscriptionId = String(pre.id ?? preapprovalId);

  if (pre.status === "authorized") {
    await admin.from("subscriptions").upsert(
      {
        user_id: userId,
        plan: planId,
        status: "active",
        provider: "mercado_pago",
        provider_subscription_id: subscriptionId,
        current_period_end: pre.next_payment_date ?? null,
      },
      { onConflict: "user_id" },
    );
    await admin.from("profiles").update({ plan: planId }).eq("id", userId);
  } else if (pre.status === "pending") {
    // No degradar una suscripción ya activa por una notificación tardía.
    const { data: existing } = await admin
      .from("subscriptions")
      .select("status")
      .eq("user_id", userId)
      .maybeSingle();
    if (existing?.status !== "active") {
      await admin.from("subscriptions").upsert(
        {
          user_id: userId,
          plan: planId,
          status: "incomplete",
          provider: "mercado_pago",
          provider_subscription_id: subscriptionId,
        },
        { onConflict: "user_id" },
      );
    }
  } else if (pre.status === "cancelled" || pre.status === "paused") {
    await admin.from("subscriptions").upsert(
      {
        user_id: userId,
        plan: planId,
        status: pre.status === "cancelled" ? "canceled" : "past_due",
        provider: "mercado_pago",
        provider_subscription_id: subscriptionId,
      },
      { onConflict: "user_id" },
    );
    if (pre.status === "cancelled") {
      await admin.from("profiles").update({ plan: "gratuita" }).eq("id", userId);
    }
  }
  return 200;
}

async function handlePayment(
  admin: Admin,
  mpToken: string,
  paymentId: string,
  fallbackRef?: string,
  fallbackAmount?: number | string,
  fallbackCurrency?: string,
): Promise<number> {
  const res = await fetchMp<MpPayment>(mpToken, `/v1/payments/${paymentId}`);
  if (!res.data) return res.status >= 500 || res.status === 0 ? 502 : 200;
  const payment = res.data;
  const parsed = parseExternalReference(payment.external_reference ?? fallbackRef);
  if (!parsed) return 200;
  const { userId, planId } = parsed;

  const statusMap: Record<string, string> = {
    approved: "approved",
    rejected: "rejected",
    cancelled: "refunded",
    refunded: "refunded",
    charged_back: "charged_back",
  };
  const mapped = statusMap[payment.status ?? ""] ?? "pending";

  await admin.from("payments").upsert(
    {
      user_id: userId,
      provider: "mercado_pago",
      provider_payment_id: String(payment.id ?? paymentId),
      status: mapped,
      amount_cents: toCents(payment.transaction_amount, fallbackAmount),
      currency: payment.currency_id ?? fallbackCurrency ?? "UYU",
      plan: planId || null,
    },
    { onConflict: "provider,provider_payment_id" },
  );

  if (mapped === "approved" && planId) {
    // Respaldo si la notificación de preapproval se demoró. Se conserva el id
    // de la suscripción (preapproval) si ya existe; nunca se pisa con el pago.
    const { data: existing } = await admin
      .from("subscriptions")
      .select("provider_subscription_id")
      .eq("user_id", userId)
      .maybeSingle();
    const row: Record<string, unknown> = {
      user_id: userId,
      plan: planId,
      status: "active",
      provider: "mercado_pago",
    };
    if (existing?.provider_subscription_id) {
      row.provider_subscription_id = existing.provider_subscription_id;
    }
    await admin.from("subscriptions").upsert(row, { onConflict: "user_id" });
    await admin.from("profiles").update({ plan: planId }).eq("id", userId);
  }
  return 200;
}

async function handleAuthorizedPayment(admin: Admin, mpToken: string, id: string): Promise<number> {
  const res = await fetchMp<MpAuthorizedPayment>(mpToken, `/authorized_payments/${id}`);
  if (!res.data) return res.status >= 500 || res.status === 0 ? 502 : 200;
  const ap = res.data;
  let result = 200;
  if (ap.payment?.id) {
    const status = await handlePayment(
      admin,
      mpToken,
      String(ap.payment.id),
      ap.external_reference,
      ap.transaction_amount,
      ap.currency_id,
    );
    if (status !== 200) result = status;
  }
  if (ap.preapproval_id) {
    const status = await handlePreapproval(admin, mpToken, String(ap.preapproval_id));
    if (status !== 200) result = status;
  }
  return result;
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

  const queryDataId = url.searchParams.get("data.id") ?? "";
  const bodyData = body.data as Record<string, unknown> | undefined;
  const bodyDataId = bodyData?.id !== undefined && bodyData?.id !== null ? String(bodyData.id) : "";
  // Identificador para consultar el recurso (webhook: query/body; IPN: query).
  const dataId = queryDataId || bodyDataId || url.searchParams.get("id") || "";
  const topic = String(
    body.type ??
      url.searchParams.get("type") ??
      url.searchParams.get("topic") ??
      body.topic ??
      "",
  ).toLowerCase();

  // 1) Verificación de firma HMAC-SHA256 (manifest oficial de Mercado Pago).
  //    El manifest usa data.id de la query (en minúsculas si es alfanumérico)
  //    y omite los componentes ausentes.
  const signature = req.headers.get("x-signature") ?? "";
  const requestId = req.headers.get("x-request-id") ?? "";
  const tsMatch = signature.match(/(?:^|,)ts=([^,]+)/);
  const v1Match = signature.match(/(?:^|,)v1=([a-f0-9]+)/i);
  if (!dataId && !v1Match) return json({ ok: true }); // ping sin datos: nada que procesar
  if (!tsMatch || !v1Match) return json({ error: "Firma ausente." }, 401);
  const manifestParts: string[] = [];
  if (queryDataId) manifestParts.push(`id:${queryDataId.toLowerCase()};`);
  if (requestId) manifestParts.push(`request-id:${requestId};`);
  manifestParts.push(`ts:${tsMatch[1]};`);
  const expected = await hmacHex(webhookSecret, manifestParts.join(""));
  if (!safeEqual(expected, v1Match[1].toLowerCase())) {
    return json({ error: "Firma inválida." }, 401);
  }
  if (!dataId) return json({ ok: true });

  const admin = createClient(supabaseUrl, serviceKey);
  let status = 200;

  if (topic === "subscription_preapproval") {
    status = await handlePreapproval(admin, mpToken, dataId);
  } else if (topic === "subscription_authorized_payment") {
    status = await handleAuthorizedPayment(admin, mpToken, dataId);
  } else if (topic === "payment") {
    status = await handlePayment(admin, mpToken, dataId);
  } else if (topic === "subscription_preapproval_plan") {
    // Los planes no se vinculan a un usuario; no hay cambios que aplicar.
    status = 200;
  } else {
    console.log("[mp-webhook] topic ignorado:", topic);
  }

  return json({ ok: status === 200 }, status);
});
