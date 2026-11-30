# Plan de implementación: pulido visual y consistencia del CRM

**Feature**: `005-crm-ui-polish` | **Rama**: `main` (sin ramas secundarias) | **Fecha**: 2026-11-29 | **Actualización**: 2026-11-29 — selector de tema | **Especificación**: [spec.md](spec.md) | **Investigación**: [research.md](research.md) | **Modelo**: [data-model.md](data-model.md) | **Contrato**: [contracts/ui-polish.md](contracts/ui-polish.md) | **Validación**: [quickstart.md](quickstart.md) | **Checklist**: [checklists/requirements.md](checklists/requirements.md) | **Base visual**: [../002-crm-ui-refresh/spec.md](../002-crm-ui-refresh/spec.md)

## Resumen

El CRM ya entrega el flujo comercial (`001`, `003`), el rediseño de interfaz (`002`) y el ticket de post-venta (`004`). Lo que resta no es funcionalidad: son diecinueve defectos de lectura y jerarquía (D1–D19 de la especificación) que el rediseño de `002` no cerró porque se evaluaron sobre una pantalla y un estado que ya cambiaron, más la falta de un selector de tema (D20–D24) que impide elegir y conservar la apariencia.

Esta iteración ajusta **siete frentes** sin agregar dominio ni dependencias:

1. **Shell global**: contraste de acciones primarias y estado activo, buscador sobre la cabecera oscura, tipografía única del menú lateral y contenedores a todo el ancho.
2. **Embudo comercial**: tarjeta en cuatro líneas sin cortes de palabra, contenedor único sin bordes anidados y franja superior semántica por etapa.
3. **Panel**: título *Resumen del embudo*, barras proporcionales al monto máximo y coloreadas por resultado, KPIs críticos condicionales y formatos numéricos unificados.
4. **Tickets**: filtros en una fila, acción principal junto al título, tabla sin recortes, pills de prioridad y flecha de orden.
5. **Clientes**: formulario en grilla de dos columnas, placeholders descriptivos y asterisco de obligatorio diferenciado.
6. **Actividades**: badges de estado diferenciados, acciones como botones compactos y tipos capitalizados.
7. **Tema claro/oscuro**: selector en la cabecera, modo oscuro por defecto, preferencia en `crm:theme`, paletas completas bajo `[data-theme="light"]`/`[data-theme="dark"]` y cobertura de todas las vistas, overlays y banners.

Todo se resuelve con **tokens CSS existentes o nuevos centralizados**, cambios de markup sobre los contenedores ya presentes y funciones puras nuevas (`stageSummaryBars`, `activityTypeLabel`, `resolveTheme`, `toggleTheme`). No se toca el esquema comercial `v5` ni las reglas de `001`/`004`; la única clave nueva de `localStorage` es `crm:theme`.

### Relación y supremacía sobre `002`

`002-crm-ui-refresh` estableció el sistema visual vigente y sigue siendo la referencia de superficies, escalas y accesibilidad. Esta iteración **no lo reemplaza**: completa sus reglas y revierte dos decisiones concretas que el uso real demostró insuficientes:

| Decisión de `002` | Cambio en `005` | Motivo |
|---|---|---|
| La barra de distribución se escala por **conteo** (`002`, sesión 2026-11-16) | Se escala por **monto**, proporcional al máximo de la fila (`FR-UI-013`) | Con conteos parejos, todas las barras miden lo mismo y la gráfica no informa; el requisito del usuario pide monto |
| El buscador de la cabecera usa una superficie clara (`--field-on-dark`, `#EEF3F1`) | Superficie oscura `#111827` (`FR-UI-003`) | La superficie clara rompe la cabecera oscura y deslumbra en modo oscuro |
| El verde de marca puede llevar texto oscuro en tema oscuro (`--on-accent: #04211D`) | Texto blanco fijo sobre `#0F766E` (`FR-UI-001`, `FR-UI-002`) | El texto oscuro sobre teal se percibe como "texto negro" y no cumple el criterio solicitado |
| El tema oscuro se activa solo con `prefers-color-scheme` y no hay preferencia persistida | Selector explícito de dos estados, oscuro por defecto y `crm:theme` (`FR-UI-029…031`) | El usuario debe poder elegir y conservar la apariencia; la demo debe abrir siempre en el tema validado |

El resto de `002` (grilla de KPIs de 4 columnas, estados vacíos de `FR-UX-024`, sidebar con activo único, tablas con `aria-sort`) se conserva y se usa como base. La paleta oscura vigente se conserva como punto de partida del tema oscuro; la paleta clara vigente se convierte en el tema claro explícito.

## Contexto técnico

| Aspecto | Decisión |
|---|---|
| Lenguaje / versión | JavaScript ES2022, HTML5 y CSS3; proyecto Vite 8 (`vite@^8.2.1`) |
| Dependencias | Ninguna nueva de ejecución ni de desarrollo; se reutilizan `Intl` y utilidades propias |
| Almacenamiento | `localStorage` comercial con `schemaVersion` `v5`; **sin cambios, sin migración**. Se agrega solo la clave independiente `crm:theme` (`"dark"` \| `"light"`) para la preferencia de tema |
| Pruebas | Vitest 4 + jsdom 30; unitarias para funciones puras, integración para DOM y flujo, `tests/performance` intacto; se agregan `tests/unit/theme.test.js` y `tests/integration/theme-toggle.test.js` |
| Plataforma | Navegadores modernos; escritorio ≥ 1024 px, tablet 640–1023 px, móvil < 640 px; Chrome y Firefox actuales |
| Tipo de proyecto | Aplicación web de una sola página, sin backend ni router |
| Objetivo de rendimiento | Mantener el presupuesto vigente de render < 500 ms sobre 500 clientes y 1000 oportunidades; los cambios son de CSS y presentación, sin trabajo O(n²) nuevo |
| Restricciones | WCAG 2.1 AA en los pares tocados; cero hexadecimales fuera de `:root` y de los bloques `[data-theme="light"]`/`[data-theme="dark"]`; escala tipográfica de cinco pasos; espaciado base 8 px (con las excepciones puntuales 3 px de franja y 6 px de gap de tarjeta, declaradas como tokens) |
| Accesibilidad | Foco visible conservado, `aria-sort` ya existente + indicador visual, `aria-hidden` en elementos decorativos, color nunca como única señal; selector de tema con nombre accesible y estado `aria-pressed` |
| Responsive | Cortes vigentes: `900 px` navegación y `640 px` tabla/drawer; la grilla de 2 columnas del formulario colapsa bajo `640 px`; el selector de tema puede quedar solo con iconos en pantalla angosta |
| Estilo | Tokens compartidos en `:root` y paletas completas en `[data-theme="light"]` / `[data-theme="dark"]`; se elimina el uso de `prefers-color-scheme` para decidir el tema. Componentes con clases existentes, sin duplicar selectores por vista |

## Verificación de la constitución

Constitución vigente: `.specify/memory/constitution.md` **v1.0.0**.

| Principio / estándar | Estado | Evidencia o acción comprometida |
|---|---|---|
| I. Code Quality & Maintainability | Pasa el diseño | Los cálculos nuevos se aíslan en funciones puras (`stageSummaryBars`, `activityTypeLabel`, `formatHours`, `formatSatisfaction`, `resolveTheme`, `toggleTheme`); el resto son reglas CSS y ajustes de markup sobre componentes existentes. `src/theme.js` es un módulo pequeño y justificado por la persistencia y el arranque temprano. |
| II. Test-First & Verification | Pendiente de implementación | Cada función pura y cada contrato de DOM se prueba antes o junto con el cambio: ampliación de `stage-distribution.test.js`, `dashboard.test.js`, `table-sorting.test.js`, `data-table.test.js`, `activities.test.js`, `tickets-inbox.test.js`, `crm-metrics.test.js`, `ui-shell.test.js`, `accessibility.test.js`, y nuevos `theme.test.js` y `theme-toggle.test.js`. La suite vigente debe seguir en verde. |
| III. User Experience Consistency | Pasa el diseño | Un único tratamiento de botón primario, badge de prioridad, badge de estado y selector de tema; una sola grilla de formulario; contenedores normalizados; la misma señal de color en Panel, Tickets y Actividades; un único conjunto de tokens para ambos temas. Los estados conservan etiqueta textual además del color. |
| IV. Performance & Reliability | Pasa el diseño | Cambios de presentación sin red ni dependencias; el cálculo de barras es O(etapas) sobre datos ya cargados; el cambio de tema solo alterna un atributo y tokens, sin re-render de datos ni escritura comercial; se conserva el presupuesto de render y la prueba de rendimiento. |
| Quality Standards | Pendiente | `npm run lint`, `npm run format:check`, `npm test -- --run` y `npm run build` en cada incremento; evidencia real en `README.md`. |
| Development Workflow | Pasa el diseño | Seis incrementos revisables, uno por historia de usuario (`US-UI-01` a `US-UI-06`), cada uno con sus criterios y pruebas. |

**Cierre de implementación (2026-11-30)**: los estados «Pendiente» y «Parcial» de la tabla son los del momento de planificar. La implementación está cerrada y su evidencia automatizada se registra en `README.md`; solo quedan abiertas las validaciones manuales listadas en `tasks.md`.

**Desviaciones**:

- **Validación visual manual**: no se incorporan Playwright, capturas comparativas ni auditoría automatizada de contraste, por la misma restricción de stack registrada en `001` y `002`. Se sustituye por pruebas de contrato de DOM (clases, atributos, estilos calculados donde jsdom lo permite) y el recorrido de [quickstart.md](quickstart.md).
- **Tono exacto vs. contraste AA**: cuando un hexadecimal del enunciado no alcanza 4.5:1 sobre su fondo real, prevalece `NFR-UI-001`. Los casos medidos y su reemplazo se documentan en [research.md](research.md) §2 y §7; ningún requisito funcional se descarta.
- **`002` queda sin enmienda**: la supersesión de la escala por conteo se registra aquí y en `research.md`, sin reescribir la especificación anterior, porque `002` documenta el estado histórico de la iteración.

**Reevaluación post-diseño (Fase 1)**: las siete áreas son presentación, estructura de DOM y una preferencia local de tema. No agregan entidades, campos, fórmulas de negocio ni migraciones. La única clave nueva de `localStorage` es `crm:theme`, fuera del esquema comercial. La lógica nueva se aísla en funciones puras y verificables. Los cuatro principios siguen en "Pasa el diseño".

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
- **Tema explícito**: se reemplaza `@media (prefers-color-scheme: dark)` por `[data-theme="light"]` y `[data-theme="dark"]` sobre `<html>`; `:root` conserva escalas y tokens comunes. El atributo se escribe antes del primer pintado con un script bloqueante en `<head>` y un valor estático `data-theme="dark"`.
- **Preferencia de tema**: `src/theme.js` expone `THEME_KEY = 'crm:theme'`, `DEFAULT_THEME = 'dark'`, `THEME_VALUES`, `resolveTheme(value)`, `toggleTheme(theme)`, `readTheme(storage)` → `{ theme, source }`, `saveTheme(theme, storage)` → boolean y `applyTheme(theme, root)`. Toda lectura/escritura captura excepciones de `localStorage`; la preferencia inválida se resuelve como oscuro.
- **Selector de tema**: dos botones `[data-theme-option="light"]` y `[data-theme-option="dark"]` dentro de `#theme-selector`, agrupados con `role="group"` y `aria-label="Tema de la interfaz"`; cada uno expone `aria-pressed`. Se ubica en `.topbar-actions` junto a la acción principal y conserva el foco visible del topbar.
- **Cobertura de superficies**: la paleta se aplica por tokens en `body`, `.topbar`, `.sidebar`, `.card`, tablas, formularios, `.overlay`, `.storage-warning`, `.config-error`, `.campaign-card`, `.commercial-column` y estados vacíos. No se agregan overrides por vista.
- **Contraste de bordes y foco**: se agregan tokens `--control-border` y `--control-border-hover` para bordes de controles (≥ 3:1), se ajusta `--border` estructural para que siga visible en ambos temas (≥ 1.5:1) y `--focus-ring` cambia por tema (`#0F766E` en claro, `#2DD4BF` en oscuro). El detalle medido está en `research.md` §15.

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
index.html                        # títulos de sección, cabecera de Tickets, toolbar, grilla de Clientes,
                                  # script temprano de tema y selector en la cabecera
src/
├── styles.css                    # tokens de ambos temas, shell, embudo, resumen, tickets, formularios, actividades
├── theme.js                      # clave crm:theme, resolución, persistencia y aplicación del tema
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
└── app.js                        # inicialización del tema, selector, placeholders y etiquetas de tipo

tests/
├── unit/
│   ├── crm-metrics.test.js       # formatos y bars
│   ├── data-table.test.js        # sort indicator
│   ├── kanban.test.js            # contrato de tarjeta (sin cortes, sin bordes anidados)
│   └── theme.test.js             # resolución, default, toggle, persistencia y errores de storage
└── integration/
    ├── stage-distribution.test.js
    ├── dashboard.test.js
    ├── tickets-inbox.test.js
    ├── activities.test.js
    ├── theme-toggle.test.js      # selector, atributo data-theme, persistencia y superficies
    ├── ui-shell.test.js          # presencia y accesibilidad del selector
    └── accessibility.test.js     # disciplina de tokens y foco
```

**Decisión de estructura**: se mantiene la organización vigente (un solo proyecto Vite, componentes por dominio, pruebas unitarias e integración separadas). Se agrega un módulo de producción pequeño y justificado (`src/theme.js`) y dos archivos de prueba; el resto son ajustes sobre archivos existentes. El contrato sigue en `contracts/ui-polish.md`.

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

### 7. Tema claro/oscuro (D20–D24 · `FR-UI-029…035`)

| Cambio | Archivo | Verificación |
|---|---|---|
| `<html lang="es" data-theme="dark">` y script bloqueante en `<head>` que lee `crm:theme` y aplica `light`/`dark` antes del primer pintado | `index.html` | Perfil sin clave abre oscuro; no hay destello al recargar con `light` |
| `src/theme.js` con `THEME_KEY`, `DEFAULT_THEME`, `resolveTheme`, `toggleTheme`, `readTheme`, `saveTheme` y `applyTheme`; lectura/escritura tolerante a excepciones | `src/theme.js` | Valores válidos, inválidos, ausentes y storage que lanza error |
| Selector `#theme-selector` con dos botones `[data-theme-option]`, `role="group"`, `aria-pressed` y texto *Claro*/*Oscuro*; agrupado en `.topbar-actions` | `index.html`, `src/app.js`, `src/styles.css` | Una sola opción activa; teclado y foco visible; estado anunciado |
| Inicialización y listener del selector: lee la preferencia, aplica el tema, actualiza `aria-pressed` y guarda `crm:theme` al cambiar | `src/app.js` | Cambio inmediato sin recarga; persistencia tras recargar; no altera la vista |
| Paletas completas bajo `[data-theme="light"]` y `[data-theme="dark"]`; se retira `@media (prefers-color-scheme: dark)`; `color-scheme` por tema | `src/styles.css` | Ambos temas se fuerzan de forma determinista; tokens de fondo, texto, borde, acento, estados y chrome |
| Tokens `--control-border`, `--control-border-hover`, `--chrome-border` y `--focus-ring` por tema; corrección del `outline` de `.ticket-row:focus-visible`; ajuste de `--border` estructural | `src/styles.css` | Controles y foco ≥ 3:1; bordes estructurales visibles en ambos temas |
| Cobertura de `.topbar`, `.sidebar`, `.card`, tablas, formularios, `.overlay`, `.storage-warning`, `.config-error`, `.campaign-card`, `.commercial-column` y estados vacíos | `src/styles.css` | Recorrido de todas las vistas, modal, cajón y banner en ambos temas |
| Estilos del selector: alto 40 px, borde visible, opción activa con `--accent` y `--on-accent`, hover y foco del topbar; en `< 640 px` puede mostrar solo iconos con nombre accesible | `src/styles.css` | Contraste, área táctil y no solapamiento con buscador/acción principal |

## Contratos de interfaz

El contrato vive en [contracts/ui-polish.md](contracts/ui-polish.md) y fija:

- **Tokens**: nombres, valor y tema de cada color y medida nueva, incluidos los tokens de tema y de borde de control.
- **Contraste**: pares texto/fondo obligatorios con su ratio mínimo y la regla de sustitución cuando un hexadecimal no alcanza AA.
- **DOM**: ids, clases y atributos (`data-status`, `data-result`, `data-critical`, `aria-sort`, `aria-hidden`, `data-theme`, `data-theme-option`, `aria-pressed`) que las pruebas y la interfaz comparten.
- **No regresión**: ids, `data-*` y listeners existentes que no cambian; claves comerciales y `schemaVersion` intactos; `crm:theme` es la única clave nueva.

## Vista derivada y datos

[data-model.md](data-model.md) documenta las estructuras derivadas no persistentes (`StageSummaryBar`, `KpiCriticalState`, `SortIndicatorState`, `ActivityBadge`, `ActivityTypeLabel`) y la única preferencia local nueva: `ThemePreference` en `crm:theme`. No hay entidades comerciales, campos ni migraciones.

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
| Unitaria | `tests/unit/theme.test.js` | `resolveTheme` (válido, inválido, ausente), `toggleTheme`, `readTheme`/`saveTheme` con storage que lanza error, `THEME_KEY === 'crm:theme'` y default `dark` |
| Integración | `tests/integration/theme-toggle.test.js` | `data-theme` en `<html>`, dos opciones con `aria-pressed`, cambio sin recarga, persistencia en `crm:theme`, cobertura de vistas/overlays/banners y no alteración de claves comerciales |
| Integración | `tests/integration/ui-shell.test.js`, `tests/integration/accessibility.test.js` | Selector presente y accesible; tokens de tema declarados bajo `[data-theme]`; sin `prefers-color-scheme` decidiendo el tema; foco visible |
| Estática | `npm run lint`, `npm run format:check`, `npm run build` | Calidad y compilación |
| Trazabilidad | Sección «Trazabilidad» de [`tasks.md`](tasks.md#trazabilidad): historia → fase → prueba; escenarios y `SC-UI-001…026` en [`spec.md`](spec.md) |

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
| Destello del tema contrario al recargar | Mala percepción y parpadeo | `<html data-theme="dark">` estático y script bloqueante en `<head>` que aplica la preferencia antes del primer pintado |
| El modo claro conserva el chrome oscuro y se percibe incompleto | Confusión sobre el alcance del tema | Se documenta que la cabecera/sidebar son identidad de marca; las superficies de contenido, overlays y banners sí cambian y se validan en el recorrido |
| `localStorage` bloqueado o con cuota llena | El cambio de tema falla o rompe el arranque | `readTheme`/`saveTheme` capturan excepciones; el tema se aplica en memoria y la aplicación sigue usable |
| Colores fijos por componente | Una vista no responde al tema | Auditoría de tokens en `styles.css`: cero hexadecimales fuera de `:root` y de los bloques `[data-theme]`; prueba de disciplina en `accessibility.test.js` |
| Pruebas contaminadas por `crm:theme` | Resultados falsos o claves comerciales alteradas | Cada prueba limpia/restaura solo `crm:theme`; las aserciones de no regresión comparan `erp_base_module:*` y `schemaVersion` |
| Cambio de tema con un modal abierto | Pérdida de foco o cierre inesperado | El cambio solo alterna el atributo y los tokens; no re-renderiza ni cierra overlays; se prueba abriendo modal y cajón antes y después del cambio |
| El script temprano de `<head>` y `src/theme.js` divergen | El primer pintado y el selector no coinciden | El script inline solo lee `crm:theme`, valida `light`/`dark` y escribe `data-theme`; los valores y el default se prueban en `theme.test.js` y el módulo queda como fuente de verdad del resto de la lógica |

## Complejidad

No se registran violaciones de la constitución. Se agrega un módulo de producción pequeño (`src/theme.js`) porque la lectura temprana y la persistencia del tema no pertenecen a ningún componente de dominio; no hay capas, dependencias ni abstracciones injustificadas. El resto se resuelve con tokens, reglas CSS, ajustes de markup y funciones puras de presentación.

## Entregables

1. Especificación, plan, investigación, modelo de datos, contrato y guía de validación de `005`, actualizados con el selector de tema.
2. Correcciones visuales de las siete áreas en `index.html`, `src/styles.css`, `src/theme.js` y los componentes listados.
3. Pruebas nuevas o ampliadas que cubren cada `SC-UI-*` verificable en jsdom, incluidas las de tema y persistencia.
4. Evidencia de `npm run lint`, `npm run format:check`, `npm test -- --run` y `npm run build` registrada en `README.md`.
5. `quickstart.md` con el recorrido manual de aceptación en ambos temas y la tabla de contraste medida.
6. Verificación explícita de que `crm:theme` es la única clave nueva y de que `schemaVersion` `v5` y las claves comerciales permanecen intactos.
