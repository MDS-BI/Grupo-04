---
description: "Lista de tareas de implementación del rediseño de interfaz del CRM"
---

# Tareas: rediseño de interfaz del CRM

**Trazabilidad**: [sección «Trazabilidad» de este archivo](#trazabilidad) · requisitos y criterios por historia en [spec.md](spec.md#32-historias-de-usuario).

**Feature**: `002-crm-ui-refresh`
**Entrada**: [`spec.md`](spec.md), [`plan.md`](plan.md), [`research.md`](research.md), [`data-model.md`](data-model.md), [`contracts/ui-shell.md`](contracts/ui-shell.md), [`quickstart.md`](quickstart.md)
**Prerrequisitos**: `001-crm-module` implementado (29 archivos, 280 pruebas en verde) y revisión 2026-11-28 de esta feature.

**Pruebas**: incluidas por exigencia explícita de la especificación y del Principio II de la constitución (cada primitiva y cada flujo se prueba antes o junto con el código). Las tareas de prueba se escriben primero y deben fallar antes de implementar.

**Organización**: por historia de usuario, en orden de prioridad, para que cada historia sea implementable y verificable de forma independiente. Las fases 7–10 son la entrega transversal `US-UX-05` y la revisión `D1`–`D7`; la fase 11 es el pulido.

**Estado de partida**: `T001`–`T047` están implementadas y marcadas `[X]`. Las tareas pendientes son `T048`–`T072` (con `T049` movida a la fase 7) y las sub-tareas `T063A`, `T063B`, `T063C` y `T067A`, que completan la revisión 2026-11-28.

## Formato: `[ID] [P?] [Historia] Descripción`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes).
- **[Historia]**: `US1` = US-UX-01, `US2` = US-UX-02, `US3` = US-UX-03, `US4` = US-UX-04, `US5` = US-UX-05 (transversal).
- Las rutas son relativas a la raíz del repositorio.

## Convenciones de rutas

- Código: `src/` y `src/components/`.
- Pruebas: `tests/unit/`, `tests/integration/` y `tests/performance/`.
- Documentos: `specs/002-crm-ui-refresh/` y `specs/001-crm-module/`.

## Decisiones de clarificación ya incorporadas

Estas decisiones de `spec.md` condicionan tareas concretas y no admiten reinterpretación durante la implementación:

- Cada fila de tabla ofrece **solo** “Editar”; el borrado vive únicamente en la barra compacta con `#delete-entity` / `#delete-document`.
- El estado vacío de una tabla distingue `no-matches` (CTA “Limpiar filtros”, conserva el texto) de `no-records` (CTA “Nuevo cliente/oportunidad”).
- La confirmación de descarte es un modal propio (`confirm-discard`) de `ui-overlay`; se prohíbe `window.confirm()`.
- La barra de filtros y los chips se montan solo en `#view-search`; los listados “Listado” no los muestran.
- Al vaciar `#global-search-input`, la vista de búsqueda permanece con la pista y conserva los filtros.
- La distribución (`#stage-distribution`) y el tablero (`#commercial-board`) son **dos presentaciones de una sola llamada** a `stageDistribution()`; ninguna tarea puede introducir un segundo cálculo.
- La barra de distribución se escala por **conteo**; el monto se muestra como texto formateado con `formatClp()`.
- El tablero se oculta cuando no hay ninguna oportunidad abierta, aunque existan clientes; la distribución muestra su estado vacío informativo.
- El estado vacío usa **icono en contenedor tenue**, no ilustración figurativa.
- La escala tipográfica es cerrada (12/14/16/20/28 px); ninguna tarea puede añadir un `font-size` fuera de ella.
- La tabla mantiene el encabezado fijo, alinea cifras a la derecha con `tabular-nums` y trunca solo visualmente el texto largo.
- La búsqueda sobre la cabecera oscura tiene estilo explícito y contraste medido; no se confía en el estilo por defecto del navegador.
- La base visual es **neutra** (fondo `#F7F8FA`, superficie `#FFFFFF`, borde `#E4E7EC`, texto `#0F172A`); el verde es acento de CTA, estado activo y dato destacado, nunca fondo de página o de sección.
- Cada bloque usa **una sola señal de elevación**: página plana, sección con borde y solo lo elevado con sombra. Prohibido borde + sombra + radio + franja en el mismo bloque.
- Paddings, gaps y márgenes pertenecen a la escala de 8 px (4/8/12/16/24/32/48/64); no hay valores arbitrarios.
- Botones y campos comparten **un solo vocabulario de clases**, dos tamaños (32/40 px), cuatro variantes y estados `hover`/`active`/`disabled`/`loading`/foco.
- Las transiciones duran 120–160 ms y se anulan con `prefers-reduced-motion: reduce`.
- Bajo 900 px la navegación es un **panel desplegable** con submenús completos; bajo 640 px la tabla se presenta como **tarjetas** por registro. No se admite el rail de iconos sin etiquetas.
- La nota de tema oscuro opcional corresponde a la planificación histórica de `002`; fue sustituida por el selector claro/oscuro de `005` (`crm:theme`, oscuro predeterminado, sin alterar el esquema comercial).
- La grilla de KPIs usa **máximo 4 columnas** con celdas iguales; 8 tarjetas del Panel en 2×4 y 6 de *Soporte* en 4+2. Ningún KPI usa `max-width` individual ni `flex-grow` dispar.
- Los montos se leen como `$0` / `$1.234.567`; “Sin datos” se atenúa y no lleva `tabular-nums`.
- *Tickets por prioridad* son tres *badges* (Alta/Media/Baja) con etiqueta y conteo, nunca una cadena ancha.
- El sidebar expone **un único** `aria-current="page"`; el grupo padre queda expandido pero no activo; *Papelera* vive en el pie.
- Las acciones rápidas son `button.action-card` con icono, estados y microcopy directo; no comparten el tratamiento estático de un KPI.
- La tabla expone `hover`, selección desde la barra compacta y orden con `aria-sort`; no se agrega selección por clic de fila.
- `#brand-name` nunca repite el texto del `<h1>`; el nombre completo del módulo vive solo en el `<h1>`.

---

## Fase 1: Setup (infraestructura compartida)

**Propósito**: dejar la línea base documental y de verificación lista antes de tocar la interfaz.

- [X] T001 Verificar en `specs/001-crm-module/spec.md` que `FR-036` y `CA-06-11` ya apuntan a `specs/002-crm-ui-refresh/spec.md` y que la enmienda está publicada (`0caa9e0`). Si coincide, cerrar sin editar; solo si falta el puntero o el texto, aplicarlo. **No es bloqueante**.
- [X] T002 Ejecutar la línea base `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build`, y registrar en `README.md` la salida real (280 pruebas, 29 archivos) junto con la sección de evidencias de la feature `002`.

---

## Fase 2: Fundacional (prerrequisitos bloqueantes)

**Propósito**: sistema visual, contenedor de overlays y primitiva de diálogo accesible que comparten todas las historias.

**⚠️ CRÍTICO**: ninguna historia puede empezar hasta completar esta fase.

- [X] T003 [P] Añadir en `index.html` el contenedor único `<div id="overlay-root"></div>` al final de `<body>`, fuera de `.workspace`, según `contracts/ui-shell.md` §2.
- [X] T004 [P] Ampliar `src/styles.css` con los tokens del sistema visual (`--radius-lg`, `--radius-xl`, `--shadow-sm`, `--shadow-md`, escala tipográfica cerrada `--text-xs` 12 px, `--text-sm` 14 px, `--text-base` 16 px, `--text-lg` 20 px, `--text-xl` 28 px, pesos 400/500/600, `--text-muted: #52606F`), `:focus-visible` global, `.req` para campos obligatorios y etiquetas de formulario en peso 500, según `contracts/ui-shell.md` §6. Normalizar los `font-size` existentes a la escala y dejar `clamp()` solo en el `h1` del panel (`NFR-UX-006`, `FR-UX-012`).
- [X] T005 Escribir primero `tests/unit/ui-overlay.test.js` con apertura, cierre con Esc, clic en velo, `returnFocus`, trampa de foco con Tab/Shift+Tab, confirmación por `isDirty`, pila de dos overlays y `aria-modal`; incluir el modal `confirm-discard` con “Descartar”/“Seguir editando” y comprobar que `window.confirm` no se invoca.
- [X] T006 Implementar `src/components/ui-overlay.js` con la API `openOverlay`, `closeOverlay`, `getTopOverlay` y `hasDirtyOverlay`, `role="dialog"`, `aria-modal="true"`, `aria-labelledby` a `#overlay-title`, pila en memoria, variante `modal` para `confirm-discard` y bloqueo de fondo sin `inert` (jsdom).
- [X] T007 [P] Crear `src/components/ui.js` con primitivas de presentación reutilizables: cabecera de tarjeta con icono SVG en línea, **estado vacío con icono en contenedor circular tenue** parametrizado por `reason`/CTA, chip `aria-pressed`, badge y monograma decorativo (`aria-hidden="true"`), sin lógica de dominio.
- [X] T008 Añadir a `src/styles.css` los estilos de overlay, drawer (`data-variant="drawer"`, 480 px), modal centrado, velo, pantalla completa bajo 640 px y variantes `.btn-primary`, `.btn-secondary`, `.btn-ghost` y `.btn-danger`; depende de T004.

**Checkpoint**: `npm test -- --run tests/unit/ui-overlay.test.js` en verde y el shell visual no cambia todavía el comportamiento de `001`.

---

## Fase 3: US-UX-01 — Navegar y buscar desde cualquier vista (Prioridad: P1) 🎯 MVP

**Meta**: búsqueda global única en la cabecera, barra lateral sin entrada “Buscar”, submenús “Listado / Nuevo” generados desde `ModuleConfig`, vista activa con `aria-current`, guardián de cambios con modal propio y comportamiento estable al vaciar el criterio.

**Prueba independiente**: desde el panel, escribir `CLI-DEMO-003` en `#global-search-input` y llegar a `#view-search` con resultados; expandir Clientes y Oportunidades y ver “Listado / Nuevo”; abrir “Nuevo” y ver el drawer vacío; comprobar que la barra lateral no contiene “Buscar”; vaciar el criterio y verificar que la vista permanece con la pista y los filtros intactos; provocar un cambio sin guardar y comprobar el modal `confirm-discard`.

### Pruebas de US-UX-01 ⚠️

- [X] T009 [P] [US1] Crear `tests/integration/ui-shell.test.js` con `#global-search-input` (navegación a `#view-search` al escribir), búsqueda sin criterio (permanece en la vista, muestra la pista, no lista ni borra filtros), ausencia de `#nav-search`, submenús `aria-expanded`/`aria-controls`, entradas `data-mode="list|new"`, `aria-current` único y confirmación con el modal `confirm-discard` al navegar con cambios sin guardar (`CA-UX-01-01…08`).
- [X] T010 [P] [US1] Migrar a `#global-search-input` los archivos `tests/integration/workspace-shell.test.js`, `tests/integration/search-entities.test.js`, `tests/integration/search-clients.test.js`, `tests/integration/tickets.test.js`, `tests/integration/custom-fields.test.js`, `tests/integration/manage-document.test.js`, `tests/integration/manage-tabs.test.js` y `tests/integration/relabeling.test.js`, conservando sus aserciones de resultados y sin recortar cobertura; sustituir toda pulsación de `#nav-search` por foco e `input` directo en `#global-search-input`.
- [X] T011 [P] [US1] Migrar a `#global-search-input` `tests/integration/critical-journey.test.js`, `tests/unit/security-render.test.js` y `tests/performance/search-performance.test.js`; `tests/integration/dashboard.test.js` se migra **una sola vez** en T041 (US4); `tests/integration/accessibility.test.js` se cubre en T020.

### Implementación de US-UX-01

- [X] T012 [US1] Reestructurar `index.html`: `header.topbar` con marca, `<input type="search" id="global-search-input">` con `aria-label` de terminología CRM, icono de lupa decorativo, ancho máximo 480 px y `#topbar-primary-action`; convertir Clientes y Oportunidades en `button.nav-section[data-module]` con `aria-expanded`/`aria-controls`; eliminar `#nav-search` y el `#search-input` de `#view-search`.
- [X] T013 [US1] Implementar en `src/components/shell.js` la generación de `ul.nav-submenu` y `button.nav-subitem[data-module][data-mode]` desde `ModuleConfig` (etiquetas “Listado” y “Nuevo”), con `aria-expanded` real y sin “Reportes”.
- [X] T014 [US1] En `src/app.js` conectar `#global-search-input`: al evento `input` ejecutar `showModule('search', { skipHistory: false })` y `refreshSearch()`, conservar el criterio al navegar y volver, y al quedar vacío mantener `#view-search` con la pista “Escribe para buscar” sin listar resultados ni borrar filtros; adaptar `src/components/search-bar.js` manteniendo `readSearchFilters()`.
- [X] T015 [US1] Extraer en `src/app.js` la confirmación de descarte de `showModule()` a `confirmDiscardChanges()`, que abre `confirm-discard` en `ui-overlay`, y usarla en `showModule()`, `onLocationChange()` y `hashchange`/`popstate`, restaurando la vista anterior con “Seguir editando” (`CA-UX-01-07`, `CA-UX-01-08`).
- [X] T016 [US1] En `src/app.js` marcar exactamente un elemento activo con `aria-current="page"` (grupo o subitem según la vista y el modo) y manejar `data-mode="new"` en los subitems y en `#topbar-primary-action` para abrir el drawer del módulo con formulario vacío y foco en el primer campo.
- [X] T017 [US1] Eliminar las referencias residuales en `src/app.js` y `src/components/search-results.js` al input de la vista (`search-input`), incluyendo `opts.focusSearch`, y dejar el foco inicial en `#global-search-input` cuando la vista sea `search`.

**Checkpoint**: `npm test -- --run` completo en verde; US-UX-01 verificable sin depender de las otras historias. Las tareas `T049`, `T059` y `T062` completan la cabecera y el sidebar de esta historia en la fase 7–8.

---

## Fase 4: US-UX-02 — Registrar y editar sin abandonar la lista (Prioridad: P1)

**Meta**: alta y edición de cliente, oportunidad y ticket en drawer lateral; validaciones existentes dentro del drawer; modal propio de descarte; alta de cliente al vuelo que actualiza el selector sin perder el formulario de oportunidad.

**Prueba independiente**: desde Clientes → Listado, abrir “Nuevo”, guardar un cliente válido y ver la fila sin recargar; editar con la acción “Editar” de la fila y comprobar que el borrado no está en la fila; en Oportunidades sin clientes, usar “Crear cliente ahora” y comprobar que el cliente queda seleccionado y se conservan asunto, folio, fechas y monto; cerrar con cambios y verificar el modal `confirm-discard`; comprobar Tab, Shift+Tab, Esc y devolución de foco.

### Pruebas de US-UX-02 ⚠️

- [X] T018 [P] [US2] Crear `tests/integration/client-drawer.test.js` con apertura desde “Nuevo cliente” y desde la acción “Editar” de la fila, formulario vacío y foco inicial, guardado con fila nueva, edición conservando `id`/`entity_id`, modal `confirm-discard` al cerrar con Esc/velo/Cancelar con “Seguir editando”/“Descartar”, errores dentro del drawer con foco en el primero y retorno de foco (`CA-UX-02-01…07`, `CA-UX-02-10`).
- [X] T019 [P] [US2] Crear `tests/integration/quick-create-client.test.js` con el flujo “Crear cliente ahora”: cliente creado y seleccionado en `#document-entity`, formulario de oportunidad intacto, cancelación sin registros y datos inválidos sin crear (`CA-UX-02-08`, `CA-UX-02-09`).
- [X] T020 [P] [US2] Ampliar `tests/integration/accessibility.test.js` y `tests/integration/tickets.test.js` con `role="dialog"`, `aria-modal`, trampa de foco del drawer de oportunidad/ticket, `confirm-discard` apilado sobre el drawer, dos overlays apilados y devolución del foco al disparador correcto. Añadir el caso del detalle de cliente: resumen en dos columnas y apertura del drawer de ticket con el cliente preseleccionado (`CA-UX-02-12`).

### Implementación de US-UX-02

- [X] T021 [US2] En `src/app.js` trasladar las tarjetas existentes `#entity-form`, `#document-form` y `#ticket-form` al drawer con `openOverlay({ content })` en el momento de abrir y devolverlas a su contenedor original al cerrar, sin reescribir formularios ni ids; abrir la edición desde la acción “Editar” de la fila y desde “Nuevo”.
- [X] T022 [US2] En `src/app.js` integrar `isDirty` con el indicador `dirty` existente y aplicar `confirmDiscardChanges()` al cerrar con Esc, velo, “Cancelar” y al navegar; “Seguir editando” conserva los datos y “Descartar” cierra sin persistir ni mostrar éxito (`FR-UX-005`, `CA-UX-02-04`).
- [X] T023 [P] [US2] Crear `src/components/quick-create-client.js` con el modal de alta mínima (nombre, código, tipo, responsable y origen obligatorios; correo y teléfono opcionales) reutilizando `validateClient` y `addEntity`, sin reglas nuevas.
- [X] T024 [US2] En `src/app.js` sustituir el bloqueo de `#document-no-clients` por la CTA “Crear cliente ahora” conectada a `quick-create-client`, actualizar y seleccionar `#document-entity` tras guardar y conservar todos los campos escritos del formulario de oportunidad; al cancelar, no alterar el formulario.
- [X] T025 [US2] Enfocar el primer campo con error dentro del drawer tras un envío inválido, asociando los mensajes existentes con `aria-describedby` (`CA-UX-02-05`), y ajustar `src/components/entity-detail.js` para conservar el resumen en dos columnas existente y añadir el acceso al drawer de ticket con el cliente preseleccionado (`CA-UX-02-12`).

**Checkpoint**: US-UX-01 y US-UX-02 funcionan de forma independiente; la suite completa sigue en verde.

---

## Fase 5: US-UX-03 — Encontrar y comparar registros (Prioridad: P1)

**Meta**: tablas accesibles ordenables con monograma, acción “Editar” por fila, barra compacta heredada para el borrado, estados vacíos contextuales, orden por defecto estable y barra de filtros colapsable con chips sincronizados solo en la vista de búsqueda.

**Prueba independiente**: buscar clientes, ordenar por responsable en ambos sentidos y comprobar `aria-sort`; verificar que cada fila solo ofrece “Editar” y que el borrado sigue en la barra compacta; activar dos chips y ver contador, resultados y sincronización con los `<select>`; pulsar “Limpiar” y comprobar que el texto de búsqueda permanece; provocar “sin coincidencias” y “sin registros” y verificar la CTA correspondiente; confirmar que “Listado” no muestra filtros; repetir con teclado.

### Pruebas de US-UX-03 ⚠️

- [X] T026 [P] [US3] Crear `tests/unit/data-table.test.js` con orden ascendente/descendente, `aria-sort` en la columna activa, valores vacíos al final en ambos sentidos, orden estable, `<caption>` no vacío, contenedor `.table-wrap` con `role="region"`/`aria-label`/`tabindex="0"`, encabezado dentro de `<thead>`, declaración de columnas numéricas y render de la acción “Editar” sin acción de borrado.
- [X] T027 [P] [US3] Crear `tests/integration/table-sorting.test.js` con tablas de clientes y oportunidades, columnas de `contracts/ui-shell.md` §3, monograma con iniciales `aria-hidden`, orden por defecto (nombre y folio ascendente), `button[data-action="edit"]` con `aria-label` que abre el drawer y ausencia de borrado por fila; comprobar estructura de encabezado fijo, contenedor desplazable y columnas numéricas (`CA-UX-03-01…12`). Comprobar que `#edit-entity`, `#delete-entity`, `#edit-document` y `#delete-document` siguen en la barra compacta con sus ids (la barra se construye en T036A). Migrar `tests/integration/opportunity-lifecycle.test.js` para sustituir `[data-edit-document]`/`[data-delete-document]` por la acción “Editar” de fila y `#delete-document` de la barra compacta.
- [X] T028 [P] [US3] Crear `tests/integration/table-empty-state.test.js` con `reason="no-matches"` (hay criterio o filtros: CTA “Limpiar filtros”, conserva el texto y no crea registros) y `reason="no-records"` (sin criterio ni filtros: CTA “Nuevo cliente”/“Nueva oportunidad” que abre el drawer), sin `<tbody>` en ambos casos.
- [X] T029 [P] [US3] Crear `tests/integration/search-filters-chips.test.js` con chips `aria-pressed`, sincronización chip ↔ selector en ambos sentidos, contador `#active-filter-count` con `aria-live`, “Limpiar” sin borrar el criterio, combinación AND (`CA-UX-03-05…08`) y ausencia de barra/chips en los listados “Listado” de Clientes y Oportunidades.
- [X] T030 [P] [US3] Extender `tests/performance/search-performance.test.js` con 20 ordenamientos sobre 500 clientes y 1000 oportunidades, exigiendo al menos 19 de 20 bajo 500 ms y sin modificar `localStorage` (`NFR-UX-003`).

### Implementación de US-UX-03

- [X] T031 [P] [US3] Implementar `src/components/data-table.js` con `renderDataTable({ caption, columns, rows, sortKey, sortDirection, onSort, emptyState, selectedKey })`, `.table-wrap` desplazable (`role="region"`, `aria-label`, `tabindex="0"`), `<caption class="sr-only">`, `<th scope="col">`, `aria-sort`, `<tr data-key>`, marca de columna numérica (`data-numeric`), clases de truncado, orden estable, vacíos al final y estado vacío delegado en `ui.js` según `reason`; el componente no conoce el dominio.
- [X] T032 [US3] Reescribir `src/components/entity-list.js` para renderizar la tabla de clientes con monograma, nombre, código, tipo, responsable, origen, próximo contacto y una única acción “Editar” que abre el drawer usando `renderDataTable`, y pasar el `emptyState` correspondiente.
- [X] T033 [P] [US3] Reescribir `src/components/document-list.js` para la tabla de oportunidades con cliente vinculado por `entity_id`, folio, asunto, estado, monto y una única acción “Editar”, sin mezclar oportunidades con clientes y con `emptyState` contextual.
- [X] T034 [P] [US3] Adaptar `src/components/search-results.js` a dos secciones de tabla etiquetadas (clientes y oportunidades) con `<caption>` que describa el filtro activo, acción “Editar” por fila y estado vacío con CTA contextual en lugar de `<tbody>` vacío.
- [X] T035 [P] [US3] Crear `src/components/filter-chips.js` que genere `button.chip[data-filter][data-value]` con `aria-pressed`, escriba en los tres `<select>` existentes, refleje los cambios de los selectores y actualice `#active-filter-count`.
- [X] T036 [US3] Ajustar `index.html`: montar `#search-filters` únicamente dentro de `#view-search` (sin duplicarla en los listados), `#toggle-filters` con `aria-expanded`/`aria-controls`, contenedor de chips, `#active-filter-count` con `aria-live="polite"` y botón `#clear-filters` que no toque `#global-search-input`.
- [X] T036A [US3] Montar la barra compacta de acciones heredada sobre cada tabla: contenedor en `index.html` encima de `.table-wrap`, con el selector de registro (`#edit-entity` / `#edit-document`) y los botones `#delete-entity` / `#delete-document` reubicados **con sus ids, textos y comportamiento de `001`**; la fila sigue ofreciendo solo “Editar”. Añadir a `tests/integration/table-sorting.test.js` asertos de ubicación, selección y borrado con los ids heredados (`CA-UX-02-11`, `FR-UX-013`). Depende de T032 y T033.
- [X] T037 [US3] En `src/app.js` mantener el estado de orden por tabla (clave y dirección), aplicar el orden por defecto, conectar `onSort`, `#toggle-filters`, la sincronización de chips y las CTA de los estados vacíos (`clear-filters` vs. `open-create`), conservar `readSearchFilters()`/`clearSearchFilters()` de `src/components/search-bar.js` y no montar filtros en los listados.

**Checkpoint**: US-UX-03 verificable de forma independiente; búsqueda, orden y filtros bajo presupuesto de 500 ms. Las tareas `T055` y `T069` completan la densidad y los estados de tabla en las fases 7 y 9.

---

## Fase 6: US-UX-04 — Consultar un panel accionable (Prioridad: P2)

**Meta**: estado vacío con icono que oculta banda, distribución y tablero; banda compacta de seis indicadores; distribución por etapa y tablero accionable como dos presentaciones de `stageDistribution()`.

**Prueba independiente**: abrir el panel con `localStorage` vacío y ver icono + CTA “Registra tu primer cliente” sin KPIs, distribución ni tablero; crear datos y comprobar los seis indicadores, las seis filas de la distribución y las seis columnas del tablero con las mismas cifras; marcar una oportunidad como ganada/perdida y ver el recálculo y el ancho de las barras.

### Pruebas de US-UX-04 ⚠️

- [X] T038 [P] [US4] Crear `tests/unit/crm-metrics-stage-distribution.test.js` con un bucket por estado del ciclo de vida, ceros incluidos, orden de `statusLifecycle.statuses`, estado desconocido ignorado y suma de `totalAmount` en el campo `amount`.
- [X] T039 [P] [US4] Crear `tests/integration/dashboard-empty-state.test.js` con `#dashboard-empty-state` visible solo sin clientes ni oportunidades, icono `aria-hidden` dentro de contenedor tenue, CTA `#dashboard-empty-cta` que abre el drawer de cliente y `#crm-stat-grid`, `#stage-distribution` y `#commercial-board` ocultos (`CA-UX-04-01…03`). Incluir los accesos directos `#action-new-entity` y `#action-new-document`: abren el drawer vacío correspondiente sin alterar el almacenamiento (`CA-UX-04-08`).
- [X] T040 [P] [US4] Ampliar `tests/integration/commercial-board.test.js` con el tablero alimentado por `stageDistribution()`, seis columnas con etiqueta/conteo/monto, estados en cero, `.board-scroll` con `role="region"` y `tabindex="0"`, tarjeta `button.commercial-card[data-opportunity-id]` que abre la edición y ocultamiento del tablero sin oportunidades o sin perfil CRM (`CA-UX-04-11`).
- [X] T041 [P] [US4] Migrar `tests/integration/dashboard.test.js`: la banda `#crm-stat-grid` queda `hidden` con almacenamiento vacío, se conservan los asertos de los seis valores calculados en el DOM y se añade la verificación de “Sin datos” en la tasa de cierre. Incluye la migración del foco a `#global-search-input` y el aserto de `hidden` en `#crm-stat-grid`, `#stage-distribution` y `#commercial-board`.

### Implementación de US-UX-04

- [X] T042 [P] [US4] Implementar `stageDistribution(documents, statuses)` en `src/crm-metrics.js` devolviendo `StageBucket[]` (`status`, `count`, `amount`) sin depender de `ModuleConfig`, sin persistir y sin calcular tasas de conversión.
- [X] T043 [US4] Hacer que `src/components/commercial-board.js` consuma `stageDistribution()` conservando su marcado, clases y tarjetas, y oculte `#commercial-board` cuando no haya ninguna oportunidad abierta o el perfil no sea CRM.
- [X] T044 [US4] Modificar `src/components/dashboard.js` para mostrar `#dashboard-empty-state` solo si `entities` y `documents` están vacíos, aplicar `hidden` a `#crm-stat-grid`, `#stage-distribution` y `#commercial-board` en ese caso y mantener el cálculo de los seis indicadores de `FR-024` en cada render.
- [X] T045 [US4] Ajustar `index.html`: añadir `#dashboard-empty-state` envolviendo `#dashboard-empty-hint` (id y texto conservados), icono SVG en línea dentro de `.empty-state__icon`, CTA `#dashboard-empty-cta`, el contenedor `#stage-distribution` antes del tablero y `class="stat-grid kpi-band"` en `#crm-stat-grid`. **T063 migra estas grillas a `.kpi-grid`.**
- [X] T046 [US4] Añadir a `src/styles.css` los estilos de `.kpi-band`/`.kpi`, `.empty-state`, `.empty-state__icon` (contenedor de 72 px con `--accent-soft` e icono de 48 px), `.stage-row`, `.stage-bar` y `.board-scroll`, con contraste ≥ 4.5:1 para `--text-muted` (`#52606F`). **T063 y T066 ajustan `.kpi` a la grilla de 4 columnas y a la jerarquía de superficies.**
- [X] T047 [US4] En `src/app.js` conectar `#dashboard-empty-cta`, `#action-new-entity` y `#action-new-document` a los drawers vacíos correspondientes (sin cambiar la navegación de `#action-open-entities` ni `#action-find`), y asegurar que `renderDashboard()` recalcule KPIs, distribución y tablero al volver al panel.

**Checkpoint**: las cuatro historias funcionan de forma independiente; el panel vacío nunca muestra seis tarjetas de “0”. Las tareas `T056`–`T058`, `T063` y `T067` completan la presentación de esta historia en las fases 7–9.

---

## Fase 7: Refinamiento gráfico y UI Refresh del Panel (US1 / US3 / US4)

**Propósito**: convertir el rediseño estructural en una interfaz densa y moderna, y cerrar los defectos `D2`–`D4` y `D6` del Panel y la cabecera, sin añadir dependencias ni tocar el modelo de datos. **Se ejecuta después de las historias que tocan cada archivo** y antes de `T050`, `T051`, `T053` y `T054`.

- [X] T055 [P] [US3] Añadir a `src/styles.css` el estilo de tabla densa: `.table-wrap` con `overflow-x: auto`, `thead th` con `position: sticky` y fondo opaco, filas de 44–48 px, `[data-numeric]` alineado a la derecha con `font-variant-numeric: tabular-nums`, truncado con `text-overflow: ellipsis` y estado `:hover` de fila. Ampliar `tests/integration/table-sorting.test.js` con aserciones de estructura (`role="region"`, `aria-label`, `tabindex="0"`, columna numérica) y dejar el efecto visual para T051 (`FR-UX-007`, `FR-UX-029`, `CA-UX-03-11`, `CA-UX-03-12`, `CA-UX-06-13`).
- [X] T063A [P] [US4] Ampliar `tests/unit/crm-metrics.test.js` con `formatClp`: `$0`, `$1.234.567`, sin decimales, valores no numéricos o inválidos normalizados a `$0`, sin `NaN` ni `Infinity` (`FR-UX-022`, `CA-UX-06-03`). Se escribe antes de T063C porque la distribución la consume en T056.
- [X] T063C [US4] Implementar `formatClp(value)` en `src/crm-metrics.js` con `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })`, normalizando valores no numéricos o inválidos a `0`. Es la única fuente de formato monetario para KPIs, distribución y tablero. Depende de T063A (`FR-UX-022`, `CA-UX-06-03`).
- [X] T057 [P] [US4] Crear `tests/integration/stage-distribution.test.js` con: `data-mode="rows"` y una fila por estado del ciclo de vida, ceros incluidos; `data-mode="empty"` cuando no hay ninguna oportunidad abierta (solo cerradas o ninguna) con icono SVG `aria-hidden`, título “Sin oportunidades abiertas”, explicación y **sin CTA**; ancho de barra proporcional al conteo; total `0` sin `NaN`; coincidencia exacta de conteos y montos con `#commercial-board` en el mismo render; recálculo tras cambiar una etapa; `hidden` con panel vacío (`CA-UX-04-10…12`, `CA-UX-06-06`). Escribir esta prueba antes de cerrar T056.
- [X] T056 [US4] Crear `src/components/stage-distribution.js` con `renderStageDistribution({ container, buckets, hasOpen })` que escriba `#stage-distribution[data-mode]`: en `empty` pinta estado informativo con icono SVG en línea `aria-hidden`, título “Sin oportunidades abiertas” y explicación breve, sin CTA; en `rows` pinta una `.stage-row` por bucket con etiqueta, conteo, `formatClp(amount)` y `.stage-bar` `aria-hidden` con ancho `count / total` (estados en cero miden `0`, sin división por cero). No conoce `ModuleConfig`, no persiste y no calcula tasas. Depende de T057 y T063C (`FR-UX-024`, `CA-UX-06-06`).
- [X] T058 [US4] Ajustar `index.html`, `src/styles.css` y `src/components/dashboard.js`: montar `#stage-distribution` entre la banda de indicadores/Soporte y el tablero; envolver `#commercial-columns` en `.board-scroll` (`role="region"`, `aria-label`, `tabindex="0"`) con seis columnas en una sola fila de desplazamiento horizontal (se elimina la grilla de tres por fila); calcular **una sola vez** `const buckets = stageDistribution(documents, statuses)` y `hasOpen` con los estados abiertos en `dashboard.js`, y pasar los mismos `buckets` a `renderStageDistribution()` y `renderCommercialBoard(..., { buckets })`, conservando el marcado del tablero. Añadir los estilos `.stage-row`, `.stage-bar` y `.board-scroll` (`FR-UX-011`, `FR-UX-024`, `CA-UX-04-10`, `CA-UX-06-06`).
- [X] T049 [US1] Unificar el título de vista y limpiar referencias muertas: en `index.html` dejar el nombre completo del módulo **solo** en el `<h1>` de cada vista (`#dashboard-heading` y los `h1` de módulo); `#brand-name` pasa a mostrar la marca del producto o el contexto de navegación y nunca el mismo texto; conservar `document.title`. Ajustar `src/components/shell.js` si deriva el texto de marca. Eliminar `#nav-search`, `#search-input`, `opts.focusSearch` y estilos obsoletos en `src/app.js`, `src/components/shell.js`, `src/components/search-results.js`, `src/styles.css` e `index.html`. Cubrir en `tests/integration/panel-refresh.test.js` que `#brand-name` ≠ texto del `<h1>` y ajustar `tests/integration/workspace-shell.test.js`/`tests/integration/dashboard.test.js` si asumían el nombre en la cabecera (`FR-UX-001`, `FR-UX-020`, `CA-UX-06-07`, `CA-UX-06-08`).
- [X] T059 [US1] Fijar en `src/styles.css` el estilo de `#global-search-input` y `#topbar-primary-action` sobre la cabecera oscura: token `--field-on-dark` en `:root`, ancho máximo 480 px, alto 40 px, fondo claro integrado, borde de 1 px, placeholder/texto ≥ 4.5:1, icono de lupa decorativo y `:focus-visible` ≥ 3:1; no usar `#FFFFFF` directo ni un input sin borde. Medir y registrar el contraste real en `README.md` (`FR-UX-001`, `NFR-UX-005`, `CA-UX-06-08`).

**Checkpoint**: `npm test -- --run` en verde con las 280 pruebas heredadas y las nuevas; `npm run lint`, `npm run format:check` y `npm run build` sin errores; distribución y tablero con las mismas cifras; `#stage-distribution` nunca aparece como rectángulo vacío.

---

## Fase 8: Identidad visual neutra y grilla de KPIs (US1 / US4 / US5)

**Propósito**: retirar el tinte verde global, dejar una base neutra con acento reservado y cerrar `D1`, `D2`, `D5` y `D7` en tokens, sidebar y tarjetas de KPI. **Se ejecuta después de T004 y de las cuatro historias** y **antes de T050, T051, T053 y T054**.

- [X] T060 [US5] Neutralizar la paleta en `:root`: `--bg` `#F7F8FA`, `--surface` `#FFFFFF`, `--border` `#E4E7EC`, `--board-column` `#E6EDE9`, `--text` `#0F172A`, `--text-muted` `#52606F`, `--accent` `#0F766E`, `--accent-soft` `#E6F4F1`, `--danger` `#B42318`, `--chrome-bg` `#123C36`, `--field-on-dark` `#EEF3F1`, `--priority-medium` `#B54708`, `--priority-soft` `#FDF2E4`. Conservar el verde solo en CTA, estado activo, dato destacado y chrome de cabecera/sidebar. Mover a `:root` cualquier hexadecimal que hoy viva en reglas, incluido el bloque `.crm` de `src/styles.css`, para que `NFR-UX-009` sea verificable con una búsqueda de texto (`FR-UX-014`, `FR-UX-030`, `CA-UX-05-01`, `CA-UX-06-12`).
- [X] T061 [US5] Añadir los detalles nativos en `:root`/`body` de `src/styles.css`: `accent-color: var(--accent)`, `::selection` con acento tenue, `color-scheme: light` (o `light dark` si se entrega T072), `caret-color` y scrollbar fina (`scrollbar-width: thin`, `scrollbar-color`) con degradación a los valores por defecto. Sin JavaScript ni dependencias (`FR-UX-028`, `CA-UX-06-12`).
- [X] T062 [US1] Corregir el sidebar: en `src/components/shell.js` implementar `syncNavState(activeView)` (función única que limpia `.active` y `aria-current` de todos los ítems y marca exactamente uno: `#nav-dashboard` o el subitem de la vista); el grupo padre queda `aria-expanded="true"` pero **sin** `.active` ni `aria-current`, y los demás grupos se colapsan. En `index.html` envolver *Papelera* en `.sidebar-footer` con divisor visible y alineación al fondo, y dejar los subitems sin márgenes verticales. En `src/styles.css` aplicar fondo tenue `--accent-soft` + indicador de 3 px al ítem activo, etiquetas de sección a `--text-xs` (12 px) con `letter-spacing: 0.08em` y mayúsculas, filas de submenú de 32 px e iconos de 20 px con `stroke-width: 1.75`. En `src/app.js` llamar a `syncNavState()` desde `showModule()` y desde la restauración por hash. Ampliar `tests/integration/workspace-shell.test.js` con un solo `aria-current`, grupo padre sin `.active`, grupos inactivos colapsados, filas de 32 px y *Papelera* en el pie (`FR-UX-002`, `FR-UX-025`, `FR-UX-026`, `CA-UX-06-09`, `CA-UX-06-10`). **T070 reutiliza esta misma función.**
- [X] T063B [P] [US4] Crear `tests/integration/panel-refresh.test.js` con: `#crm-stat-grid` y `#support-stat-grid` usan `.kpi-grid`; 8 tarjetas principales y 6 de *Soporte*; cada tarjeta usa `.kpi` (no `.stat-card` con franja) y no declara estilos inline de sombra o `border-left`; montos con `$` y separador de miles; `Sin datos` con `.kpi__value--missing` y sin `tabular-nums`; `.priority-badges` con tres `.priority-badge` (Alta/Media/Baja) y conteo; `#brand-name` distinto del texto del `<h1>` (`CA-UX-06-01…05`, `CA-UX-06-07`). El efecto visual de superficies se valida en T051. La cobertura de acciones rápidas se añade en T067A.
- [X] T063 [US4] Implementar la grilla de KPIs y los *badges*: en `src/components/dashboard.js` renderizar cada indicador como `.kpi` con `.kpi__value` (`tabular-nums`) y `.kpi__label`; formatear `stat-open-amount` con `formatClp` (creado en T063C); mostrar “Sin datos” con `.kpi__value--missing` en tasa de cierre, SLA y satisfacción cuando falten; sustituir la cadena de prioridades por `.priority-badges` con tres badges (Alta/Media/Baja) y su conteo. En `index.html` cambiar `class="stat-grid"` de `#base-stat-grid`, `#crm-stat-grid` y la grilla de `#support-stat-grid` por `.kpi-grid`, y añadir el contenedor de badges. En `src/styles.css` definir `.kpi-grid` como CSS Grid `repeat(4, minmax(0, 1fr))` desde `900 px`, 2 columnas entre `640 px` y `899 px` y 1 columna bajo `640 px`, con `min-width: 0` y sin `max-width`/`flex-grow` individual; `.kpi` con fondo blanco, borde de 1 px y radio moderado, sin sombra ni franja; `.priority-badges` con `flex-wrap: wrap`. Depende de T063B, T063C, T060 y T044–T046 (`FR-UX-021`, `FR-UX-022`, `FR-UX-023`, `CA-UX-06-01…05`).
- [X] T064 [US5] Fijar `--text-muted: #52606F` y verificar ≥ 4.5:1 sobre los cuatro colores de fondo reales (`--bg` `#F7F8FA`, `--surface` `#FFFFFF`, `--board-column` `#E6EDE9` y `--chrome-bg` `#123C36`), además del placeholder y el anillo de foco de `#global-search-input`. Registrar los pares medidos en `README.md` (`FR-UX-014`, `CA-UX-05-02`, `NFR-UX-008`, `CA-UX-06-17`).

**Checkpoint**: la interfaz no tiene fondo ni sección teñidos de verde; no queda ningún hexadecimal de color fuera de `:root`; el texto secundario cumple AA sobre los cuatro fondos reales; la grilla de KPIs es de 4 columnas, los montos se leen en CLP, las prioridades son tres *badges* y el sidebar tiene un único activo con *Papelera* al pie.

---

## Fase 9: Sistema de superficies, componentes y estados (US3 / US4 / US5)

**Propósito**: convertir la base neutra en un sistema: ritmo de espacio, jerarquía de superficies, componentes unificados, acciones rápidas diferenciadas, movimiento intencional y estados de tabla. **Depende de la Fase 8** y **se ejecuta antes de T050, T051, T053 y T054**.

- [X] T065 [US5] Declarar la escala de espacio `--space-1` 4 px, `--space-2` 8 px, `--space-3` 12 px, `--space-4` 16 px, `--space-5` 24 px, `--space-6` 32 px, `--space-7` 48 px y `--space-8` 64 px, y aplicarla a todos los `padding`, `gap` y `margin` de `src/styles.css`. Cualquier valor intermedio se redondea a la escala (`FR-UX-015`, `FR-UX-030`, `CA-UX-05-03`, `CA-UX-06-12`).
- [X] T066 [US5] Establecer en `src/styles.css` la jerarquía de superficies: `.page` plana (`--bg`, sin borde ni sombra), secciones `.card`/`.commercial-column` con borde de 1 px y sin sombra, y solo `.drawer`, `.modal` y `.popover` con `--shadow-md`. Eliminar la sombra de `.card`, `.stat-card`/`.kpi` y `.action-card`, y cualquier bloque que acumule borde + sombra + radio + franja. Dejar una sola CTA sólida por bloque —cada tarjeta o sección con cabecera propia— y el resto como acciones secundarias con borde fino (`FR-UX-012`, `FR-UX-015`, `FR-UX-021`, `CA-UX-05-04`, `CA-UX-06-01`).
- [X] T067A [P] [US4] Ampliar `tests/integration/panel-refresh.test.js` con las *Acciones rápidas*: cada una es `button.action-card` con `type="button"`, icono SVG `aria-hidden`, microcopy directo (“Registrar oportunidad”, “Crear cliente”, “Abrir clientes”, “Buscar registros”) sin “Registrar un registro de…”, y al activarla abre el drawer/vista correspondiente sin modificar `localStorage` (`CA-UX-04-08`, `CA-UX-06-11`).
- [X] T067 [US4] Unificar botones y campos y diferenciar las acciones rápidas: conservar `.btn` + `.btn-primary`, `.btn-secondary`, `.btn-ghost` y `.btn-danger`, retirar el alias `.primary` migrando todas sus llamadas en `index.html` y `src/`; declarar dos tamaños (`--control-sm` 32 px, `--control-md` 40 px) y estados `:hover`, `:active`, `:disabled`, `[data-loading]` y `:focus-visible`. Convertir `#action-new-entity`, `#action-new-document`, `#action-open-entities` y `#action-find` en `button.action-card` con icono, superficie interactiva, estados `hover`/`active`/foco, sin sombra ni franja; en el perfil CRM usar el microcopy directo y en el genérico el equivalente sin redundancia, eliminando el subtexto redundante de `index.html`. Conservar ids y destinos. Depende de T067A (`FR-UX-016`, `FR-UX-027`, `CA-UX-05-05`, `CA-UX-06-11`, `CA-UX-06-12`).
- [X] T068 [US5] Declarar en `src/styles.css` los tokens de movimiento `--dur-fast: 120ms`, `--dur-base: 160ms` y `--ease-out`, aplicarlos a overlays, hover y foco, y añadir un bloque `@media (prefers-reduced-motion: reduce)` que anule transiciones y animaciones sin cambiar el comportamiento ni el foco (`FR-UX-017`, `CA-UX-05-06`, `NFR-UX-007`, `NFR-UX-011`).
- [X] T069 [US3] Añadir los estados de tabla que faltan: en `src/components/data-table.js` aceptar `selectedKey` y marcar `tr[data-key][data-selected="true"][aria-current="true"]` con `.row-indicator` (`aria-hidden="true"`) y texto `.sr-only` “Registro seleccionado”; en `src/app.js` derivar `selectedKey` del `<select>` de la barra compacta (`#edit-entity` / `#edit-document`) y pasarlo a `renderDataTable` en clientes, oportunidades y resultados; en `src/styles.css` añadir `tr:hover` con fondo tenue, selección con `--accent-soft` e indicador no cromático, y `th[aria-sort="ascending|descending"]` perceptible por peso o borde, no solo por color. No se agrega selección por clic de fila ni se cambia el `<select>`. Ampliar `tests/unit/data-table.test.js` y `tests/integration/table-sorting.test.js` (`FR-UX-007`, `FR-UX-008`, `FR-UX-029`, `CA-UX-06-14`).

**Checkpoint**: todos los espaciados pertenecen a la escala; ninguna tarjeta acumula señales de elevación; no queda la clase `.primary`; las acciones rápidas se distinguen de los KPIs; con `prefers-reduced-motion: reduce` no hay transición alguna; la tabla comunica hover, selección y columna activa.

---

## Fase 10: Responsive y tema opcional (US5)

**Propósito**: cerrar el hueco funcional de navegación bajo 900 px (`FR-UX-002`, `FR-UX-018`) y adaptar la tabla a móvil; el tema oscuro queda como entrega opcional. **Depende de la Fase 9** (tokens y componentes ya unificados).

- [X] T070 [US5] Implementar la navegación desplegable bajo 900 px: botón `#nav-toggle` con `aria-expanded` y `aria-controls`, panel `.sidebar[data-open="true"]` que se abre como capa con fondo de página, submenús “Listado / Nuevo” **completos y etiquetados**, cierre con Esc y con clic fuera, devolución del foco a `#nav-toggle` y desplazamiento bloqueado del fondo. Eliminar el rail de 60 px sin etiquetas. Reutilizar `syncNavState()` de T062. Crear `tests/integration/responsive-nav.test.js` con apertura, `aria-expanded`, Esc, foco devuelto y presencia de los submenús (`FR-UX-018`, `FR-UX-025`, `FR-UX-026`, `CA-UX-05-07`, `CA-UX-06-09`, `CA-UX-06-10`).
- [X] T071 [US5] Presentar la tabla como tarjetas bajo 640 px: `.data-table` en modo bloque con una tarjeta por `<tr>`, etiqueta de columna visible por celda (`data-label` o `::before` con el texto del `th`), sin desplazamiento horizontal forzado y conservando `<caption>`, `aria-sort` y la acción “Editar”. Ampliar `tests/integration/table-sorting.test.js` con la estructura de etiquetas por celda (`FR-UX-018`, `CA-UX-05-08`, `CA-UX-06-15`).
- [X] T072 [US5] Entrega histórica opcional de tema por tokens conforme al alcance original de `002`. **Contrato vigente supersedido**: el selector explícito, las paletas claras/oscuras y la persistencia independiente están en `specs/005-crm-ui-polish/`; no usar `prefers-color-scheme` para determinar el tema actual.

**Checkpoint**: a 768 px la navegación expone “Listado / Nuevo” completos con foco y Esc correctos; a 390 px cada fila es una tarjeta con etiquetas y sin scroll horizontal forzado; el tema oscuro se entrega con contraste medido o queda declarado pendiente, nunca reportado como cumplido.

---

## Fase 11: Pulido y aspectos transversales

**Propósito**: evidencias reales, limpieza y validación completa de la iteración.

**Nota de numeración**: `T048` y `T050`–`T054` se ejecutan al final, después de `T055`–`T072`; `T049` se ejecuta en la fase 7 con la cabecera. El orden real de ejecución es el de las fases, no el numérico.

- [X] T048 [P] Documentar en `README.md` los datos sintéticos usados, las capturas/mediciones de responsive y contraste y el estado real de cada historia, sin declarar cumplido lo no verificado (`NFR-UX-014`).
- [X] T050 Ejecutar `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build`, corregir cualquier regresión hasta dejar las cuatro órdenes sin errores (incluidas las 280 pruebas heredadas) y anotar la salida real en `README.md` (`NFR-UX-016`, `SC-UX-003`).
- [ ] T051 [P] Ejecutar el recorrido manual de `specs/002-crm-ui-refresh/quickstart.md` escenarios 1–5 con teclado, a 1440/1024/768/390 px y con verificación de contraste, registrando dimensiones y navegador en `README.md`; incluir el modal `confirm-discard`, la acción “Editar” por fila, los dos estados vacíos de tabla, la navegación desplegable a 768 px, la tabla como tarjetas a 390 px, la grilla de KPIs de 4 columnas, los montos CLP, los *badges* de prioridad, el estado vacío de la distribución, el activo único del sidebar y las acciones rápidas. Cronometrar cinco altas de cliente desde formulario vacío con datos sintéticos y registrar mediana y rango para `SC-UX-002`.
- [X] T052 [P] Ejecutar la validación de rendimiento de `specs/002-crm-ui-refresh/quickstart.md` (20 búsquedas y 20 ordenamientos sobre 500/1000 registros) y registrar equipo, navegador y tiempos en `README.md` (`NFR-UX-003`, `SC-UX-005`).
- [X] T053 Comparar `localStorage` antes y después de navegar, ordenar, filtrar y consultar el panel (mismas claves comerciales y mismo `schemaVersion`, sin totales nuevos) y registrar la comparación en `README.md` (`SC-UX-006`, `CA-UX-06-19`). La preferencia `crm:theme` se agregó después en `005` y no es una escritura de esta feature.
- [X] T054 Revisar la coherencia documental entre `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/ui-shell.md`, `quickstart.md`, `tasks.md` y la enmienda de `specs/001-crm-module/spec.md`; actualizar el contrato y sus pruebas en la misma tarea si cambió algún id, y dejar registrados en `README.md` los resultados de `SC-UX-007`, `SC-UX-009`, `SC-UX-010`, `SC-UX-011`, `SC-UX-012`, `SC-UX-013`, `SC-UX-014`, `SC-UX-015` y `SC-UX-016`. Incluir la auditoría de `SC-UX-007`: búsqueda de `font-size` en `src/styles.css` y recorrido de las cuatro vistas confirmando que solo existen los cinco tamaños de la escala más el `clamp()` del `h1` del panel, y la auditoría `DS-UX-01…06` (`.primary`, hex fuera de `:root`, escalas, superficies, color como única señal).

---

## Dependencias y orden de ejecución

### Grafo de historias

```text
Setup (T001–T002)
  └─ Fundacional (T003–T008)
       ├─ US1 (T009–T017) ──┬─ T049 título único
       │                    ├─ T059 buscador sobre cabecera oscura
       │                    └─ T062 sidebar con activo único
       ├─ US2 (T018–T025)
       ├─ US3 (T026–T037) ──┬─ T055 densidad de tabla
       │                    └─ T069 estados de tabla
       └─ US4 (T038–T047) ──┬─ T063A → T063C ─┐
                            ├─ T057 ──────────┴→ T056 → T058 distribución
                            ├─ T063B → T063 grilla/CLP/badges
                            └─ T067A → T067 acciones rápidas

(US1–US4 completas)
  └─ US5 (T060–T061, T064–T066, T068, T070–T072)
       └─ Pulido (T048, T050–T054)
```

Las flechas `→` indican dependencia de ejecución. `T049`, `T059` y `T062` pertenecen a US1 pero se ejecutan en las fases 7–8, cuando ya existen la cabecera y el shell. US5 consume los tokens y componentes de las cuatro historias; el pulido mide el resultado de todas las fases.

### Dependencias por fase

- **Setup (Fase 1)**: sin dependencias. T001 es una verificación no bloqueante: la enmienda de `001` ya está publicada.
- **Fundacional (Fase 2)**: depende de T001–T002 y **bloquea** las cuatro historias.
- **US1, US2, US3 (Fases 3–5)**: dependen de la Fase 2. US1 es el MVP.
- **US4 (Fase 6)**: depende de la Fase 2; su CTA reutiliza el drawer de US2, por lo que en la práctica se completa después de US2.
- **Fase 7 (T055–T059, T063A, T063C)**: depende de T031–T033 (tabla), T042–T044 (métricas y panel), T012 (cabecera) y T015 (modal de descarte). T063A se escribe antes de T063C; T063C alimenta T056; T057 se escribe antes de cerrar T056; T058 depende de T056/T057; T049 y T059 comparten `index.html`/`src/styles.css` y se ejecutan en secuencia. **T050, T051, T053 y T054 se ejecutan después de esta fase.**
- **Fase 8 (T060–T064)**: depende de T004 y de que las cuatro historias estén implementadas, porque reescribe tokens que todas consumen. T060 es la puerta de la fase; T061, T062 y T064 dependen de T060; T063B puede escribirse en paralelo con T061/T062; T063 depende de T063B, T063C (fase 7), T060 y T044–T046.
- **Fase 9 (T065–T069)**: depende de T060–T064. T065 y T066 (espacio y superficies) preceden a T067–T069, que reutilizan los tokens ya normalizados. T067A solo toca la prueba y puede ir en paralelo con T065/T066; T067 depende de T067A.
- **Fase 10 (T070–T072)**: depende de T065–T069; T070 reutiliza `syncNavState()` de T062; T070, T071 y T072 comparten `src/styles.css` y se ejecutan en secuencia; T072 depende además de T064 y es opcional.
- **Pulido (Fase 11)**: depende de todas las historias y de las fases 7, 8, 9 y 10. **T048 y T050–T054 se ejecutan al final**, porque miden el resultado de esas fases.

### Dependencias entre historias

- **US-UX-01 (P1)**: independiente tras la Fase 2. T015 (modal `confirm-discard`) depende de `ui-overlay` (T006); T049 (título único), T059 (buscador sobre cabecera oscura) y T062 (sidebar con activo único) completan su aceptación visual sin depender de US2–US4.
- **US-UX-02 (P1)**: independiente tras la Fase 2; reutiliza `confirmDiscardChanges()` de T015 y el drawer de `ui-overlay`.
- **US-UX-03 (P1)**: independiente tras la Fase 2; reutiliza `readSearchFilters()` y la acción “Editar” abre el drawer de US2. T055 (densidad) y T069 (estados) completan su aceptación visual.
- **US-UX-04 (P2)**: independiente en cálculo (`stageDistribution`), pero su CTA “Registra tu primer cliente” y los accesos directos reutilizan el drawer de US2. T056–T058 (distribución), T063 (grilla/CLP/badges) y T067 (acciones rápidas) completan su presentación.
- **US-UX-05 (transversal)**: T060–T061, T064–T066, T068 y T070–T072 aplican el sistema visual, la accesibilidad y el responsive; no cambian el modelo de datos ni `localStorage`.
- **Fases 7–10**: son transversales y no pertenecen a una sola historia; ninguna cambia el modelo de datos ni `localStorage`. T060 bloquea a T061–T064; T065–T066 bloquean a T067–T069; T070, T071 y T072 comparten `src/styles.css` y no se paralelizan.

### Dentro de cada historia

1. Las pruebas se escriben y fallan antes de la implementación (T009–T011, T018–T020, T026–T030, T038–T041, T057, T063A, T063B, T067A).
2. Primero las primitivas compartidas, después los componentes de dominio y al final el cableado en `src/app.js` e `index.html`.
3. Ninguna historia se declara terminada con la suite en rojo.

### Oportunidades de paralelización

- T003 y T004 son paralelizables (archivos distintos).
- T007 es paralelizable con T005–T006 (archivo nuevo).
- En US1: T009, T010 y T011 en paralelo (archivos distintos); T012 (`index.html`) y T013 (`shell.js`) pueden ejecutarse en paralelo; T014–T017 son secuenciales por editar `src/app.js`.
- En US2: T018, T019 y T020 en paralelo; T023 (`quick-create-client.js`) en paralelo con T021–T022.
- En US3: T026–T030 en paralelo; T031 en paralelo con T026–T030; después T032–T035 en paralelo (archivos distintos); T036, T036A y T037 secuenciales por editar `index.html` y `src/app.js`.
- En US4: T038–T041 en paralelo; T042 en paralelo; T043–T047 secuenciales por dependencia.
- En Fase 7: T055, T063A y T057 son paralelizables (archivos distintos: `src/styles.css` + prueba de tabla, `tests/unit/crm-metrics.test.js` y `tests/integration/stage-distribution.test.js`); T063C depende de T063A y T056 depende de T057 y T063C (las pruebas se escriben primero). T058 y T049/T059 comparten `index.html`/`src/styles.css` y se ejecutan en secuencia.
- En Fase 8: T063B puede escribirse en paralelo con T061/T062 (archivo de prueba distinto). T061, T062, T063 y T064 comparten `src/styles.css` y se ejecutan en secuencia después de T060.
- En Fase 9: T067A en paralelo con T065–T066 (solo prueba); T065 y T066 comparten `src/styles.css` y se ejecutan en secuencia; T067, T068 y T069 también tocan `styles.css`/`index.html`.
- En Fase 10: T070, T071 y T072 comparten `src/styles.css` y se ejecutan en secuencia; T072 es opcional.
- Pulido: T048, T051 y T052 pueden prepararse en paralelo, pero sus escrituras en `README.md` se serializan; T050, T053 y T054 dependen de las historias entregadas y de las fases 7–10.

---

## Ejemplo paralelo: US-UX-01

```bash
# Pruebas de la historia (archivos distintos)
Task: "Crear tests/integration/ui-shell.test.js"
Task: "Migrar workspace-shell, search-entities, search-clients y tickets a #global-search-input"
Task: "Migrar critical-journey, security-render y search-performance"

# Shell y navegación en paralelo
Task: "Reestructurar index.html: topbar, submenús, sin #nav-search"
Task: "Generar submenús desde ModuleConfig en src/components/shell.js"
```

## Ejemplo paralelo: US-UX-02

```bash
# Pruebas de la historia (archivos distintos)
Task: "Crear tests/integration/client-drawer.test.js con modal confirm-discard"
Task: "Crear tests/integration/quick-create-client.test.js"
Task: "Ampliar accessibility y tickets con overlays apilados"

# Componentes de flujo
Task: "Crear src/components/quick-create-client.js"
```

## Ejemplo paralelo: US-UX-03

```bash
# Primitiva, pruebas y estado vacío
Task: "Crear tests/unit/data-table.test.js"
Task: "Implementar src/components/data-table.js"
Task: "Crear tests/integration/table-sorting.test.js"
Task: "Crear tests/integration/table-empty-state.test.js"
Task: "Crear tests/integration/search-filters-chips.test.js"

# Componentes de tabla y chips (archivos distintos)
Task: "Tabla de clientes en src/components/entity-list.js"
Task: "Tabla de oportunidades en src/components/document-list.js"
Task: "Tablas de resultados en src/components/search-results.js"
Task: "Chips sincronizados en src/components/filter-chips.js"
```

## Ejemplo paralelo: US-UX-04

```bash
Task: "tests/unit/crm-metrics-stage-distribution.test.js"
Task: "tests/integration/dashboard-empty-state.test.js"
Task: "Ampliar tests/integration/commercial-board.test.js"
Task: "Migrar tests/integration/dashboard.test.js"
Task: "Implementar stageDistribution() en src/crm-metrics.js"
```

## Ejemplo paralelo: Fase 7 (UI Refresh del Panel)

```bash
# Archivos distintos: componente, prueba y estilo de tabla
Task: "Crear src/components/stage-distribution.js con modos empty/rows"
Task: "Crear tests/integration/stage-distribution.test.js"
Task: "Estilo de tabla densa en src/styles.css + ampliación de table-sorting.test.js"

# Secuenciales: comparten index.html / styles.css / app.js
Task: "Montar #stage-distribution y .board-scroll y unificar la llamada a stageDistribution()"
Task: "Título de vista único y limpieza de referencias muertas"
Task: "Estilo de #global-search-input sobre la cabecera oscura"
```

## Ejemplo paralelo: Fases 8–10

```bash
# Fase 8 — T060 primero; luego estas pruebas en paralelo
Task: "tests/unit/crm-metrics.test.js: formatClp"
Task: "tests/integration/panel-refresh.test.js: grilla, CLP, badges y título"
Task: "Detalles nativos en :root (accent-color, ::selection, scrollbar)"

# Fase 9 — prueba de acciones rápidas en paralelo con los tokens
Task: "Escala --space-1…8 y superficies en src/styles.css"
Task: "Ampliar tests/integration/panel-refresh.test.js con button.action-card y microcopy"

# Fase 10 — secuenciales: comparten src/styles.css
Task: "Navegación desplegable < 900 px + tests/integration/responsive-nav.test.js"
Task: "Tabla como tarjetas < 640 px + ampliación de table-sorting.test.js"
```

---

## Estrategia de implementación

### MVP primero (US-UX-01 + primitivas)

1. Completar Fase 1 (T001–T002) y Fase 2 (T003–T008).
2. Completar Fase 3 (US-UX-01, T009–T017).
3. **DETENERSE y VALIDAR** con `npm test -- --run` y el Escenario 1 de `quickstart.md`.
4. Demostrar la búsqueda global, la navegación con submenús y el modal de descarte como primer incremento.

### Entrega incremental

1. Setup + Fundacional → base lista.
2. US-UX-01 → MVP demostrable (búsqueda y navegación).
3. US-UX-02 → alta/edición en drawer, incluido el alta al vuelo y el modal de descarte.
4. US-UX-03 → tablas con “Editar”, estados vacíos contextuales, orden, densidad y chips.
5. US-UX-04 → panel accionable con distribución y tablero.
6. Fase 7 → refinamiento gráfico y UI Refresh: tabla densa, distribución con estado vacío, tablero en scroll horizontal, título único y búsqueda sobre cabecera oscura.
7. Fase 8 → identidad neutra: paleta sin tinte, sidebar con activo único, grilla de KPIs de 4 columnas, CLP, *badges* de prioridad y contraste corregido.
8. Fase 9 → sistema: escala de espacio, superficies, botones y campos unificados, acciones rápidas diferenciadas, movimiento y estados de tabla.
9. Fase 10 → responsive: navegación desplegable y tabla como tarjetas. El tema opcional original se sustituyó por el selector explícito de `005`.
10. Fase 11 → pulido: evidencias, rendimiento, `localStorage` y documentación.

Cada incremento debe dejar `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build` sin errores antes de pasar al siguiente.

### Estrategia de equipo paralelo

1. El equipo completa Setup + Fundacional.
2. Después de la Fase 2: una persona toma US-UX-01, otra US-UX-02 y otra US-UX-03; US-UX-04 espera a US-UX-02 por la CTA del drawer.
3. La integración final se hace sobre `src/app.js` e `index.html` de forma secuencial para evitar conflictos.
4. Las fases 7–10 se reparten por archivo: una persona toma `src/styles.css`, otra `src/components/dashboard.js`/`src/crm-metrics.js` y otra las pruebas nuevas (`panel-refresh`, `stage-distribution`, `responsive-nav`), coordinando los cambios de `index.html`.

---

## Notas

- `[P]` indica archivos distintos y sin dependencias pendientes.
- Cada historia se puede completar y probar de forma independiente.
- Toda apertura de overlay devuelve el foco al disparador; ningún cambio de interfaz persiste datos.
- La confirmación de descarte nunca usa `window.confirm()`; siempre es el modal `confirm-discard` de `ui-overlay`.
- La fila de tabla solo ofrece “Editar”; ningún cambio debe reintroducir el borrado por fila.
- No se agregan dependencias, entidades, campos, claves de `localStorage` ni versiones de esquema.
- Si cambia un id de `contracts/ui-shell.md`, se actualizan las pruebas en la misma tarea.
- La distribución y el tablero se alimentan de una única llamada a `stageDistribution()` por render; si alguien necesita “otra vista”, lee la misma función.
- Ningún `font-size` nuevo puede quedar fuera de la escala de `--text-*`; el icono del estado vacío sustituye a cualquier ilustración.
- Los montos siempre se formatean con `formatClp()`; “Sin datos” nunca lleva `tabular-nums`.
- El sidebar expone un único `aria-current="page"`; el grupo padre puede estar expandido pero no activo.
- Registrar en `README.md` los resultados reales; lo no verificado se declara pendiente.

## Trazabilidad

Requisitos y criterios por historia: [`spec.md`](spec.md#32-historias-de-usuario), tabla de historias de usuario. Esta sección agrega **la fase que implementa cada historia y las pruebas que la cierran**. El detalle criterio → prueba se lee en las tareas, que citan `CA-UX-…` y el archivo `tests/**` en la misma línea.

| Historia | Requisitos | Criterios | Fase (tareas) | Pruebas |
|---|---|---|---|---|
| US-UX-01 | FR-UX-001, FR-UX-002, FR-UX-020, FR-UX-025, FR-UX-026 | CA-UX-01-01…08, CA-UX-06-07…10 | Fase 3 (T009–T017) | `accessibility.test.js`, `critical-journey.test.js`, `custom-fields.test.js`, `dashboard.test.js`, `manage-document.test.js`, `manage-tabs.test.js`, `relabeling.test.js`, `search-clients.test.js`, `search-entities.test.js`, `search-performance.test.js`, `security-render.test.js`, `tickets.test.js`, `ui-shell.test.js`, `workspace-shell.test.js` |
| US-UX-02 | FR-UX-003…006, FR-UX-013 | CA-UX-02-01…12, CA-UX-06-16 | Fase 4 (T018–T025) | `accessibility.test.js`, `client-drawer.test.js`, `quick-create-client.test.js`, `tickets.test.js` |
| US-UX-03 | FR-UX-007…009, FR-UX-029 | CA-UX-03-01…12, CA-UX-06-13…15 | Fase 5 (T026–T037) | `data-table.test.js`, `opportunity-lifecycle.test.js`, `search-filters-chips.test.js`, `search-performance.test.js`, `table-empty-state.test.js`, `table-sorting.test.js` |
| US-UX-04 | FR-UX-010…012, FR-UX-021…024, FR-UX-027 | CA-UX-04-01…12, CA-UX-06-01…06, CA-UX-06-11 | Fases 6 y 7 (T038–T047, T055–T059) | `commercial-board.test.js`, `crm-metrics-stage-distribution.test.js`, `crm-metrics.test.js`, `dashboard-empty-state.test.js`, `dashboard.test.js`, `panel-refresh.test.js`, `stage-distribution.test.js`, `table-sorting.test.js`, `workspace-shell.test.js` |
| US-UX-05 | FR-UX-014…019, FR-UX-028, FR-UX-030, NFR-UX-001…016 | CA-UX-05-01…09, CA-UX-06-12, CA-UX-06-17…19, SC-UX-001…016 | Fases 8–10 (T060–T072) | `data-table.test.js`, `panel-refresh.test.js`, `responsive-nav.test.js`, `table-sorting.test.js`, `workspace-shell.test.js` |
| — (fundacional) | — | — | Fase 2 (T003–T008) | `ui-overlay.test.js` |

**Lectura**

- Las fases 7 a 10 refinan el panel y el sistema visual: completan US-UX-04 y materializan US-UX-05; reutilizan y amplían las pruebas de las fases 3 a 6, no crean una suite paralela.
- La fase 2 prueba overlays y foco antes de cualquier historia; la fase 11 cierra documentación y verificación transversal sin prueba nueva.
- El vínculo por historia es la etiqueta `[US#]` de la tarea; el vínculo por criterio es el `CA-UX-…` citado en la misma tarea. El mapa criterio → prueba se reconstruye desde las tareas: todo criterio citado tiene su archivo de prueba en la misma fase.
