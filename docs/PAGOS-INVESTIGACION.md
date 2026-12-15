# ARCANA AI — Investigación de proveedores de pago (paso previo obligatorio)

> Estado: **investigación inicial preparada; verificación con cada proveedor pendiente.**
> Nota metodológica: al 14 dic 2026 el entorno de desarrollo no tuvo acceso a búsqueda
> web en vivo (verificado dos veces), por lo que ningún dato específico de APIs,
> comisiones o endpoints se afirma como hecho. Este
> documento fija (a) lo que debe verificarse, (b) la arquitectura objetivo y (c) las
> preguntas exactas a cada proveedor. Decisión permanente: **no implementar pagos
> simulados ni activar premium sin confirmación verificable** (webhook en servidor).

## 1. Arquitectura objetivo (independiente del proveedor)

```
Frontend ──► Edge Function `create-checkout` ──► API del proveedor (checkout/suscripción)
Proveedor ──► Webhook firmado ──► Edge Function `payments-webhook`
                                   ├─ verifica firma + estado real (nunca confía solo en el redirect)
                                   ├─ upsert en `payments` (provider, provider_payment_id) UNIQUE
                                   └─ si approved: actualiza `subscriptions` + `profiles.plan`
Frontend ◄── refleja el plan SOLO desde la fila de suscripción (RLS: lectura propia)
```

Invariantes:
- La activación premium ocurre únicamente tras webhook verificado contra el proveedor.
- Idempotencia: reintentos de webhook no duplican pagos (clave única proveedor+external_id — ya en la migración).
- Contracargos/reembolsos ⇒ `past_due`/`canceled` y baja de plan en el webhook correspondiente.
- Nunca almacenar datos de tarjeta: el checkout lo aloja el proveedor o su SDK/tokenización.

## 2. Candidatos y qué verificar en cada uno

### Mercado Pago (Checkout Pro / suscripciones)
A verificar con documentación oficial y cuenta de desarrollador:
- [ ] Disponibilidad de **suscripciones recurrentes** y/o cobros automáticos en Uruguay para este rubro.
- [ ] Webhooks: eventos, firma (`x-signature` / `x-request-id`), reintentos y endpoint de consulta por pago.
- [ ] Ambiente de prueba (credenciales test, pagos de prueba) y paso a producción.
- [ ] Moneda de acreditación (UYU/USD), comisiones, plazos de acreditación y requisitos fiscales/alta de comercio.

### Prex (Uruguay)
A verificar directamente con Prex (canal comercios / integraciones):
- [ ] ¿Ofrece pasarela/API pública para cobros online de terceros, o solo su billetera/tarjeta?
- [ ] Checkout alojado vs. integración por API; soporte de pagos recurrentes/suscripciones.
- [ ] Webhooks de confirmación y consulta de estado; ambiente de pruebas.
- [ ] Requisitos de alta de comercio, comisiones y tiempos de liquidación.

### DEANDA (Uruguay)
A verificar directamente con DEANDA:
- [ ] Alcance real: ¿pasarela de pagos online con API documentada? ¿Checkout, link de pago o ambos?
- [ ] Suscripciones/recurrencia y webhooks firmados; sandbox y credenciales.
- [ ] Medios aceptados (tarjetas locales/internacionales, redes de cobranza), comisiones y liquidación.

### Santander (Uruguay)
A verificar vía Santander empresas / su pasarela (p. ej. soluciones de pago online para comercios):
- [ ] ¿Existe API/pasarela integrable para cobros web de un comercio chico o exige convenio con adquirente?
- [ ] Recurrencia (débitos automáticos con tarjeta) y webhooks/confirmación; ambiente de pruebas.
- [ ] Requisitos: cuenta comercial, contrato de adquirencia, plazos y comisiones.

### Stripe (incorporado por pedido del propietario, 14 dic 2026)
- **Limitación clave a verificar primero:** Stripe no ofrece alta directa de negocios radicados en Uruguay dentro de su lista de países soportados (confirmar lista vigente en la documentación oficial). Operar desde Uruguay suele exigir una entidad en el exterior (p. ej., LLC en EE. UU. vía Stripe Atlas) con cuenta bancaria y obligaciones impositivas fuera del país.
- **A favor:** la mejor experiencia de desarrollo del mercado — Checkout alojado, suscripciones (Billing) maduras, webhooks firmados, portal del cliente y sandbox excelente; cobra en USD.
- **En contra para la etapa actual:** el costo y la complejidad legal/contable de mantener una entidad exterior para cobrar UYU a público local, frente a operar con un procesador uruguayo/regulatorio local.
- **Conclusión provisional:** no recomendado como primer proveedor salvo que ya exista (o se decida crear) una entidad en el exterior; candidato serio si el proyecto se internacionaliza.

| Proveedor | Suscripciones | Webhooks firmados | Sandbox | Presencia local UY | Esfuerzo estimado |
|---|---|---|---|---|---|
| Mercado Pago | Sí (a verificar detalle UY) | Sí | Sí | Alta | Bajo–medio |
| Stripe | Sí (Billing) | Sí | Excelente | Nula directa (requiere entidad exterior) | Alto (legal) |
| Prex | A verificar | A verificar | A verificar | Media (billetera/tarjeta propia) | Incierto |
| DEANDA | A verificar | A verificar | A verificar | Media (agregador local) | Incierto |
| Santander (Getnet u otro) | A verificar (convenio) | A verificar | A verificar | Alta (banco local) | Medio |

**Recomendación provisional (pendiente de verificación en fuentes oficiales):** Mercado Pago como proveedor principal por su documentación pública de suscripciones/webhooks, sandbox y operación local; Stripe solo con entidad exterior. Ninguna integración se desarrolla hasta responder la lista siguiente con documentación oficial de cada proveedor.

## 2.bis Verificación en fuentes oficiales (14 dic 2026)

Consultado directamente (URLs en el texto):

- **Mercado Pago — CONFIRMADO.** El portal uruguayo de desarrolladores
  (`mercadopago.com.uy/developers`) documenta: *Checkout Pro* (página alojada),
  *Checkout Transparente/API*, **Suscripciones** (cobros recurrentes por API con
  planes, frecuencia mensual, reintentos automáticos, período de prueba y
  prorrateo), **webhooks/IPN**, usuarios y tarjetas de prueba, y credenciales por
  aplicación («Tus integraciones»). Requisitos declarados: cuenta de vendedor +
  aplicación con credenciales; el sistema de suscripciones «está disponible en
  siete países» (pendiente confirmar Uruguay en la lista oficial — el portal
  uruguayo lo documenta activamente) y verificación de datos personales exigida
  en AR/BR/CL/CO/MX (Uruguay no aparece en esa lista).
  Fuentes: `developers/es/docs/subscriptions/overview`, `developers/es/docs/checkout-pro/overview`.
- **DEANDA — DESCARTADO salvo sorpresa comercial.** `deanda.com.uy` muestra
  beneficios de Grupo ANDA (pago de sueldos, tarjeta prepaga, alimentación):
  no es una pasarela de cobros web para suscripciones.
- **Prex — SIN EVIDENCIA PÚBLICA.** El sitio no fue accesible desde este entorno
  y no consta una API pública para comercios terceros; requeriría contacto
  comercial directo para confirmar si existe producto de cobros.
- **Santander / Getnet — REQUIERE CONVENIO.** `getnet.com.uy` bloqueó el acceso
  automatizado; la adquirencia bancaria implica contrato comercial previo.
  Sin evidencia de API de autoservicio para un comercio chico.
- **Stripe — SIN CAMBIOS.** La página oficial de disponibilidad global no expuso
  la lista de países en el HTML capturado; se mantiene la conclusión previa
  (sin alta directa desde Uruguay; requiere entidad exterior) hasta confirmarla
  en la documentación/cuenta oficial.

**Conclusión verificada:** Mercado Pago es el único candidato con documentación
pública completa de suscripciones + webhooks + sandbox para operar desde Uruguay.
Implementación desplegada el 2026-12-14 (secretos cargados por el propietario; precios fijados por él: Plus $U 299/mes · Pro $U 690/mes): Edge Functions `mp-checkout` y
`mp-webhook` en `supabase/functions/` (ver `supabase/README.md`).
Estado al 2026-12-15: `mp-checkout` operativo contra Mercado Pago (preapproval 200, suscripción `incomplete` registrada). Pendiente para el 2026-12-19 aprox.: validación de tarjeta de MP ($15 reembolsables; requiere saldo disponible), confirmación de la suscripción y verificación end-to-end del webhook (activación automática del plan). Confirmar la URL del webhook en el panel de MP con los eventos Pagos + Planes y suscripciones.

## 3. Preguntas mínimas a cada proveedor (misma lista, respuesta por escrito)
1. ¿La integración es por API/Checkout con documentación y sandbox públicos?
2. ¿Soporta **suscripciones** (cobro recurrente mensual) o solo pagos únicos? ¿Con qué mecanismo?
3. ¿Notifica por **webhook firmado** el pago aprobado/rechazado/reembolsado/contracargo? ¿Eventos y reintentos?
4. ¿Puedo **consultar el estado real** de un pago por API (verificación de servidor a servidor)?
5. Moneda, comisión total, plazo de acreditación y mínimo de facturación.
6. Requisitos de alta (RUT, cuenta bancaria, rubro) y tiempos de activación comercial.
7. ¿Restricciones de rubro (contenido de entretenimiento/esoterismo) en términos del servicio?

## 4. Orden de trabajo propuesto
1. Responder la lista con documentación oficial de cada proveedor (fuentes primarias; nada de blogs).
2. Elegir proveedor principal + uno de respaldo; implementar el adaptador en Edge Functions
   siguiendo la arquitectura del punto 1, con el mismo contrato interno `create-checkout`/`webhook`.
3. Probar en sandbox con pagos de prueba reales del proveedor; recién ahí, tocar producción
   (con autorización expresa).

## 5. Lo ya preparado en el repo
- Migración: `payments(provider ∈ prex|mercado_pago|deanda|santander, provider_payment_id UNIQUE, status, …)` y `subscriptions` — escritura solo servidor (RLS sin políticas de escritura para el cliente).
- Catálogo `plans` con precios reales fijados por el propietario (Gratuita 0 · Plus $U 299/mes · Pro $U 690/mes); si un precio quedara `NULL`, la UI muestra «Próximamente» y `mp-checkout` responde 409 sin inventar montos.
