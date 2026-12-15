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

## Pagos con Mercado Pago (Fase 8 — desplegado el 2026-12-14)

Estado al 2026-12-15: secretos cargados por el propietario (`MERCADO_PAGO_ACCESS_TOKEN` corregido con el Access Token real, `MP_WEBHOOK_SECRET`, `APP_PUBLIC_URL`), funciones `mp-checkout`/`mp-webhook` desplegadas y precios fijados por el propietario en `plans` (Plus $U 299/mes · Pro $U 690/mes). Checkout verificado end-to-end hasta Mercado Pago: crea el preapproval (HTTP 200) y registra la suscripción como `incomplete` (el plan sigue sin activarse hasta que MP confirme el cobro). Pendiente para el 2026-12-19 aprox.: el propietario carga saldo en la tarjeta para pasar la validación de MP ($15 reembolsables), confirmar la suscripción y verificar el webhook (activación automática del plan). Confirmar que en el panel de MP esté registrada la URL `https://bodyjrtqkopxefmwysjt.supabase.co/functions/v1/mp-webhook` con los eventos **Pagos** y **Planes y suscripciones**.

Investigación verificada en fuentes oficiales el 2026-12-14: ver `docs/PAGOS-INVESTIGACION.md`.

| Archivo | Qué es |
|---|---|
| `functions/mp-checkout/index.ts` | Crea la suscripción (preapproval pendiente) en Mercado Pago y devuelve `init_point`. Exige sesión y precio real en `plans.price_cents` (si es NULL → 409, no inventa montos). Ante rechazo de MP registra un diagnóstico seguro (sin secretos ni datos personales). |
| `functions/mp-webhook/index.ts` | Webhook: verifica firma HMAC, consulta el estado real en la API de MP (`/preapproval`, `/authorized_payments`, `/v1/payments`) y recién ahí activa/baja el plan (`verify_jwt = false`: autentica por firma). |

Configuración de referencia (ya aplicada en producción; la ejecuta el propietario):

```bash
# 1) Secretos del servidor (MERCADO_PAGO_ACCESS_TOKEN = Access Token de la app de MP,
#    no la Public Key ni el Client Secret ni la clave de firma):
supabase secrets set MERCADO_PAGO_ACCESS_TOKEN=<Access Token de tu aplicación en MP>
supabase secrets set MP_WEBHOOK_SECRET=<clave secreta de firma de notificaciones>
supabase secrets set APP_PUBLIC_URL=https://arcana-ashen-beta.vercel.app
# 2) Desplegar:
supabase functions deploy mp-checkout
supabase functions deploy mp-webhook
# 3) En el panel de tu aplicación de Mercado Pago, registrar como webhook:
#    https://bodyjrtqkopxefmwysjt.supabase.co/functions/v1/mp-webhook
```

Sin los secretos/despliegue, el botón de suscripción responde que los pagos no están habilitados y ningún plan se activa.

## Reglas permanentes (ver docs/DECISIONES-ARQUITECTONICAS.md)

- Nunca `service_role` ni claves de IA/pagos en el frontend.
- Nunca migraciones destructivas sin respaldo y revisión.
- Ningún proyecto Supabase duplicado: uno solo, el del propietario.
- Los pagos se activan únicamente tras confirmación verificable del proveedor (webhook en servidor).
