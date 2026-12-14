-- =====================================================================
-- ARCANA AI · Permisos (GRANT) para roles de la API
-- Fecha: 2026-12-14 · Aditiva y no destructiva.
--
-- Diagnóstico (verificado contra producción): PostgREST respondía
-- 42501 "permission denied for table plans" — las tablas creadas por
-- SQL no tenían GRANT para los roles anon/authenticated/service_role
-- en este proyecto. RLS sigue siendo la barrera por fila; los GRANT
-- son la capa de privilegios que la API necesita para poder aplicar RLS.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Catálogo de planes: lectura pública (sin sesión)
grant select on public.plans to anon, authenticated;

-- Datos del usuario autenticado (RLS limita a sus propias filas)
grant select, insert, update, delete
  on public.profiles, public.tarot_readings, public.journal_entries
  to authenticated;

-- Solo lectura para el cliente; escritura exclusiva del servidor
grant select on public.ai_usage, public.subscriptions, public.payments
  to authenticated;

-- Edge Functions (service_role): acceso total, detrás de RLS bypass
grant all on all tables in schema public to service_role;
