# Plan de implementación: campañas y condiciones comerciales del CRM

**Feature**: `003-crm-campanas` | **Rama**: `main` (sin ramas secundarias) | **Fecha**: 2026-11-29 | **Especificación**: [spec.md](spec.md) | **Historias**: [campanas.md](campanas.md) · [oportunidades.md](oportunidades.md) | **Investigación**: [research.md](research.md) | **Modelo**: [data-model.md](data-model.md) | **Contratos**: [contracts/domain-api.md](contracts/domain-api.md) · [contracts/storage-v5.md](contracts/storage-v5.md) · [contracts/ui-integration.md](contracts/ui-integration.md) | **Validación**: [quickstart.md](quickstart.md) | **Base**: [../001-crm-module/spec.md](../001-crm-module/spec.md) · [../002-crm-ui-refresh/spec.md](../002-crm-ui-refresh/spec.md)

## Resumen

El CRM ya cubre clientes, oportunidades, contactos, actividades, tickets y papelera con esquema `v4`. Esta extensión agrega **US-17 a US-22**: catálogo de campañas y beneficios, obtención por código o dinámica, oportunidades con partidas, descuentos de línea y generales, y un estado promocional (disponible, reservado, consumido) que se pueda conciliar entre ficha, listado, tablero y panel.

El cambio es una **extensión aditiva**, no un rediseño:

1. **Reglas puras nuevas** en `src/campaign-rules.js` (vigencia, normalización, elegibilidad, compatibilidad, cupos, probabilidades).
2. **Cálculo puro nuevo** en `src/opportunity-pricing.js` (`baseAmount`, `totalAmount`, desglose paso a paso, redondeo CLP).
3. **Persistencia `v5`** con una instantánea única y versionada, bloqueo entre pestañas y una sola confirmación por operación.
4. **Pantalla «Campañas»** y **editor de partidas/descuentos** dentro del formulario de Oportunidades existente.
5. **Lectura conciliada** del mismo `totalAmount` en ficha, listado, tablero y panel.

Las reglas de negocio se implementan una sola vez. La vista previa y la confirmación invocan las mismas funciones puras; la confirmación relee los datos vigentes, valida la transición con `src/crm-rules.js` y solo entonces escribe.

### Relación con las iteraciones anteriores

| Iteración | Qué aporta | Cómo la usa `003` |
|---|---|---|
| `001-crm-module` | Entidades, oportunidades, ciclo de vida, tickets, contactos, actividades, papelera, recuperación | Se conservan `Entity`, `Document`, `Ticket`, `crmRules` y sus pruebas. Se extienden `Document` con partidas y descuentos sin reescribir sus campos. |
| `002-crm-ui-refresh` | Sistema visual, navegación, formularios laterales, estados vacíos, accesibilidad | La vista de campañas y el editor reutilizan tokens, tarjetas, formularios, avisos y navegación por teclado. |
| `004-ticket-postventa` | Ticket completo, SLA, historial | No se modifica. Un ticket sin venta ganada no consume beneficios (CA-22-04). |
| `005-crm-ui-polish` | Ajustes de presentación del shell y del panel | No hay colisión funcional: `003` monta componentes nuevos y `005` ajusta estilos existentes. Si `005` se implementa antes, se conservan sus decisiones visuales. |

## Contexto técnico

| Aspecto | Decisión |
|---|---|
| Lenguaje / versión | JavaScript ES2022, HTML5 y CSS3; proyecto Vite 8 (`vite@^8.2.1`) |
| Dependencias | Ninguna nueva de ejecución ni de desarrollo; se usan `Intl`, `crypto.randomUUID` y Web Locks del navegador cuando exista |
| Almacenamiento | `localStorage`; esquema `v5` con instantánea única `erp_base_module:crmSnapshot:v5`; claves `v4` conservadas como respaldo de lectura y rollback |
| Pruebas | Vitest 4 + jsdom 30; unitarias para reglas y cálculo, integración para almacenamiento y DOM, `tests/performance` intacto |
| Plataforma | Navegadores modernos de escritorio y móvil; Chrome y Firefox actuales; escritorio ≥ 1024 px, tablet 640–1023 px, móvil < 640 px |
| Tipo de proyecto | Aplicación web de una sola página, sin backend, sin router y sin autenticación |
| Objetivo de rendimiento | Evaluar 300 beneficios sobre 100 partidas en < 16 ms; conservar búsqueda < 500 ms con 500 clientes y 1000 oportunidades y render < 500 ms; sin trabajo O(n²) nuevo |
| Restricciones | CLP entero y exacto; fechas locales `YYYY-MM-DD` inclusivas; WCAG 2.1 AA; renderizado como texto; sin inventario, impuestos, cobro ni publicación externa |
| Escala | 500 clientes, 1000 oportunidades, 100 campañas, 300 beneficios, 5000 usos; dos pestañas del mismo origen como escenario de concurrencia |
| Coordinación entre pestañas | `navigator.locks.request('erp_base_module:crm')` sobre la lectura-validez-escritura; `revision` monotónica en la instantánea; sin Web Locks la demo entra en modo lectura para mutaciones comerciales |
| Compatibilidad | `Document.totalAmount` sigue siendo el importe canónico; los campos base `quantity`, `subtotal`, `discount` y `taxAmount` no se reutilizan |

## Verificación de la constitución

Constitución vigente: `.specify/memory/constitution.md` **v1.0.0**.

| Principio / estándar | Estado | Evidencia o acción comprometida |
|---|---|---|
| I. Code Quality & Maintainability | Pasa el diseño | Toda regla comercial vive en `campaign-rules.js` y todo importe en `opportunity-pricing.js`, como funciones puras con entradas explícitas. Componentes de UI solo presentan y delegan. No se agregan capas ni dependencias. |
| II. Test-First & Verification | Pendiente de implementación | Cada tarea empieza por pruebas: `campaign-rules.test.js`, `opportunity-pricing.test.js`, `storage-v5.test.js`, `campaign-catalog.test.js`, `opportunity-lines.test.js`, `benefit-redemption.test.js`, `benefit-availability.test.js`, `migration-ui.test.js`, `commercial-consistency.test.js` y `campaign-migration.test.js`. La suite vigente debe seguir en verde. |
| III. User Experience Consistency | Pasa el diseño | Campañas usa el mismo shell, tarjetas, grillas de formulario, mensajes y estados vacíos de `002`/`005`. Los estados promocionales combinan texto y color. Los errores se muestran junto al campo y nunca anuncian éxito antes de confirmar. |
| IV. Performance & Reliability | Pasa el diseño | Evaluador y cálculo son O(partidas × beneficios elegibles) con índices por código, campaña y cliente. La instantánea única evita round-trips por colección. La reserva del último cupo se serializa con Web Locks y revisión. |
| Quality Standards | Pendiente | `npm run lint`, `npm run format:check`, `npm test -- --run` y `npm run build` en cada incremento; evidencia en `README.md`. |
| Development Workflow | Pasa el diseño | Seis incrementos revisables alineados con T17–T28 y las doce comprobaciones de entrega de [tasks.md](tasks.md). |

**Cierre de implementación (2026-11-30)**: los estados «Pendiente» y «Parcial» de la tabla son los del momento de planificar. La implementación está cerrada y su evidencia automatizada se registra en `README.md`; solo quedan abiertas las validaciones manuales listadas en `tasks.md`.

**Desviaciones**:

- **Concurrencia entre pestañas**: jsdom no implementa Web Locks. La ruta de bloqueo se prueba con un adaptador inyectable y pruebas deterministas de revisión; la carrera real de dos pestañas se valida manualmente en [quickstart.md](quickstart.md) §5. No se incorpora Playwright por la restricción de stack registrada en `001`, `002` y `005`.
- **Aleatoriedad de la dinámica**: el sorteo no se prueba con una muestra aleatoria. Se inyecta la fuente de resultado y se cubren límites de intervalo, probabilidades y la rama «sin beneficio», tal como exige la especificación.
- **Cotización frente a venta**: `totalAmount` sigue siendo una estimación comercial, no un importe contable. No se agregan impuestos, inventario ni cobro.

**Reevaluación post-diseño (Fase 1)**: la extensión agrega seis colecciones dentro de una instantánea existente, dos módulos puros y dos pantallas. No agrega servicios externos, autenticación ni fórmulas duplicadas. Los cuatro principios siguen en «Pasa el diseño»; II y Quality Standards quedan pendientes de ejecución, como corresponde antes de implementar.

## Estructura del proyecto

### Documentación de la feature

```text
specs/003-crm-campanas/
├── spec.md
├── campanas.md
├── oportunidades.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── domain-api.md
│   ├── storage-v5.md
│   └── ui-integration.md
└── tasks.md
```

### Código y pruebas tocadas

```text
src/
├── campaign-rules.js              # nuevo: vigencia, elegibilidad, compatibilidad, cupos, sorteo puro
├── opportunity-pricing.js         # nuevo: base, descuentos, redondeo y total canónico
├── storage-recovery.js            # instantánea v5, revisión, bloqueo y respaldo
├── storage.js                     # lectura/escritura v5, migración, reservas y consumos
├── crm-rules.js                   # validaciones de integridad y transiciones reutilizadas
├── crm-trash.js                   # cascada de baja, restauración y purga sin duplicar consumos
├── crm-metrics.js                 # sin cambio de fórmula; lee el total confirmado
├── module-config.js               # catálogos nuevos solo si se confirman; sin duplicar etiquetas
├── app.js                         # navegación a Campañas, montaje y wiring de operaciones
├── components/
│   ├── campaign-list.js           # nuevo: catálogo y estado de campañas
│   ├── campaign-form.js           # nuevo: campaña y beneficios
│   ├── benefit-redemption.js      # nuevo: código y dinámica
│   ├── benefit-availability.js    # nuevo: saldo disponible/reservado/consumido
│   ├── opportunity-lines.js       # nuevo: editor de partidas
│   ├── offer-breakdown.js         # nuevo: desglose reutilizable de solo lectura
│   ├── opportunity-offer.js       # nuevo: selección de beneficios y vista previa
│   ├── document-form.js           # punto de montaje del editor en el perfil CRM
│   ├── entity-detail.js           # desglose de solo lectura en la ficha
│   ├── document-list.js           # sin cambio de fórmula; lee el total confirmado
│   ├── dashboard.js               # sin cambio de fórmula; lee el total confirmado
│   ├── commercial-board.js        # sin cambio de fórmula; lee el total confirmado
│   └── stage-distribution.js      # sin cambio de fórmula; lee el total confirmado
└── styles.css                     # estilos de campañas, partidas y desglose

index.html                         # vista Campañas, puntos de montaje y navegación
tests/
├── fixtures/
│   ├── commercial-fixtures.js
│   └── commercial-harness.js
├── unit/
│   ├── campaign-rules.test.js
│   ├── opportunity-pricing.test.js
│   ├── campaign-migration.test.js
│   ├── integrity.test.js          # ampliado: seis colecciones nuevas
│   └── module-config.test.js      # ampliado: constantes de campaña
├── integration/
│   ├── campaign-catalog.test.js
│   ├── benefit-redemption.test.js
│   ├── benefit-availability.test.js
│   ├── opportunity-lines.test.js
│   ├── storage-v5.test.js
│   ├── storage-recovery.test.js   # ampliado: instantánea única
│   ├── migration-ui.test.js
│   ├── migration-auto.test.js      # modo piloto: migración silenciosa y fallback
│   ├── opportunity-lifecycle.test.js
│   ├── commercial-consistency.test.js
│   ├── trash.test.js              # ampliado: cascada con usos
│   ├── create-edit-delete-client.test.js # ampliado: cascada con usos
│   └── accessibility.test.js      # ampliado: campañas y partidas
└── performance/
    └── commercial-performance.test.js
```

**Decisión de estructura**: se mantiene el proyecto único de Vite con componentes por dominio y pruebas unitarias/integración separadas. Los archivos nuevos de producción son módulos puros y componentes de dominio; no se crean carpetas de capas ni servicios externos. `src/app.js`, `src/storage.js`, `src/storage-recovery.js`, `src/crm-rules.js`, `src/crm-trash.js`, `src/crm-metrics.js`, `src/module-config.js`, `src/components/commercial-board.js`, `src/components/dashboard.js`, `src/components/stage-distribution.js`, `src/components/document-list.js`, `index.html`, `src/styles.css` y el README quedan bajo responsabilidad de la Persona 3, tal como fija [tasks.md](tasks.md).

## Decisiones de investigación (Fase 0)

[research.md](research.md) desarrolla cada decisión con justificación y alternativas descartadas. Las que condicionan el plan:

- **Persistencia**: una sola clave `erp_base_module:crmSnapshot:v5` con `schemaVersion`, `revision` y las doce colecciones. Un `setItem` es el punto de confirmación; no hay estado intermedio visible entre oportunidad, partidas, descuentos y usos.
- **Compatibilidad**: las claves `v4` no se borran al migrar. La app lee `v5` cuando existe una instantánea válida; si no, lee `v4` y ofrece migrar. Así se conserva el rollback y las pruebas históricas.
- **Migración**: explícita, informada y con respaldo `erp_base_module:crmBackup:v4`. Es idempotente: detecta `v5` antes de transformar. Cada oportunidad sin partidas recibe una partida de respaldo «Monto histórico de la oportunidad» con `quantity = 1` y `unitPrice = totalAmount` (incluido cero). El modo es configurable con `commercialMigration: 'prompt' | 'auto'`. El piloto usa `auto` desde `src/main.js`; `prompt` sigue siendo el valor por defecto para pruebas y para la especificación.
- **Partidas y descuentos**: colecciones `lines` y `discounts` dentro de la instantánea, con `documentId` e IDs estables. No se incrustan en `Document` para no reescribir el esquema base y permitir el desglose reutilizable.
- **Evaluador único**: `evaluarCondiciones(input)` recibe cliente, oportunidad, partidas, selección, catálogo, usos, participaciones y fecha. Devuelve elegibles, rechazos, conflictos y saldos; no escribe ni lee almacenamiento.
- **Cálculo único**: `calcularOferta(input)` aplica primero descuentos de partida y luego generales; dentro de cada alcance ordena por `priority` ascendente y desempata por ID estable; redondea al peso en cada paso con medio peso hacia arriba.
- **Cupos**: `reservado` y `consumido` cuentan; `liberado` no. El saldo se calcula por beneficio y, si aplica, por cliente. La participación de una dinámica cuenta para su límite de participaciones aunque el resultado sea «sin beneficio».
- **Idempotencia**: cada acción del usuario lleva una `operationId` generada al abrir el formulario. Repetir la misma solicitud devuelve el registro ya confirmado y no crea otro uso ni otra participación.
- **Concurrencia**: dentro de Web Locks se relee `revision`, se recalculan cupos y se escribe. Un formulario con revisión obsoleta conserva el borrador y muestra un aviso; nunca anuncia éxito.
- **Cierre**: al pasar a `Ganada` o `Perdida` se consumen todas las reservas de la oportunidad en la misma escritura. Un cierre rechazado conserva las reservas. Borrar después una cerrada no repone cupo.
- **Baja de cliente**: las reservas abiertas se liberan; los consumos se preservan con el `entityId` interno y `entityDeleted = true`; las participaciones se conservan anonimizadas con el mismo identificador y sin datos de contacto. Restaurar no duplica consumos.
- **UI**: la vista «Campañas» es un módulo de primer nivel; el editor de partidas se monta dentro del formulario de Oportunidades y el desglose se reutiliza en la ficha. Los porcentajes y montos se muestran con el formato CLP existente.
- **Privacidad**: el historial depurado muestra «Referencia histórica» y nunca nombre, correo o teléfono. No se agregan datos personales a usos ni participaciones.
- **Compatibilidad con `005`**: los selectores y tokens nuevos se limitan a las pantallas de campañas y al editor; no se redefinen los tokens de `005`. Si ambas iteraciones avanzan, `005` conserva la supremacía visual del shell.

## Diseño por área

### 1. Reglas de campañas (`campaign-rules.js`)

| Función | Responsabilidad | Verificación |
|---|---|---|
| `normalizeCampaignCode(value)` | Recorta, colapsa espacios internos y convierte a mayúsculas | Códigos `feria`, ` FERIA ` y `Fe  ria` colisionan |
| `campaignStatus(campaign, today)` | `futura`, `vigente`, `finalizada` o `deshabilitada`, con fechas inclusivas | Un día final igual a `today` sigue vigente |
| `validateCampaign(payload, context)` | Código único, nombre no vacío, fechas reales y ordenadas | CA-17-02 conserva el registro anterior |
| `validateBenefit(payload, context)` | Tipo/valor, alcance, mecanismo, prioridad, elegibilidad, cupos y compatibilidad | CA-17-03 y CA-17-04 |
| `validateDynamic(benefit)` | Resultados, «sin beneficio», pesos > 0 y suma 100 % | Una suma de 99 % o 101 % impide guardar |
| `evaluarCondiciones(input)` | Filtra por vigencia, cliente, producto, alcance, límites y conflictos | CA-18-01/02, CA-20-01/03, CA-21-01 |
| `resolverDinamica(benefit, random)` | Elige un resultado reproducible con el valor inyectado | Límites de intervalo y rama sin premio |
| `contarUso(usages, benefitId, entityId)` | Suma reservas activas y consumos, global o por cliente | CA-21-01 |
| `benefitAvailability(input)` | Devuelve `{ total, reserved, consumed, available, participationsUsed, participationsRemaining }` según `contracts/domain-api.md` §1.1 | CA-22-01 |

**Regla de compatibilidad**: beneficios de la misma campaña son compatibles entre sí. Beneficios de campañas distintas exigen que **ambas** campañas se listen mutuamente. Un descuento manual requiere que todas las campañas aplicadas declaren `allowsManualDiscount`. Una contradicción se muestra como conflicto y no se sustituye nada sin confirmación.

### 2. Cálculo de la oferta (`opportunity-pricing.js`)

| Paso | Regla | Verificación |
|---|---|---|
| Base | `baseAmount = Σ(cantidad × precio unitario)` | Dos compresores de $50.000 + servicio de $20.000 = $120.000 |
| Orden | Partida primero, general después; `priority` ascendente y desempate por ID | CA-20-02 |
| Porcentaje | Sobre el saldo del alcance, redondeo al peso con medio hacia arriba | Dos 10 % sucesivos sobre $105 dan $11 y $9; final $85 |
| Fijo | Una vez por partida elegible o una vez por oportunidad | 10 % de partida y $5.000 general sobre $120.000 dan $105.000 |
| Rechazos | Fijo mayor al saldo, descuento sobre saldo cero, valores no enteros o fuera de rango | CA-20-04 |
| Total | `totalAmount = baseAmount − Σ(descuentos)`; entero ≥ 0 | CA-19-01, CA-20-05 |
| Cierre | Con etapa `Ganada` o `Perdida` no se recalculan importes | CA-20-06 |

`calcularOferta` devuelve `{ baseAmount, totalAmount, lineDetails, discountDetails, errors, rejections }`. No guarda, no lee `localStorage` y no usa la fecha del sistema: recibe `today` cuando la necesita.

### 3. Persistencia y migración (`storage.js`, `storage-recovery.js`)

| Cambio | Archivo | Verificación |
|---|---|---|
| `SCHEMA_VERSION = 5`; instantánea `{ schemaVersion, revision, committedAt, ...12 colecciones }` | `src/storage.js` | Una sola escritura por operación |
| Lectura preferente de `v5`; respaldo de lectura `v4` cuando no existe | `src/storage.js` | Datos previos siguen visibles antes de migrar |
| `requestMigrationV5()`, `applyMigrationV5(options)` y `cancelMigrationV5()` con respaldo `crmBackup:v4` y transformación idempotente | `src/storage.js` | T035: dos ejecuciones no duplican partidas |
| `withCommercialLock(callback)` con Web Locks y adaptador inyectable | `src/storage-recovery.js` | Prueba de revisión obsoleta y carrera simulada |
| `saveCampaign`, `setCampaignEnabled`, `redeemBenefitCode`, `participateDynamic`, `saveOpportunityCommercial`, `releaseBenefit`, `closeOpportunity`, `deleteOpportunityCommercial` | `src/storage.js` | CA-21-01 a CA-21-05, CA-18-03/04 |
| Restauración del respaldo `v4` si la migración falla o se cancela | `src/storage.js` | Original intacto y mensaje explícito |
| Liberación de reservas y conservación de consumos en la baja de cliente | `src/storage.js` | CA-21-05, CA-22-04 |

La instantánea se valida completa con `validateIntegrity` antes de escribir. Un fallo de cuota, corrupción o revisión obsoleta conserva el estado anterior y propaga un error tipado al componente; el formulario mantiene el borrador.

### 4. Pantalla Campañas y obtención de beneficios

| Componente | Responsabilidad | Puntos de integración |
|---|---|---|
| `campaign-list.js` | Catálogo con estado, vigencia, mecanismo y saldo resumido | `#campaign-list-items`, `#campaign-empty` |
| `campaign-form.js` | Alta/edición de campaña y sus beneficios, con errores junto al campo | `#campaign-form`, `#benefit-editor`, `#campaign-message` |
| `benefit-availability.js` | Saldo disponible, reservado y consumido por beneficio y cliente | `#benefit-availability`, `data-usage-state` |
| `benefit-redemption.js` | Canje por código y participación en dinámica | `#redeem-form`, `#redeem-result`, `#redeem-message` |
| `app.js` | Añade `campaigns` a `VIEW_IDS`, `availableViews()` y la navegación | `#nav-campaigns`, `#view-campaigns` |

La obtención solo muestra el resultado después de que la escritura se confirma. Un rechazo conserva el formulario, explica la causa (inexistente, vencido, no elegible, límite) y no altera el monto de la oportunidad.

### 5. Oportunidades: partidas y descuentos

| Componente | Responsabilidad | Verificación |
|---|---|---|
| `opportunity-lines.js` | Alta, edición y eliminación de partidas con validación por campo | CA-19-01/02/03 |
| `opportunity-offer.js` | Selección de beneficios, conflictos y vista previa | CA-20-01 a CA-20-04 |
| `offer-breakdown.js` | Desglose de solo lectura por paso: origen, mecanismo, alcance, tipo, valor, monto y saldo | CA-20-05 y CA-22-02 |
| `document-form.js` | Monta el editor solo en el perfil CRM y conserva el formulario genérico | Regresión de `create-opportunity` y `manage-document` |
| `entity-detail.js` | Reutiliza el desglose en la ficha | Mismo `totalAmount` que listado y tablero |

Los campos `totalAmount` pasan a ser de solo lectura en el perfil CRM. Los campos base `quantity`, `subtotal`, `discount` y `taxAmount` no se muestran ni se recalculan; se conservan para registros previos.

### 6. Conciliación de vistas y posventa

| Vista | Fuente | Regla |
|---|---|---|
| Ficha | `Document.totalAmount` + desglose | Explica base, descuentos y total |
| Listado | `Document.totalAmount` | Mismo valor, sin recálculo local |
| Tablero | Suma por etapa de `totalAmount` | Conserva las etapas y transiciones de `001` |
| Panel | Suma de abiertas de `totalAmount` | Conserva conteos y tasa de cierre |
| Tickets | Flujo de `004` | Crear o resolver un ticket no consume beneficios ni cambia el monto |

## Contratos de interfaz

Los contratos viven en `contracts/` y fijan:

- **[domain-api.md](contracts/domain-api.md)**: firmas de `campaign-rules.js` y `opportunity-pricing.js`, forma de entradas/salidas, códigos de error y reglas de pureza.
- **[storage-v5.md](contracts/storage-v5.md)**: forma de la instantánea `v5`, claves, `revision`, protocolo de bloqueo, migración, respaldo, recuperación e idempotencia.
- **[ui-integration.md](contracts/ui-integration.md)**: ids, clases, atributos `data-*`, estados visibles y puntos de montaje que comparten UI y pruebas.

## Estrategia de pruebas

| Nivel | Archivo | Qué prueba |
|---|---|---|
| Unitaria | `tests/unit/campaign-rules.test.js` | Normalización y unicidad, vigencia inclusiva, tipos/valores, compatibilidad bilateral, límites, probabilidades y sorteo inyectado |
| Unitaria | `tests/unit/opportunity-pricing.test.js` | Base, orden por alcance/prioridad/ID, redondeo sucesivo, fijo excesivo, saldo cero, total canónico y reconstrucción |
| Unitaria | `tests/unit/campaign-migration.test.js` | Transformación `v4 → v5`, partida de respaldo, importes cero, idempotencia y cancelación |
| Integración | `tests/integration/campaign-catalog.test.js` | Crear campaña con dos beneficios, editar, desactivar y conservar historial |
| Integración | `tests/integration/benefit-redemption.test.js` | Código válido/inválido, dinámica con resultado fijo, «sin beneficio», recarga, error de guardado y participación concurrente (CA-18-04) |
| Integración | `tests/integration/opportunity-lines.test.js` | Editor de partidas, validación, desglose y bloqueo en oportunidades cerradas |
| Integración | `tests/integration/benefit-availability.test.js` | Estados disponible/reservado/consumido/liberado, «Sin límite» y «Referencia histórica» |
| Integración | `tests/integration/migration-ui.test.js` | Aviso de migración, cancelación sin escritura, `alreadyMigrated`, cuota y corrupción |
| Integración | `tests/integration/storage-v5.test.js` | Una sola escritura, revisión obsoleta, último cupo, doble clic, reintento y corte antes/después de confirmar |
| Integración | `tests/integration/commercial-consistency.test.js` | Ficha/listado/tablero/panel con $90.000, $180.000 y $50.000; detalle de usos; ticket sin venta ganada |
| Integración (regresión ampliada) | `tests/unit/integrity.test.js`, `tests/integration/storage-recovery.test.js`, `trash.test.js`, `create-edit-delete-client.test.js`, `opportunity-lifecycle.test.js`, `accessibility.test.js` | Integridad de las seis colecciones nuevas, marcador de recuperación, cascada con usos, transiciones y accesibilidad |
| Rendimiento | `tests/performance/commercial-performance.test.js` | 300 beneficios sobre 100 partidas en < 16 ms; `search-performance.test.js` se conserva sin cambios |
| Estática | `npm run lint`, `npm run format:check`, `npm run build` | Calidad y compilación |
| Trazabilidad | Sección «Trazabilidad» de [`tasks.md`](tasks.md#trazabilidad): historia → fase → prueba; criterios por historia y correspondencia `FR-12`/`FR-13` en [`spec.md`](spec.md) |

**Regla de no regresión**: la suite vigente debe seguir en verde. Las pruebas acopladas al formulario de oportunidad o al almacenamiento se actualizan en la misma tarea que el cambio, nunca se eliminan. `tests/performance/search-performance.test.js` se mantiene sin cambios.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Una instantánea única rompe pruebas que manipulan claves `v4` | Suite roja o pérdida de compatibilidad | Se conservan las claves `v4` como respaldo de lectura; se agregan pruebas de paridad y migración antes de retirar cualquier lector antiguo |
| Web Locks no existe en el entorno de prueba o en un navegador antiguo | Carrera del último cupo | Adaptador inyectable en pruebas; en runtime sin bloqueo se ofrece lectura y se explica cómo abrir la demo en un navegador compatible |
| Redondeo sucesivo produce totales distintos entre vista previa y guardado | Inconsistencia visible | Una sola función `calcularOferta` para ambos caminos y comparación exacta del total antes de escribir |
| Reutilizar `totalAmount` con dos significados | Panel y ficha divergen | `totalAmount` es siempre el total confirmado; `baseAmount` es derivado y de solo lectura |
| Editar una campaña revaloriza acuerdos previos | Importes históricos alterados | El descuento congela condiciones, versión y montos; el catálogo solo afecta selecciones nuevas |
| Borrar un cliente libera o duplica consumos | Cupos inconsistentes | Liberar solo reservas abiertas; conservar consumos con `entityId` interno y participaciones anonimizadas; pruebas de baja y restauración |
| Dos pestañas guardan formularios con la misma revisión | Doble uso | Revisión monotónica, bloqueo y rechazo `STALE_REVISION` con borrador conservado |
| La dinámica se percibe como aleatoria no verificable | Desconfianza o prueba inestable | Fuente inyectada, resultado persistido y recarga que devuelve el mismo resultado |
| `005` y `003` tocan `styles.css` | Conflictos de merge | `003` usa clases propias y no redefine tokens de `005`; la integración final la hace la Persona 3 |

## Complejidad

No se registran violaciones de la constitución. No hay proyectos, capas, servicios ni dependencias nuevas. La complejidad adicional es la estrictamente necesaria para cumplir atomicidad y concurrencia: una instantánea versionada, un bloqueo entre pestañas y dos módulos puros. Se descarta introducir un backend, IndexedDB o una librería de estado porque el alcance es una demo local y el presupuesto de rendimiento no lo exige.

## Entregables

1. Plan, investigación, modelo de datos ampliado, tres contratos y guía de validación de `003`.
2. Reglas puras de campañas y cálculo puro de oferta con pruebas unitarias.
3. Esquema `v5`, migración explícita, respaldo, bloqueo entre pestañas y operaciones de reserva/consumo.
4. Vista «Campañas», obtención de beneficios, editor de partidas/descuentos y desglose reutilizable.
5. Conciliación de ficha, listado, tablero y panel con el mismo `totalAmount`.
6. Evidencia de `npm ci`, `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build` registrada en `README.md`.
7. Recorrido manual de [quickstart.md](quickstart.md) con cifras, navegador y resultados.
