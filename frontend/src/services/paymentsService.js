import { supabase, isSupabaseConfigured } from "../lib/supabaseClient.js";

// Capa de pagos (lado cliente): delega en la Edge Function `mp-checkout`.
// El navegador nunca habla con Mercado Pago con credenciales privadas ni
// activa planes: solo obtiene la URL de checkout alojada y redirige.
// La activación real del plan ocurre únicamente vía webhook verificado
// en el servidor (`mp-webhook`). Sin precio cargado en `plans`, el
// servidor responde 409 y la UI muestra «Próximamente».

export async function createMpCheckout(planId) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Los pagos no están disponibles en este entorno.");
  }
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) {
    throw new Error("Inicia sesión para suscribirte.");
  }
  const { data, error } = await supabase.functions.invoke("mp-checkout", {
    body: { plan: planId },
  });
  if (error) {
    let serverMessage = "";
    try {
      const ctx = await error?.context?.json?.();
      serverMessage = ctx?.error ?? "";
    } catch {
      serverMessage = "";
    }
    throw new Error(serverMessage || "No se pudo iniciar el pago. Intenta de nuevo en unos minutos.");
  }
  if (!data?.init_point) throw new Error("Mercado Pago no devolvió la URL de pago.");
  return data.init_point;
}
