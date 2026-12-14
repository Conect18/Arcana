import { supabase, isSupabaseConfigured } from "./supabaseClient.js";
import { fetchMyPlanId, planById } from "./plans.js";
import { SPREADS } from "../data/tarot.js";

// Sincronización con la cuenta (Supabase + RLS).
// Se activa solo si: hay sesión iniciada Y el plan incluye cloud_sync
// (Plus/Pro; Gratuita permanece 100% local, por diseño de membresía).
// El almacenamiento local sigue siendo la caché/offline: los módulos
// escriben local siempre y en la nube cuando la sincronización está activa.

const spreadNameById = new Map(SPREADS.map((s) => [s.id, s.name]));

// Devuelve { enabled, user, planId }. Nunca lanza: ante cualquier duda, local.
export async function getSyncContext() {
  const fallback = { enabled: false, user: null, planId: "gratuita" };
  if (!isSupabaseConfigured || !supabase) return fallback;
  try {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user ?? null;
    if (!user) return fallback;
    const planId = await fetchMyPlanId();
    const plan = planById.get(planId);
    return { enabled: Boolean(plan?.cloud_sync), user, planId };
  } catch {
    return fallback;
  }
}

export function newId() {
  return crypto.randomUUID();
}

// ---------- Historial de tarot ----------

export async function fetchCloudReadings(userId) {
  const { data, error } = await supabase
    .from("tarot_readings")
    .select("id,spread_id,question,cards,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    date: r.created_at,
    spreadId: r.spread_id,
    spreadName: spreadNameById.get(r.spread_id) ?? r.spread_id,
    question: r.question ?? "",
    cards: Array.isArray(r.cards) ? r.cards : [],
  }));
}

export async function insertCloudReading(userId, reading) {
  const { data, error } = await supabase
    .from("tarot_readings")
    .insert({
      user_id: userId,
      spread_id: reading.spreadId,
      question: reading.question || null,
      cards: reading.cards,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function deleteCloudReading(id) {
  const { error } = await supabase.from("tarot_readings").delete().eq("id", id);
  if (error) throw error;
}

export async function clearCloudReadings(userId) {
  const { error } = await supabase.from("tarot_readings").delete().eq("user_id", userId);
  if (error) throw error;
}

// ---------- Diario personal ----------

export async function fetchCloudJournal(userId) {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("id,title,body,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []).map((e) => ({
    id: e.id,
    date: e.created_at,
    title: e.title ?? "",
    body: e.body ?? "",
  }));
}

export async function insertCloudJournalEntry(userId, entry) {
  const { data, error } = await supabase
    .from("journal_entries")
    .insert({ user_id: userId, title: entry.title || null, body: entry.body || null })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function deleteCloudJournalEntry(id) {
  const { error } = await supabase.from("journal_entries").delete().eq("id", id);
  if (error) throw error;
}
