# Plan de implementación: pulido visual y consistencia del CRM

**Feature**: `005-crm-ui-polish` | **Rama**: `main` (sin ramas secundarias) | **Fecha**: 2026-11-29 | **Especificación**: [spec.md](spec.md) | **Investigación**: [research.md](research.md) | **Modelo**: [data-model.md](data-model.md) | **Contrato**: [contracts/ui-polish.md](contracts/ui-polish.md) | **Validación**: [quickstart.md](quickstart.md) | **Checklist**: [checklists/requirements.md](checklists/requirements.md) | **Base visual**: [../002-crm-ui-refresh/spec.md](../002-crm-ui-refresh/spec.md)

## Resumen

El CRM ya entrega el flujo comercial (`001`, `003`), el rediseño de interfaz (`002`) y el ticket de post-venta (`004`). Lo que resta no es funcionalidad: son diecinueve defectos de lectura y jerarquía (D1–D19 de la especificación) que el rediseño de `002` no cerró porque se evaluaron sobre una pantalla y un estado que ya cambiaron.

Esta iteración ajusta **seis frentes** sin agregar dominio ni dependencias:

1. **Shell global**: contraste de acciones primarias y estado activo, buscador sobre la cabecera oscura, tipografía única del menú lateral y contenedores a todo el ancho.
2. **Embudo comercial**: tarjeta en cuatro líneas sin cortes de palabra, contenedor único sin bordes anidados y franja superior semántica por etapa.
3. **Panel**: título *Resumen del embudo*, barras proporcionales al monto máximo y coloreadas por resultado, KPIs críticos condicionales y formatos numéricos unificados.
4. **Tickets**: filtros en una fila, acción principal junto al título, tabla sin recortes, pills de prioridad y flecha de orden.
5. **Clientes**: formulario en grilla de dos columnas, placeholders descriptivos y asterisco de obligatorio diferenciado.
6. **Actividades**: badges de estado diferenciados, acciones como botones compactos y tipos capitalizados.

Todo se resuelve con **tokens CSS existentes o nuevos centralizados**, cambios de markup sobre los contenedores ya presentes y dos funciones puras nuevas (`stageSummaryBars`, `activityTypeLabel`). No se toca el almacenamiento, el esquema `v4` ni las reglas de `001`/`004`.

### Relación y supremacía sobre `002`

`002-crm-ui-refresh` estableció el sistema visual vigente y sigue siendo la referencia de superficies, escalas y accesibilidad. Esta iteración **no lo reemplaza**: completa sus reglas y revierte dos decisiones concretas que el uso real demostró insuficientes:

| Decisión de `002` | Cambio en `005` | Motivo |
|---|---|---|
| La barra de distribución se escala por **conteo** (`002`, sesión 2026-11-16) | Se escala por **monto**, proporcional al máximo de la fila (`FR-UI-013`) | Con conteos parejos, todas las barras miden lo mismo y la gráfica no informa; el requisito del usuario pide monto |
| El buscador de la cabecera usa una superficie clara (`--field-on-dark`, `#EEF3F1`) | Superficie oscura `#111827` (`FR-UI-003`) | La superficie clara rompe la cabecera oscura y deslumbra en modo oscuro |
| El verde de marca puede llevar texto oscuro en tema oscuro (`--on-accent: #04211D`) | Texto blanco fijo sobre `#0F766E` (`FR-UI-001`, `FR-UI-002`) | El texto oscuro sobre teal se percibe como "texto negro" y no cumple el criterio solicitado |

El resto de `002` (grilla de KPIs de 4 columnas, estados vacíos de `FR-UX-024`, sidebar con activo único, tablas con `aria-sort`) se conserva y se usa como base.

## Contexto técnico

| Aspecto | Decisión |
|---|---|
| Lenguaje / versión | JavaScript ES2022, HTML5 y CSS3; proyecto Vite 8 (`vite@^8.2.1`) |
| Dependencias | Ninguna nueva de ejecución ni de desarrollo; se reutilizan `Intl` y utilidades propias |
| Almacenamiento | `localStorage` con `schemaVersion` vigente; **sin cambios**, sin claves nuevas y sin migración |
| Pruebas | Vitest 4 + jsdom 30; unitarias para funciones puras, integración para DOM y flujo, `tests/performance` intacto |
| Plataforma | Navegadores modernos; escritorio ≥ 1024 px, tablet 640–1023 px, móvil < 640 px; Chrome y Firefox actuales |
| Tipo de proyecto | Aplicación web de una sola página, sin backend ni router |
| Objetivo de rendimiento | Mantener el presupuesto vigente de render < 500 ms sobre 500 clientes y 1000 oportunidades; los cambios son de CSS y presentación, sin trabajo O(n²) nuevo |
| Restricciones | WCAG 2.1 AA en los pares tocados; cero hexadecimales fuera de `:root`; escala tipográfica de cinco pasos; espaciado base 8 px (con las excepciones puntuales 3 px de franja y 6 px de gap de tarjeta, declaradas como tokens) |
| Accesibilidad | Foco visible conservado, `aria-sort` ya existente + indicador visual, `aria-hidden` en elementos decorativos, color nunca como única señal |
| Responsive | Cortes vigentes: `900 px` navegación y `640 px` tabla/drawer; la grilla de 2 columnas del formulario colapsa bajo `640 px` |
| Estilo | Tokens en `:root` y en el bloque `@media (prefers-color-scheme: dark)`; componentes con clases existentes, sin duplicar selectores por vista |

## Verificación de la constitución

Constitución vigente: `.specify/memory/constitution.md` **v1.0.0**.

| Principio / estándar | Estado | Evidencia o acción comprometida |
|---|---|---|
| I. Code Quality & Maintainability | Pasa el diseño | Los cálculos nuevos se aíslan en funciones puras (`stageSummaryBars`, `activityTypeLabel`, `formatHours`, `formatSatisfaction`); el resto son reglas CSS y ajustes de markup sobre componentes existentes. Sin abstracciones nuevas injustificadas. |
| II. Test-First & Verification | Pendiente de implementación | Cada función pura y cada contrato de DOM se prueba antes o junto con el cambio: ampliación de `stage-distribution.test.js`, `dashboard.test.js`, `table-sorting.test.js`, `data-table.test.js`, `activities.test.js`, `tickets-inbox.test.js` y `crm-metrics.test.js`. La suite vigente debe seguir en verde. |
| III. User Experience Consistency | Pasa el diseño | Un único tratamiento de botón primario, badge de prioridad y badge de estado; una sola grilla de formulario; contenedores normalizados; la misma señal de color en Panel, Tickets y Actividades. Los estados conservan etiqueta textual además del color. |
| IV. Performance & Reliability | Pasa el diseño | Cambios de presentación sin red ni dependencias; el cálculo de barras es O(etapas) sobre datos ya cargados; se conserva el presupuesto de render y la prueba de rendimiento. |
| Quality Standards | Pendiente | `npm run lint`, `npm run format:check`, `npm test -- --run` y `npm run build` en cada incremento; evidencia real en `README.md`. |
| Development Workflow | Pasa el diseño | Cinco incrementos revisables, uno por historia de usuario (`US-UI-01` a `US-UI-05`), cada uno con sus criterios y pruebas. |

**Desviaciones**:

- **Validación visual manual**: no se incorporan Playwright, capturas comparativas ni auditoría automatizada de contraste, por la misma restricción de stack registrada en `001` y `002`. Se sustituye por pruebas de contrato de DOM (clases, atributos, estilos calculados donde jsdom lo permite) y el recorrido de [quickstart.md](quickstart.md).
- **Tono exacto vs. contraste AA**: cuando un hexadecimal del enunciado no alcanza 4.5:1 sobre su fondo real, prevalece `NFR-UI-001`. Los casos medidos y su reemplazo se documentan en [research.md](research.md) §2 y §7; ningún requisito funcional se descarta.
- **`002` queda sin enmienda**: la supersesión de la escala por conteo se registra aquí y en `research.md`, sin reescribir la especificación anterior, porque `002` documenta el estado histórico de la iteración.

**Reevaluación post-diseño (Fase 1)**: las seis áreas son presentación y estructura de DOM. No agregan entidades, campos, claves de almacenamiento, dependencias ni fórmulas de negocio. La única lógica nueva son funciones de presentación puras y verificables. Los cuatro principios siguen en "Pasa el diseño".

## Decisiones de investigación (Fase 0)

`research.md` desarrolla cada decisión con justificación y alternativas descartadas. Las que condicionan el plan:

- **Superficie del buscador**: se reutiliza el token `--field-on-dark` como **fondo** oscuro (`#111827`) y se añaden `--field-on-dark-text` (`#F8FAFC`), `--field-on-dark-muted` (`#94A3B8`) y `--focus-on-dark`; el anillo de foco del topbar deja de usar el fondo como color.
- **Contraste de acciones**: fondo `#0F766E` con blanco mide 5.49:1 y cumple AA; `#0D9488` con blanco mide 3.75:1 y se reserva como acento no textual (bordes, iconos). Hover y estado activo usan `#115E59`.
- **Menú lateral**: se elimina `text-transform: uppercase`, `letter-spacing` y el peso 600 del encabezado desplegable; todos los módulos quedan en 14 px / 500 / formato oración. El texto de los módulos ya viene en formato oración desde `ModuleConfig`.
- **Contenedores**: se retira `max-width: 720px` de `.card`; se define un ancho de vista estándar de 1200 px para Clientes y Actividades y ancho completo para Tickets, con el mismo padding del Panel.
- **Tarjeta del embudo**: el "doble borde" proviene del `button.commercial-card__open` interno, que hereda el borde global de `button`; se resetea a un bloque sin borde. Se sustituye `overflow-wrap: anywhere` por `overflow-wrap: break-word` + `hyphens: none` para no partir palabras.
- **Franjas de etapa**: se implementan con `border-top: 3px solid` sobre `[data-status]`, con tokens nuevos `--stage-open`, `--stage-negotiation`, `--stage-won`, `--stage-lost`. La franja no lleva texto, por lo que no aplica contraste AA.
- **Barras del resumen**: ancho `(amount / maxAmount) × 100 %` sobre una pista de ancho completo; el color se decide por etapa (`abierta`/`ganada`/`perdida`) y no por índice.
- **KPIs críticos**: se marcan por `data-critical` en el contenedor y se alternan desde `dashboard.js`; la franja izquierda y el color de cifra se aplican solo con valor > 0. La cifra usa un token de alerta que cumple AA por tema.
- **Formato numérico**: `formatOneDecimal` se mantiene como primitiva; se añaden `formatHours` (`80.0 h`) y `formatSatisfaction` (`4.0 / 5`), y el SLA deja de interpolar un espacio antes de `%`.
- **Filtros de Tickets**: se reordena el markup del `toolbar` en bloques `.filter-field` y se mueve `#new-ticket-inbox` a una cabecera de vista junto al `<h1>`; no cambian ids ni listeners.
- **Tabla de Tickets**: se aprovechan las clases de columna ya existentes (`col-folio`, `col-subject`, `col-assignee`) para aplicar `nowrap` y `min-width`; la tabla conserva `.table-wrap` con `overflow-x: auto`.
- **Flecha de orden**: se agrega al `sort-button` un `span.sort-indicator` con `aria-hidden`; el sentido sigue viviendo en `aria-sort`, por lo que no se duplica información para lectores de pantalla.
- **Pills de prioridad**: se extrae `renderPriorityBadge(priority)` a `ui.js` y se reutiliza en el Panel y en la bandeja de Tickets; una sola definición visual.
- **Formulario de Clientes**: se envuelven los campos existentes en un `.form-grid` de dos columnas; no se mueven ids ni se altera el orden de tabulación lógico (Nombre → Código → Tipo → Próximo contacto → Correo → Teléfono → Descripción).
- **Placeholders**: el `blank` de los selectores generados pasa de `--` a textos descriptivos; en Actividades se usa `Seleccionar tipo…` y `Seleccionar responsable…`. El valor enviado sigue siendo cadena vacía.
- **Actividades**: el bucket ya existe (`completada`, `pendiente`, `para-hoy`, `vencida`); solo se agregan clases de variante. *Pendiente* y *Para hoy* comparten la familia ámbar, *Completada* verde y *Vencida* roja.
- **Acciones de actividad**: se reemplaza `.link-button` por `.btn.btn-compact` con variantes `--complete`, `--neutral`, `--danger`; se conservan los `data-*` que usa `app.js`.
- **Tipos de actividad**: se agrega `activityTypeLabel` con el mapa `llamada → Llamada`, `correo → Correo`, `reunion → Reunión`, `nota → Nota`, `tarea → Tarea`; el valor almacenado no cambia.

## Arquitectura y estructura

### Documentación de la feature

```text
specs/005-crm-ui-polish/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-polish.md
└── checklists/
    └── requirements.md
```

### Código tocado

```text
index.html                        # títulos de sección, cabecera de Tickets, toolbar, grilla de Clientes
src/
├── styles.css                    # tokens, shell, embudo, resumen, tickets, formularios, actividades
├── crm-metrics.js                # formatHours, formatSatisfaction, stageSummaryBars
├── components/
│   ├── dashboard.js              # KPIs críticos, formatos, título del resumen
│   ├── stage-distribution.js     # barras por monto y color por resultado
│   ├── commercial-board.js       # ninguna cambio de lógica; el markup ya permite las cuatro líneas
│   ├── ticket-list.js            # pills de prioridad y clases de columna
│   ├── activity-list.js          # badges por bucket, acciones compactas, tipo capitalizado
│   ├── activity-form.js          # placeholders descriptivos y etiquetas de tipo
│   ├── entity-form.js            # sin cambios de lógica; la grilla es de presentación
│   ├── data-table.js             # flecha de orden en el encabezado activo
│   └── ui.js                     # renderPriorityBadge compartido
└── app.js                        # placeholder de Tipo y de responsable; etiquetas de tipo en metadatos

tests/
├── unit/
│   ├── crm-metrics.test.js       # formatos y bars
│   ├── data-table.test.js        # sort indicator
│   └── kanban.test.js            # contrato de tarjeta (sin cortes, sin bordes anidados)
└── integration/
    ├── stage-distribution.test.js
    ├── dashboard.test.js
    ├── tickets-inbox.test.js
    └── activities.test.js
```

**Decisión de estructura**: se mantiene la organización vigente (un solo proyecto Vite, componentes por dominio, pruebas unitarias e integración separadas). No se crean carpetas, capas ni archivos de producción nuevos; el único archivo nuevo es documental (`contracts/ui-polish.md`).

## Diseño por área

### 1. Shell global (D1–D4 · `FR-UI-001…006`)

| Cambio | Archivo | Verificación |
|---|---|---|
| `--on-accent` blanco en ambos temas; `--accent` `#0F766E` y hover `#115E59`; estado activo del menú con el mismo par | `src/styles.css` | Medición de contraste en reposo, hover y foco; `.nav-module.active` y `.btn-primary` comparten token |
| `--field-on-dark` `#111827`, texto `#F8FAFC`, placeholder `#94A3B8`, `--focus-on-dark` para el anillo | `src/styles.css` | Inspección del input y del placeholder en las cinco vistas |
| `.nav-section .nav-label` sin mayúsculas forzadas: 14 px, peso 500, sin `letter-spacing` | `src/styles.css` | Comparación visual de los cinco módulos |
| `.card` sin `max-width`; `.view--standard` con `width: 100%; max-width: 1200px`; `.view--full` para Tickets | `src/styles.css`, `index.html` | Medición de ancho en 1280 px y 1440 px |

### 2. Embudo comercial (D5–D7 · `FR-UI-007…011`)

| Cambio | Archivo | Verificación |
|---|---|---|
| `.commercial-card` con `display: flex; flex-direction: column; gap: 6px; text-align: left; padding: 12px; border-radius: 8px` y tipografía por línea | `src/styles.css` | Inspección de una tarjeta con datos completos |
| `.commercial-card__open` sin borde, fondo ni padding; título, cliente, monto y cierre como bloques | `src/styles.css` | Un solo borde visible por tarjeta |
| `overflow-wrap: break-word` y `hyphens: none` en los textos de la tarjeta | `src/styles.css` | Título `Agroindustrial` y cliente largo no se parten a mitad |
| `border-top: 3px solid` por `[data-status]` con tokens de etapa | `src/styles.css` | Seis columnas con seis colores semánticos |

### 3. Panel (D8–D11 · `FR-UI-012…016`)

| Cambio | Archivo | Verificación |
|---|---|---|
| `<h2 id="stage-distribution-heading">Resumen del embudo</h2>` antes de `#stage-distribution`, con `aria-labelledby` | `index.html` | Título visible y separado de *Soporte* |
| `stageSummaryBars(buckets)` devuelve `{ status, amount, ratio, result }` con `ratio = amount / maxAmount` y `0` si el máximo es 0 | `src/crm-metrics.js` | Casos: montos distintos, todos en cero, una sola etapa |
| `.stage-bar` con pista de ancho completo y color por `data-result` (`open`/`won`/`lost`) | `src/styles.css`, `src/components/stage-distribution.js` | Barra mayor al 100 %, *Perdida* roja |
| `data-critical` y `.kpi--critical` en los tres KPIs de vencimientos, alternado con valor > 0 | `index.html`, `src/components/dashboard.js`, `src/styles.css` | Valor 1 → franja y cifra de alerta; valor 0 → neutro |
| `formatHours` y `formatSatisfaction`; SLA sin espacio antes de `%` | `src/crm-metrics.js`, `src/components/dashboard.js` | `50%`, `66.7%`, `80.0 h`, `4.0 / 5` |

### 4. Tickets (D12–D14 · `FR-UI-017…021`)

| Cambio | Archivo | Verificación |
|---|---|---|
| Cabecera de vista con `<h1>` y `#new-ticket-inbox` a la derecha | `index.html`, `src/styles.css` | Botón en la esquina superior derecha |
| `toolbar` con cuatro `.filter-field` (etiqueta + selector) y `#ticket-clear-filters` al final, en una fila con `flex-wrap` | `index.html`, `src/styles.css` | Una fila en 1280 px |
| `.view--full`, `.table-wrap` con scroll propio y `.data-table` sin recortar columnas | `src/styles.css` | Sin scroll de página; scroll solo dentro de la tabla |
| `nowrap` en `col-folio`, `col-assignee`, `col-priority` y badges; `min-width: 220px` en `col-subject` | `src/styles.css` | Folio `TKT-2026-0003` en una línea |
| `renderPriorityBadge` en `ui.js`, reutilizado en Panel y bandeja | `src/components/ui.js`, `dashboard.js`, `ticket-list.js` | Tres pills con etiqueta y color |
| `span.sort-indicator` con ↑/↓ en la columna activa | `src/components/data-table.js`, `src/styles.css` | Cambia al invertir el orden; `aria-sort` intacto |

### 5. Clientes (D15–D16 · `FR-UI-022…024`)

| Cambio | Archivo | Verificación |
|---|---|---|
| `.form-grid` de dos columnas, `gap: 16px`, con Descripción a `grid-column: 1 / -1` | `index.html`, `src/styles.css` | Pares Nombre+Código, Tipo+Próximo contacto, Correo+Teléfono; guardado visible en 1366×768 |
| `blank` del selector de Tipo: `Seleccionar tipo…`; responsable: `Seleccionar responsable…` | `src/app.js`, `src/components/activity-form.js` | Ningún `--` visible |
| Asterisco de obligatorio en `#F87171` mediante `.required-mark` | `index.html`, `src/styles.css` | Los cuatro campos obligatorios de Clientes y los de Actividades |

### 6. Actividades (D17–D19 · `FR-UI-025…028`)

| Cambio | Archivo | Verificación |
|---|---|---|
| Badge con variante por bucket (`--completada`, `--pendiente`, `--vencida`) y alineado a la derecha | `src/components/activity-list.js`, `src/styles.css` | Tres estados visualmente distintos; badge al extremo |
| `.btn.btn-compact` con variantes `--complete`, `--neutral`, `--danger`, `gap: 8px`, sin subrayado | `src/components/activity-list.js`, `src/styles.css` | Jerarquía visible sin leer el texto |
| `activityTypeLabel` aplicado en lista, detalle y selector | `src/crm-rules.js`, `src/components/activity-list.js`, `src/components/activity-form.js`, `src/app.js` | `Reunión`, `Llamada`, `Nota`, `Correo`, `Tarea` |

## Contratos de interfaz

El contrato vive en [contracts/ui-polish.md](contracts/ui-polish.md) y fija:

- **Tokens**: nombres, valor y tema de cada color y medida nueva.
- **Contraste**: pares texto/fondo obligatorios con su ratio mínimo y la regla de sustitución cuando un hexadecimal no alcanza AA.
- **DOM**: ids, clases y atributos (`data-status`, `data-result`, `data-critical`, `aria-sort`, `aria-hidden`) que las pruebas y la interfaz comparten.
- **No regresión**: ids, `data-*` y listeners existentes que no cambian.

## Vista derivada y datos

[data-model.md](data-model.md) documenta las dos únicas estructuras nuevas, ambas **derivadas y no persistentes**: `StageSummaryBar` y `ActivityBadge`. No hay entidades, campos ni migraciones.

## Estrategia de pruebas

| Nivel | Archivo | Qué prueba |
|---|---|---|
| Unitaria | `tests/unit/crm-metrics.test.js` | `stageSummaryBars` (proporción, máximo 0, montos inválidos), `formatHours`, `formatSatisfaction` |
| Unitaria | `tests/unit/data-table.test.js` | Indicador de orden presente solo en la columna activa y con el sentido correcto; `aria-sort` no cambia |
| Unitaria | `tests/unit/kanban.test.js` | Contrato de tarjeta: una sola raíz con borde lógico, cuatro bloques de texto, sin `overflow-wrap: anywhere` |
| Integración | `tests/integration/stage-distribution.test.js` | Anchos proporcionales en el DOM, color por resultado, caso de monto máximo cero |
| Integración | `tests/integration/dashboard.test.js` | KPIs críticos con y sin valor, formatos `66.7%`, `80.0 h`, `4.0 / 5`, título *Resumen del embudo* |
| Integración | `tests/integration/tickets-inbox.test.js` | Orden del toolbar, pills de prioridad, clases `col-*` y flecha de orden |
| Integración | `tests/integration/activities.test.js` | Badges por bucket, clases de acción, etiquetas `Reunión`/`Llamada`/`Nota`/`Correo` |
| Estática | `npm run lint`, `npm run format:check`, `npm run build` | Calidad y compilación |

**Regla de no regresión**: la suite vigente debe seguir en verde. Las pruebas acopladas al markup de Actividades o de la tabla se actualizan en la misma tarea que el cambio, nunca se eliminan.

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Un hexadecimal del enunciado no cumple AA | Requisito de accesibilidad incumplido | Se elige el tono AA más cercano por tema y se documenta la medición en `research.md`; prevalece `NFR-UI-001` |
| El ancho completo rompe la lectura de formularios largos | Líneas demasiado largas | Máximo 1200 px en formularios/listados; Tickets solo usa ancho completo porque su contenido es tabular |
| Cambios de markup rompen pruebas acopladas | Suite roja | Se actualizan junto con el cambio y se conservan ids, `data-*` y listeners |
| `nowrap` en tablas provoca desbordes fuera de la tarjeta | Scroll de página | El scroll queda contenido en `.table-wrap`; se verifica `document.scrollingElement.scrollWidth` en 1280 px |
| Badges con color corporativo sin contraste | Texto ilegible | El color identifica la categoría, pero el texto usa tokens AA (`--success`, `--warning-text`, `--danger`) |
| Duplicar estilos de pill entre Panel y Tickets | Deriva visual | Una sola función `renderPriorityBadge` y una sola clase `.priority-badge` |

## Complejidad

No se registran violaciones de la constitución. No hay proyectos, capas, dependencias ni abstracciones nuevas; el cambio se resuelve con tokens, reglas CSS, ajustes de markup y funciones puras de presentación.

## Entregables

1. Especificación, plan, investigación, modelo derivado, contrato y guía de validación de `005`.
2. Correcciones visuales de las seis áreas en `index.html`, `src/styles.css` y los componentes listados.
3. Pruebas nuevas o ampliadas que cubren cada `SC-UI-*` verificable en jsdom.
4. Evidencia de `npm run lint`, `npm run format:check`, `npm test -- --run` y `npm run build` registrada en `README.md`.
5. `quickstart.md` con el recorrido manual de aceptación y la tabla de contraste medida.
