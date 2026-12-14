-- =====================================================================
-- ARCANA AI · Migración inicial (Fases 6-7: cuentas, historial, IA, pagos)
-- Fecha: 2026-12-14 · Proyecto Supabase: bodyjrtqkopxefmwysjt
--
-- PRINCIPIOS
-- * No destructiva: solo crea tablas/politicas si no existen.
-- * RLS activado en TODAS las tablas publicas.
-- * Cada usuario solo accede a SUS filas (auth.uid()).
-- * Pagos e IA se escriben SOLO desde el servidor (Edge Functions con
--   service_role). El cliente nunca puede insertar pagos ni consumo IA.
-- * Sin precios inventados: los planes existen como catalogo, pero el
--   importe queda NULL hasta cerrar la investigacion con el proveedor.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Utilidad: updated_at automatico
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Catalogo de planes (sin precios hasta validar proveedor de pago)
-- ---------------------------------------------------------------------
create table if not exists public.plans (
  id          text primary key,                -- 'gratuita' | 'plus' | 'pro'
  name        text not null,
  price_cents integer,                          -- NULL = pendiente de definicion comercial
  currency    text not null default 'UYU',
  ai_daily_limit integer not null default 0,    -- lecturas IA por dia incluidas
  features    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

insert into public.plans (id, name, price_cents, ai_daily_limit, features) values
  ('gratuita', 'Gratuita', 0,    3,  '{"tarot": true, "historial_local": true, "ia_diaria": 3}'),
  ('plus',     'Plus',     null, 30, '{"tarot": true, "historial_sync": true, "ia_diaria": 30}'),
  ('pro',      'Pro',      null, 150,'{"tarot": true, "historial_sync": true, "ia_diaria": 150}')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Perfiles (1:1 con auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  sign_id      text,
  birthdate    date,
  plan         text not null default 'gratuita'
                 references public.plans (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Perfil automatico al registrarse (funcion SECURITY DEFINER del sistema)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Historial de lecturas de tarot (sincronizable con la cuenta)
-- ---------------------------------------------------------------------
create table if not exists public.tarot_readings (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  spread_id  text not null,
  question   text,
  cards      jsonb not null default '[]'::jsonb,  -- [{position, cardId, reversed}]
  created_at timestamptz not null default now()
);

create index if not exists tarot_readings_user_created_idx
  on public.tarot_readings (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Diario personal
-- ---------------------------------------------------------------------
create table if not exists public.journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid()
               references auth.users (id) on delete cascade,
  title      text,
  body       text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists journal_entries_user_created_idx
  on public.journal_entries (user_id, created_at desc);

drop trigger if exists trg_journal_updated_at on public.journal_entries;
create trigger trg_journal_updated_at
  before update on public.journal_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Consumo de IA (escritura exclusiva del servidor; lectura propia)
-- ---------------------------------------------------------------------
create table if not exists public.ai_usage (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  feature    text not null default 'ai-reading',
  provider   text not null default 'openai',
  model      text,
  tokens_in  integer,
  tokens_out integer,
  status     text not null default 'ok'
               check (status in ('ok', 'error', 'rate_limited')),
  created_at timestamptz not null default now()
);

create index if not exists ai_usage_user_created_idx
  on public.ai_usage (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Pagos y suscripciones (arquitectura multi-proveedor; activacion SOLO
-- tras webhook/confirmacion verificable en el servidor)
-- ---------------------------------------------------------------------
create table if not exists public.subscriptions (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  plan                text not null references public.plans (id),
  status              text not null default 'incomplete'
                        check (status in ('incomplete','trialing','active','past_due','canceled','expired')),
  provider            text,                      -- 'prex' | 'mercado_pago' | 'deanda' | 'santander'
  provider_subscription_id text,
  current_period_end  timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint subscriptions_user_unique unique (user_id)
);

drop trigger if exists trg_subscriptions_updated_at on public.subscriptions;
create trigger trg_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

create table if not exists public.payments (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users (id) on delete cascade,
  provider              text not null
                          check (provider in ('prex','mercado_pago','deanda','santander')),
  provider_payment_id   text not null,
  status                text not null default 'pending'
                          check (status in ('pending','approved','rejected','refunded','charged_back')),
  amount_cents          integer,
  currency              text not null default 'UYU',
  plan                  text references public.plans (id),
  raw_payload           jsonb,                   -- respuesta del proveedor (sin datos sensibles de tarjeta)
  created_at            timestamptz not null default now(),
  constraint payments_provider_external_unique unique (provider, provider_payment_id)
);

create index if not exists payments_user_created_idx
  on public.payments (user_id, created_at desc);

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.plans             enable row level security;
alter table public.profiles          enable row level security;
alter table public.tarot_readings    enable row level security;
alter table public.journal_entries   enable row level security;
alter table public.ai_usage          enable row level security;
alter table public.subscriptions     enable row level security;
alter table public.payments          enable row level security;

-- plans: catalogo legible por cualquier usuario autenticado
drop policy if exists "plans_select_authenticated" on public.plans;
create policy "plans_select_authenticated"
  on public.plans for select
  to authenticated
  using (true);

-- profiles: cada uno ve y edita el suyo
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

-- tarot_readings: CRUD propio
drop policy if exists "tarot_readings_select_own" on public.tarot_readings;
create policy "tarot_readings_select_own"
  on public.tarot_readings for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "tarot_readings_insert_own" on public.tarot_readings;
create policy "tarot_readings_insert_own"
  on public.tarot_readings for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "tarot_readings_update_own" on public.tarot_readings;
create policy "tarot_readings_update_own"
  on public.tarot_readings for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "tarot_readings_delete_own" on public.tarot_readings;
create policy "tarot_readings_delete_own"
  on public.tarot_readings for delete
  to authenticated
  using (user_id = auth.uid());

-- journal_entries: CRUD propio
drop policy if exists "journal_select_own" on public.journal_entries;
create policy "journal_select_own"
  on public.journal_entries for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "journal_insert_own" on public.journal_entries;
create policy "journal_insert_own"
  on public.journal_entries for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "journal_update_own" on public.journal_entries;
create policy "journal_update_own"
  on public.journal_entries for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "journal_delete_own" on public.journal_entries;
create policy "journal_delete_own"
  on public.journal_entries for delete
  to authenticated
  using (user_id = auth.uid());

-- ai_usage: el cliente solo puede LEER su consumo. Insertar/editar lo hace
-- exclusivamente la Edge Function con service_role (bypassa RLS).
drop policy if exists "ai_usage_select_own" on public.ai_usage;
create policy "ai_usage_select_own"
  on public.ai_usage for select
  to authenticated
  using (user_id = auth.uid());

-- subscriptions: lectura propia; escritura solo servidor (webhooks).
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own"
  on public.subscriptions for select
  to authenticated
  using (user_id = auth.uid());

-- payments: lectura propia; escritura solo servidor (webhooks verificados).
drop policy if exists "payments_select_own" on public.payments;
create policy "payments_select_own"
  on public.payments for select
  to authenticated
  using (user_id = auth.uid());

-- =====================================================================
-- Fin de la migracion inicial.
-- Siguiente paso operativo (manual, ver supabase/README.md):
--   supabase link --project-ref bodyjrtqkopxefmwysjt
--   supabase db push
-- =====================================================================
