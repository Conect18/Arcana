# ARCANA AI — Informe de auditoría inicial

Fecha: 14 dic 2026 · Rama: `main` · Commit auditado: `93d7759` («Primer lanzamiento de ARCANA AI»)
Método: lectura completa del repo, `npm install`, `npm run build`, `npm run lint`, sin modificar código durante la auditoría.

## A. Estado general

- Raíz: `C:\Users\estud\Proyectos\arcana-ai` con un único commit, árbol limpio, remoto `Conect18/Arcana`.
- Estructura: solo `frontend/` (plantilla Vite) + `.gitignore` raíz. Sin backend, sin `supabase/`, sin README de proyecto, sin `.env` ni `.env.example`.
- La app **compilaba** (build OK) pero era una **pantalla inicial**: los 5 módulos conducían a un placeholder «próximamente». No existía Supabase, IA, auth, pagos ni persistencia alguna.

## B. Arquitectura encontrada

- `frontend/src/App.jsx` (206 líneas): único componente; estado `activeModule` con condicional home/detalle.
- `App.css` (367 líneas): identidad visual completa (oscuro/púrpura/dorado, Cinzel + DM Sans vía Google Fonts), responsive con 1 breakpoint (600px).
- `main.jsx`, `index.css`: plantilla estándar.
- `package.json`: react/react-dom 19.3.1, lucide-react 1.83.0, vite 8.4.0, oxlint. Sin router, sin cliente Supabase, sin librería de estado.
- Assets de plantilla sin usar: `src/assets/hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`.

## C. Funcionalidades existentes (al auditar)

- Landing con hero, 5 tarjetas de módulo navegables, logo y botón de menú (**sin acción**: botón muerto).
- Pantalla «próximamente» genérica reutilizada para los 5 módulos.

## D. Funcionalidades pendientes

Todo lo demás: tarot real, signos, astronomía, horóscopo, Mi Camino, auth, historial, IA, suscripciones/pagos, backend y DB.

## E. Errores detectados

1. **Lint**: `Telescope` importado y no usado (warning oxlint).
2. **Conteo incorrecto**: la home decía «04 EXPERIENCIAS» habiendo 5 módulos.
3. **Botón de menú sin función** (sin `onClick`).
4. **`index.html`**: `lang="en"` con contenido en español; título «frontend».
5. **README** de plantilla Vite, sin documentación del proyecto.
6. Tarjeta del módulo con `<h3>` dentro de `<button>` (modelo de contenido inválido, corregido a `<span>`).

## F. Riesgos técnicos

- `.gitignore` de `frontend/` no listaba `.env` (cubierto por el `.gitignore` raíz, pero frágil al mover carpetas).
- Google Fonts vía `@import` en CSS: bloquea render y filtra IP a terceros; aceptable por ahora, candidato a `<link>` local en fase de rendimiento.
- Sin separación de módulos, cualquier crecimiento habría convertido `App.jsx` en un monolito inmantenible.
- Ningún secreto expuesto: no había `.env` ni claves en el código. ✅

## G. Plan ejecutado tras la auditoría (esta misma sesión, fases 2–5 parciales)

1. **Estabilización**: menú funcional (+ dropdown accesible, cierre con Escape), navegación por hash, título/lang/meta correctos, conteo dinámico, warning de lint eliminado, icono `Telescope` usado en Universo.
2. **Arquitectura modular**: `src/modules/` (un componente por módulo), `src/data/` (contenido versionado), `src/lib/` (store + horóscopo determinista), `components/ModuleHeader`.
3. **Tarot**: catálogo completo de 78 cartas (22 mayores escritas a mano; 56 menores compuestos por palo/rango), 3 tiradas, interpretaciones derecho/revés, búsqueda y filtros, historial persistente, modal de detalle.
4. **Astrología**: 12 signos con detalle y guardado de «mi signo» en perfil local.
5. **Universo**: 11 cuerpos con datos educativos; separación explícita ciencia vs. astrología.
6. **Horóscopo**: generador determinista por fecha+signo (probado: misma entrada ⇒ misma salida).
7. **Mi Camino**: perfil local con cálculo de signo solar por nacimiento, diario CRUD, estadísticas y actividad reciente; aviso claro de que hoy es solo local.

Verificación posterior: `npm run build` ✅ (282 kB JS / 90 kB gzip, 17,5 kB CSS), `npm run lint` ✅ sin warnings, `vite preview` HTTP 200 ✅, conteos de datos verificados por script (78/22/56, únicos 78, 12 signos, 11 cuerpos).

## Pendiente por decisión/diseño (no bloqueado por código)

- Crear proyecto Supabase → Auth + tablas (usuarios, perfiles, lecturas, diario, consumo IA) + RLS + migraciones documentadas; migrar `lib/store.js`.
- IA vía Edge Functions con límites por usuario y registro de consumo.
- Pagos: investigación previa proveedor por proveedor (Prex, Mercado Pago, DEANDA, Santander) antes de integrar; validación siempre en servidor.
- Tests automáticos y despliegue en Vercel (solo con autorización).
