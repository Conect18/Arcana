# ARCANA AI · Backend Supabase

Proyecto: **`bodyjrtqkopxefmwysjt`** · https://supabase.com/dashboard/project/bodyjrtqkopxefmwysjt

Esta carpeta es código versionado.

**Estado al 2026-12-14:** proyecto vinculado por CLI (`supabase link`) y **migración inicial
aplicada en producción con autorización expresa del propietario** (verificado con
`supabase migration list --linked`: remoto = `20261214120000`). La Edge Function
**no está desplegada todavía** (decisión del propietario) y el secreto `OPENAI_API_KEY`
queda pendiente de cargar por el propietario. El agente nunca recibe credenciales del panel;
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

## Reglas permanentes (ver docs/DECISIONES-ARQUITECTONICAS.md)

- Nunca `service_role` ni claves de IA/pagos en el frontend.
- Nunca migraciones destructivas sin respaldo y revisión.
- Ningún proyecto Supabase duplicado: uno solo, el del propietario.
- Los pagos se activan únicamente tras confirmación verificable del proveedor (webhook en servidor).
