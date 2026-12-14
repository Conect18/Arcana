# ARCANA AI

Plataforma digital que integra **tarot interactivo**, **astrología**, **astronomía**,
un **perfil personal** («Mi Camino») y, en fases siguientes, **inteligencia artificial**
y **suscripciones**.

- Repositorio: `Conect18/Arcana`
- Identidad visual: fondo oscuro, púrpura y dorado, estética espacial y mística.
- Todo el contenido de tarot/astrología/horóscopo se presenta como **simbólico y de
  entretenimiento**; la astronomía se presenta como ciencia observable, separada de la astrología.

## Estado actual (verificado: build + lint + servidor)

| Módulo | Estado |
|---|---|
| Inicio / navegación | ✅ Implementado y probado (menú funcional, rutas `#/tarot`, `#/astrologia`, `#/universo`, `#/horoscopo`, `#/camino`) |
| Tarot | ✅ Catálogo completo de 78 cartas, 3 tiradas interactivas, interpretaciones al derecho/al revés, historial local |
| Astrología | ✅ 12 signos con detalle; «mi signo» guardado en el perfil local |
| Horóscopo diario | ✅ Determinista por fecha+signo (sin servidor), 4 áreas |
| Universo | ✅ 11 cuerpos del Sistema Solar con datos educativos reales + fase lunar calculada en el dispositivo |
| Mi Camino | ✅ Perfil local, diario personal CRUD, resumen de actividad, **registro/inicio de sesión con correo y contraseña** (pestañas en el panel de cuenta + botón «Mi cuenta» en la barra) y **panel de membresías con límites y consumo** |
| Cuentas / Supabase | 🟢 BD en producción con RLS (migraciones `...120000` y `...133000` aplicadas y verificadas). **Límites por plan activos**: tarot/día 10·50·∞ y IA/día 3·30·150 (Gratuita/Plus/Pro), impuestos en cliente (tarot) y servidor (IA). **Sincronización historial+diario implementada** (`lib/cloud.js`, activa con sesión + plan con nube Plus/Pro, con migración única del histórico local); Gratuita permanece local por diseño |
| IA | 🟢 Edge Function `ai-reading` **desplegada en producción** (2026-12-14) con secreto `OPENAI_API_KEY` cargado por el propietario. Exige JWT, aplica límite diario por plan y registra consumo en `ai_usage`. Verificado: responde 401 sin sesión. **Prueba end-to-end real completada (2026-12-14)**: cuenta registrada y confirmada en producción, primera interpretación con IA generada y registrada en `ai_usage` |
| Pagos / suscripciones | ⏳ Arquitectura multi-proveedor preparada en BD (sin precios inventados). Investigación previa por proveedor en `docs/PAGOS-INVESTIGACION.md` (Prex, Mercado Pago, DEANDA, Santander y Stripe — sujeto a disponibilidad para operar desde Uruguay) |

> **Honestidad de estado:** «Implementado» = existe y funciona localmente.
> Nada se presenta como integrado con servicios externos hasta que exista conexión real.

## Arquitectura

```
Arcana-AI/                     (raíz del repo)
├── README.md                  ← este archivo
├── docs/
│   └── INFORME-AUDITORIA.md   ← auditoría inicial y plan por fases
└── frontend/                  ← app Vite + React (único paquete por ahora)
    ├── index.html
    ├── package.json           react 19 · lucide-react 1.83 · vite 8 · oxlint
    ├── vite.config.js
    ├── .env.example           ← variables futuras (Supabase); copiar a .env
    └── src/
        ├── main.jsx           punto de entrada
        ├── App.jsx            shell: navbar, menú, navegación por hash, inicio
        ├── App.css            identidad visual + estilos de módulos
        ├── index.css          base
        ├── components/
        │   └── ModuleHeader.jsx
        ├── modules/           una responsabilidad por módulo
        │   ├── TarotModule.jsx
        │   ├── AstrologiaModule.jsx
        │   ├── UniversoModule.jsx
        │   ├── HoroscopoModule.jsx
        │   └── CaminoModule.jsx
        ├── data/              contenido local versionado (sin red)
        │   ├── tarot.js       22 mayores + 56 menores generados por palo/rango
        │   ├── signs.js       12 signos + cálculo de signo solar por fecha
        │   └── planets.js     cuerpos del Sistema Solar (datos NASA redondeados)
        └── lib/
            ├── store.js       persistencia local (localStorage) — migrará a Supabase
            └── daily.js       horóscopo determinista (semilla fecha+signo)
```

Decisiones deliberadas:

- **Sin dependencias nuevas** en esta fase: la navegación la resuelve el estado +
  hash (`#/tarot`, …). Si el proyecto crece a rutas anidadas se evaluará un router.
- **Supabase ya existe** (proyecto del propietario `bodyjrtqkopxefmwysjt`, decisión
  permanente en `docs/DECISIONES-ARQUITECTONICAS.md`): `@supabase/supabase-js` está instalado
  y el cliente (`lib/supabaseClient.js`) solo se activa si `frontend/.env` define URL + anon key;
  si no, la app sigue en modo local. La migración SQL y la Edge Function están versionadas en
  `supabase/` **sin aplicar**: las aplica el propietario (ver `supabase/README.md`).
- **IA desacoplada**: el frontend llama a `services/aiService.js`, que invoca la Edge Function
  `ai-reading`; dentro, la interfaz `AiProvider` (OpenAI hoy) es intercambiable.
- **Sin claves en el frontend**: jamás `service_role` en el cliente. La anon/publishable
  key + URL sí pueden ir en `VITE_*` porque la seguridad la garantiza RLS.
- **La IA vivirá en backend** (Edge Functions de Supabase): claves solo en servidor,
  con control de consumo y límites por usuario.

## Cómo ejecutar

```bash
cd frontend
npm install
npm run dev      # desarrollo (Vite)
npm run build    # build de producción → dist/
npm run preview  # sirve el build en http://localhost:4173
npm run lint     # oxlint
npm test         # tests automáticos (node:test, sin dependencias nuevas)
```

Requiere Node ≥ 20 (probado con Node 24).

## Variables de entorno (futuras, hoy no se usan)

Copiar `frontend/.env.example` a `frontend/.env` cuando exista el proyecto Supabase:

| Variable | Uso | ¿Secreta? |
|---|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase | No |
| `VITE_SUPABASE_ANON_KEY` | Clave pública (protegida por RLS) | No (pública) |
| *(solo en servidor/Edge Functions)* `SUPABASE_SERVICE_ROLE_KEY`, claves de IA y de pagos | Backend | **Sí — nunca en el frontend** |

## Plan por fases

1. **Auditoría** — ✅ completada (ver `docs/INFORME-AUDITORIA.md`).
2. **Estabilización** — ✅ menú funcional, título/lang correctos, conteo dinámico,
   warning de lint resuelto, navegación por hash.
3. **Tarot** — ✅ catálogo 78, tiradas, historial local.
4. **Astrología** — ✅ signos y perfil; ⏳ carta natal con efemérides (fase posterior).
5. **Astronomía** — ✅ catálogo educativo; ⏳ efemérides/eventos en tiempo real.
6. **IA** — 🟡 Edge Function preparada con OpenAI, límites por plan y registro de consumo; falta secreto + despliegue.
7. **Cuentas** — 🟡 Auth + esquema + RLS preparados y panel de cuenta funcional si hay env; falta aplicar migración y sincronizar historial/diario con la nube.
8. **Pagos** — 🟡 BD multi-proveedor preparada; investigación previa en `docs/PAGOS-INVESTIGACION.md` antes de desarrollar.
9. **Pruebas y seguridad** — ⏳ tests, rutas protegidas, revisión RLS.
10. **Producción** — ⏳ despliegue en Vercel con dominio y monitorización.

## Despliegue (cuando se autorice)

Vercel: raíz del proyecto = `frontend/`, build `npm run build`.
No se despliega automáticamente sin autorización explícita.
