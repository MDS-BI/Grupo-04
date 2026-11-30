# Tasks: Campañas y condiciones comerciales del CRM

**Trazabilidad**: [sección «Trazabilidad» de este archivo](#trazabilidad) · criterios por historia en [campanas.md](campanas.md), [oportunidades.md](oportunidades.md) y [spec.md](spec.md).

**Feature**: `003-crm-campanas` | **Rama**: `main` | **Plan**: [plan.md](plan.md) | **Especificación**: [spec.md](spec.md) | **Modelo**: [data-model.md](data-model.md) | **Contratos**: [domain-api.md](contracts/domain-api.md) · [storage-v5.md](contracts/storage-v5.md) · [ui-integration.md](contracts/ui-integration.md) | **Validación**: [quickstart.md](quickstart.md)

**Input**: Documentos de diseño de `specs/003-crm-campanas/`.

**Prerequisites**: plan.md, spec.md, research.md, data-model.md y contracts/ completos. Constitución `.specify/memory/constitution.md` v1.0.0.

**Tests**: OBLIGATORIOS. La constitución (Principio II) y el plan exigen escribir primero `campaign-rules.test.js`, `opportunity-pricing.test.js`, `storage-v5.test.js`, `campaign-catalog.test.js`, `opportunity-lines.test.js`, `benefit-redemption.test.js`, `benefit-availability.test.js`, `commercial-consistency.test.js` y `campaign-migration.test.js`, y hacerlas fallar antes de implementar. No se agregan dependencias.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes).
- **[Story]**: historia de usuario del `spec.md` (`US17`…`US22`). Las fases Setup, Foundational y Polish no llevan etiqueta.
- Todas las descripciones incluyen la ruta de archivo exacta.

## Convenciones de ruta

Proyecto único Vite: código en `src/`, componentes en `src/components/`, pruebas en `tests/unit/`, `tests/integration/`, `tests/fixtures/` y `tests/performance/`.

## Propiedad de archivos (acuerdo del equipo)

| Responsable | Archivos que puede editar |
|---|---|
| Persona 1 | `src/campaign-rules.js`, `src/components/campaign-list.js`, `src/components/campaign-form.js`, `src/components/benefit-availability.js`, `src/components/benefit-redemption.js`, `tests/fixtures/commercial-fixtures.js`, `tests/unit/campaign-rules.test.js`, `tests/integration/campaign-catalog.test.js`, `tests/integration/benefit-redemption.test.js`, `tests/integration/benefit-availability.test.js` |
| Persona 2 | `src/opportunity-pricing.js`, `src/components/opportunity-lines.js`, `src/components/opportunity-offer.js`, `src/components/offer-breakdown.js`, `src/components/document-form.js`, `src/components/entity-detail.js`, `tests/unit/opportunity-pricing.test.js`, `tests/integration/opportunity-lines.test.js` |
| Persona 3 | `src/storage.js`, `src/storage-recovery.js`, `src/crm-rules.js` (integridad), `src/crm-trash.js`, `src/crm-metrics.js`, `src/module-config.js`, `src/app.js`, `index.html`, `src/styles.css`, `src/components/commercial-board.js`, `src/components/dashboard.js`, `src/components/stage-distribution.js`, `src/components/document-list.js`, `README.md`, `tests/fixtures/commercial-harness.js`, `tests/unit/campaign-migration.test.js`, `tests/unit/integrity.test.js`, `tests/unit/module-config.test.js`, `tests/integration/storage-v5.test.js`, `tests/integration/storage-recovery.test.js`, `tests/integration/migration-ui.test.js`, `tests/integration/opportunity-lifecycle.test.js`, `tests/integration/commercial-consistency.test.js`, `tests/integration/trash.test.js`, `tests/integration/create-edit-delete-client.test.js`, `tests/integration/accessibility.test.js`, `tests/performance/commercial-performance.test.js` |

**Regla**: las tareas que tocan archivos comunes (`app.js`, `index.html`, `module-config.js`, `styles.css`, `storage.js`, `storage-recovery.js`, `crm-*.js`, `README.md`) y las vistas de conciliación (`commercial-board.js`, `dashboard.js`, `stage-distribution.js`, `document-list.js`) son de Persona 3. Personas 1 y 2 entregan componentes y funciones puras; no editan archivos comunes.

**Coordinación por tarea (resuelve archivos compartidos)**:

| Tareas | Archivos compartidos | Quién ejecuta |
|---|---|---|
| T015 | `module-config.js` | Persona 3 sobre las constantes que define Persona 1 en T014 |
| T016, T026 | `storage.js` | Persona 3 sobre las reglas puras y los componentes de Persona 1 |
| T020–T022, T028–T030 | `index.html`, `app.js`, `styles.css` | Persona 3; Persona 1 entrega los componentes |
| T038–T041 | `index.html`, `app.js`, `storage.js` | Persona 3; el montaje en `document-form.js` lo revisa Persona 2 |
| T048–T051, T056–T057, T060 | `index.html`, `app.js`, `styles.css`, `document-form.js` | Persona 3; Persona 2 entrega el editor y el bloqueo en `document-form.js` |
| T058, T064 | `benefit-availability.js`, `campaign-list.js` | Persona 1 con los datos y estados que expone Persona 3 |
| T062, T063, T065, T066 | `document-list.js`, `dashboard.js`, `stage-distribution.js`, `crm-metrics.js`, `entity-detail.js`, `app.js`, `storage.js` | Persona 3; T063 se apoya en `offer-breakdown.js` de Persona 2 |

Ninguna tarea se cierra sin que la persona dueña del archivo haya revisado el cambio.

**Restricciones transversales**: CLP entero; fechas locales `YYYY-MM-DD` inclusivas; módulos puros sin `localStorage`, DOM, `Date.now()` ni `Math.random()`; sin inventario, impuestos, cobro, autenticación ni publicación externa; no redefinir tokens de `002`/`005`.

---

## Phase 1: Setup (infraestructura compartida)

**Purpose**: Confirmar la base verde y entregar datos sintéticos reutilizables antes de tocar producción.

- [X] T001 Ejecutar `npm ci`, `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build`; registrar commit base, fecha, comandos y resultados en la sección de calidad de `README.md`.
- [X] T002 [P] Crear `tests/fixtures/commercial-fixtures.js` con datos sintéticos de IDs estables: cliente `Prospecto`/`Activo`, campaña `FERIA`, beneficios «10 % equipos» (directo, partida, porcentaje 10, prioridad 1, cupo 5) y «Bono oportunidad» (código `FERIA-5000`, oportunidad, fijo 5000, prioridad 2, cupo 3), dinámica de un resultado y de rama «sin beneficio» con `limits.maxParticipationsPerClient = 1`, y partidas 2 × $50.000 + 1 × $20.000. Exportar fábricas que devuelvan copias nuevas.
- [X] T003 [P] Crear `tests/fixtures/commercial-harness.js` con utilidades de prueba: sembrar/leer `erp_base_module:crmSnapshot:v5`, crear un `lockAdapter` falso con cola de exclusión, inyectar `today` y `random`, y espiar `localStorage.setItem` sin modificar `tests/setup.js`.

---

## Phase 2: Foundational (prerrequisitos bloqueantes)

**Purpose**: Instantánea `v5`, lectura compatible, escritura atómica, bloqueo entre pestañas e integridad. Ninguna historia puede empezar sin esta fase.

**⚠️ CRITICAL**: no iniciar US17–US22 hasta completar T004–T011.

- [X] T004 [P] Escribir las pruebas unitarias del contrato de lectura `v5` en `tests/unit/campaign-migration.test.js`: instantánea con `schemaVersion`, `revision`, `committedAt` y 12 colecciones; colecciones ausentes normalizadas solo al leer; precedencia `v5` sobre `v4`; claves `v4` conservadas; `lastOperations` ausente normalizado a `{}` al leer y ventana de 200 entradas; errores `STORAGE_CORRUPT` y `SCHEMA_INCOMPATIBLE`. Deben fallar antes de T005.
- [X] T005 Implementar el contrato de lectura en `src/storage.js` y `src/storage-recovery.js`: `SCHEMA_VERSION = 5`, clave `erp_base_module:crmSnapshot:v5`, respaldo `crmBackup:v4`, `readCommercialSnapshot()` con `source: 'v5'|'v4'|'empty'`, y `loadSnapshot()` delegando en la instantánea vigente sin romper `loadEntities`, `loadDocuments`, `loadTickets`, `loadContacts`, `loadActivities` ni `loadTrash`.
- [X] T006 [P] Escribir las pruebas de integración del protocolo de escritura en `tests/integration/storage-v5.test.js`: `withCommercialLock` con adaptador inyectable, un solo `setItem` por operación, incremento único de `revision`, rechazo `STALE_REVISION`, `OPERATION_DUPLICATE`, `STORAGE_QUOTA` sin pérdida del estado previo y `LOCK_UNAVAILABLE` sin Web Locks. Deben fallar antes de T007.
- [X] T007 Implementar `withCommercialLock(callback, { lockAdapter })` en `src/storage-recovery.js` y `commitOperation(mutator, { expectedRevision, operationId, lock })` en `src/storage.js`: copia profunda, validación, ventana `lastOperations` `{ type, at, result, revision }` de 200 entradas podada al confirmar, una escritura de `crmSnapshot:v5`, actualización posterior de `schemaVersion` y errores tipados `{ ok: false, error: { code, message } }`.
- [X] T008 [P] Ampliar `tests/unit/integrity.test.js` con casos de campaña, beneficio, partida, descuento, participación y uso: referencias inexistentes, código duplicado, dos reservas activas para la misma aplicación, participación de otro cliente o beneficio, descuento de campaña sin `conditionsSnapshot`, clave vacía en `lastOperations`, `revision` mayor que la instantánea, 201 entradas y edición económica de oportunidad `Ganada`/`Perdida`.
- [X] T009 Extender `validateIntegrity` en `src/crm-rules.js` para validar las seis colecciones nuevas y sus referencias contra `campaigns`, `benefits`, `documents`, `lines`, `participations` y `usages`, devolviendo `{ valid, issues }` con los códigos del contrato; conservar intactas las validaciones existentes de `001`.
- [X] T010 [P] Ampliar `tests/integration/storage-recovery.test.js` para la instantánea única: marcador `pending` antes de reemplazar `v5`, restauración completa en una escritura, marcador corrupto que bloquea escrituras y marcador confirmado tras éxito.
- [X] T011 Adaptar `prepareSnapshot`, `commitSnapshot` y `restorePreviousSnapshot` de `src/storage-recovery.js` para serializar y restaurar las 12 colecciones de `v5` en una sola clave, conservando el protocolo y los mensajes de US-08.

**Checkpoint**: lectura/escritura `v5`, bloqueo e integridad listos. US17 puede comenzar.

---

## Phase 3: User Story 17 — Configurar y consultar una campaña (Priority: P1) 🎯 MVP

**Goal**: El jefe comercial crea campañas con beneficios, condiciones, compatibilidad y cupos, y las consulta o deshabilita sin perder historial.

**Independent Test**: quickstart §3 — crear `FERIA` con «10 % equipos» y «Bono oportunidad», autorizar compatibilidad bilateral, recargar, editar sin cambiar IDs, rechazar `feria ` duplicado y fecha invertida, y deshabilitar conservando el historial.

### Tests for User Story 17 ⚠️

- [X] T012 [P] [US17] Escribir en `tests/unit/campaign-rules.test.js`: normalización (`feria`, ` FERIA `, `Fe  ria` colisionan), vigencia inclusiva y estado `futura|vigente|finalizada|deshabilitada`, `validateCampaign` (código único, nombre 1–120, fechas reales y ordenadas, compatibilidad recíproca/sin auto-referencia), `validateBenefit` (mecanismo, código de canje único, alcance, porcentaje 1-100, fijo > 0, prioridad entera ≥ 0 aplicada de menor a mayor, cupos, límite de participaciones por cliente —obligatorio en `dinamica`, `null` en los demás—, elegibilidad) y `benefitAvailability` (reservado + consumido, excluye liberado, límite global y por cliente, `null` = sin límite). Deben fallar antes de T014.
- [X] T013 [P] [US17] Escribir `tests/integration/campaign-catalog.test.js`: crear campaña con dos beneficios, IDs estables, recarga, edición que conserva IDs, código duplicado normalizado con registro anterior intacto, fecha final anterior al inicio con valores conservados, desactivación con historial conservado, resumen de saldo y estados mostrados con texto y color.

### Implementation for User Story 17

- [X] T014 [US17] Implementar en `src/campaign-rules.js` las funciones puras `normalizeCampaignCode`, `campaignStatus`, `validateCampaign`, `validateBenefit`, `validateDynamic` y `benefitAvailability` con los códigos `RuleError` de `contracts/domain-api.md` §1 y §5; sin leer almacenamiento ni DOM y sin mutar entradas.
- [X] T015 [P] [US17] Añadir a `src/module-config.js` solo las constantes necesarias de mecanismo (`directo|codigo|dinamica`), alcance (`partida|oportunidad`), tipo (`porcentaje|fijo`) y estados de campaña, reutilizando `CRM_CATEGORIES` y las etiquetas existentes; cubrir las constantes nuevas en `tests/unit/module-config.test.js`.
- [X] T016 [US17] Implementar `saveCampaign(payload, options)` y `setCampaignEnabled(id, enabled, options)` en `src/storage.js` sobre `commitOperation`: validar con T014, normalizar códigos, exigir unicidad global incluidas deshabilitadas, sincronizar compatibilidades recíprocas, incrementar `version`, conservar beneficios e historial y no borrar campañas.
- [X] T017 [P] [US17] Crear `src/components/campaign-list.js` según `contracts/ui-integration.md` §2: renderizar `#campaign-list-items` con `[data-campaign-id]`, `data-campaign-status`, `.campaign-code`, `.campaign-name`, `.campaign-dates` (`dd-mm-aaaa`), `.campaign-benefits`, `.campaign-availability`, acciones `edit-campaign` y `toggle-campaign` con `aria-pressed`, y estado vacío `#campaign-empty` con «Crear campaña».
- [X] T018 [P] [US17] Crear `src/components/campaign-form.js` según §3: formulario `#campaign-form` con `data-mode`, campos de campaña, grupo de compatibilidad, editor `#benefit-editor` (mecanismo, código condicional, alcance, tipo, valor, prioridad, cupos, elegibilidad, categorías) y resultados de dinámica con `#benefit-add-outcome`, `#benefit-weight-total`, `[data-outcome-id]` y `[data-prize]`. Errores junto al campo, borrador conservado, foco al primer inválido y mensajes en `#campaign-message`.
- [X] T019 [P] [US17] Crear `src/components/benefit-availability.js`: renderizar `#benefit-availability` con `[data-benefit-id]` y `[data-usage-state]`, mostrando disponible, reservado y consumido por beneficio y por cliente; mostrar «Sin límite» como texto y no inventar un número.
- [X] T020 [US17] Añadir a `index.html` la vista `#view-campaigns` (`view view--standard`, `aria-labelledby="campaigns-heading"`), el título `#campaigns-heading`, el botón `#nav-campaigns` con `data-module="campaigns"` y los puntos de montaje `#campaign-list`, `#campaign-list-items`, `#campaign-empty`, `#campaign-form`, `#benefit-editor`, `#campaign-message` y `#benefit-availability`.
- [X] T021 [US17] Conectar la vista en `src/app.js`: `VIEW_IDS.campaigns = 'view-campaigns'`, `availableViews()` incluye `campaigns`, ruta hash `#/campaigns` (el shell también acepta `#campaigns`), `syncNavState`, render del catálogo, carga del formulario en modo crear/editar, guardado, cancelación y alternancia de habilitada; ninguna escritura ocurre al navegar.
- [X] T022 [P] [US17] Añadir a `src/styles.css` los estilos `campaign-*` y `benefit-*` reutilizando tokens, tarjetas, grillas y estados vacíos de `002`/`005`; sin estilos en línea, hexadecimales fuera de `:root`, ni redefinición de tokens globales.

**Checkpoint**: US17 demostrable de forma independiente (quickstart §3).

---

## Phase 4: User Story 18 — Obtener un beneficio una sola vez (Priority: P1)

**Goal**: El ejecutivo canjea un código o participa en una dinámica por cuenta de un cliente y recibe un resultado estable, sin alterar el monto de la oportunidad.

**Independent Test**: quickstart §4 — canjear `FERIA-5000` para un cliente elegible, recargar sin duplicar la obtención, rechazar código inexistente/vencido/no elegible/sin cupo y participar en una dinámica con resultado inyectado y rama «sin beneficio».

### Tests for User Story 18 ⚠️

- [X] T023 [P] [US18] Ampliar `tests/unit/campaign-rules.test.js` con `evaluarCondiciones`: campaña no vigente, cliente fuera de categoría, producto no elegible, límite global y por cliente, límite de participaciones, compatibilidad bilateral entre campañas distintas, misma campaña compatible, manual sin `allowsManualDiscount` y `discountBeingEdited` descontado del saldo; añadir `resolverDinamica` con `random = 0`, límites de cada intervalo, valor cercano a 1, fuera de rango y rama sin premio. Deben fallar antes de T025.
- [X] T024 [P] [US18] Escribir `tests/integration/benefit-redemption.test.js`: código válido registra obtención con cliente/beneficio/mecanismo/fecha; código inexistente, vencido, cliente no elegible y límite alcanzado muestran la causa sin alterar el monto; dinámica con `random` fijo persiste participación y resultado, incluida «sin beneficio»; recarga devuelve el mismo resultado sin volver a sortear; error de guardado conserva el borrador y no anuncia éxito.
- [X] T024a [US18] Ampliar `tests/integration/benefit-redemption.test.js` con CA-18-04: dos pestañas simulan una participación permitida con el mismo `benefitId` y `limits.maxParticipationsPerClient = 1`; con el `lockAdapter` de T003 se confirma como máximo una participación, la segunda recibe rechazo y conserva el formulario, y una interrupción antes de confirmar deja la instantánea anterior completa. Debe fallar antes de T026 y ejecutarse después de T024.

### Implementation for User Story 18

- [X] T025 [US18] Implementar en `src/campaign-rules.js` `evaluarCondiciones(input)` con índices efímeros por código, campaña y cliente; devolver `valid`, `errors`, `conflicts`, `candidates` y `availability` (forma `Evaluation` de `contracts/domain-api.md`) con los códigos `CAMPAIGN_NOT_ACTIVE`, `CLIENT_NOT_ELIGIBLE`, `PRODUCT_NOT_ELIGIBLE`, `BENEFIT_LIMIT_REACHED`, `PARTICIPATION_LIMIT_REACHED`, `BENEFIT_CONFLICT` y `MANUAL_NOT_COMPATIBLE`. Implementar `contarUso` y `resolverDinamica(benefit, random)` determinista; reutilizar `benefitAvailability` de T014 sin duplicarla.
- [X] T026 [US18] Implementar `redeemBenefitCode({ entityId, code, operationId }, options)` y `participateDynamic({ entityId, benefitId, operationId, random }, options)` en `src/storage.js` usando `commitOperation`: releer vigencia/elegibilidad/cupos dentro del bloqueo, crear participación y resultado en una sola escritura, contar la participación aunque sea «sin beneficio», y devolver el resultado confirmado sin volver a sortear ante `operationId` repetido.
- [X] T027 [US18] Crear `src/components/benefit-redemption.js` según `contracts/ui-integration.md` §4: `#redeem-form` con cliente, mecanismo `codigo|dinamica`, código o beneficio condicional, `#redeem-submit` deshabilitado mientras guarda, `#redeem-result` con `role="status"` que solo se llena tras confirmar, `data-result="no-prize"` para «Sin beneficio» y `#redeem-message` con `role="alert"`.
- [X] T028 [US18] Añadir a `index.html` el bloque «Obtener beneficio» dentro de `#view-campaigns` con `#redeem-form`, `#redeem-mechanism`, `#redeem-code`, `#redeem-benefit`, `#redeem-submit`, `#redeem-result` y `#redeem-message`.
- [X] T029 [US18] Conectar en `src/app.js` la carga de clientes y beneficios, el cambio de mecanismo, el canje/participación, el refresco de `#benefit-availability` y la conservación de cliente/código/selección ante rechazo; mostrar el resultado únicamente después de `{ ok: true }`.
- [X] T030 [P] [US18] Añadir a `src/styles.css` los estilos `redeem-*` y `benefit-availability` con estados que combinen texto y color y foco visible.

**Checkpoint**: US17 y US18 funcionan de forma independiente (quickstart §3–§4).

---

## Phase 5: User Story 19 — Preparar el monto por partidas (Priority: P1)

**Goal**: El ejecutivo desglosa una oportunidad en partidas, obtiene la base `Σ(cantidad × precio)` y migra oportunidades antiguas sin alterar su importe.

**Independent Test**: quickstart §5 pasos 1–2 y §11 — registrar 2 compresores × $50.000 + 1 servicio × $20.000 ($120.000), bajar la cantidad a 1 ($70.000), rechazar cantidad/precio/descripción inválidos, y migrar una oportunidad antigua a una única partida histórica sin duplicarla.

### Tests for User Story 19 ⚠️

- [X] T031 [P] [US19] Escribir en `tests/unit/opportunity-pricing.test.js`: `calcularOferta` sin descuentos devuelve `baseAmount = totalAmount = 120000`; cantidad entera > 0, precio entero ≥ 0, descripción no vacía, precio `0` válido; errores `LINE_*` con `valid = false` y `totalAmount = 0`; partidas de oportunidad cerrada no se recalculan. Deben fallar antes de T034.
- [X] T032 [P] [US19] Ampliar `tests/unit/campaign-migration.test.js` con la transformación `v4 → v5`: copia de las seis colecciones, seis colecciones nuevas vacías, una partida «Monto histórico de la oportunidad» por documento sin partidas con `quantity = 1` y `unitPrice = totalAmount` (incluido `0`), `baseAmount = totalAmount` sin descuentos, respaldo `crmBackup:v4`, idempotencia, cancelación y fallo por cuota.
- [X] T033 [P] [US19] Escribir `tests/integration/opportunity-lines.test.js`: agregar, editar y eliminar partidas; errores junto al campo conservando valores; base y total de solo lectura; oportunidad nueva sin partidas no se guarda; recarga conserva partidas; oportunidad `Ganada`/`Perdida` bloquea cambios económicos y conserva las demás ediciones.
- [X] T033a [P] [US19] Crear `tests/integration/migration-ui.test.js` para el aviso de migración de T041: muestra alcance y respaldo `crmBackup:v4`, cancelar no escribe ni incrementa `revision`, confirmar refleja `alreadyMigrated` en una segunda ejecución y un fallo de cuota o corrupción conserva los datos `v4` con mensaje explícito. Debe fallar antes de T041.

### Implementation for User Story 19

- [X] T034 [US19] Implementar en `src/opportunity-pricing.js` la validación de partidas y `calcularOferta(input)` para el caso sin descuentos: `baseAmount`, `totalAmount`, `lineDetails` con `lineId`, descripción, cantidad, precio, base, descuento `0`, final y `steps` vacío; devolver `errors` y `rejections`; sin DOM, almacenamiento, reloj ni aleatoriedad.
- [X] T035 [US19] Implementar `requestMigrationV5()`, `applyMigrationV5(options)` y `cancelMigrationV5()` en `src/storage.js` y el respaldo en `src/storage-recovery.js`: detectar `v5` antes de transformar, escribir `crmBackup:v4`, crear la partida histórica, validar la instantánea completa, escribir una sola vez y conservar `v4` para rollback.
- [X] T036 [US19] Implementar `saveOpportunityCommercial({ document, lines, operationId }, options)` en `src/storage.js` sobre `commitOperation`: validar con `validateDocument` y `calcularOferta`, derivar `baseAmount` y `totalAmount`, escribir documento y partidas juntos (sin usos todavía; T054 amplía la misma operación con la reserva), rechazar `CLOSED_OPPORTUNITY` y conservar el estado anterior ante error.
- [X] T037 [US19] Crear `src/components/opportunity-lines.js` según `contracts/ui-integration.md` §5: `#opportunity-lines`, `#line-list` con `[data-line-id]`, `#line-add`, campos descripción/producto/cantidad/precio, `.line-base` con `data-line-base`, `button[data-action="remove-line"]`, `#line-empty`, errores `#error-line-*`, y salidas `#offer-base-amount`, `#offer-discount-total`, `#offer-total-amount` de solo lectura.
- [X] T038 [US19] Añadir `#opportunity-commercial` dentro de `#document-form` en `index.html` y adaptar `src/components/document-form.js`: montar el editor solo con `isCrmProfile(getConfig())`, ocultar `#quantity`, `#subtotal`, `#discount` y `#taxAmount`, dejar `#totalAmount` de solo lectura y conservar el formulario genérico sin cambios.
- [X] T039 [US19] Conectar en `src/app.js` la carga de partidas al editar una oportunidad, la recolección del borrador, el cálculo de la vista previa, el guardado con `saveOpportunityCommercial` y la conservación del borrador ante error; refrescar ficha y listado solo tras confirmar.
- [X] T040 [P] [US19] Añadir a `src/styles.css` los estilos `line-*` y del editor de partidas con el patrón de tabla/tarjeta de `002`/`005`.
- [X] T041 [US19] Conectar el aviso de migración en `index.html` y `src/app.js`: mostrar alcance y respaldo, permitir cancelar sin escribir, confirmar con `applyMigrationV5`, reflejar `alreadyMigrated` y explicar cuota/corrupción conservando los datos `v4`.

**Checkpoint**: US19 demostrable de forma independiente (quickstart §5 y §11).

---

## Phase 6: User Story 20 — Aplicar y explicar descuentos (Priority: P1)

**Goal**: El ejecutivo combina beneficios de partida y generales, resuelve conflictos, aplica descuentos manuales justificados y ve el desglose exacto antes y después de guardar.

**Independent Test**: quickstart §5 pasos 3–6 — sobre $120.000 aplicar 10 % a compresores ($10.000) y $5.000 general, total $105.000; rechazar un fijo de $110.001; verificar dos 10 % sucesivos sobre $105 ($11 y $9, final $85); y comprobar que editar la campaña no altera el desglose guardado.

### Tests for User Story 20 ⚠️

- [X] T042 [P] [US20] Ampliar `tests/unit/opportunity-pricing.test.js`: orden partida→oportunidad, prioridad ascendente y desempate por ID; porcentaje `roundHalfUp` sobre el saldo en cada paso; fijo una vez por partida u oportunidad; rechazos `DISCOUNT_EXCEEDS_BALANCE`, `DISCOUNT_ZERO_BALANCE` y `DISCOUNT_INVALID_VALUE`; 100 % deja saldo `0`; `totalAmount` entero ≥ 0; reconstrucción desde `conditionsSnapshot`; dos 10 % sobre $105 dan 11 y 9. Deben fallar antes de T044.
- [X] T043 [P] [US20] Ampliar `tests/integration/opportunity-lines.test.js`: beneficios elegibles por producto, partida sin referencia solo con selección explícita, conflicto entre campañas sin acuerdo y manual sin `allowsManualDiscount`, `discountBeingEdited`, descuento manual con motivo obligatorio, retiro de beneficio, desglose por paso con origen/mecanismo/alcance/tipo/valor/monto/saldo, y bloqueo de edición económica en oportunidades cerradas.

### Implementation for User Story 20

- [X] T044 [US20] Completar `calcularOferta` en `src/opportunity-pricing.js`: aplicar descuentos de partida y luego generales, ordenar por `priority` y desempate estable, redondear con medio peso hacia arriba en cada paso, devolver `discountDetails` y `steps` por partida, poblar `rejections` sin alterar el total y validar importes enteros seguros.
- [X] T045 [US20] Ampliar `saveOpportunityCommercial` en `src/storage.js` para persistir `discounts`: congelar `campaignVersion`, `benefitVersion`, mecanismo, elegibilidad, compatibilidad, límites y `conditionsSnapshot`; exigir `manualReason` en descuentos manuales y validar que el total recalculado coincida con el borrador antes de escribir.
- [X] T046 [US20] Crear `src/components/offer-breakdown.js` con `renderOfferBreakdown(container, offer)` según §7: lista semántica `.offer-step[data-source][data-scope][data-type]`, texto por paso (origen, mecanismo, alcance, tipo, valor, monto, saldo), totales CLP, «Sin descuentos aplicados», lectura de `conditionsSnapshot` y «Referencia histórica» para registros depurados.
- [X] T047 [US20] Crear `src/components/opportunity-offer.js` según §6: `#opportunity-offer`, `#offer-benefit-list` con `[data-benefit-id]`, `data-scope`, `data-available`, `[data-eligible="false"]` con motivo, selección de partida destino, `#manual-discount-form`, `#offer-conflicts` con `role="alert"`, `#offer-apply`, `button[data-action="remove-benefit"]`, `#offer-empty` y vista previa en `#offer-preview` sin escribir.
- [X] T048 [US20] Añadir a `index.html` los puntos de montaje `#opportunity-offer`, `#offer-benefit-list`, `#offer-conflicts`, `#manual-discount-form`, `#offer-preview` y `#offer-breakdown` dentro de `#opportunity-commercial`; dejar `#opportunity-offer-breakdown` preparado en `#opportunity-detail-body`.
- [X] T049 [US20] Conectar en `src/app.js` la selección de beneficios, el refresco de la vista previa con `calcularOferta`, la resolución explícita de conflictos, el descuento manual, el retiro de beneficios y el guardado del borrador; un conflicto no sustituye nada sin confirmación y un rechazo conserva la selección.
- [X] T050 [P] [US20] Añadir a `src/styles.css` los estilos `offer-*` para panel, conflictos, desglose y campos manuales, sin redefinir tokens globales.
- [X] T051 [US20] Reforzar en `src/components/document-form.js` y `src/app.js` el bloqueo económico de `Ganada`/`Perdida`: impedir cambios de partidas, precios, descuentos, `baseAmount` y `totalAmount`, conservar las demás ediciones de [FR-023](../001-crm-module/spec.md) y mostrar la razón sin recalcular importes.

**Checkpoint**: US19 y US20 cubren quickstart §5 completo.

---

## Phase 7: User Story 21 — Reservar y consumir el beneficio (Priority: P1)

**Goal**: El guardado reserva cupos, el retiro o borrado de una oportunidad abierta los libera y el cierre los consume una sola vez, con coordinación entre pestañas y cascada de cliente.

**Independent Test**: quickstart §6–§7 y §10 — con un único cupo, intentar reservarlo en dos oportunidades (solo una confirma); retirarlo y reutilizarlo; cerrar como Perdida y comprobar que el cupo sigue consumido tras borrar; simular dos pestañas con revisión obsoleta; eliminar un cliente y verificar liberación/anonimización.

### Tests for User Story 21 ⚠️

- [X] T052 [P] [US21] Ampliar `tests/integration/storage-v5.test.js`: reserva del último cupo con dos escritores y adaptador de bloqueo, como máximo una confirmación; doble clic y reintento con el mismo `operationId` sin duplicar uso; retiro que pasa a `liberado` conservando la participación; cierre que consume todas las reservas en una escritura; cierre rechazado que las conserva; borrado de oportunidad abierta que libera y de cerrada que no repone; corte antes/después de confirmar.
- [X] T053 [P] [US21] Ampliar `tests/integration/opportunity-lifecycle.test.js`: cierre desde el formulario y desde el tablero como `Ganada`/`Perdida`, motivo de pérdida obligatorio, transiciones inválidas rechazadas y conservación de reservas ante rechazo.
- [X] T053a [P] [US21] Escribir `tests/integration/benefit-availability.test.js`: renderiza `#benefit-availability` con `[data-usage-state="reservado|consumido|liberado"]`, estado con texto y color, «Sin límite» como texto sin inventar número, y «Referencia histórica» sin nombre, correo ni teléfono cuando `entityDeleted = true`; navegar y recargar no altera saldos. Debe fallar antes de T058.

### Implementation for User Story 21

- [X] T054 [US21] Ampliar `saveOpportunityCommercial` en `src/storage.js` para reservar cupos en la misma escritura (validando `selection` contra `calcularOferta` dentro del bloqueo) y añadir `releaseBenefit({ usageId, operationId }, options)`, `closeOpportunity({ documentId, to, lossReason, operationId }, options)` y `deleteOpportunityCommercial(id, options)` sobre `commitOperation`: crear usos `reservado` junto con documento/partidas/descuentos y aplicar solo las transiciones `reservado → consumido|liberado` de `data-model.md`.
- [X] T055 [US21] Extender la cascada en `src/storage.js` y `src/crm-trash.js`: al eliminar un cliente liberar usos `reservado`, conservar `consumido` con `entityDeleted = true`, conservar las participaciones anonimizadas con `entityId` y sin datos de contacto, y al restaurar o purgar no duplicar consumos ni reactivar reservas liberadas.
- [X] T056 [US21] Conectar en `src/app.js` y `src/components/document-form.js` el guardado atómico: enviar `operationId` y `expectedRevision`, invocar `saveOpportunityCommercial`, retirar usos de beneficios eliminados, mostrar «Oportunidad guardada con sus partidas y beneficios.» solo tras confirmar y conservar el borrador ante `STALE_REVISION`, `LOCK_UNAVAILABLE`, cuota o corrupción.
- [X] T057 [US21] Conectar el cierre en `src/app.js` y `src/components/commercial-board.js`: usar `closeOpportunity`, conservar `lossReason` y las transiciones de `crm-rules.js`, consumir todas las reservas en la misma operación y no recalcular importes al mover una cerrada.
- [X] T058 [US21] Ampliar `src/components/benefit-availability.js` para reflejar `reservado`, `consumido` y `liberado` con `data-usage-state`, y mostrar «Referencia histórica» cuando `entityDeleted = true` sin nombre, correo ni teléfono.
- [X] T059 [US21] Ampliar `tests/integration/trash.test.js` y `tests/integration/create-edit-delete-client.test.js` con la cascada completa: cliente con tickets, oportunidades, reserva abierta y consumo confirmado; restauración sin duplicar consumos; purga que conserva el historial anonimizado.
- [X] T060 [US21] Implementar en `src/app.js` y `src/components/document-form.js` el ciclo de `operationId`: generarlo al abrir el formulario, reutilizarlo en reintentos, deshabilitar los botones mientras guarda y evitar un segundo envío por doble clic.

**Checkpoint**: US21 demostrable según quickstart §6–§7 y §10.

---

## Phase 8: User Story 22 — Verificar la cartera y las condiciones ofrecidas (Priority: P1)

**Goal**: El jefe comercial ve el mismo `totalAmount` en ficha, listado, tablero y panel, consulta saldos y usos sin consumir, y confirma que posventa no altera beneficios.

**Independent Test**: quickstart §8–§9 — con $90.000 (Negociación), $180.000 (Propuesta) y $50.000 (Ganada): panel $270.000 abiertos, 2 abiertas, 100 % de cierre si es la única cerrada; mismos totales en las cuatro vistas; desactivar campaña no altera importes y rechaza nuevas aplicaciones; ticket creado/resuelto sin consumo.

### Tests for User Story 22 ⚠️

- [X] T061 [P] [US22] Crear `tests/integration/commercial-consistency.test.js`: sembrar los tres registros de CA-22-03 y comparar ficha, listado, tablero y panel; panel $270.000, 2 abiertas y 100 % de cierre; desactivar campaña y recargar conserva importes y rechaza nueva aplicación; crear y resolver un ticket sin venta ganada no consume beneficios ni cambia tipo de cliente, etapas o montos; navegar y recargar no escribe ni consume.
- [X] T061a [US22] Ampliar `tests/integration/commercial-consistency.test.js` con CA-22-01: el detalle de usos por campaña y beneficio muestra mecanismo, cliente, oportunidad/partida, estado y fecha; un registro depurado muestra «Referencia histórica» sin datos de contacto; navegar y recargar no consume ni reasigna. Debe fallar antes de T064 y ejecutarse después de T061.

### Implementation for User Story 22

- [X] T062 [US22] Verificar y ajustar `src/components/document-list.js`, `src/components/commercial-board.js`, `src/components/dashboard.js`, `src/components/stage-distribution.js` y `src/crm-metrics.js` para que lean el `Document.totalAmount` confirmado sin recalcular descuentos, conservando conteos, tasa de cierre y agrupación por etapa de `001`.
- [X] T063 [US22] Reutilizar `renderOfferBreakdown` en `src/components/entity-detail.js` dentro de `#opportunity-detail-body`/`#opportunity-offer-breakdown`: mostrar base, descuentos y total desde datos guardados, sin recálculo ni lectura del catálogo vigente.
- [X] T064 [US22] Ampliar `src/components/benefit-availability.js` y `src/components/campaign-list.js` para consultar por campaña o beneficio el detalle de usos con mecanismo, cliente, oportunidad/partida, estado y fecha; mostrar «Referencia histórica» en registros depurados y no modificar saldos al navegar o recargar.
- [X] T065 [US22] Añadir a `tests/integration/storage-v5.test.js` una prueba que espía `localStorage.setItem` y confirma que abrir vistas, buscar, filtrar, ordenar, previsualizar y recargar no escriben, no incrementan `revision` y no alteran usos ni participaciones; corregir `src/app.js` si alguna ruta de solo lectura escribe.
- [X] T066 [US22] Verificar en `src/storage.js` y `src/app.js` que `addTicket`, `updateTicket`, `resolveTicket` y el flujo de posventa no tocan `usages`, `participations`, `campaigns` ni `totalAmount`; cubrir la regresión en `tests/integration/commercial-consistency.test.js`.

**Checkpoint**: las seis historias son demostrables de forma independiente y conciliada.

---

## Phase 9: Polish y asuntos transversales

**Purpose**: Accesibilidad, rendimiento, documentación y evidencia de entrega.

- [X] T067 [P] Ampliar `tests/integration/accessibility.test.js` para `#view-campaigns`, formularios de campaña/beneficio, canje, editor de partidas y desglose: `<label for>`, `fieldset`/`legend`, `aria-describedby`, `aria-invalid`, `role="status"`/`role="alert"`, foco al primer inválido y navegación por teclado.
- [X] T068 [P] Crear `tests/performance/commercial-performance.test.js` con 300 beneficios y 100 partidas: `evaluarCondiciones` y `calcularOferta` deben completarse en < 16 ms por ejecución en el equipo de demo, sin trabajo O(n²); mantener intacto `tests/performance/search-performance.test.js`.
- [X] T069 Revisar `src/campaign-rules.js` y `src/opportunity-pricing.js`: confirmar ausencia de `localStorage`, `document`, `window`, `Date.now()` y `Math.random()`, no mutación de entradas, orden determinista, importes `Number.isSafeInteger` y ausencia de fórmulas duplicadas en componentes.
- [X] T070 Ejecutar `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build`; corregir regresiones actualizando —nunca eliminando— las pruebas acopladas al formulario de oportunidad o al almacenamiento.
- [X] T071 Actualizar `README.md` con esquema `v5`, clave autoritativa, respaldo `crmBackup:v4`, rollback explícito a `v4`, pasos de demo, comandos de calidad, fecha, commit y resultados obtenidos.
- [X] T072 Ejecutar los escenarios A–J de `quickstart.md` en Chrome y Firefox actuales y completar la tabla de evidencia de su §14 con fecha, navegador, commit, resultado y notas.
  - **Evidencia**: los escenarios A–J se cubrieron a nivel DOM y de almacenamiento con Vitest/jsdom. El entorno del agente no dispone de navegador interactivo; la ejecución manual en Chrome/Firefox se declara como desviación en `quickstart.md` §14 y en el `README.md`.
- [X] T073 Actualizar `specs/001-crm-module/contracts/entity-storage.md`, el MER y el estado real de las historias en `specs/001-crm-module/spec.md` para reflejar `v5`, las seis colecciones nuevas y las operaciones comerciales; registrar cualquier desviación en `specs/003-crm-campanas/plan.md`.
- [X] T074 [P] Verificar la no regresión entre iteraciones: el formulario genérico (perfil no CRM) conserva su comportamiento, `002`/`005` mantienen la supremacía visual, `004` crea y resuelve tickets sin consumo y las pruebas de `001` siguen verdes.
- [X] T075 Revisar en `specs/003-crm-campanas/tasks.md` las doce comprobaciones de entrega de la tabla siguiente, marcar cada tarea completada tras registrar evidencia y confirmar que todas las historias y criterios CA-17-01 a CA-22-04 y CA-19-05 tienen al menos una prueba automatizada o un escenario manual registrado.
- [X] T076 [US19] Implementar el modo piloto de migración automática (CA-19-05): `commercialMigration` en `src/module-config.js` (`'prompt'` por defecto, `'auto'` en `src/main.js`), migración silenciosa al arrancar con `applyMigrationV5`, fallback al aviso actual ante cuota o corrupción, y pruebas en `tests/integration/migration-auto.test.js` y `tests/unit/module-config.test.js`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: inicia de inmediato; T002–T003 en paralelo.
- **Foundational (Phase 2)**: depende de Setup; **bloquea** US17–US22.
- **US17 (Phase 3)**: depende de Foundational; entrega el catálogo y el módulo de reglas base. Es el MVP.
- **US18 (Phase 4)**: depende de Foundational y del catálogo de US17 (T014, T016) para canjear beneficios reales.
- **US19 (Phase 5)**: depende solo de Foundational; puede avanzar en paralelo con US17/US18 usando los fixtures de T002.
- **US20 (Phase 6)**: depende de US19 (cálculo base) y de `evaluarCondiciones` de US18.
- **US21 (Phase 7)**: depende de US18, US19 y US20 (selección, cálculo y persistencia del borrador).
- **US22 (Phase 8)**: depende de US19, US20 y US21 (importes y usos confirmados).
- **Polish (Phase 9)**: depende de todas las historias deseadas.

### User Story Dependencies

- **US17**: sin dependencia de otras historias después de Foundational.
- **US18**: requiere el catálogo de US17; sus pruebas usan fixtures si US17 no está integrado.
- **US19**: independiente de US17/US18; requiere Foundational y fixtures.
- **US20**: requiere US19 y el evaluador de US18; sin US21 no persiste reservas, pero puede demostrar cálculo y desglose.
- **US21**: requiere US18–US20; sin US22 funciona y se prueba con almacenamiento real.
- **US22**: requiere US19–US21; es la última historia de demostración.

### Within Each User Story

1. Las pruebas se escriben y fallan antes de implementar.
2. Reglas/cálculo puros antes de componentes.
3. Componentes antes del cableado en `app.js`.
4. Persistencia y operaciones antes de la integración de UI.
5. La historia se valida en su checkpoint antes de avanzar.

### Parallel Opportunities

- T002–T003 (fixtures y harness).
- T004, T006, T008 y T010 (pruebas de almacenamiento/integridad en archivos distintos).
- US17: T012, T013, T015, T017, T018, T019 y T022.
- US18: T023, T024 y T030; T024a después de T024.
- US19: T031, T032, T033, T033a y T040.
- US20: T042, T043 y T050.
- US21: T052, T053 y T053a.
- US22: T061 y después T061a.
- Polish: T067, T068 y T074.
- Persona 1 y Persona 2 pueden trabajar en paralelo tras Foundational: Persona 1 en `campaign-rules.js` y componentes de campaña; Persona 2 en `opportunity-pricing.js` y componentes de oportunidad. Persona 3 prepara Foundational, migración y operaciones, y es la única que edita archivos comunes.

---

## Parallel Example: User Story 17

```text
T012  Pruebas unitarias de reglas de campaña y beneficios
T013  Prueba de integración del catálogo
T015  Constantes de catálogo en module-config.js
T017  Componente campaign-list.js
T018  Componente campaign-form.js
T019  Componente benefit-availability.js
T022  Estilos campaign-*/benefit-*
```

## Parallel Example: User Story 18

```text
T023  Pruebas de evaluarCondiciones y resolverDinamica
T024  Prueba de integración de canje y dinámica
T024a Prueba de participación concurrente (CA-18-04), después de T024
T030  Estilos redeem-*
```

## Parallel Example: User Story 19

```text
T031  Pruebas del cálculo base
T032  Pruebas de migración v4 → v5
T033  Prueba de integración del editor de partidas
T033a Prueba de la interfaz de migración
T040  Estilos line-*
```

## Parallel Example: User Story 20

```text
T042  Pruebas de descuentos, orden y redondeo
T043  Pruebas de selección, conflictos y desglose
T050  Estilos offer-*
```

## Parallel Example: User Story 21

```text
T052  Pruebas de reserva, liberación, consumo y concurrencia
T053  Pruebas de cierre desde formulario y tablero
T053a Pruebas de estados de disponibilidad e «Referencia histórica»
```

## Parallel Example: User Story 22

```text
T061  Prueba de conciliación de las cuatro vistas y posventa
T061a Prueba del detalle de usos y «Referencia histórica», después de T061
```

---

## Implementation Strategy

### MVP First (User Story 17)

1. Completar Phase 1 (Setup).
2. Completar Phase 2 (Foundational) — bloquea todo.
3. Completar Phase 3 (US17) con T012–T022.
4. **STOP AND VALIDATE**: ejecutar quickstart §3 y `tests/integration/campaign-catalog.test.js`.
5. Demostrar catálogo, beneficios, compatibilidad, cupos y desactivación.

### Incremental Delivery

1. Setup + Foundational → instantánea `v5`, bloqueo e integridad listos.
2. US17 → catálogo de campañas (MVP).
3. US18 → obtención por código y dinámica.
4. US19 → partidas y migración.
5. US20 → descuentos, conflictos y desglose.
6. US21 → reserva, liberación, consumo y cascada.
7. US22 → conciliación de vistas y posventa.
8. Polish → accesibilidad, rendimiento, documentación y evidencia.

Cada incremento conserva la suite anterior en verde y agrega valor sin romper las historias previas.

### Parallel Team Strategy

1. El equipo completa Setup + Foundational (Persona 3 lidera almacenamiento).
2. Tras Foundational:
   - Persona 1: US17 y US18 (reglas y pantallas de campañas).
   - Persona 2: US19 y US20 (cálculo, partidas y descuentos).
   - Persona 3: migración, operaciones, cableado común y luego US21–US22.
3. Las historias se integran con los fixtures de T002 y el harness de T003.
4. Persona 3 cierra con T070–T075 y la evidencia de `quickstart.md`.

---

## Doce comprobaciones de entrega

| # | Comprobación | Historias | Tareas | Responsable de la evidencia |
|---|---|---|---|---|
| 1 | Crear campaña con varios beneficios | US17 | T012–T022 | Persona 1 |
| 2 | Elegibilidad, mecanismos y compatibilidad | US17, US18, US20 | T014, T025, T044 | Persona 1 con fixtures para Persona 2 |
| 3 | Oportunidad con varias partidas | US19 | T031–T039 | Persona 2 |
| 4 | Descuento por partida y general | US20 | T042–T049 | Persona 2 |
| 5 | Rechazo de códigos, combinaciones y valores | US17, US18, US20 | T012, T023, T042, T043 | Personas 1 y 2 |
| 6 | Resultado promocional estable tras recarga | US18, US21 | T024, T024a, T026, T052 | Persona 3 con el sorteo de Persona 1 |
| 7 | Reservar, liberar y consumir una sola vez | US21 | T052–T058 | Persona 3 |
| 8 | Conciliar las cuatro vistas | US22 | T061–T066 | Persona 3 con el cálculo de Persona 2 |
| 9 | Conservar condiciones al editar campañas | US17, US20, US22 | T016, T045, T063 | Persona 3 |
| 10 | Migrar oportunidades sin alterar el importe | US19, US21 | T032, T035, T041 | Persona 3 |
| 11 | Recuperar sin guardar parcialmente | US18, US21 | T006, T010, T052 | Persona 3 |
| 12 | Mantener la independencia de posventa | US22 | T061, T066, T074 | Persona 3 |

## Correspondencia con el plan de integración T17–T28

| Tarea histórica | Tareas nuevas |
|---|---|
| T17 | T012–T014 |
| T18 | T017–T019, T027 |
| T19 | T012–T013, T023–T024 |
| T20 | T031, T034, T042, T044 |
| T21 | T037–T040, T046–T050 |
| T22 | T046, T063 |
| T23 | T035, T041 |
| T24 | T026, T054, T056 |
| T25 | T020–T021, T038–T039, T048–T049, T057 |
| T26 | T055, T059 |
| T27 | T061–T066 |
| T28 | T070–T075 |

---

## Notes

- `[P]` indica archivos distintos sin dependencias pendientes; no implica que puedan ignorar el orden de pruebas.
- Las tareas de prueba deben ejecutarse y fallar antes de la implementación correspondiente.
- No se agregan dependencias de ejecución ni de desarrollo.
- No se borran ni reescriben las claves `v4`; la app lee `v5` cuando existe y ofrece migrar cuando solo hay `v4`.
- No se anuncia éxito, premio ni saldo nuevo antes de que `commitOperation` confirme.
- Los selectores de `contracts/ui-integration.md` son contrato: si cambian, se actualizan interfaz, pruebas y documento en la misma tarea.
- Confirmar cada checkpoint con `npm test -- --run` antes de avanzar a la siguiente historia.

## Evidencia de entrega (2026-11-29)

| # | Comprobación | Evidencia |
|---|---|---|
| 1 | Crear campaña con varios beneficios | `tests/integration/campaign-catalog.test.js` |
| 2 | Elegibilidad, mecanismos y compatibilidad | `tests/unit/campaign-rules.test.js` |
| 3 | Oportunidad con varias partidas | `tests/integration/opportunity-lines.test.js`, `tests/unit/opportunity-pricing.test.js` |
| 4 | Descuento por partida y general | `tests/unit/opportunity-pricing.test.js` |
| 5 | Rechazo de códigos, combinaciones y valores | `campaign-rules`, `benefit-redemption`, `opportunity-pricing` |
| 6 | Resultado promocional estable tras recarga | `benefit-redemption.test.js`, `storage-v5.test.js` |
| 7 | Reservar, liberar y consumir una sola vez | `storage-v5.test.js` |
| 8 | Conciliar las cuatro vistas | `commercial-consistency.test.js` |
| 9 | Conservar condiciones al editar campañas | `campaign-catalog.test.js`, `opportunity-lines.test.js` |
| 10 | Migrar oportunidades sin alterar el importe | `campaign-migration.test.js`, `migration-ui.test.js` |
| 11 | Recuperar sin guardar parcialmente | `storage-v5.test.js`, `storage-recovery.test.js` |
| 12 | Mantener la independencia de posventa | `commercial-consistency.test.js` |

La validación manual en navegadores reales (Chrome/Firefox) sigue pendiente y se declara como desviación; no se reportan capturas, tiempos ni mediciones renderizadas.

## Trazabilidad

Las historias de esta extensión son US-17 a US-22. Sus criterios `CA-17-01…CA-22-04` viven en [`campanas.md`](campanas.md), [`oportunidades.md`](oportunidades.md) y en [`spec.md`](spec.md) (US-21 y US-22). Los requisitos de origen `FR-12-*` y `FR-13-*` se mapean **por grupo, no por historia**, en la sección «Trazabilidad con la propuesta» de `spec.md`; por eso la tabla no inventa un rango por historia.

| Historia | Criterios | Fase (tareas) | Pruebas |
|---|---|---|---|
| US-17 Configurar y consultar una campaña | CA-17-01…CA-17-05 | Fase 3 (T012–T022) | `campaign-catalog.test.js`, `campaign-rules.test.js`, `module-config.test.js` |
| US-18 Obtener un beneficio una sola vez | CA-18-01…CA-18-04 | Fase 4 (T023–T030) | `benefit-redemption.test.js`, `campaign-rules.test.js` |
| US-19 Preparar el monto por partidas | CA-19-01…CA-19-05 | Fase 5 (T031–T041) | `campaign-migration.test.js`, `migration-ui.test.js`, `opportunity-lines.test.js`, `opportunity-pricing.test.js` |
| US-20 Aplicar y explicar descuentos | CA-20-01…CA-20-06 | Fase 6 (T042–T051) | `opportunity-lines.test.js`, `opportunity-pricing.test.js` |
| US-21 Reservar y consumir el beneficio | CA-21-01…CA-21-05 | Fase 7 (T052–T060) | `benefit-availability.test.js`, `create-edit-delete-client.test.js`, `opportunity-lifecycle.test.js`, `storage-v5.test.js`, `trash.test.js` |
| US-22 Verificar la cartera y las condiciones | CA-22-01…CA-22-04 | Fase 8 (T061–T066) | `commercial-consistency.test.js`, `storage-v5.test.js` |

**Lectura**

- La Fase 2 (fundacional) prueba reglas, persistencia v5, migración y recuperación antes de cualquier historia; la Fase 9 agrupa accesibilidad, rendimiento y migración automática.
- La evidencia de las doce comprobaciones de entrega y la correspondencia con el plan T17–T28 están al final de este archivo, con su archivo de prueba.
- El vínculo por historia es la etiqueta `[US17]`…`[US22]` de la tarea; el vínculo por criterio es el `CA-…` citado en la misma tarea. El mapa criterio → prueba se reconstruye desde las tareas: todo criterio citado tiene su archivo de prueba en la misma fase.
