-- =====================================================================
-- ARCANA AI · Límites por membresía y catálogo público de planes
-- Fecha: 2026-12-14 · Aditiva y no destructiva.
--
-- - tarot_daily_limit: consultas de tarot por día (NULL = ilimitado).
-- - cloud_sync: historial/diario sincronizados en la nube (Plus/Pro).
-- - plans legible sin sesión (página de planes pública); el resto de
--   tablas mantiene RLS estricto por usuario.
-- =====================================================================

alter table public.plans
  add column if not exists tarot_daily_limit integer;

alter table public.plans
  add column if not exists cloud_sync boolean not null default false;

update public.plans set tarot_daily_limit = 10,   cloud_sync = false where id = 'gratuita';
update public.plans set tarot_daily_limit = 50,   cloud_sync = true  where id = 'plus';
update public.plans set tarot_daily_limit = null, cloud_sync = true  where id = 'pro';

drop policy if exists "plans_select_public" on public.plans;
create policy "plans_select_public"
  on public.plans for select
  to anon, authenticated
  using (true);
