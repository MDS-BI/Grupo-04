---

description: "Lista de tareas para el pulido visual, la consistencia del CRM y el selector de tema claro/oscuro"
---

# Tareas: Pulido visual y consistencia del CRM

**Trazabilidad**: [sección «Trazabilidad» de este archivo](#trazabilidad) · escenarios y criterios de éxito en [spec.md](spec.md).

**Entrada**: Documentos de diseño en `specs/005-crm-ui-polish/`

**Prerrequisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/ui-polish.md](contracts/ui-polish.md), [quickstart.md](quickstart.md)

**Pruebas**: la constitución (Principio II) y el plan exigen cobertura automatizada de cada comportamiento visible y de cada función pura. Por eso **sí se incluyen tareas de prueba**: se escriben antes o junto con el cambio, deben fallar antes de implementar y no se eliminan pruebas existentes. No se agregan pruebas visuales automatizadas (desviación registrada en `plan.md`); el contrato CSS se verifica leyendo `src/styles.css`, como ya hacen `tests/integration/accessibility.test.js` y `tests/integration/workspace-shell.test.js`.

**Organización**: las tareas se agrupan por historia de usuario para que cada una se implemente, pruebe y entregue de forma independiente. La historia `US-UI-06` (selector de tema) se agrega como fase posterior para no alterar las tareas y evidencias ya completadas de `US-UI-01` a `US-UI-05`.

## Formato: `[ID] [P?] [US?] Descripción`

- **[P]**: puede ejecutarse en paralelo (archivo distinto y sin dependencia de una tarea incompleta). Dos tareas que editan `src/styles.css` **nunca** son paralelas entre sí.
- **[US]**: historia de usuario a la que pertenece la tarea (`US1` a `US6`, según `spec.md`).
- Todas las descripciones incluyen la ruta exacta del archivo.

## Convenciones de rutas

Proyecto único Vite:

- Producción: `index.html`, `src/`, `src/components/`
- Pruebas: `tests/unit/`, `tests/integration/`, `tests/performance/`
- Evidencia y documentación: `README.md`, `specs/005-crm-ui-polish/`

---

## Fase 1: Setup

**Propósito**: fijar la línea base antes de tocar estilos, para distinguir regresiones reales de fallos previos.

- [X] T001 Crear en `README.md` la subsección «Evidencias de la iteración 5 - pulido visual (005)» con una tabla `Fecha | Cambio | Comando / evidencia | Resultado` y registrar la línea base ejecutando `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build` (archivos, pruebas aprobadas y avisos reales, sin declarar nada no ejecutado)

---

## Fase 2: Foundational (prerrequisitos bloqueantes)

**Propósito**: tokens y utilidades compartidas que ninguna historia puede implementar sin ellas.

**⚠️ CRÍTICO**: ninguna historia de usuario comienza antes de completar esta fase.

- [X] T002 [P] Declarar los tokens nuevos y ajustar los existentes en `src/styles.css`: en `:root` fijar `--on-accent: #FFFFFF`, `--accent: #0F766E`, `--accent-dark: #115E59`, `--field-on-dark: #111827`, `--field-on-dark-text: #F8FAFC`, `--field-on-dark-muted: #94A3B8`, `--focus-on-dark: #F8FAFC`, `--stage-open: #38BDF8`, `--stage-negotiation: #F59E0B`, `--stage-won: #10B981`, `--stage-lost: #EF4444`, `--chart-open: #0EA5E9`, `--chart-won: #10B981`, `--chart-lost: #EF4444`, `--kpi-alert-text: #B42318`, `--kpi-alert-border: #EF4444`, `--view-max: 1200px`, `--card-gap: 6px`, `--stage-rail: 3px`; dentro de `@media (prefers-color-scheme: dark)` sobrescribir `--on-accent: #FFFFFF`, `--accent: #0F766E`, `--accent-dark: #115E59`, `--field-on-dark: #111827`, `--field-on-dark-text: #F8FAFC`, `--field-on-dark-muted: #94A3B8`, `--kpi-alert-text: #F87171` (la tabla de valores está en `specs/005-crm-ui-polish/contracts/ui-polish.md` §1)
- [X] T003 [P] Escribir primero `tests/unit/priority-badge.test.js` (fallando) y luego extraer `renderPriorityBadge(priority)` desde `src/components/dashboard.js` a `src/components/ui.js`, exportada, con el mismo markup `.priority-badge.priority-badge--alta|media|baja`, `data-priority`, `.priority-badge__label` y `.priority-badge__count`; la prueba cubre las tres prioridades y una prioridad desconocida (texto atenuado sin clase de color inventada)

**Punto de control**: tokens y pill compartida disponibles; las historias pueden empezar.

---

## Fase 3: US-UI-01 — Leer la interfaz sin esfuerzo (Prioridad: P1)

**Objetivo**: contraste AA en acciones primarias y navegación activa, buscador integrado a la cabecera oscura, tipografía homogénea del menú lateral y contenedores anchos.

**Prueba independiente**: abrir Panel, Clientes, Tickets y Actividades en 1280 px; medir contraste de botones primarios, ítem activo y buscador; comprobar 14 px / 500 / formato oración en los cinco módulos del menú y que las tres vistas ocupan el ancho previsto.

### Pruebas de US-UI-01 (escribir primero, deben fallar)

- [X] T004 [P] [US1] Ampliar `tests/integration/ui-shell.test.js` con el contrato de `specs/005-crm-ui-polish/contracts/ui-polish.md` §3.1: `.btn-primary` y `.nav-module.active` usan `var(--on-accent)` con peso 600, `.nav-module` y `.nav-section .nav-label` declaran 14 px / 500 / `text-transform: none`, `#global-search-input` usa `--field-on-dark`, borde `1px solid #334155`, texto claro y placeholder atenuado, y existen `.view--standard` (`max-width: var(--view-max)`) y `.view--full` (`max-width: none`) — combinando consultas al DOM y lectura de `src/styles.css`

### Implementación de US-UI-01

- [X] T005 [US1] Aplicar contraste AA en `src/styles.css`: `.btn-primary` y `.nav-module.active` con fondo `var(--accent)` y texto `var(--on-accent)` peso 600; `:hover` y `:focus-visible` de la acción primaria y del ítem activo con `var(--accent-dark)`; estado `:disabled` perceptible sin perder legibilidad; retirar cualquier `color` oscuro heredado sobre el verde
- [X] T006 [US1] Integrar el buscador en `src/styles.css`: `.global-search` con fondo `var(--field-on-dark)`, borde `1px solid #334155`, alto 40 px; `#global-search-input` con `var(--field-on-dark-text)`, placeholder `var(--field-on-dark-muted)` y anillo de foco `var(--focus-on-dark)` (dejar de usar el color de fondo como color del anillo)
- [X] T007 [US1] Homogeneizar el menú lateral en `src/styles.css`: `.nav-module`, `.nav-section > .nav-label` y `.nav-label` con 14 px (`var(--text-sm)`), peso 500, `text-transform: none` y `letter-spacing: normal`; eliminar las mayúsculas forzadas del encabezado desplegable sin reescribir el texto de los módulos
- [X] T008 [US1] Normalizar contenedores en `src/styles.css`: retirar `max-width: 720px` de `.card`; agregar `.view--standard { width: 100%; max-width: var(--view-max); margin-inline: auto; }` y `.view--full { width: 100%; max-width: none; }` conservando el padding del Panel
- [X] T009 [US1] Aplicar las clases de ancho en `index.html`: `#view-entities` y `#view-activities` con `class="view view--standard"`; `#view-tickets` con `class="view view--full"` (sin mover ids ni secciones)
- [X] T010 [US1] Ejecutar `npx vitest run tests/integration/ui-shell.test.js tests/integration/workspace-shell.test.js`, corregir regresiones y registrar la evidencia y el resultado del recorrido de `specs/005-crm-ui-polish/quickstart.md` §4 en `README.md`

**Punto de control**: US-UI-01 verificable por sí sola; sin texto oscuro sobre verde, buscador integrado, menú homogéneo y contenedores anchos.

---

## Fase 4: US-UI-02 — Escanear el embudo comercial (Prioridad: P1)

**Objetivo**: tarjeta en cuatro bloques alineados a la izquierda sin cortes de palabra, un único contenedor con borde y franja superior semántica por columna.

**Prueba independiente**: abrir el Panel con datos, revisar tres tarjetas de columnas distintas y comprobar cuatro líneas separadas, ausencia de cortes a mitad de palabra, un solo borde por tarjeta y las seis franjas de 3 px con su color.

### Pruebas de US-UI-02 (escribir primero, deben fallar)

- [X] T011 [P] [US2] Ampliar `tests/unit/kanban.test.js` con el contrato de `contracts/ui-polish.md` §3.2: `.commercial-card` es `display: flex` en columna con `gap: var(--card-gap)`, `text-align: left`, padding 12 px y radio 8 px; `.commercial-card__open` no declara borde, fondo ni padding; los cuatro hijos de texto aparecen en orden `strong` → `span` → `b` → `small`; el CSS usa `overflow-wrap: break-word` y `hyphens: none` y ya no contiene `overflow-wrap: anywhere`; cada `.commercial-column[data-status]` declara `border-top: var(--stage-rail) solid` con su token de etapa

### Implementación de US-UI-02

- [X] T012 [US2] Reconstruir la tarjeta en `src/styles.css`: `.commercial-card` como flex en columna con `gap: var(--card-gap)`, `text-align: left`, `padding: 12px`, `border-radius: 8px`, un solo borde; resetear `.commercial-card__open` a bloque sin borde, fondo ni padding; tipografía por línea (`strong` 14/600 `#F8FAFC`, `span` 13 px `#94A3B8`, `b` 14/600 `#E2E8F0`, `small` 12 px `#64748B`); `.commercial-card *` con `overflow-wrap: break-word` y `hyphens: none`; retirar borde y fondo de `.commercial-card-wrapper`
- [X] T013 [US2] Pintar la franja de etapa en `src/styles.css`: `.commercial-column` con `border-top: var(--stage-rail) solid` y variantes por atributo `[data-status="Nueva"|"Contactada"|"Propuesta"]` → `var(--stage-open)`, `"Negociación"` → `var(--stage-negotiation)`, `"Ganada"` → `var(--stage-won)`, `"Perdida"` → `var(--stage-lost)`; la franja es decorativa y el nombre de la etapa sigue visible como texto
- [X] T014 [US2] Ejecutar `npx vitest run tests/unit/kanban.test.js tests/integration/kanban.test.js tests/integration/commercial-board.test.js`, confirmar que `src/components/commercial-board.js` conserva el orden de los cuatro bloques, `data-status`, `.board-move` y el drag & drop, y registrar la evidencia del escenario §5 de `quickstart.md` en `README.md`

**Punto de control**: US-UI-02 verificable por sí sola; el tablero se lee y el cambio de etapa sigue intacto.

---

## Fase 5: US-UI-03 — Confiar en el resumen del embudo del Panel (Prioridad: P2)

**Objetivo**: título *Resumen del embudo*, barras proporcionales al monto máximo y coloreadas por resultado, KPIs críticos condicionales y formatos numéricos unificados.

**Prueba independiente**: abrir el Panel con montos distintos, comparar anchos contra el monto máximo, revisar colores de *Ganada* y *Perdida*, forzar un vencimiento y luego llevarlo a cero, y leer `50%`, `66.7%`, `80.0 h`, `4.0 / 5`.

### Pruebas de US-UI-03 (escribir primero, deben fallar)

- [X] T015 [P] [US3] Ampliar `tests/unit/crm-metrics.test.js` con `stageSummaryBars`: montos distintos → `ratio` proporcional y máximo `1`; todos en cero → todas las barras `0` sin `NaN`/`Infinity`; monto no numérico o negativo → normalizado a `0`; `result` correcto para etapa abierta, `Ganada` y `Perdida`; además `formatHours(80)` → `80.0 h`, `formatHours(null)` → `Sin datos`, `formatSatisfaction(4)` → `4.0 / 5`
- [X] T016 [P] [US3] Ampliar `tests/integration/stage-distribution.test.js`: cada `.stage-bar` vive dentro de `.stage-bar-track`, su `style.width` coincide con `monto / monto máximo` (tolerancia ±2 pp), la mayor mide `100%`, expone `data-result="open|won|lost"` y `aria-hidden="true"`; con monto máximo `0` todas las barras quedan en `0%` y el estado vacío se conserva
- [X] T017 [P] [US3] Ampliar `tests/integration/dashboard.test.js`: existe `<h2 id="stage-distribution-heading">Resumen del embudo</h2>` y `#stage-distribution` apunta con `aria-labelledby`; los contenedores `#stat-overdue-followups-card`, `#stat-activities-overdue-card` y `#stat-overdue-tickets-card` exponen `data-critical="true"` con valor > 0 y pierden el atributo con valor 0; las cifras se leen `66.7%`, `80.0 h` y `4.0 / 5` (sin espacio antes de `%`)

### Implementación de US-UI-03

- [X] T018 [US3] Implementar en `src/crm-metrics.js` las funciones puras `stageSummaryBars(buckets)` (devuelve `{ status, amount, ratio, result }`, `ratio = amount / maxAmount` acotado a `[0,1]` y `0` cuando el máximo es `0`), `formatHours(value)` (`80.0 h` / `Sin datos`) y `formatSatisfaction(value)` (`4.0 / 5` / `Sin datos`), reutilizando `formatOneDecimal` como primitiva (depende de T015)
- [X] T019 [P] [US3] Ajustar `index.html`: agregar `<h2 id="stage-distribution-heading">Resumen del embudo</h2>` antes de `#stage-distribution` y `aria-labelledby="stage-distribution-heading"` en la sección; agregar los ids de contenedor `#stat-overdue-followups-card` y `#stat-overdue-tickets-card` a las tarjetas `.kpi` correspondientes (el de actividades ya existe) sin tocar los ids de los valores
- [X] T020 [P] [US3] Reescribir el render de `src/components/stage-distribution.js`: por cada bucket crear `.stage-row[data-status]` con `.stage-bar-track` que contenga `.stage-bar[data-result][aria-hidden="true"]` y `style.width = ratio × 100%` calculado con `stageSummaryBars`; conservar `dataset.mode="rows|empty"`, el estado vacío y los textos de etapa, conteo y monto
- [X] T021 [P] [US3] Actualizar `src/components/dashboard.js`: usar `renderPriorityBadge` importado de `./ui.js` en `#stat-priority-distribution`, aplicar `formatHours` a `#stat-avg-resolution`, `formatSatisfaction` a `#stat-avg-satisfaction` y quitar el espacio antes de `%` en `#stat-sla-compliance`; alternar `data-critical` en los tres contenedores de vencimientos según `value > 0` en cada render
- [X] T022 [US3] Estilizar en `src/styles.css`: `.stage-bar-track` de ancho completo en la cuarta columna de `.stage-row`; `.stage-bar` con `data-result="open"` → `var(--chart-open)`, `"won"` → `var(--chart-won)`, `"lost"` → `var(--chart-lost)`; `.kpi[data-critical="true"]` con `border-left: var(--stage-rail) solid var(--kpi-alert-border)` y su `.kpi__value` en `var(--kpi-alert-text)`; `.kpi:not([data-critical])` sin franja y con color neutro
- [X] T023 [US3] Ejecutar `npx vitest run tests/unit/crm-metrics.test.js tests/integration/stage-distribution.test.js tests/integration/dashboard.test.js tests/integration/dashboard-empty-state.test.js`, corregir regresiones y registrar la evidencia del escenario §6 de `quickstart.md` en `README.md`

**Punto de control**: US-UI-03 verificable por sí sola; la gráfica informa y los vencimientos se destacan solo cuando existen.

---

## Fase 6: US-UI-04 — Filtrar y leer tickets sin perder datos (Prioridad: P2)

**Objetivo**: *Nuevo ticket* junto al título, filtros en una fila, tabla con scroll propio sin recortes, pills de prioridad y flecha de orden.

**Prueba independiente**: abrir Tickets, aplicar los cuatro filtros en una fila, reducir el ancho para confirmar que solo se desplaza la tabla, ordenar por Prioridad dos veces y verificar folio, técnico, prioridad y badge de estado completos.

### Pruebas de US-UI-04 (escribir primero, deben fallar)

- [X] T024 [P] [US4] Ampliar `tests/integration/tickets-inbox.test.js`: `#new-ticket-inbox` vive dentro de `.view-header` junto a `#tickets-heading`; `.ticket-inbox-toolbar` contiene cuatro `.filter-field` en el orden Estado → Prioridad → Técnico → Orden y `#ticket-clear-filters` como último control; la columna Prioridad contiene `.priority-badge--alta|media|baja` con etiqueta; las celdas usan `col-folio`, `col-subject`, `col-assignee`, `col-priority` y `col-status`; `.table-wrap` declara `overflow-x: auto` y `.col-subject` `min-width: 220px`
- [X] T025 [P] [US4] Ampliar `tests/unit/data-table.test.js`: el encabezado ordenado contiene `span.sort-indicator[aria-hidden="true"]` con `↑` en ascendente y `↓` en descendente; las columnas no ordenadas no muestran indicador; `aria-sort` del `<th>` no cambia de valor ni de ubicación; al invertir el orden la flecha cambia en el mismo render

### Implementación de US-UI-04

- [X] T026 [US4] Reorganizar `index.html`: envolver `#tickets-heading` y `#new-ticket-inbox` en `<div class="view-header">`; reemplazar el `toolbar` por cuatro bloques `<div class="filter-field">` (cada uno con su `<label for>` y su `<select>`) en el orden Estado, Prioridad, Técnico, Orden y dejar `#ticket-clear-filters` al final; conservar ids, valores de opciones y listeners (`#ticket-filter-status`, `-priority`, `-assignee`, `#ticket-sort`)
- [X] T027 [P] [US4] Actualizar `src/components/ticket-list.js`: agregar `className: 'col-priority'` y `className: 'col-status'` a esas columnas y renderizar la prioridad con `renderPriorityBadge` importado de `./ui.js`; cuando no haya prioridad, mostrar texto atenuado sin pill de color
- [X] T028 [P] [US4] Actualizar `src/components/data-table.js`: en `buildHeaderCell`, agregar `<span class="sort-indicator" aria-hidden="true">` con `↑`/`↓` solo cuando la columna es la activa; mantener intactos `aria-sort`, la firma de `renderDataTable` y el callback `onSort`
- [X] T029 [P] [US4] Estilizar en `src/styles.css`: `.view-header` con título a la izquierda y acción a la derecha; `.ticket-inbox-toolbar` como fila `display:flex; flex-wrap:wrap; gap:12px; align-items:flex-end`; `.filter-field` en columna con `gap: 4px` y su `label` sin margen heredado; `.table-wrap` con `overflow-x:auto; max-width:100%`; `white-space: nowrap` en `.col-folio`, `.col-assignee`, `.col-priority`, `.col-status` y `.status-badge`; `.col-subject { min-width: 220px }`; `.sort-indicator` alineado al texto del encabezado
- [X] T030 [US4] Ejecutar `npx vitest run tests/integration/tickets-inbox.test.js tests/unit/data-table.test.js tests/integration/table-sorting.test.js tests/integration/tickets.test.js`, corregir regresiones y registrar la evidencia del escenario §7 de `quickstart.md` en `README.md`

**Punto de control**: US-UI-04 verificable por sí sola; la bandeja se filtra, ordena y lee completa.

---

## Fase 7: US-UI-05 — Registrar clientes y actividades con menos fricción (Prioridad: P3)

**Objetivo**: formulario de Clientes en dos columnas con placeholders descriptivos y asterisco diferenciado; en Actividades, badges por estado, acciones compactas jerarquizadas y tipos capitalizados.

**Prueba independiente**: abrir el alta de Clientes en 1366 × 768, confirmar guardado visible sin scroll, revisar selectores vacíos y asteriscos; luego comparar los tres estados y las tres acciones de una actividad y leer los tipos como `Reunión`, `Llamada`, `Nota`, `Correo`.

### Pruebas de US-UI-05 (escribir primero, deben fallar)

- [X] T031 [P] [US5] Ampliar `tests/integration/create-entity.test.js`: `#entity-form` contiene un `.form-grid` con Nombre+Código en la primera fila, Tipo+Próximo contacto en la segunda, Correo+Teléfono en la tercera y Descripción con `.form-grid__full`; cada etiqueta obligatoria incluye `.required-mark[aria-hidden="true"]` y el campo conserva `aria-required="true"`; la primera opción de `#category` dice `Seleccionar tipo…` con `value=""`; ids y validaciones existentes no cambian
- [X] T032 [P] [US5] Ampliar `tests/integration/activities.test.js`: `data-bucket` de cada actividad produce la clase `status-badge--completada|--pendiente|--para-hoy|--vencida` con su etiqueta textual y el badge queda al final de `.client-summary-headline`; las acciones usan `btn btn-compact` con `btn-compact--complete`, `--neutral` y `--danger`, conservan `data-complete-activity`, `data-edit-activity` y `data-delete-activity`, y el tipo se muestra `Reunión`/`Llamada`/`Nota`/`Correo`; una actividad vencida no muestra además `Pendiente`

### Implementación de US-UI-05

- [X] T033 [US5] Reorganizar el formulario de Clientes en `index.html`: envolver los siete campos en `<div class="form-grid">` en el orden Nombre, Código, Tipo, Próximo contacto, Correo electrónico, Teléfono, Descripción (tabulación lógica intacta); marcar Descripción con `class="form-grid__full"`; reemplazar el `*` de texto por `<span class="required-mark" aria-hidden="true">*</span>` en Nombre, Código y Tipo, y en las etiquetas obligatorias del formulario de Actividades (Cliente, Tipo, Responsable, Asunto); dejar `#entity-base-commercial` y `#entity-custom-fields` fuera de la grilla
- [X] T034 [P] [US5] Estilizar en `src/styles.css`: `.form-grid` con `display:grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: var(--space-4)`, `.form-grid__full { grid-column: 1 / -1 }`, `.required-mark { color: #F87171 }`; bajo `640 px` la grilla pasa a una columna sin perder campos
- [X] T035 [P] [US5] Actualizar `src/app.js`: cambiar el `blank` del selector de Tipo generado en `#category-control` de `--` a `Seleccionar tipo…` manteniendo `value=""`; aplicar `activityTypeLabel` donde se compongan metadatos de actividad (lista propia, detalle y resultados) sin tocar el valor almacenado ni los filtros
- [X] T036 [P] [US5] Agregar y exportar `activityTypeLabel(type)` en `src/crm-rules.js` con el mapa `llamada → Llamada`, `correo → Correo`, `reunion → Reunión`, `nota → Nota`, `tarea → Tarea` y respaldo de primera letra en mayúscula para valores desconocidos; el valor recibido no se modifica para comparaciones
- [X] T037 [P] [US5] Actualizar `src/components/activity-form.js`: `fillSelect` con etiquetas por defecto `Seleccionar tipo…` y `Seleccionar responsable…` (valor `''`), opciones de `#activity-type` rotuladas con `activityTypeLabel` y `#activity-owner` con `Seleccionar responsable…`; `startActivityEdit` sigue asignando el valor en minúsculas y las validaciones no cambian
- [X] T038 [US5] Actualizar `src/components/activity-list.js`: clase de badge por bucket (`status-badge--completada`, `--pendiente`, `--para-hoy`, `--vencida`) con etiqueta textual y sin duplicar estados; acciones como `btn btn-compact` con `btn-compact--complete`, `--neutral` y `--danger`; tipo visible mediante `activityTypeLabel`; el título queda al inicio y el badge al final de `.client-summary-headline`
- [X] T039 [US5] Estilizar en `src/styles.css`: `.status-badge--completada` (`--success-soft`/`--success`/`--success-border`), `.status-badge--pendiente` y `--para-hoy` (`--warning-soft`/`--warning-text`), `.status-badge--vencida` (`--overdue-soft`/`--overdue-text`); `.client-summary-headline` con `justify-content: space-between` y `align-items: center`; `.inline-actions` con `gap: var(--space-2)`; `.btn.btn-compact` con `padding: 4px 10px`, `border-radius: 6px`, `font-size: 13px`, `text-decoration: none` y las tres variantes; retirar el uso de `.link-button` en actividades
- [X] T040 [US5] Ejecutar `npx vitest run tests/integration/create-entity.test.js tests/integration/create-edit-delete-client.test.js tests/integration/activities.test.js tests/integration/client-drawer.test.js`, corregir regresiones y registrar la evidencia de los escenarios §8 y §9 de `quickstart.md` en `README.md`

**Punto de control**: las cinco historias originales (US-UI-01 a US-UI-05) quedan funcionales e independientes entre sí; US-UI-06 se agrega en la Fase 9.

---

## Fase 8: Pulido y preocupaciones transversales

**Propósito**: disciplina de tokens, limpieza de restos y validación final del recorrido completo.

- [X] T041 Agregar a `tests/integration/accessibility.test.js` una comprobación de disciplina de tokens sobre `src/styles.css` (ningún hexadecimal fuera de los bloques `:root` y `@media (prefers-color-scheme: dark)`, sin `text-transform: uppercase` en navegación) y corregir en `src/styles.css` los literales que queden sustituyéndolos por tokens existentes
- [X] T042 Retirar restos en `src/components/dashboard.js` y `src/styles.css`: eliminar la implementación local duplicada de badges de prioridad, el bloque `.link-button` si queda sin consumidores y cualquier ancho por conteo en `.stage-bar`; confirmar con búsqueda que no quedan placeholders `--` visibles ni `overflow-wrap: anywhere`
- [X] T043 Ejecutar la validación completa `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build`, corregir cualquier fallo y registrar la fila final de evidencias (archivos, pruebas, tiempos y tamaños de build) en la subsección de `README.md` creada en T001
- [X] T044 Completar el recorrido de `specs/005-crm-ui-polish/quickstart.md` §4–§9 y §11 en 1280 px, 1366 × 768 y 390 px (contraste medido, anchos, proporciones, tabla, formulario y actividades), revisar la lista final §13 y dejar constancia en `README.md`; si alguna medición manual queda pendiente, registrarla como desviación explícita igual que en las iteraciones anteriores
- [X] T045 Confirmar el presupuesto de rendimiento ejecutando `npx vitest run tests/performance` y verificando que el render sigue bajo 500 ms con 500 clientes y 1000 oportunidades, sin trabajo O(n²) nuevo en `src/components/stage-distribution.js` ni en `src/crm-metrics.js`

---

## Fase 9: US-UI-06 — Elegir el modo de lectura de la interfaz (Prioridad: P2)

**Objetivo**: selector de tema claro/oscuro en la cabecera, modo oscuro por defecto, preferencia persistida en `crm:theme` y paletas completas aplicadas a todas las vistas, overlays y banners sin tocar el esquema comercial `v5`.

**Prueba independiente**: abrir un perfil sin `crm:theme` y confirmar que inicia en oscuro; cambiar a claro y recorrer Panel, Clientes, Oportunidades, Tickets y Campañas; abrir un modal, un cajón y un banner; recargar y comprobar que la elección se conserva; inspeccionar `crm:theme`; probar un valor inválido y un `localStorage` que lanza error; operar el selector con teclado.

### Pruebas de US-UI-06 (escribir primero, deben fallar)

- [X] T046 [P] [US6] Crear `tests/unit/theme.test.js` con el contrato de `specs/005-crm-ui-polish/contracts/ui-polish.md` §1.4, §3.8 y §3.9: `THEME_KEY === 'crm:theme'`, `DEFAULT_THEME === 'dark'`, `resolveTheme` acepta solo `"dark"`/`"light"` y resuelve ausente, vacío, mayúsculas, `"system"` o JSON como `"dark"`; `toggleTheme` invierte ambos valores; `readTheme` devuelve `{ theme, source }` y captura un `storage` que lanza excepción; `saveTheme` devuelve `false` cuando la escritura falla y `true` cuando funciona; `applyTheme` aplica `data-theme`/`colorScheme` y no escribe storage; ninguna función toca claves `erp_base_module:*` ni `schemaVersion`
- [X] T047 [P] [US6] Crear `tests/integration/theme-toggle.test.js`: con `localStorage` sin `crm:theme` el documento declara `data-theme="dark"`; `#theme-selector` contiene dos `[data-theme-option]` (`light`/`dark`) con `aria-pressed` y una sola opción activa; al pulsar *Claro* cambia `data-theme`, se guarda `crm:theme="light"` y no hay recarga; al recargar se aplica `light`; con valor inválido o storage que lanza error se aplica `dark` y el selector sigue operable; un modal, un cajón, un banner y una tarjeta de Campaña usan el tema activo; tras diez cambios, `schemaVersion` y las claves `erp_base_module:*` no cambian
- [X] T048 [P] [US6] Ampliar `tests/integration/ui-shell.test.js` y `tests/integration/accessibility.test.js` (actualiza la comprobación de T041 al nuevo esquema de paletas): `#theme-selector` vive en `.topbar-actions` junto a `#topbar-primary-action`, tiene `role="group"`, `aria-label="Tema de la interfaz"` y dos opciones con nombre visible/`aria-label`; el foco es visible; `src/styles.css` declara paletas completas en `[data-theme="light"]` y `[data-theme="dark"]`, no usa `@media (prefers-color-scheme)` para decidir el tema y no deja hexadecimales fuera de `:root`/`[data-theme]`

### Implementación de US-UI-06

- [X] T049 [US6] Crear `src/theme.js` (depende de T046): exportar `THEME_KEY = 'crm:theme'`, `DEFAULT_THEME = 'dark'`, `THEME_VALUES`, `resolveTheme(value)`, `toggleTheme(theme)`, `readTheme(storage = localStorage)` → `{ theme, source }`, `saveTheme(theme, storage = localStorage)` → boolean y `applyTheme(theme, root = document.documentElement)`; aplicar `data-theme` y `colorScheme`; capturar excepciones de lectura/escritura; nunca escribir claves comerciales
- [X] T050 [US6] Actualizar `index.html` (depende de T049): fijar `<html lang="es" data-theme="dark">`; insertar en `<head>` un script bloqueante que lea `crm:theme`, valide `light`/`dark` y aplique `data-theme` antes del primer pintado, con respaldo `dark` si falla; agregar en la cabecera `<div class="topbar-actions">` con `#theme-selector` (`role="group"`, `aria-label="Tema de la interfaz"`) y dos botones `[data-theme-option="light"|"dark"]` con texto *Claro*/*Oscuro*, `aria-pressed` inicial y un icono `aria-hidden`; conservar `#topbar-primary-action`, ids y listeners existentes
- [X] T051 [US6] Actualizar `src/app.js` (depende de T049 y T050): inicializar el tema con `readTheme`/`resolveTheme`/`applyTheme`; sincronizar `aria-pressed`, `aria-label` y la opción activa al arrancar y en cada cambio; al pulsar una opción, aplicar el tema, llamar `saveTheme` y actualizar el estado sin recargar, sin re-renderizar datos y sin cerrar overlays; mantener el foco en el botón pulsado
- [X] T052 [US6] Reestructurar `src/styles.css` (depende de T049, sustituye lo declarado en T002): mover la paleta clara vigente a `[data-theme="light"]` y la oscura a `[data-theme="dark"]`; dejar en `:root` solo escalas y tokens comunes; retirar el bloque `@media (prefers-color-scheme: dark)`; declarar `color-scheme: dark` y `color-scheme: light` por tema; agregar `--control-border`, `--control-border-hover`, `--chrome-border`, `--focus-ring` por tema (`#0F766E` claro / `#2DD4BF` oscuro), corregir el `outline` inválido de `.ticket-row:focus-visible` para que use un color de foco válido y ajustar `--border` estructural para que sea visible en ambos temas
- [X] T053 [US6] Completar la cobertura visual en `src/styles.css` (depende de T052): estilos de `#theme-selector`/`.theme-selector__option` con alto 40 px, borde `var(--chrome-border)`, opción activa `var(--accent)`/`var(--on-accent)`, hover y foco del topbar; aplicar `--control-border` a inputs, selects y botones secundarios que hoy usan `--border`, y mapear `--field-border-hover` a `--control-border-hover`; bajo `640 px` ocultar solo el texto visible y conservar `aria-label`; revisar `.topbar`, `.sidebar`, `.card`, tablas, formularios, `.overlay`, `.storage-warning`, `.config-error`, `.campaign-card`, `.commercial-column`, estados vacíos y `::selection` para que consuman tokens del tema activo
- [X] T054 [US6] Auditar `src/styles.css` y los componentes de `src/components/` para eliminar cualquier color fijo o superficie que ignore el tema; sustituir por tokens existentes o nuevos; verificar que el logo, los badges, las pills de prioridad, las barras del embudo y los banners mantienen contraste AA en ambos temas (depende de T052 y T053)
- [X] T055 [US6] Ejecutar `npx vitest run tests/unit/theme.test.js tests/integration/theme-toggle.test.js tests/integration/ui-shell.test.js tests/integration/accessibility.test.js tests/integration/workspace-shell.test.js tests/integration/campaign-catalog.test.js tests/integration/manage-tabs.test.js tests/integration/ticket-migration-v4.test.js`, corregir regresiones y registrar la evidencia de los escenarios §10 y §11 de `quickstart.md` en `README.md`
- [ ] T056 [US6] Verificar la no regresión del esquema comercial: ejecutar `npx vitest run tests/integration/storage-v5.test.js tests/integration/ticket-migration-v4.test.js tests/unit/storage-migration.test.js tests/unit/campaign-migration.test.js tests/unit/storage.test.js`, comparar las claves de `localStorage` antes y después de diez cambios de tema y confirmar que solo aparece `crm:theme`, que `schemaVersion` sigue en `v5` y que no se ejecuta ninguna migración
- [ ] T057 [US6] Validar manualmente en 1280 px, 1366 × 768 y 390 px: apertura sin destello en oscuro, cambio a claro y vuelta, recorrido de Panel/Clientes/Oportunidades/Tickets/Campañas, modal/cajón/banner, teclado (Tab/Enter/Espacio), foco visible y contraste de texto/bordes en ambos temas; registrar el resultado en la subsección de `README.md` creada en T001 y completar la lista final de `quickstart.md`
- [ ] T058 [US6] Ejecutar `npm test -- --run`, `npm run lint`, `npm run format:check`, `npm run build` y `npx vitest run tests/performance`; corregir cualquier fallo y registrar la fila final de evidencias (incluida la prueba de tema) en `README.md`

**Punto de control**: US-UI-06 verificable por sí sola; el tema claro/oscuro se elige, se conserva y se aplica a toda la interfaz sin tocar el esquema comercial.

---

## Dependencias y orden de ejecución

### Dependencias por fase

- **Setup (Fase 1)**: sin dependencias; debe completarse antes de cambiar estilos para tener línea base.
- **Foundational (Fase 2)**: depende de T001 y **bloquea** las cinco historias originales (T002 aporta todos los tokens; T003 la pill compartida de US3/US4).
- **Historias (Fases 3–7)**: dependen de T002 y T003. Pueden ejecutarse en paralelo por equipos distintos, salvo los archivos compartidos.
- **Pulido (Fase 8)**: depende de que las historias elegidas estén completas.
- **Tema (Fase 9)**: depende de T001 y T002; es independiente de US-UI-01 a US-UI-05, pero se ejecuta después de la Fase 8 para no alterar las evidencias ya registradas. T049 depende de T046; T050 y T051 dependen de T049; T052 depende de T049; T053 y T054 dependen de T052; T055–T058 dependen de la implementación completa.

### Dependencias entre historias

- **US-UI-01 (P1)**: solo depende de la Fase 2.
- **US-UI-02 (P1)**: solo depende de la Fase 2; no requiere US1.
- **US-UI-03 (P2)**: depende de la Fase 2; T021 consume `renderPriorityBadge` de T003.
- **US-UI-04 (P2)**: depende de la Fase 2; T027 consume `renderPriorityBadge` de T003. Comparte `index.html` y `src/styles.css` con US1/US3, por lo que se ejecuta después de ellas si hay un solo implementador.
- **US-UI-05 (P3)**: depende de la Fase 2; T035/T038 consumen `activityTypeLabel` de T036.
- **US-UI-06 (P2)**: depende de la Fase 2; T049–T054 son propios de `src/theme.js`, `index.html`, `src/app.js` y `src/styles.css`. Comparte `index.html`, `src/styles.css` y `src/app.js` con las historias anteriores, por lo que se ejecuta después de la Fase 8 si hay un solo implementador. No depende de `renderPriorityBadge` ni de `activityTypeLabel`.

### Archivos compartidos (no paralelizar entre sí)

| Archivo | Tareas que lo editan |
|---|---|
| `src/styles.css` | T002, T005, T006, T007, T008, T012, T013, T022, T029, T034, T039, T041, T042, T052, T053, T054 |
| `index.html` | T009, T019, T026, T033, T050 |
| `src/app.js` | T035, T051 |
| `src/theme.js` | T049 |
| `src/components/dashboard.js` | T003 (extracción), T021, T042 |
| `tests/unit/theme.test.js` | T046 |
| `tests/integration/theme-toggle.test.js` | T047 |
| `tests/integration/ui-shell.test.js` | T004, T048 |
| `tests/integration/accessibility.test.js` | T041, T048 |
| `tests/integration/activities.test.js` | T032 |
| `README.md` | T001, T010, T014, T023, T030, T040, T043, T044, T055, T056, T057, T058 |

### Dentro de cada historia

1. Escribir la prueba y confirmar que falla.
2. Implementar la función pura o el markup.
3. Aplicar los estilos.
4. Ejecutar las pruebas de la historia, corregir y registrar evidencia.

---

## Oportunidades de paralelización

- **Fase 2**: T002 (CSS) y T003 (`ui.js` + prueba unitaria) son paralelas.
- **US-UI-01**: T004 puede escribirse mientras se prepara el CSS; T009 (`index.html`) es paralela a T005–T008 (`styles.css`), pero requiere T008 para validarse.
- **US-UI-03**: T015, T016 y T017 son paralelas entre sí (tres archivos de prueba); T019 (`index.html`), T020 (`stage-distribution.js`) y T021 (`dashboard.js`) son paralelas una vez que T018 exista; T022 (`styles.css`) es secuencial respecto a T019–T021 solo por validación.
- **US-UI-04**: T024 y T025 son paralelas (pruebas en archivos distintos); T027 (`ticket-list.js`), T028 (`data-table.js`) y T029 (`styles.css`) son paralelas entre sí.
- **US-UI-05**: T031 y T032 son paralelas; T034, T035, T036 y T037 son paralelas (archivos distintos); T038 depende de T036; T039 depende de T038.
- **US-UI-06**: T046, T047 y T048 son paralelas (tres archivos de prueba distintos); T049 es la base de implementación; T050 (`index.html`) y T051 (`src/app.js`) pueden prepararse en paralelo una vez que T049 exista; T052, T053 y T054 son secuenciales porque editan `src/styles.css`; T055–T058 son secuenciales de validación.

### Ejemplo de paralelización: US-UI-03

```text
Tarea: "Ampliar tests/unit/crm-metrics.test.js con stageSummaryBars y formatos"
Tarea: "Ampliar tests/integration/stage-distribution.test.js con proporciones y colores"
Tarea: "Ampliar tests/integration/dashboard.test.js con título, KPIs y formatos"
```

```text
Tarea: "Ajustar index.html: título del resumen y ids de tarjetas KPI"
Tarea: "Reescribir src/components/stage-distribution.js con track y barra por monto"
Tarea: "Actualizar src/components/dashboard.js con formatos y data-critical"
```

### Ejemplo de paralelización: US-UI-05

```text
Tarea: "CSS de .form-grid, .form-grid__full y .required-mark"
Tarea: "src/app.js: placeholder de Tipo y etiquetas de tipo en metadatos"
Tarea: "src/crm-rules.js: activityTypeLabel"
Tarea: "src/components/activity-form.js: placeholders y opciones de tipo"
```

---

## Estrategia de implementación

### MVP primero (US-UI-01 + US-UI-02)

Las dos historias P1 concentran la deuda de lectura que afecta a todas las pantallas:

1. Completar Fase 1 y Fase 2.
2. Completar Fase 3 (US-UI-01) y validar contraste, buscador, menú y anchos.
3. Completar Fase 4 (US-UI-02) y validar tarjetas y franjas.
4. **DETENERSE Y VALIDAR**: recorrer `quickstart.md` §4 y §5; demostrar el MVP.

### Entrega incremental

1. Setup + Foundational → base lista.
2. US-UI-01 → demostrar (acciones, menú, buscador, contenedores).
3. US-UI-02 → demostrar (embudo legible).
4. US-UI-03 → demostrar (resumen y KPIs).
5. US-UI-04 → demostrar (bandeja de tickets).
6. US-UI-05 → demostrar (formulario y actividades).
7. Fase 8 → suite, lint, formato, build, rendimiento y recorrido completo.
8. US-UI-06 → demostrar (selector de tema, default oscuro, persistencia y cobertura de superficies).
9. Cierre de US-UI-06 (T055–T058) → repetir suite, lint, formato, build, rendimiento y recorrido en ambos temas.

Cada historia agrega valor sin romper las anteriores; la suite vigente debe seguir en verde en cada incremento. La fase 9 no reescribe las tareas ni evidencias de las fases 1–8: las complementa.

### Estrategia con varios desarrolladores

1. Un responsable completa Setup + Foundational (T001–T003).
2. Después, en paralelo: desarrollador A → US-UI-01; B → US-UI-02; C → US-UI-03.
3. Al liberar `index.html` y `src/styles.css`, sumar US-UI-04 y US-UI-05 con coordinación por archivo (ver tabla de archivos compartidos).
4. Pulido se reparte: disciplina de tokens (T041), limpieza (T042), validación (T043–T045).
5. US-UI-06 se asigna a un responsable con acceso exclusivo a `src/styles.css` e `index.html`; las pruebas T046–T048 pueden escribirse en paralelo antes de T049. La validación final (T055–T058) se ejecuta cuando las ramas de trabajo estén integradas localmente.

---

## Notas

- `[P]` significa archivo distinto y sin dependencia pendiente; si dos tareas tocan `src/styles.css`, `index.html` o `src/app.js`, **no** son paralelas.
- Ninguna tarea modifica entidades comerciales, campos, fórmulas, validaciones ni `schemaVersion`. La única clave nueva de `localStorage` es `crm:theme` (T049/T051); las claves `erp_base_module:*` y las migraciones existentes no se tocan.
- Los ids, `data-*` y listeners listados en `contracts/ui-polish.md` §5 son no regresivos: si una tarea los toca, la prueba correspondiente se actualiza en la misma tarea.
- jsdom no mide contraste ni proporciones reales; el contrato se prueba con clases, atributos, estilos en línea y lectura de CSS, y la medición final se completa en `quickstart.md`. Para el tema se verifica además el atributo `data-theme`, `aria-pressed`, `crm:theme` y la ausencia de `prefers-color-scheme` decidiendo el tema.
- La evidencia de cada incremento se registra en `README.md` con comandos y resultados reales; no se declaran pruebas no ejecutadas.
- Las pruebas existentes acopladas al markup de Actividades, de la tabla o del shell se actualizan, nunca se eliminan.
- El trabajo de esta iteración es local: no se ejecutan `git push` ni commits automáticos; la validación y la evidencia se guardan en el árbol de trabajo.

## Trazabilidad

Esta funcionalidad no usa identificadores `CA-…`: el criterio de aceptación de cada historia son sus **escenarios** en [`spec.md`](spec.md) y los `SC-UI-001…SC-UI-026` de «Criterios de éxito». Esta sección fija **la fase y la prueba de cada historia**; el detalle se lee en cada tarea.

| Historia | Fase (tareas) | Pruebas |
|---|---|---|
| US-UI-01 Leer la interfaz sin esfuerzo | Fase 3 (T004–T010) | `ui-shell.test.js`, `workspace-shell.test.js` |
| US-UI-02 Escanear el embudo comercial | Fase 4 (T011–T014) | `commercial-board.test.js`, `kanban.test.js` |
| US-UI-03 Confiar en el resumen del embudo | Fase 5 (T015–T023) | `crm-metrics.test.js`, `dashboard-empty-state.test.js`, `dashboard.test.js`, `stage-distribution.test.js` |
| US-UI-04 Filtrar y leer tickets sin perder datos | Fase 6 (T024–T030) | `data-table.test.js`, `table-sorting.test.js`, `tickets-inbox.test.js`, `tickets.test.js` |
| US-UI-05 Registrar clientes y actividades con menos fricción | Fase 7 (T031–T040) | `activities.test.js`, `client-drawer.test.js`, `create-edit-delete-client.test.js`, `create-entity.test.js` |
| US-UI-06 Elegir el modo de lectura | Fase 9 (T046–T058) | `accessibility.test.js`, `campaign-catalog.test.js`, `campaign-migration.test.js`, `manage-tabs.test.js`, `storage-migration.test.js`, `storage-v5.test.js`, `storage.test.js`, `theme-toggle.test.js`, `theme.test.js`, `ticket-migration-v4.test.js`, `ui-shell.test.js`, `workspace-shell.test.js` |

**Lectura**

- La Fase 2 (fundacional) prueba el badge de prioridad; la Fase 8 agrupa accesibilidad y verificación transversal.
- US-UI-06 incluye el tema claro/oscuro y su regresión sobre migraciones y almacenamiento, por eso nombra pruebas de otras áreas.
- El vínculo por historia es la etiqueta `US-UI-0N` de la tarea.
