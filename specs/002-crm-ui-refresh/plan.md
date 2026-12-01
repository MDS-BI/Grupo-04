# Plan de implementación: rediseño de interfaz del CRM

**Feature**: `002-crm-ui-refresh` | **Rama**: `main` (sin ramas secundarias) | **Fecha**: 2026-11-16 · **Revisión**: 2026-11-28 | **Especificación**: [spec.md](spec.md) | **Modelo**: [data-model.md](data-model.md) | **Investigación**: [research.md](research.md) | **Contrato**: [contracts/ui-shell.md](contracts/ui-shell.md) | **Validación**: [quickstart.md](quickstart.md) | **Checklist**: [checklists/requirements.md](checklists/requirements.md) | **Dominio heredado**: [../001-crm-module/spec.md](../001-crm-module/spec.md)

## Resumen

La aplicación cumple las historias de `001-crm-module` con 29 archivos y 280 pruebas en verde y `eslint` limpio. El problema ya no es funcional sino de interfaz: los formularios viven en tarjetas de 720 px sobre un fondo gris amplio, la búsqueda compite con las secciones del menú lateral, el panel muestra seis tarjetas de “0” sin jerarquía y el alta de oportunidad se bloquea con un aviso estático.

El equipo ya aportó una integración visual en `5aa9799`: tablero comercial de seis etapas (“Embudo comercial”, `src/components/commercial-board.js`), identidad verde y MER en SVG. Esta iteración **parte de ese trabajo**: conserva el tablero accionable, extrae su cálculo a una función con pruebas, añade una banda compacta de distribución alimentada por esa misma función, convierte el verde en acento sobre una base neutra y completa lo que falta (estado vacío accionable, accesibilidad, densidad de tabla, superficies y alcance responsive).

Esta iteración rediseña la capa de presentación en cinco frentes coordinados: **navegación** (búsqueda en cabecera y submenús), **flujo** (drawers y alta de cliente al vuelo), **densidad** (tablas ordenables y filtros con chips), **jerarquía** (estado vacío accionable, KPIs compactos y sistema visual) e **identidad** (base neutra, superficies, movimiento y alcance responsive). No cambia entidades, campos, reglas, indicadores ni persistencia.

## Revisión 2026-11-28: UI Refresh del Panel y la navegación

La especificación vigente (`spec.md`, actualizada el 2026-11-28) añade siete defectos observables (`D1`–`D7`) y once requisitos (`FR-UX-020` a `FR-UX-027` y `FR-UX-029`) que este plan incorpora sin abrir secciones nuevas ni tocar el dominio. Los artefactos de Fase 0 y Fase 1 se alinearon en la misma fecha; `tasks.md` debe reescribir `T049`, `T056`–`T059`, `T062`–`T067` y `T069` en la siguiente fase (`/speckit.tasks`) antes de implementar.

| Defecto | Requisitos | Decisión de diseño | Artefacto alineado |
|---|---|---|---|
| **D1** tarjetas de KPI sobrecargadas (borde + sombra + radio + franja) | `FR-UX-015`, `FR-UX-021`, `DS-UX-05` | Tarjeta blanca + borde de 1 px + radio moderado; sin sombra y sin franja lateral; el chip tenue reemplaza la franja | Contrato §6.2; `research.md` “Panel: grilla de KPIs”; `quickstart.md` esc. 4 |
| **D2** grilla desalineada, montos crudos y prioridades anchas | `FR-UX-021`, `FR-UX-022`, `FR-UX-023` | `.kpi-grid` de máximo 4 columnas con celdas iguales; montos CLP con `Intl.NumberFormat('es-CL')`; `Sin datos` atenuado; tres *badges* de prioridad | `data-model.md` `KpiCard`/`PriorityBadge`; contrato §5; `quickstart.md` esc. 4 |
| **D3** distribución como rectángulo vacío | `FR-UX-024` | Estado vacío informativo con icono, título “Sin oportunidades abiertas” y explicación; filas con ceros solo si hay al menos una oportunidad abierta | `data-model.md` `StageDistributionView`; contrato §5; `research.md` “Distribución con estado vacío” |
| **D4** título duplicado y buscador pegado | `FR-UX-020`, `FR-UX-001` | `#brand-name` muestra marca o contexto; el nombre del módulo solo en el `<h1>`; buscador con `--field-on-dark` | Contrato §1; `quickstart.md` esc. 1 |
| **D5** sidebar con dos activos y sin tablet | `FR-UX-025`, `FR-UX-026` | Un solo `aria-current="page"`; grupos colapsados salvo el activo; filas de 32 px; *Papelera* en el pie | `data-model.md` `NavItemState`; contrato §1; `quickstart.md` esc. 1 y 5 |
| **D6** acciones rápidas indistinguibles de un KPI | `FR-UX-027` | `button.action-card` con superficie interactiva, icono o indicador, `hover`/`active`/foco y microcopy directo | Contrato §5; `research.md` “Acciones rápidas” |
| **D7** vocabulario y escalas inconsistentes | `FR-UX-030`, `DS-UX-01…06` | Auditoría por `grep`: cero hexadecimales fuera de `:root`, cinco tamaños, ocho espaciados y ausencia de `.primary` | Contrato §6; `quickstart.md` “Validaciones transversales” |

**Alcance material de la revisión**: no agrega archivos de producción. Toca `index.html`, `src/components/dashboard.js`, `src/components/shell.js`, `src/components/data-table.js`, `src/components/stage-distribution.js` (cuando T056 lo cree), `src/app.js` y `src/styles.css`. Añade un archivo de prueba de integración, `tests/integration/panel-refresh.test.js`, y amplía `stage-distribution.test.js`, `workspace-shell.test.js`, `responsive-nav.test.js` y `table-sorting.test.js`.

## Contexto técnico

| Aspecto | Decisión |
|---|---|
| Lenguaje | JavaScript ES2022, HTML y CSS, según el template base |
| Entorno | Vite; versiones exactas de `package.json` y lockfile |
| Dependencias | Ninguna nueva de ejecución ni de desarrollo |
| Persistencia | `002` no modificó las claves ni persistió derivados; el esquema vigente evolucionó después a `v5` en `003`. El tema de `005` usa `crm:theme` fuera del esquema comercial |
| Pruebas | Vitest + jsdom; unitarias por primitiva, integración por flujo y extensión de la prueba de rendimiento |
| Plataforma | Navegadores modernos; escritorio ≥ 1024 px, tablet 640–1023 px, móvil < 640 px; Chrome y Firefox actuales |
| Accesibilidad | WCAG 2.1 AA: foco visible, `aria-modal`, trampa de foco, `aria-sort`, `aria-pressed`, contraste 4.5:1 |
| Confirmación de descarte | Modal propio de `ui-overlay` (`data-variant="modal"`) con “Descartar” y “Seguir editando”; sin `window.confirm()` |
| Tablas | Única acción por fila “Editar”; borrado solo en la barra compacta heredada; estado vacío distingue filtro de ausencia de datos; encabezado fijo, filas de 44–48 px y cifras tabulares alineadas |
| Cabecera oscura | Búsqueda con fondo claro, ancho máximo 480 px, contraste de texto ≥ 4.5:1 y anillo de foco ≥ 3:1 |
| Panel | Dos presentaciones de una fuente: banda compacta de distribución y tablero accionable, ambas desde `stageDistribution()` |
| Título de vista | Un solo texto con el nombre completo del módulo, en el `<h1>`; `#brand-name` muestra marca o contexto, nunca el mismo texto (`FR-UX-020`) |
| Grilla de KPIs | `.kpi-grid` de máximo 4 columnas con celdas de igual ancho y altura; 8 tarjetas en 2×4 y 6 de *Soporte* en 4+2, sin `max-width` individual ni `flex-grow` dispar (`FR-UX-021`) |
| Formato numérico | CLP con `$`, separador de miles y sin decimales mediante `Intl.NumberFormat('es-CL')`, nativo del entorno; cifras `tabular-nums`; `Sin datos` con `--text-muted` y sin peso de cifra (`FR-UX-022`) |
| Prioridades | Tres *badges* Alta/Media/Baja con etiqueta y conteo; pueden envolver y nunca se concatenan en una cadena ancha (`FR-UX-023`) |
| Distribución vacía | Con cero oportunidades abiertas, estado informativo con icono SVG inline, título y explicación, sin CTA duplicada; las filas con ceros solo aparecen si hay al menos una oportunidad abierta (`FR-UX-024`) |
| Sidebar | Un único `aria-current="page"`; grupo padre expandido pero no activo; submenús colapsados salvo el activo; filas de 32 px; *Papelera* al pie con divisor (`FR-UX-025`, `FR-UX-026`) |
| Acciones rápidas | `button.action-card` con superficie interactiva, icono o indicador, estados `hover`/`active`/foco y microcopy directo (`FR-UX-027`) |
| Estados de tabla | `hover`, selección desde la barra compacta con fondo tenue e indicador no cromático y columna ordenada con `aria-sort`; sin selección por clic de fila (`FR-UX-029`) |
| Auditoría de diseño | Reglas `DS-UX-01…06` verificables por búsqueda de texto e inspección; éxito medible en `SC-UX-012…015` |
| Identidad visual | Base neutra (`#F7F8FA`/`#FFFFFF`/`#E4E7EC`/`#0F172A`) con verde solo como acento; `--text-muted` `#52606F`; hexadecimales centralizados en `:root` |
| Espacio y superficies | Escala de 8 px (`--space-1…8`); página plana, sección con borde y sombra solo en lo elevado; una sola señal de elevación por bloque |
| Componentes | Un vocabulario `.btn-*`, dos tamaños (32/40 px) y estados `hover`/`active`/`disabled`/`loading`/foco; se elimina `.primary` |
| Movimiento | `--dur-fast` 120 ms y `--dur-base` 160 ms; `prefers-reduced-motion` anula transiciones |
| Responsive | Bajo 900 px navegación desplegable con submenús completos; bajo 640 px tabla como tarjetas. El tema actual se rige por el selector explícito de `005` |
| Rendimiento | Presupuesto heredado de 500 ms; se extiende a ordenamiento y filtrado sobre 500/1000 registros |
| Escala de aceptación | 500 clientes y 1000 oportunidades |
| Restricción | Solo frontend; sin router, store, librería de componentes ni Playwright |
| Entregable | MVP frontend rediseñado + seis archivos Speckit de esta feature + enmienda mínima de `001` + evidencias en `README.md` |

## Verificación de la constitución

Constitución vigente: `.specify/memory/constitution.md` **v1.0.0**. Es de cumplimiento obligatorio según su sección de Governance.

| Principio / estándar | Estado | Evidencia o acción comprometida |
|---|---|---|
| I. Code Quality & Maintainability | Pasa el diseño | Tres primitivas con una sola responsabilidad (`ui-overlay.js`, `ui.js`, `data-table.js`) y dos componentes de flujo (`quick-create-client.js`, `filter-chips.js`). No se reescribe la lógica de los formularios existentes. |
| II. Test-First & Verification | Pendiente de implementación | Cada primitiva y cada flujo tiene prueba escrita antes o junto con el código. Las 280 pruebas actuales (278 de `001` más 2 del embudo) deben seguir pasando; 11 de los 12 archivos acoplados a la búsqueda se migran en la tarea del shell y `dashboard.test.js` se migra con el estado vacío (T041). La revisión 2026-11-28 añade `tests/integration/panel-refresh.test.js` y amplía `stage-distribution.test.js` (estado vacío), `workspace-shell.test.js`/`responsive-nav.test.js` (activo único y densidad) y `table-sorting.test.js` (selección). |
| III. User Experience Consistency | Pasa el diseño | Un único patrón de drawer, modal de confirmación, tabla, chip, estado vacío y botón, descrito en `contracts/ui-shell.md`, más un sistema visual único (paleta neutra, escala de espacio, superficies y movimiento) que se aplica a las cuatro vistas. La tabla distingue el vacío por filtro del vacío por datos. La revisión 2026-11-28 cierra los siete defectos `D1`–`D7`: un solo título de vista, grilla de KPIs de cuatro columnas con CLP y *badges*, distribución con estado vacío informativo, sidebar con un único activo y *Papelera* al pie, acciones rápidas con affordance y estados de tabla hover/selección/orden. Terminología CRM de `FR-030` intacta. |
| IV. Performance & Reliability | Pasa el diseño | Sin dependencias ni red; orden y filtro en memoria sobre los mismos volúmenes. Se conserva el presupuesto de 500 ms y se amplía la prueba de rendimiento. |
| Quality Standards | Pendiente | `npm run lint`, `npm run format:check`, `npm test -- --run` y `npm run build` en cada incremento; evidencia real en `README.md`. |
| Development Workflow | Pasa el diseño | Cuatro historias entregables por separado (US-UX-01 a US-UX-04), cada una con criterios y pruebas propias. |

**Cierre de implementación (2026-11-30)**: los estados «Pendiente» y «Parcial» de la tabla son los del momento de planificar. La implementación está cerrada y su evidencia automatizada se registra en `README.md`; solo quedan abiertas las validaciones manuales listadas en `tasks.md`.

**Desviaciones**:

- **Validación visual sin E2E automatizado**: no se adopta Playwright ni pruebas de captura porque el stack no tiene backend ni CI y la matriz de navegadores se valida manualmente. Se sustituye por pruebas de contrato de DOM, integración en jsdom y el recorrido de `quickstart.md`. Misma desviación ya registrada en `001`.
- **Enmienda de `001` ya aplicada**: `FR-036` y `CA-06-11` apuntan a esta feature desde el commit `0caa9e0`. T001 verifica la coherencia y solo reaplica el texto si falta; no bloquea el inicio de la Fase 2.

**Reevaluación post-diseño (Fase 1)**: las clarificaciones de alcance, flujo y sistema visual no agregan dependencias, entidades, campos ni persistencia. El modal de descarte reutiliza `ui-overlay`; la acción “Editar” reutiliza el drawer; los estados vacíos, el alcance de filtros, la identidad neutra y el responsive son vistas de render o reglas CSS. Los cuatro principios siguen en “Pasa el diseño”.

**Reevaluación de la revisión 2026-11-28**: `D1`–`D7` son cambios de presentación y estructura de DOM sobre componentes existentes. No agregan dependencias (`Intl.NumberFormat` es nativo), no agregan entidades, campos, claves ni migraciones, y no alteran las fórmulas de `FR-024` de `001`. La única prueba nueva de integración (`panel-refresh.test.js`) y las ampliaciones de pruebas se escriben antes o junto con el cambio; la constitución v1.0.0 se mantiene sin enmienda.

## Decisiones de investigación (Fase 0)

`research.md` resuelve las decisiones de diseño con su justificación y alternativas descartadas, incluidas las clarificaciones de alcance, flujo y sistema visual. Las que condicionan el plan:

- Drawer lateral de 480 px como patrón único de alta y edición, con pantalla completa bajo 640 px.
- Búsqueda global única en la cabecera; la vista de búsqueda pierde su input propio. Sin criterio, la vista permanece con la pista y conserva los filtros.
- Submenús “Listado” y “Nuevo” generados desde `ModuleConfig`; sin “Reportes”.
- Alta de cliente al vuelo con validación y persistencia existentes.
- Panel con estado vacío accionable (icono), banda de indicadores, **banda de distribución por etapa** y **tablero accionable** derivados de `stageDistribution()`, sin una segunda aritmética.
- Tablas ordenables con `aria-sort`, encabezado fijo, cifras tabulares alineadas y truncado visual; la única acción por fila es “Editar” y el borrado queda en la barra compacta con los ids de `001`.
- Estado vacío de tabla con dos variantes: “Limpiar filtros” si hay criterio o filtros activos, “Nuevo cliente/oportunidad” si no hay registros.
- Confirmación de descarte con modal propio sobre `ui-overlay`; se prohíbe `window.confirm()`.
- Chips de filtro sincronizados con los selectores existentes, montados solo en la vista de búsqueda.
- Sistema visual con tokens, escala tipográfica cerrada y SVG en línea, sin dependencias.
- Identidad neutra con verde reservado a CTA, estado activo y dato destacado; `--text-muted` oscurecido a `#52606F` para cumplir AA sobre los cuatro fondos reales.
- Escala de espacio de 8 px y una sola señal de elevación por bloque; el indicador lateral de 3 px se reserva al estado activo de navegación.
- Botones y campos con un único vocabulario, dos tamaños y estados completos; `prefers-reduced-motion` obligatorio.
- Navegación desplegable bajo 900 px y tabla como tarjetas bajo 640 px, cerrando el hueco del rail de 60 px frente a `FR-UX-002`.
- Tema oscuro opcional según el plan original de `002`; supersedido por `005`, que usa paletas explícitas y `crm:theme` con oscuro por defecto.
- Grilla de KPIs de máximo 4 columnas con celdas iguales; *Tickets por prioridad* en tres *badges*; montos CLP con `$` y separador de miles, y `Sin datos` atenuado.
- Distribución por etapa con estado vacío informativo cuando no hay oportunidades abiertas; las filas con ceros solo se dibujan si existe al menos una oportunidad abierta.
- Sidebar con un único `aria-current="page"`, grupos colapsados salvo el activo, submenús de 32 px y *Papelera* separada en el pie.
- Cabecera sin duplicar el `<h1>`: `#brand-name` muestra marca o contexto de navegación.
- Acciones rápidas como botones con superficie interactiva, indicador de avance y microcopy directo.
- Estados de tabla `hover`, selección desde la barra compacta con indicador no cromático y orden con `aria-sort`, sin selección por clic de fila.
- Auditoría del sistema de diseño por reglas `DS-UX-01…06` y búsquedas de texto; sin `Intl` externo ni dependencias.
- Cero cambios de esquema y cero migraciones.

## Arquitectura y estructura

```text
specs/002-crm-ui-refresh/
  spec.md
  plan.md
  research.md
  data-model.md
  quickstart.md
  contracts/
    ui-shell.md
  tasks.md                     # se genera con /speckit.tasks
src/
  app.js                       # drawer, búsqueda global, quick-create, orden y selección (modificar)
  crm-metrics.js               # + stageDistribution() y formatClp() (modificar)
  styles.css                   # tokens, kpi-grid, badges, tarjetas, tabla, drawer, sidebar (modificar)
  components/
    shell.js                   # submenús, activo único, pie del sidebar y cabecera (modificar)
    ui-overlay.js              # NUEVO: drawer, modal de confirmación y foco accesible
    ui.js                      # NUEVO: card header, empty state, chips, badges
    data-table.js              # NUEVO: tabla ordenable accesible, selección, acción Editar y vacío contextual
    quick-create-client.js     # NUEVO: alta mínima de cliente
    filter-chips.js            # NUEVO: chips sincronizados con selectores
    dashboard.js               # estado vacío, grilla de KPIs, CLP y badges (modificar)
    stage-distribution.js      # NUEVO: banda compacta con filas o estado vacío informativo
    commercial-board.js        # tablero del equipo: consume stageDistribution y respeta el panel vacío (modificar)
    entity-list.js             # tabla de clientes (modificar)
    document-list.js           # tabla de oportunidades (modificar)
    entity-detail.js           # resumen del cliente en dos columnas (modificar)
    search-results.js          # tablas de resultados (modificar)
    search-bar.js              # barra colapsable (modificar)
index.html                     # shell, overlay root, panel, badges, microcopy y tablas (modificar)
tests/
  unit/
    ui-overlay.test.js
    data-table.test.js
    crm-metrics-stage-distribution.test.js   # NUEVO: orden, ceros, estado desconocido, montos
  integration/
    ui-shell.test.js
    client-drawer.test.js
    quick-create-client.test.js
    search-filters-chips.test.js
    table-sorting.test.js
    table-empty-state.test.js                # NUEVO: vacío por filtro vs. sin registros
    dashboard-empty-state.test.js
    panel-refresh.test.js                    # NUEVO: grilla 4 col, CLP, badges, título único y acciones rápidas
    commercial-board.test.js                 # ampliar: panel vacío y tablero del equipo
    stage-distribution.test.js               # NUEVO: banda, barras, ceros, estado vacío y fuente única
    responsive-nav.test.js                   # NUEVO: nav desplegable < 900 px, Esc y foco devuelto
```

**Archivos de prueba de `001` que se migran en la misma tarea que el shell** (11): `tests/integration/workspace-shell.test.js`, `tests/integration/search-entities.test.js`, `tests/integration/search-clients.test.js`, `tests/integration/tickets.test.js`, `tests/integration/custom-fields.test.js`, `tests/integration/manage-document.test.js`, `tests/integration/manage-tabs.test.js`, `tests/integration/relabeling.test.js`, `tests/integration/critical-journey.test.js`, `tests/unit/security-render.test.js` y `tests/performance/search-performance.test.js`. **`tests/integration/dashboard.test.js` se migra con el estado vacío (T041)**, porque cambia de expectativa según `CA-UX-04-01`.

**Prueba heredada que cambia de expectativa**: `tests/integration/dashboard.test.js` afirma hoy que la banda de indicadores se ve con almacenamiento vacío. `CA-UX-04-01` exige lo contrario. Se migra en la misma tarea que el estado vacío, conservando el aserto de los seis valores (se siguen calculando y escribiendo en el DOM) y añadiendo `hidden` en la banda, la distribución y el tablero.

**Decisiones de estructura**:

- Los formularios se **trasladan** al drawer al abrirlo y se restauran a su contenedor original al cerrarlo; no se duplican ni se recrean. Permanecen en el DOM desde la inicialización, de modo que se conservan ids, validaciones y las 280 pruebas heredadas sin migración masiva.
- `commercial-board.js` **no se reescribe**: conserva su marcado, sus clases y sus tarjetas. Solo pasa a consumir `stageDistribution()` y a ocultarse cuando el panel está vacío o no hay oportunidades.
- `stage-distribution.js` es una presentación nueva sobre la misma función: no recalcula nada, no conoce `ModuleConfig` y no persiste. Su ancho de barra se deriva del conteo del render.
- La tabla densa no cambia el modelo: `data-table.js` marca columnas numéricas y envuelve la tabla en `.table-wrap`. Encabezado fijo y truncado son CSS; las pruebas verifican estructura y atributos, no estilos calculados, porque jsdom no resuelve `position: sticky`.
- `app.js` sigue siendo el coordinador; no se introduce store ni router.
- El contrato de `contracts/ui-shell.md` es la fuente de verdad de ids y ARIA; cambiarlo exige actualizar pruebas en la misma tarea.
- `data-model.md` de esta feature documenta solo vistas derivadas; el esquema sigue en `001`.
- El modal de descarte no duplica lógica: reutiliza `ui-overlay` a través de una única función `confirmDiscardChanges()` usada por `showModule()`, el cierre del drawer y la navegación por hash.
- La barra de filtros se monta solo en `#view-search`; los listados “Listado” no la montan y leen el criterio y los filtros conservados al volver.
- La acción “Editar” de la fila y los controles `#edit-entity` / `#edit-document` abren el mismo drawer; no hay dos implementaciones de edición.
- La grilla de KPIs es CSS Grid (`.kpi-grid`), no `flex` con `flex-grow`: 4 columnas desde `900 px`, 2 entre `640 px` y `899 px` y 1 bajo `640 px`. Las 8 tarjetas del Panel y las 6 de *Soporte* comparten la misma clase, sin `max-width` individual.
- `formatClp()` vive en `src/crm-metrics.js`, junto a las métricas que formatea, y se prueba en `tests/unit/crm-metrics.test.js`; `dashboard.js` y `stage-distribution.js` consumen el mismo formateador. `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })` es nativo y no agrega dependencias.
- `stage-distribution.js` recibe `{ buckets, hasOpen }` y decide entre `mode: 'empty'` y `mode: 'rows'`; no conoce `ModuleConfig`. El llamador calcula `hasOpen` con los estados abiertos del ciclo de vida. Así el componente sigue sin acoplarse al dominio.
- `shell.js` deriva el estado de navegación de la vista activa: marca `aria-current="page"` solo en el ítem correspondiente, deja el grupo padre expandido pero sin estilo activo y colapsa los demás. *Papelera* conserva su botón en el pie con `margin-top: auto`.
- `data-table.js` acepta `selectedKey` y expone `tr[data-selected="true"][aria-current="true"]` con un indicador no cromático y texto accesible; no agrega selección por clic ni cambia el `<select>` de la barra compacta.
- Las acciones rápidas conservan sus ids (`#action-new-entity`, `#action-new-document`, `#action-open-entities`, `#action-find`), pero pierden el tratamiento estático de KPI: son `button.action-card` con icono, hover, active y foco. El microcopy redundante se elimina en `index.html`.
- El sistema visual se resuelve por completo en `styles.css` con tokens; no se agrega ningún archivo nuevo por las fases 8–10. Las media queries de navegación y tabla no se pueden evaluar en jsdom: las pruebas verifican la estructura (`#nav-toggle`, `aria-expanded`, `data-label` por celda) y el efecto visual se valida a 768 y 390 px en `quickstart.md`.

## Estrategia de implementación

1. **Enmendar `001`**: reformular `FR-036` y `CA-06-11` y añadir el puntero a esta feature.
2. **Línea base**: `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build`; registrar resultados reales en `README.md`.
3. **Sistema de diseño**: tokens, escala tipográfica cerrada, tarjetas con cabecera e icono, botones, tabla densa, chips, estados vacíos con icono y estilos de la cabecera oscura.
4. **Primitivas con prueba previa**: `ui-overlay`, `data-table`, `filter-chips`.
5. **US-UX-01**: cabecera con búsqueda global, submenús y migración de los 11 archivos de prueba acoplados al shell.
6. **US-UX-02**: drawer de cliente, oportunidad y ticket; alta de cliente al vuelo; guardián de cambios compartido con modal de descarte propio.
7. **US-UX-03**: tablas de resultados, acción “Editar” por fila, ordenamiento, estados vacíos con CTA contextual y chips de filtro solo en la búsqueda.
8. **US-UX-04**: extraer `stageDistribution()` del tablero con prueba unitaria, estado vacío con icono, banda de indicadores compacta, banda de distribución, visibilidad del tablero según datos y migración de `dashboard.test.js`.
9. **Identidad neutra**: paleta sin tinte verde, `--text-muted` corregido, detalles nativos, sidebar e indicadores; auditar que no queden hexadecimales fuera de `:root`.
10. **Sistema**: escala de espacio, jerarquía de superficies, botones y campos unificados, movimiento y estados de tabla.
11. **Responsive**: navegación desplegable bajo 900 px y tabla como tarjetas bajo 640 px. El tema opcional original fue supersedido por el selector explícito de `005`.
12. **UI Refresh 2026-11-28 (D1–D7)**: unificar el título de vista en el `<h1>` y dejar `#brand-name` como marca; reemplazar `.stat-grid` por `.kpi-grid` de máximo 4 columnas con celdas iguales; formatear montos CLP y atenuar `Sin datos`; convertir prioridades en tres *badges*; añadir el estado vacío informativo de `#stage-distribution`; fijar el activo único del sidebar, colapsar grupos inactivos y mover *Papelera* al pie; diferenciar las acciones rápidas con icono, estados y microcopy directo; exponer selección, hover y orden en la tabla. Se implementa antes de la verificación final y con la suite en verde.
13. **Verificación**: regresión completa, accesibilidad, responsive manual, rendimiento y documentación.

## Validación prevista

| Nivel | Evidencia requerida |
|---|---|
| Unitario | `ui-overlay` (apertura, cierre, Esc, foco, restauración, dos overlays, `confirm-discard`), `data-table` (orden asc/desc, `aria-sort`, vacíos al final, estabilidad, contenedor `role="region"` y columnas numéricas), `stageDistribution` (un bucket por estado, ceros incluidos, estado desconocido ignorado, suma de montos) y `formatClp` (`$0`, `$1.234.567`, sin decimales, sin `NaN` ni `Infinity`) |
| Integración | Búsqueda desde cabecera y sin criterio, submenús, drawer de cliente y oportunidad, alta al vuelo, modal de descarte, chips, ordenamiento, acción “Editar” por fila, estados vacíos de tabla, banda de distribución con estado vacío y con filas, tablero del panel, grilla de KPIs, CLP, *badges* de prioridad, activo único del sidebar y acciones rápidas |
| Regresión | Las 280 pruebas actuales pasan (278 de `001` más 2 del embudo); los 12 archivos migrados no pierden cobertura |
| Accesibilidad | Recorrido completo con teclado por cabecera, submenús, drawer, modal de descarte, tabla, tablero, distribución y navegación desplegable; foco visible y devuelto; `aria-modal`, `aria-expanded`, `aria-sort`, `aria-pressed`, un único `aria-current="page"` y regiones desplazables verificadas; la fila seleccionada expone un indicador no cromático y texto accesible; ninguna dependencia de `window.confirm()` |
| Responsive | Capturas manuales a 1440, 1024, 768 y 390 px; drawer a pantalla completa bajo 640 px; a 768 px navegación desplegable con “Listado / Nuevo” completos; a 390 px tabla como tarjetas con etiqueta por celda y sin scroll horizontal forzado |
| Contraste | Texto secundario `--text-muted` `#52606F` sobre `--bg` `#F7F8FA`, `--surface` `#FFFFFF`, `--board-column` `#E6EDE9` y `--chrome-bg` `#123C36`; botón primario `#0F766E` con texto blanco ≥ 4.5:1; placeholder y anillo de foco de `#global-search-input` sobre la cabecera oscura ≥ 4.5:1 y ≥ 3:1 |
| Auditoría visual | Cero hexadecimales fuera de `:root`, cinco tamaños tipográficos, espaciados solo de la escala y ausencia de `.primary` (`SC-UX-007`, `SC-UX-009`) |
| UI Refresh `D1`–`D7` | `.stat-card` sin franja ni sombra; `.kpi-grid` de 4 columnas con 8 tarjetas en 2×4 y 6 en 4+2; `formatClp` en KPIs, distribución y tablero; `.priority-badges` con tres etiquetas; `#stage-distribution` nunca vacía; un solo `aria-current`; filas de submenú de 32 px y *Papelera* al pie; `button.action-card` con microcopy directo; `tr[data-selected]` con indicador (`CA-UX-06-01…11`, `CA-UX-06-14`, `SC-UX-012…015`) |
| Movimiento | Con `prefers-reduced-motion: reduce` no hay transición; con la preferencia por defecto, las transiciones duran 120–160 ms |
| Tema | Contrato vigente en `005`: tema oscuro por defecto, selector claro/oscuro y preferencia en `crm:theme`; no lo decide `prefers-color-scheme` |
| Rendimiento | 20 búsquedas y 20 ordenamientos con 500/1000 registros; al menos 19 de 20 bajo 500 ms; registrar equipo y navegador |
| Datos | Comparar `localStorage` antes y después de navegar, ordenar, filtrar y consultar el panel: sin claves ni campos nuevos |
| Documental | Coherencia entre `spec.md` de `002`, enmienda de `001`, `plan.md`, `research.md`, `data-model.md`, `contracts/ui-shell.md` y `quickstart.md` |
| Trazabilidad | Sección «Trazabilidad» de [`tasks.md`](tasks.md#trazabilidad): historia → fase → prueba; requisitos y criterios por historia en [`spec.md`](spec.md) |

## Riesgos y mitigaciones

- **Pruebas acopladas al DOM**: mover la búsqueda rompe 12 archivos. La tarea de shell migra 11 y no se cierra hasta que la suite completa pase; `dashboard.test.js` se migra con el estado vacío (T041), donde además cambia de expectativa. El traslado de formularios al drawer no rompe la suite porque las tarjetas siguen en el DOM y se restauran al cerrar; solo `opportunity-lifecycle.test.js` requiere migración por el borrado de fila.
- **Cambios sin guardar en drawer**: el guardián vive hoy en `showModule()` (`src/app.js:155-163`). Se extrae una función compartida y se cubre con prueba de integración.
- **Foco en overlays**: jsdom no implementa `inert` ni `<dialog>` completo. Se implementa trampa de foco explícita con `keydown` y prueba unitaria propia.
- **Dos overlays simultáneos**: el alta al vuelo se abre sobre el drawer de oportunidad y la confirmación de descarte se apila sobre el overlay que la origina. Solo el superior recibe foco y se apila en una pila de overlays.
- **Confirmación bloqueante**: `window.confirm()` no es estilizable, no expone `role="dialog"` y bloquea jsdom. Se prohíbe y se cubre con el modal de `ui-overlay` en la prueba unitaria.
- **Doble vía de borrado**: la fila solo ofrece “Editar”. El borrado queda exclusivamente en la barra compacta con `#delete-entity` / `#delete-document`, para no duplicar acciones destructivas ni sus confirmaciones.
- **Estado vacío ambiguo**: el componente recibe `reason` (`no-records` o `no-matches`) para no ofrecer “crear” cuando el problema es un filtro, ni “limpiar” cuando no hay registros.
- **Dos fuentes de búsqueda**: se elimina el input de la vista y queda un único control global.
- **Dos vistas de etapas**: la versión anterior descartaba `#stage-distribution` por riesgo de divergencia. Ahora ambas presentaciones leen la misma llamada a `stageDistribution()` en el mismo render, así que la divergencia es imposible; la banda compacta resuelve la lectura proporcional y el tablero conserva la acción. Se documenta la regla en `data-model.md` y se prueba en `stage-distribution.test.js` (`CA-UX-04-10`).
- **Barras sin datos**: sin oportunidades abiertas no se renderizan filas, porque la banda muestra el estado vacío; con al menos una abierta el total es mayor que `0`, el ancho se calcula con `share = count / total` y los estados en cero miden `0`, sin `NaN` (`CA-UX-04-12`).
- **Tablero de seis columnas en grilla 3×2**: sustituye la grilla por `.board-scroll` con seis columnas y desplazamiento horizontal, para que la lectura por etapa sea una sola fila.
- **Contraste sobre la cabecera oscura**: el input de búsqueda y la acción principal viven sobre `#123C36`. Se fija fondo, placeholder y anillo de foco en el contrato y se mide el contraste real en la validación manual (`NFR-UX-005`).
- **Estilos no verificables en jsdom**: `position: sticky`, `text-overflow` y `tabular-nums` no se calculan en jsdom. Las pruebas verifican estructura, clases y atributos; el efecto visual se valida en el recorrido de `quickstart.md`.
- **Regresión en el panel vacío**: `tests/integration/dashboard.test.js` espera hoy la banda visible con ceros. Se migra junto con el estado vacío, en la misma tarea.
- **Interpretación del tablero**: el tablero conserva el título “Embudo comercial” del equipo y la banda compacta se rotula “Distribución por etapa”; ninguna de las dos es una “tasa de conversión” ni una predicción.
- **Auditoría de color manual**: mover hexadecimales a `:root` puede dejar valores inline en `index.html` o en estilos de componentes. La tarea T060 incluye una búsqueda de `#` en `src/styles.css`, `index.html` y `src/` y la registra en `README.md`; `SC-UX-009` es la evidencia.
- **Contraste medido sobre fondos tintados**: `#64748B` pasa sobre blanco pero falla sobre `#F2F4F8` y `#E6EDE9`. Se cambia a `#52606F` y se miden los cuatro pares reales; no se acepta una medición única sobre blanco (`NFR-UX-008`).
- **Regresión por reescritura de tokens**: T060 reemplaza valores que las cuatro historias ya consumen. Se ejecuta después de ellas y con la suite completa en verde; cualquier prueba que dependa de un color concreto se revisa en la misma tarea.
- **Dos vocabularios de botón**: retirar `.primary` puede dejar llamadas huérfanas en `index.html` o `src/`. T067 migra todas las apariciones y `npm run build` más la suite detectan cualquier referencia rota.
- **Media queries no verificables en jsdom**: jsdom no evalúa `@media` ni `prefers-reduced-motion`. Las pruebas cubren estructura y atributos; la navegación a 768 px, la tabla a 390 px y el movimiento reducido se validan manualmente en esta guía. La verificación del selector actual de tema se encuentra en `specs/005-crm-ui-polish/quickstart.md`.
- **QA de tema (contrato actual)**: la verificación de ambas paletas, selector y persistencia se amplió en `specs/005-crm-ui-polish/quickstart.md`; las notas de QA opcional de esta feature describen el plan original de `002`.
- **Navegación móvil y foco**: un panel desplegable mal cerrado deja el foco atrapado o en el fondo. T070 exige Esc, clic fuera, devolución del foco y prueba de integración propia (`responsive-nav.test.js`).
- **Distribución vacía vs. prueba heredada**: las pruebas de `stage-distribution` y `commercial-board` pueden esperar seis filas en cero con clientes y sin oportunidades. Se actualizan en la misma tarea que `FR-UX-024`, conservando el caso de filas con ceros cuando existe al menos una oportunidad abierta. No se acepta un caso sin cubrir.
- **Activo único del sidebar**: `showModule()` y la restauración por hash deben limpiar `aria-current` y `.active` de todos los ítems antes de marcar uno. T062 y T070 comparten una única función de sincronización; dos rutas de marcado distintas reproducen el defecto `D5`.
- **Contenido que ensancha la grilla**: la tarjeta *Tickets por prioridad* deja de ser una cadena (`Alta 1 · Media 0 · Baja 0`) y pasa a tres *badges* con `flex-wrap`; `.kpi-grid` usa `grid-template-columns: repeat(4, minmax(0, 1fr))` y `min-width: 0` en cada celda para que un valor largo no rompa la columna.
- **Formato CLP dependiente de la configuración regional**: `Intl.NumberFormat('es-CL')` es nativo, pero Node y jsdom pueden diferir en el separador si el entorno no tiene ICU completo. La prueba compara el resultado exacto `$1.234.567` y, si el entorno no lo produce, se documenta la configuración; no se cambia a un formateador manual duplicado.
- **Microcopy de acciones rápidas**: el perfil genérico conserva sus etiquetas sin la redundancia “Registrar un registro de…”. La prueba distingue ambos perfiles para no romper la suite de `001` ni introducir términos nuevos.
- **Título duplicado en pruebas heredadas**: `workspace-shell` y `dashboard` pueden asumir que `#brand-name` contiene el nombre del módulo. La migración se hace en la tarea de shell/estado vacío y verifica que solo el `<h1>` repite el nombre (`CA-UX-06-07`).
- **Selección de fila sin semántica de grid**: `aria-selected` no es válido en `<tr>` de una tabla común. Se usa `data-selected="true"` más `aria-current="true"` en la fila y un indicador con texto accesible; la selección sigue gobernada por el `<select>` de la barra compacta.
- **Auditoría de hex con falsos positivos**: `grep` puede encontrar `#` en comentarios, selectores o `rgba()`. La auditoría de `SC-UX-009` se limita a declaraciones de color y se complementa con revisión manual de `src/styles.css`, `index.html` y `src/`.
- **Pie del sidebar y altura del viewport**: `margin-top: auto` solo empuja *Papelera* al fondo si el contenedor del sidebar es una columna con altura completa y `overflow-y: auto`. T062 lo verifica a 1024 y 768 px y registra la captura en `README.md`.

## Seguimiento de complejidad

Se agregan seis archivos y ningún patrón adicional. `ui-overlay` existe porque tres flujos necesitan el mismo comportamiento accesible; `data-table` porque tres listados comparten columnas, orden, densidad y estados; `ui.js` porque cabeceras, chips y estados vacíos se repiten en todas las vistas; `quick-create-client` y `filter-chips` encapsulan dos interacciones que de otro modo quedarían dispersas en `app.js`; `stage-distribution` porque la banda compacta y el tablero son dos presentaciones con propósitos distintos sobre una única función. El tablero de etapas **no** se agrega como componente nuevo: se reutiliza `commercial-board.js` y solo se extrae su cálculo a `stageDistribution()`. Las fases 8–10 **no agregan archivos**: son tokens, reglas CSS y una media query; su única prueba nueva es `responsive-nav.test.js`, porque la navegación móvil sí introduce comportamiento. La revisión 2026-11-28 tampoco agrega archivos de producción: reutiliza `dashboard.js`, `shell.js`, `data-table.js`, `stage-distribution.js` y `styles.css`, y añade solo `tests/integration/panel-refresh.test.js`. No se justifica un router, un store ni una librería de componentes: el estado sigue viviendo en `app.js` y en `localStorage`.
