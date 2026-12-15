import { supabase, isSupabaseConfigured } from "./supabaseClient.js";

// Catálogo de membresías y sus límites.
// La fuente de verdad es la tabla `plans` de Supabase (RLS: lectura pública);
// PLAN_LIMITS es el espejo local de contingencia si aún no hay conexión.
// Los precios de Plus/Pro se leen de Supabase cuando están fijados; si un
// precio está NULL se muestra «Próximamente» y nunca se inventan importes.

export const PLAN_LIMITS = [
  {
    id: "gratuita",
    name: "Gratuita",
    price_cents: 0,
    currency: "UYU",
    tarot_daily_limit: 10,
    ai_daily_limit: 3,
    cloud_sync: false,
    tagline: "Para explorar cada día",
  },
  {
    id: "plus",
    name: "Plus",
    price_cents: null,
    currency: "UYU",
    tarot_daily_limit: 50,
    ai_daily_limit: 30,
    cloud_sync: true,
    tagline: "Para la consulta frecuente",
  },
  {
    id: "pro",
    name: "Pro",
    price_cents: null,
    currency: "UYU",
    tarot_daily_limit: null, // null = sin límite diario de tarot
    ai_daily_limit: 150,
    cloud_sync: true,
    tagline: "Uso intensivo, tarot sin tope diario",
  },
];

export const planById = new Map(PLAN_LIMITS.map((p) => [p.id, p]));

export function formatLimit(value) {
  return value === null || value === undefined ? "Ilimitado" : String(value);
}

export function formatPrice(plan) {
  if (plan.price_cents === null || plan.price_cents === undefined) return "Próximamente";
  if (plan.price_cents === 0) return "Gratis";
  return `${(plan.price_cents / 100).toFixed(2)} ${plan.currency ?? "UYU"}`;
}

// Catálogo desde Supabase si está configurado; si no, el espejo local.
export async function fetchPlans() {
  if (!isSupabaseConfigured || !supabase) return PLAN_LIMITS;
  try {
    const { data, error } = await supabase
      .from("plans")
      .select("id,name,price_cents,currency,ai_daily_limit,tarot_daily_limit,cloud_sync")
      .order("ai_daily_limit", { ascending: true });
    if (error || !data || data.length === 0) return PLAN_LIMITS;
    return data;
  } catch {
    return PLAN_LIMITS;
  }
}

// Plan del usuario con sesión; sin sesión (o ante cualquier error) = gratuita.
export async function fetchMyPlanId() {
  if (!isSupabaseConfigured || !supabase) return "gratuita";
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) return "gratuita";
    const { data, error } = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", user.id)
      .maybeSingle();
    if (error || !data?.plan) return "gratuita";
    return planById.has(data.plan) ? data.plan : "gratuita";
  } catch {
    return "gratuita";
  }
}

// Consumos de IA de hoy (UTC, igual que la Edge Function) para mostrar el uso.
export async function fetchTodayAiUsage() {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) return null;
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const { count, error } = await supabase
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "ok")
      .gte("created_at", startOfDay.toISOString());
    if (error) return null;
    return count ?? 0;
  } catch {
    return null;
  }
}
