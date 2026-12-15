# ARCANA AI · Backend Supabase

Proyecto: **`bodyjrtqkopxefmwysjt`** · https://supabase.com/dashboard/project/bodyjrtqkopxefmwysjt

Esta carpeta es código versionado.

**Estado al 2026-12-14:** proyecto vinculado por CLI (`supabase link`) y **migración inicial
aplicada en producción con autorización expresa del propietario** (verificado con
`supabase migration list --linked`: remoto = `20261214120000`). La Edge Function
`ai-reading` está **desplegada** y el secreto `OPENAI_API_KEY` cargado por el propietario
(verificado: responde 401 sin sesión). El agente nunca recibe credenciales del panel;
la clave `anon` es pública y protegida por RLS.

## Qué contiene

| Archivo | Qué es |
|---|---|
| `config.toml` | Configuración mínima para la CLI (si genera conflicto de versión, correr `supabase init` y conservar `migrations/` y `functions/`) |
| `migrations/20261214120000_init_arcana.sql` | Tablas `profiles`, `tarot_readings`, `journal_entries`, `ai_usage`, `plans`, `subscriptions`, `payments` con **RLS** (cada usuario solo ve lo suyo; pagos/IA solo escriben en servidor). No destructiva. |
| `functions/ai-reading/index.ts` | Edge Function de IA: valida JWT, aplica límite diario por plan, llama a OpenAI con el secreto del servidor y registra el consumo. Proveedor desacoplado. |

## Pasos para activar (los ejecuta el propietario)

### 0 · Requisito: Supabase CLI
Instalar CLI (`scoop install supabase` en Windows, o `npm i -g supabase`).

### 1 · Vincular y aplicar la migración
```bash
supabase link --project-ref bodyjrtqkopxefmwysjt
supabase db push
```
Alternativa sin CLI: pegar el SQL de `migrations/` en **SQL Editor** del panel
(una sola vez; la migración es idempotente en lo esencial).

### 2 · Frontend: variables públicas
En el panel: **Project Settings → API** → copiar URL y `anon key`:
```bash
# frontend/.env  (nunca se commitea)
VITE_SUPABASE_URL=https://bodyjrtqkopxefmwysjt.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```
> La URL ya se conoce por la referencia del proyecto; la anon key solo la ves tú en el panel.

### 3 · IA: secreto y despliegue
```bash
supabase secrets set OPENAI_API_KEY=<tu-clave-openai>
supabase functions deploy ai-reading
```
Opcionales: `OPENAI_MODEL` (def. `gpt-4o-mini`), `AI_PROVIDER` (def. `openai`),
`AI_GLOBAL_DAILY_CAP` (def. sin tope), `AI_MAX_OUTPUT_TOKENS` (def. 600).
`SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta la plataforma.

### 4 · Verificación
Entrar a la app → **Mi Camino** → crear cuenta → en Tarot hacer una tirada y pulsar
«Interpretación con IA». El consumo queda en la tabla `ai_usage`.

## Pagos con Mercado Pago (Fase 8 — DESPLEGADO el 2026-12-14)

Estado: secretos cargados por el propietario (`MERCADO_PAGO_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `APP_PUBLIC_URL`), funciones `mp-checkout`/`mp-webhook` desplegadas y precios fijados por el propietario en `plans` (Plus $U 299/mes · Pro $U 690/mes). Smoke tests OK (webhook 200 sin datos; checkout 401 sin sesión). Pendiente: registrar la URL `https://bodyjrtqkopxefmwysjt.supabase.co/functions/v1/mp-webhook` en el panel de Mercado Pago (eventos Pagos + Suscripciones) y la compra de prueba end-to-end.

Investigación verificada en fuentes oficiales el 2026-12-14: ver `docs/PAGOS-INVESTIGACION.md`.

| Archivo | Qué es |
|---|---|
| `functions/mp-checkout/index.ts` | Crea la suscripción (preapproval) en Mercado Pago y devuelve `init_point`. Exige sesión y precio real en `plans.price_cents` (si es NULL → 409, no inventa montos). |
| `functions/mp-webhook/index.ts` | Webhook: verifica firma HMAC, consulta el estado real en la API de MP y recién ahí activa/baja el plan (`verify_jwt = false`: autentica por firma). |

Activación (la ejecuta el propietario, cuando exista cuenta vendedora de Mercado Pago):

```bash
# 1) Fijar precios reales en la tabla plans (hoy NULL en Plus/Pro):
#    update public.plans set price_cents = <centavos> where id = 'plus';
# 2) Secretos del servidor:
supabase secrets set MERCADO_PAGO_ACCESS_TOKEN=<token de tu aplicación en MP>
supabase secrets set MP_WEBHOOK_SECRET=<clave de firma de notificaciones>
supabase secrets set APP_PUBLIC_URL=https://arcana-ashen-beta.vercel.app
# 3) Desplegar:
supabase functions deploy mp-checkout
supabase functions deploy mp-webhook
# 4) En el panel de tu aplicación de Mercado Pago, registrar como webhook:
#    https://bodyjrtqkopxefmwysjt.supabase.co/functions/v1/mp-webhook
```

Sin estos pasos, el botón de suscripción responde «todavía no habilitados» y ningún plan se activa.

## Reglas permanentes (ver docs/DECISIONES-ARQUITECTONICAS.md)

- Nunca `service_role` ni claves de IA/pagos en el frontend.
- Nunca migraciones destructivas sin respaldo y revisión.
- Ningún proyecto Supabase duplicado: uno solo, el del propietario.
- Los pagos se activan únicamente tras confirmación verificable del proveedor (webhook en servidor).
