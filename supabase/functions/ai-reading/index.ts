// ARCANA AI · Edge Function `ai-reading`
// ---------------------------------------------------------------------------
// Interpretación de una lectura de tarot asistida por IA.
// SEGURIDAD: la clave de OpenAI vive SOLO como secreto de Supabase
// (OPENAI_API_KEY). El navegador nunca la ve ni llama al proveedor.
//
// Flujo: JWT válido -> plan/límite diario (ai_usage) -> proveedor IA
// (interfaz intercambiable) -> registro de consumo -> respuesta.
//
// Proveedor inicial: OpenAI (decisión arquitectónica 2026-12-14).
// Para sumar otro proveedor: implementar `AiProvider` y elegirlo sin
// tocar el resto de la función ni el frontend.

import { createClient } from "jsr:@supabase/supabase-js@2";

type CardInput = {
  position: string;
  name: string;
  reversed: boolean;
  meaning: string;
};

type AiRequest = {
  question?: string;
  cards: CardInput[];
};

type AiResult = {
  text: string;
  model: string;
  tokensIn: number | null;
  tokensOut: number | null;
};

interface AiProvider {
  readonly name: string;
  interpret(request: AiRequest): Promise<AiResult>;
}

const SYSTEM_PROMPT = [
  "Eres el asistente de ARCANA AI, una plataforma de tarot simbólico y entretenimiento.",
  "Redacta en español, con tono cálido, claro y reflexivo, una interpretación breve (120-200 palabras)",
  "de la lectura que envía el usuario, integrando cada carta según su posición y orientación.",
  "No afirmes predicciones ni garantías: habla de simbolismo, posibilidades y autoconocimiento.",
  "Cierra con una invitación concreta a la reflexión o a una acción pequeña.",
].join(" ");

function buildUserPrompt(request: AiRequest): string {
  const lines = request.cards.map(
    (c) => `- ${c.position}: ${c.name}${c.reversed ? " (al revés)" : ""} — ${c.meaning}`,
  );
  const q = request.question?.trim()
    ? `Pregunta de la persona: «${request.question.trim()}»\n\n`
    : "";
  return `${q}Cartas de la lectura:\n${lines.join("\n")}`;
}

// Proveedor OpenAI vía API REST (sin SDK: menos dependencias en el borde).
class OpenAiProvider implements AiProvider {
  readonly name = "openai";

  async interpret(request: AiRequest): Promise<AiResult> {
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) throw new Error("AI_PROVIDER_MISCONFIGURED");

    const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini";
    const maxTokens = Number(Deno.env.get("AI_MAX_OUTPUT_TOKENS") ?? "600");

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        max_tokens: Number.isFinite(maxTokens) && maxTokens > 0 ? maxTokens : 600,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(request) },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`OPENAI_ERROR_${res.status}: ${detail.slice(0, 200)}`);
    }

    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) throw new Error("OPENAI_EMPTY_RESPONSE");

    return {
      text,
      model,
      tokensIn: json?.usage?.prompt_tokens ?? null,
      tokensOut: json?.usage?.completion_tokens ?? null,
    };
  }
}

function getProvider(): AiProvider {
  // Punto de extensión multi-proveedor (decisión 2026-12-14).
  const configured = (Deno.env.get("AI_PROVIDER") ?? "openai").toLowerCase();
  if (configured !== "openai") throw new Error(`AI_PROVIDER_NOT_SUPPORTED_${configured}`);
  return new OpenAiProvider();
}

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

function cleanString(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validate(body: unknown): AiRequest {
  const raw = (body ?? {}) as { question?: unknown; cards?: unknown };
  if (!Array.isArray(raw.cards) || raw.cards.length === 0 || raw.cards.length > 5) {
    throw new Error("INVALID_CARDS");
  }
  const cards: CardInput[] = raw.cards.map((c) => {
    const card = (c ?? {}) as Record<string, unknown>;
    const name = cleanString(card.name, 80);
    const meaning = cleanString(card.meaning, 600);
    if (!name || !meaning) throw new Error("INVALID_CARD_DATA");
    return {
      position: cleanString(card.position, 40) || "Carta",
      name,
      reversed: card.reversed === true,
      meaning,
    };
  });
  return { question: cleanString(raw.question, 300) || undefined, cards };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return json({ error: "Servidor sin configurar (faltan variables de Supabase)." }, 500);
  }

  // 1) Autenticación: el JWT del usuario (requerido).
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData?.user;
  if (userError || !user) {
    return json({ error: "Debes iniciar sesión para usar la interpretación con IA." }, 401);
  }

  // Cliente de servicio: solo para leer plan/usos y registrar consumo (RLS bypass).
  const admin = createClient(supabaseUrl, serviceKey);

  // 2) Validación de la entrada.
  let request: AiRequest;
  try {
    request = validate(await req.json());
  } catch {
    return json({ error: "La lectura enviada no es válida." }, 400);
  }

  // 3) Plan y límite diario por plan (control de consumo/costos).
  const { data: profile } = await admin
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .maybeSingle();
  const planId = profile?.plan ?? "gratuita";

  const { data: planRow } = await admin
    .from("plans")
    .select("ai_daily_limit")
    .eq("id", planId)
    .maybeSingle();
  const dailyLimit = planRow?.ai_daily_limit ?? 3;

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const { count: usedToday } = await admin
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "ok")
    .gte("created_at", startOfDay.toISOString());

  const globalCap = Number(Deno.env.get("AI_GLOBAL_DAILY_CAP") ?? "0"); // 0 = sin tope global
  if ((usedToday ?? 0) >= dailyLimit || (globalCap > 0 && (usedToday ?? 0) >= globalCap)) {
    await admin.from("ai_usage").insert({
      user_id: user.id,
      feature: "ai-reading",
      status: "rate_limited",
    });
    return json(
      {
        error:
          "Alcanzaste tu límite diario de interpretaciones con IA. " +
          "Mañana se renueva; la lectura local sigue disponible sin límite.",
      },
      429,
    );
  }

  // 4) Proveedor IA (desacoplado) y registro de consumo.
  let provider: AiProvider;
  try {
    provider = getProvider();
  } catch {
    return json({ error: "Proveedor de IA no disponible en este servidor." }, 503);
  }

  try {
    const result = await provider.interpret(request);
    await admin.from("ai_usage").insert({
      user_id: user.id,
      feature: "ai-reading",
      provider: provider.name,
      model: result.model,
      tokens_in: result.tokensIn,
      tokens_out: result.tokensOut,
      status: "ok",
    });
    return json({ text: result.text, provider: provider.name, model: result.model, plan: planId });
  } catch (err) {
    await admin.from("ai_usage").insert({
      user_id: user.id,
      feature: "ai-reading",
      provider: provider.name,
      status: "error",
    });
    console.error("[ai-reading]", err instanceof Error ? err.message : String(err));
    return json(
      { error: "La IA no pudo generar la interpretación en este momento. La lectura local está completa." },
      502,
    );
  }
});
