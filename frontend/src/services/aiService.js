import { supabase, isSupabaseConfigured } from "../lib/supabaseClient.js";

// Capa de servicios de IA (lado cliente).
// El navegador NUNCA llama a OpenAI ni a ningún proveedor con claves privadas:
// delega en la Edge Function `ai-reading` de Supabase, que autentica al
// usuario, controla el consumo y guarda el secreto en el servidor.
// El proveedor concreto (hoy OpenAI) es intercambiable sin tocar los módulos.

export class AiNotConfiguredError extends Error {
  constructor() {
    super(
      "La interpretación con IA requiere una cuenta activa y las Edge Functions desplegadas. " +
        "Mientras tanto, la lectura local de arriba es completa.",
    );
    this.name = "AiNotConfiguredError";
    this.code = "AI_NOT_CONFIGURED";
  }
}

/**
 * Pide una interpretación asistida por IA sobre una lectura ya realizada.
 * @param {{ question?: string, cards: Array<{position:string,name:string,reversed:boolean,meaning:string}> }} payload
 * @returns {Promise<string>} texto de interpretación generado en el servidor
 */
export async function requestAiInterpretation(payload) {
  if (!isSupabaseConfigured || !supabase) throw new AiNotConfiguredError();

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    throw new Error("Inicia sesión en Mi Camino para usar la interpretación con IA.");
  }

  const { data, error } = await supabase.functions.invoke("ai-reading", {
    body: payload,
  });

  if (error) {
    // functions.invoke envuelve errores HTTP: extraer el mensaje del servidor si existe.
    let serverMessage = "";
    try {
      const ctx = await error?.context?.json?.();
      serverMessage = ctx?.error ?? "";
    } catch {
      serverMessage = "";
    }
    throw new Error(serverMessage || "No se pudo obtener la interpretación con IA. Intenta de nuevo en unos minutos.");
  }

  if (!data?.text) throw new Error("La IA no devolvió texto en esta ocasión.");
  return data.text;
}

export { isSupabaseConfigured };
