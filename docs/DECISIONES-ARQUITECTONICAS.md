# ARCANA AI — Decisiones arquitectónicas aprobadas

> **Carácter permanente.** Estas decisiones son requisitos del proyecto; cualquier cambio
> requiere una nueva decisión expresa del propietario y debe quedar registrada aquí.

Fecha de aprobación: 14 de diciembre de 2026 · Proyecto Supabase: `bodyjrtqkopxefmwysjt`

## 1. Supabase — backend principal
- Supabase es el backend: PostgreSQL + Auth + Storage (si aplica) + Edge Functions.
- La aplicación se prepara con autenticación, perfiles, historial, RLS y Edge Functions.
- **El propietario es el titular de la cuenta Supabase.** El agente no recibe credenciales.
- **Un solo proyecto**: referencia `bodyjrtqkopxefmwysjt`. No crear proyectos duplicados.
- **Sin migraciones destructivas**: toda migración es aditiva/versionada y reversible en lo posible.

## 2. Inteligencia artificial — OpenAI inicial, capa desacoplada
- Proveedor inicial: **OpenAI API**.
- Capa desacoplada (`AiProvider` en la Edge Function `ai-reading`): sumar proveedores
  futuros no debe tocar el frontend ni el resto del flujo.
- Claves privadas **solo en secretos de Supabase Edge Functions**. Prohibido llamar a
  proveedores desde el navegador con claves privadas.
- Control de consumo y costos: límite diario por plan, registro en `ai_usage`,
  tope global configurable y modelo de bajo costo por defecto (`gpt-4o-mini`, configurable).

## 3. Pagos — sin simulaciones
- **Prohibido simular pagos** o activar planes premium sin confirmación verificable.
- Arquitectura preparada para múltiples proveedores (`provider` en `payments`/`subscriptions`).
- Investigación previa obligatoria por proveedor antes de desarrollar (ver `PAGOS-INVESTIGACION.md`).
- Validación y activación **solo en servidor**, vía webhook/confirmación del proveedor.
- **14 dic 2026:** el propietario suma **Stripe** a la investigación de proveedores, sujeto a verificar su disponibilidad real para operar desde Uruguay (entidad local vs. exterior).

## 4. Infraestructura
| Pieza | Elección |
|---|---|
| Repositorio | GitHub (`Conect18/Arcana`) — principal |
| Hosting frontend | Vercel (raíz `frontend/`) |
| Backend | Supabase (uno solo, del propietario) |
| Docker | **Opcional**: no incorporar sin necesidad técnica concreta |

## 5. Metodología
- No modificar funcionalidades existentes sin justificación técnica documentada.
- Auditar antes de implementar; documentar cada cambio.
- Build + lint después de cada fase; estado honesto (implementado / probado / integrado / pendiente).
- **No desplegar ni tocar producción sin autorización expresa.** Push a GitHub y despliegue en Vercel requieren autorización.

## Consecuencias aplicadas en código (2026-12-14)
- `frontend/src/lib/supabaseClient.js`: cliente público (anon + RLS) o `null` en modo local.
- `supabase/migrations/20261214120000_init_arcana.sql`: esquema + RLS — **aplicada en producción el 2026-12-14 con autorización expresa** (proyecto `bodyjrtqkopxefmwysjt`, verificado vía CLI).
- `supabase/functions/ai-reading/`: IA en servidor con límites — **desplegada el 2026-12-14 con autorización expresa**, con `OPENAI_API_KEY` como secreto cargado por el propietario (verificada: 401 sin sesión).
- Botón de IA y panel de cuenta degradan con mensaje claro hasta que el propietario complete los pasos de `supabase/README.md`.
