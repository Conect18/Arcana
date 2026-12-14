import { createClient } from "@supabase/supabase-js";

// Cliente Supabase del navegador.
// SEGURIDAD: aquí solo pueden vivir la URL y la clave PÚBLICA (anon),
// protegidas por RLS. La clave de servicio y las claves de IA/pagos
// jamás se importan en el frontend: viven en secretos de Edge Functions.
//
// Si faltan las variables (ver frontend/.env.example), `supabase` es null
// y la app funciona en modo local (localStorage), sin romperse.

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
