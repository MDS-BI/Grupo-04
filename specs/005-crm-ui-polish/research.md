# Investigación (Fase 0): pulido visual y consistencia del CRM

**Feature**: `005-crm-ui-polish` | **Fecha**: 2026-11-29 | **Plan**: [plan.md](plan.md) | **Especificación**: [spec.md](spec.md)

Este documento resuelve las decisiones técnicas de la iteración. No quedan `NEEDS CLARIFICATION`: los valores del enunciado se auditaron contra el sistema vigente y, donde no alcanzaban AA, se eligió el tono más cercano que sí cumple, dejando constancia de la medición.

## 1. Punto de partida verificado

| Hecho | Evidencia en el repositorio | Consecuencia |
|---|---|---|
| Las acciones primarias ya usan `--on-accent`, pero el tema oscuro lo redefine a `#04211D` | `src/styles.css` (`:root` y bloque `prefers-color-scheme: dark`) | El texto "oscuro" aparece sobre todo en tema oscuro; se fija blanco en ambos temas |
| El buscador usa `--field-on-dark: #EEF3F1` como fondo | `#global-search-input`, `:root` | Rompe la cabecera oscura; se invierte el token a superficie oscura |
| Los encabezados de grupo usan `text-transform: uppercase` y peso 600 | `.nav-section .nav-label` | Única causa de la diferencia con Panel/Tickets/Actividades |
| `.card` limita a `max-width: 720px` | bloque "Cards, forms, buttons" | Origen del encajonamiento de Clientes, Tickets y Actividades |
| La tarjeta del embudo tiene un `button` interno con borde heredado | `commercial-board.js` (`commercial-card__open`) + regla global `button` | El "doble borde" es real y medible |
| `overflow-wrap: anywhere` en `.commercial-card` | `src/styles.css` | Provoca cortes como `Agroindu-strial` |
| El resumen se escala por **conteo** | `stage-distribution.js`: `count / total` | Barras casi idénticas aunque los montos difieran |
| `--board-column-accent/won/lost` existen, pero no se aplican a las columnas | tokens sin uso | Se reutilizan como base de las franjas |
| El SLA interpola `${valor} %`; horas y satisfacción no muestran unidad/escala | `dashboard.js` | Origen de `66.7 %`, `80.0` y `4.0` |
| `buildHeaderCell` solo expone `aria-sort`, sin flecha | `data-table.js` | El orden no se percibe visualmente |
| `.link-button` tiene `text-decoration: underline`, `padding: 0` y un solo color | `styles.css` + `activity-list.js` | Las tres acciones parecen el mismo enlace |
| `ACTIVITY_TYPES` almacena en minúsculas y el `<option>` pinta el valor crudo | `crm-rules.js`, `activity-form.js` | `reunion`, `llamada`, `nota`, `correo` visibles |
| La etiqueta de `category` nace como `--` | `app.js` (`ensureCategoryControl`) | Placeholder no descriptivo |
| El tema oscuro se activa solo con `@media (prefers-color-scheme: dark)` y no hay selector | `src/styles.css` (bloque final) | El usuario no puede elegir ni conservar claro/oscuro |
| No existe `crm:theme` ni una preferencia local de tema | búsqueda en `src/` y `tests/` | Se agrega una clave independiente, fuera del esquema comercial `v5` |
| Los tokens de borde actuales son sutiles (`--border: #E4E7EC` en claro, `#243049` en oscuro) | `src/styles.css` `:root` y bloque oscuro | Los controles necesitan un token de borde con ≥ 3:1; los separadores estructurales deben seguir visibles |

## 2. Contraste: mediciones y sustituciones

Ratios calculados con la fórmula WCAG 2.x sobre los colores reales del tema claro (`--surface: #FFFFFF`) y oscuro (`#0F1726` de campo / `#0A101C` de chrome).

| Par solicitado | Ratio | ¿AA (4.5:1)? | Decisión |
|---|---|---|---|
| `#FFFFFF` sobre `#0F766E` | **5.49:1** | Sí | Fondo de acciones primarias y del ítem activo |
| `#FFFFFF` sobre `#0D9488` | 3.75:1 | No | Se usa solo como acento no textual (bordes, iconos, detalles) |
| `#FFFFFF` sobre `#115E59` (hover) | **7.03:1** | Sí | Estado hover/activo |
| `#F8FAFC` sobre `#111827` (buscador) | **16.9:1** | Sí | Texto del campo |
| `#94A3B8` sobre `#111827` (placeholder) | **6.9:1** | Sí | Placeholder |
| `#F8FAFC` sobre `#0A101C` (foco en oscuro) | 11.6:1 | Sí | Anillo de foco del topbar |
| `#F87171` sobre blanco | 2.76:1 | No | En claro se sustituye por `#B42318` (**6.57:1**); `#F87171` se conserva en tema oscuro |
| `#0F6F3F` sobre `#E8F6EE` (Completada) | **5.56:1** | Sí | Badge verde con etiqueta |
| `#8A6100` sobre `#FFF8E1` (Pendiente) | **5.17:1** | Sí | Badge ámbar con etiqueta |
| `#991B1B` sobre `#FEE2E2` (Vencida) | **6.65:1** | Sí | Badge rojo con etiqueta |
| `#B54708` sobre `#FDF2E4` (Media) | 4.7:1 | Sí | Pill de prioridad, igual que el Panel |
| `#B42318` sobre `#FDECEA` (Alta) | 5.9:1 | Sí | Pill de prioridad |
| `#52606F` sobre `#F1F5F9` (Baja) | 7.0:1 | Sí | Pill de prioridad |
| Barras `#0EA5E9` / `#10B981` / `#EF4444` sobre blanco | 2.77 / 2.54 / 3.35 | No aplica como texto | Son gráficos redundantes: cada fila lleva etapa, conteo y monto en texto |

**Decisión**: el requisito de color del enunciado describe la **identidad cromática**; el texto que se apoya en ese color debe cumplir AA. Por eso los badges usan fondo tenue + texto oscuro del mismo matiz, y las barras llevan siempre etiqueta y cifra al lado.

**Alternativa descartada**: usar los hex del enunciado como color de texto en todos los temas. Produciría badges ilegibles (`#F59E0B` sobre blanco = 2.1:1) y contradiría `NFR-UI-001`.

## 3. Buscador sobre cabecera oscura

- **Decisión**: `#global-search-input` usa `background: var(--field-on-dark)` con `--field-on-dark: #111827`, borde `1px solid #334155`, `color: #F8FAFC` y `::placeholder: #94A3B8`. El anillo de foco del topbar pasa a `--focus-on-dark: #F8FAFC`.
- **Racional**: mantiene el nombre del token que ya usan `#global-search-input` y el anillo del topbar, evita reglas nuevas por vista y funciona igual en tema claro y oscuro. El icono de lupa usa `--sidebar-text`, que ya contrasta sobre el chrome.
- **Alternativa descartada**: crear un token nuevo `--search-bg` y dejar `--field-on-dark` intacto. Duplicaría el concepto y dejaría dos superficies "claras" en la cabecera.
- **Nota**: el borde `#334155` es el solicitado y actúa como separador sutil; la identificación del control no depende solo de él, porque el campo tiene relleno distinto, icono y placeholder visible.

## 4. Tipografía del menú lateral

- **Decisión**: `.nav-section .nav-label` pierde `text-transform: uppercase` y `letter-spacing`, y pasa a `font-size: var(--text-sm)` (14 px) y `font-weight: var(--weight-medium)` (500). `.nav-section` conserva su tamaño y su icono.
- **Racional**: el texto de los módulos ya llega en formato oración desde `ModuleConfig`; el problema era puramente CSS. No se toca el contenido para no romper pruebas de etiquetas ni la traducción.
- **Alternativa descartada**: cambiar el texto a mayúsculas en todos los módulos para "igualar". Empeora la legibilidad y contradice el requisito de formato oración.

## 5. Ancho de contenedores

- **Decisión**:
  - Se elimina `max-width: 720px` de `.card`.
  - `.view--standard` (Clientes, Actividades): `width: 100%; max-width: 1200px`.
  - `.view--full` (Tickets): `width: 100%; max-width: none`.
  - El Panel conserva `.crm .content { max-width: 1800px }`.
- **Racional**: el ancho de 1200 px mantiene líneas de formulario legibles; Tickets necesita todo el ancho porque su contenido es tabular y tiene nueve columnas. La decisión se expresa en la vista, no en cada tarjeta, para que un `.card` nuevo herede el comportamiento correcto.
- **Alternativa descartada**: subir `max-width` de `.card` a 1200 px globalmente. Dejaría Tickets igual de estrecho y obligaría a excepciones por tarjeta.

## 6. Tarjeta del embudo

- **Decisión**:
  - `.commercial-card` → `display: flex; flex-direction: column; gap: 6px; text-align: left; padding: 12px; border-radius: 8px;`.
  - `.commercial-card__open` → `display: flex; flex-direction: column; gap: 6px; border: 0; background: none; padding: 0; text-align: left; color: inherit;`.
  - Tipografía: título 14/600 `#F8FAFC`; cliente 13/400 `#94A3B8`; monto 14/600 `#E2E8F0`; cierre/ejecutivo 12/400 `#64748B`.
  - `overflow-wrap: break-word` y `hyphens: none`.
  - `.commercial-card-wrapper` deja de aportar borde, fondo o separación visual; sigue existiendo para el `dragstart`.
- **Racional**: el borde interno nace de la regla global `button` aplicada al `<button class="commercial-card__open">`; resetear ese botón elimina el doble contorno sin quitar el elemento interactivo ni su comportamiento de teclado. `break-word` corta entre palabras y solo parte una palabra cuando no cabe de ningún modo, que es el comportamiento correcto para títulos largos.
- **Alternativa descartada**: convertir la tarjeta completa en `<button>` y eliminar el botón interno. Cambiaría el modelo de foco y el `drag`/`drop`, y rompería `commercial-board.test.js`.

## 7. Franjas de etapa

- **Decisión**: `border-top: 3px solid` sobre `.commercial-column[data-status="…"]`, con tokens `--stage-open: #38BDF8`, `--stage-negotiation: #F59E0B`, `--stage-won: #10B981`, `--stage-lost: #EF4444`. Los estados se resuelven por atributo, no por `:nth-child`, para que un cambio de orden del catálogo no pinte mal la etapa.
- **Racional**: `data-status` ya lo escribe `commercial-board.js`; el CSS puede mapear los seis valores sin tocar la lógica. El nombre de la etapa permanece visible, así que el color es refuerzo, no única señal.
- **Alternativa descartada**: franja con un `div` decorativo por columna. Agrega DOM y un elemento más que mantener.

## 8. Resumen del embudo

- **Decisión**:
  - Título `<h2 id="stage-distribution-heading">Resumen del embudo</h2>` en `index.html`, y `aria-labelledby` en `#stage-distribution`.
  - Nueva función pura `stageSummaryBars(buckets)` en `crm-metrics.js` que devuelve `{ status, amount, ratio, result }`, con `ratio = maxAmount > 0 ? amount / maxAmount : 0` y `result ∈ {open, won, lost}`.
  - `.stage-row` gana una pista `.stage-bar-track` de ancho completo; `.stage-bar` usa `width: ratio * 100%` y `background` según `data-result`.
- **Racional**: separar el cálculo de la presentación permite probar la proporción sin DOM y evita dividir por cero. La pista de ancho completo es la que hace visible la proporción real; antes el `%` se resolvía contra la columna de la barra y no contra la fila.
- **Alternativa descartada**: calcular el ancho dentro del componente. Quedaría sin prueba unitaria y repetiría la lógica si otra vista reutiliza la banda.
- **Supersesión**: `002` decidió escalar por conteo; esta iteración cambia a monto porque el requisito explícito y el uso real lo exigen. Se documenta en `plan.md` §"Relación y supremacía sobre 002".

## 9. KPIs críticos y formatos

- **Decisión**:
  - `#stat-overdue-followups-card`, `#stat-activities-overdue-card` y `#stat-overdue-tickets-card` reciben `data-critical="true"` desde `dashboard.js` cuando su valor es `> 0`; el CSS aplica `border-left: 3px solid var(--kpi-alert-border)` y `color: var(--kpi-alert-text)` a la cifra.
  - Tokens de alerta por tema: claro `#B42318`; oscuro `#F87171`.
  - `formatHours(value)` → `${formatOneDecimal(value)} h`; `formatSatisfaction(value)` → `${formatOneDecimal(value)} / 5`; el SLA deja de insertar el espacio antes de `%`.
- **Racional**: el estado se deriva del dato y no se escribe a mano en el markup; al volver a cero se retira el atributo y la tarjeta recupera el estilo neutro. Las funciones nuevas evitan repetir el sufijo en cada setter.
- **Alternativa descartada**: pintar siempre la franja y atenuarla en cero. Mantendría una señal de alerta permanente y contradice `FR-UI-015`.

## 10. Tickets: filtros, tabla y orden

- **Decisión**:
  - Cabecera `.view-header` con `<h1>` y `#new-ticket-inbox`; el `toolbar` queda solo con filtros.
  - Cada filtro se envuelve en `.filter-field` (`label` + `select`), y `#ticket-clear-filters` cierra la fila.
  - `.view--full` y `.table-wrap` con `overflow-x: auto`; `.data-table` conserva `width: 100%` y crece con el contenido.
  - `.col-folio`, `.col-assignee`, `.col-priority`, `.col-status` y `.status-badge` con `white-space: nowrap`; `.col-subject { min-width: 220px }`.
  - `renderPriorityBadge(priority)` compartido; `ticketInboxColumns` lo usa en la columna Prioridad.
  - `sort-indicator` con `↑` (asc) y `↓` (desc) dentro del `sort-button` activo, `aria-hidden="true"`.
- **Racional**: los ids y listeners no cambian; el reordenamiento es de markup y CSS. Las clases de columna ya existen, así que no hay que tocar la definición de columnas salvo la prioridad. El indicador visual se apoya en `aria-sort`, que sigue siendo la fuente para lectores de pantalla.
- **Alternativa descartada**: usar `table-layout: fixed` con anchos por columna. Requiere adivinar anchos y vuelve a recortar cuando cambia el contenido.

## 11. Formularios

- **Decisión**: `.form-grid` con `grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px;`, aplicado al `<form id="entity-form">`; Descripción con `.form-grid__full`. Bajo `640 px` colapsa a una columna. Los `blank` de `#category`, `#activity-type` y `#activity-owner` pasan a textos descriptivos. Los asteriscos se envuelven en `<span class="required-mark" aria-hidden="true">*</span>` junto al texto de la etiqueta.
- **Racional**: `minmax(0, 1fr)` evita que un `select` ancho desborde su columna; el orden de los campos existentes ya coincide con los pares solicitados, así que no se mueve el DOM. El asterisco decorado no se anuncia dos veces.
- **Alternativa descartada**: `grid-auto-flow: dense` con spans manuales. Complejiza el marcado sin mejorar el resultado.

## 12. Actividades

- **Decisión**:
  - `status-badge--completada`, `--pendiente`, `--vencida` (y `--para-hoy` dentro de la familia ámbar).
  - `.client-summary-headline` con `justify-content: space-between` y el badge como último hijo.
  - Acciones: `.btn.btn-compact` + `--complete` (fondo `--accent-soft`, texto `--accent-dark`), `--neutral` (`#CBD5E1` como borde/fondo tenue, texto AA) y `--danger` (texto `--danger`, fondo `--danger-soft`).
  - `activityTypeLabel(type)` con mapa y fallback capitalizado.
- **Racional**: el bucket ya distingue `completada`, `pendiente`, `para-hoy` y `vencida`; solo faltaba la variante visual. Mantener `data-complete-activity`, `data-edit-activity` y `data-delete-activity` conserva los listeners de `app.js`. La etiqueta de tipo es presentación; el valor almacenado sigue en minúsculas para no romper filtros ni datos existentes.
- **Alternativa descartar**: guardar el tipo capitalizado. Rompería registros existentes y comparaciones (`activity.type === 'reunion'`).

## 13. Estrategia de verificación

- **Decisión**: pruebas de contrato de DOM con jsdom + recorrido manual documentado. Se comprueba lo verificable sin navegador real (clases, atributos, estilos inline de las barras, textos) y se deja la medición de contraste y proporciones al recorrido de `quickstart.md`.
- **Racional**: el stack no tiene Playwright ni CI de navegador, y la iteración no justifica introducirlo. `002` ya estableció esta desviación.
- **Alternativa descartada**: añadir Playwright para capturas. Agrega dependencia, binarios y tiempo de ejecución desproporcionados para un ajuste de CSS.

## 14. Decisiones abiertas resueltas por supuesto

| Tema | Supuesto | Reversible |
|---|---|---|
| Color de *Pendiente* | Ámbar (`#F59E0B` como identidad, texto AA sobre fondo tenue) | Sí, cambiando una variante de badge |
| Ancho máximo de Clientes/Actividades | 1200 px | Sí, un token de ancho |
| Alcance de los placeholders | Selectores vacíos de Clientes y Actividades; los de Oportunidades y Tickets conservan su copy actual | Sí, por formulario |
| Pills de prioridad en Tickets | Mismas clases `.priority-badge` del Panel | Sí, una función compartida |
| Tema de la interfaz | Oscuro por defecto; el usuario puede elegir claro y la preferencia se guarda en `crm:theme` | Sí, cambiando el default y la clave en `src/theme.js` |

## 15. Tema claro/oscuro

### 15.1 Decisiones

- **Atributo explícito, no media query**: el tema se decide por `data-theme="light"`/`"dark"` sobre `<html>`. Se elimina `@media (prefers-color-scheme: dark)` como fuente de verdad. Así la elección del usuario es determinista y se puede probar en jsdom sin simular el sistema operativo.
- **Oscuro por defecto**: `DEFAULT_THEME = 'dark'`. El HTML nace con `data-theme="dark"` y un script bloqueante en `<head>` lee `crm:theme` antes del primer pintado. Si la clave falta, es inválida o el storage lanza una excepción, se mantiene oscuro.
- **Clave independiente**: `THEME_KEY = 'crm:theme'`, valores exactos `"dark"` y `"light"`. No se usa `erp_base_module:*`, no se toca `schemaVersion` `v5`, no se ejecuta una migración y la preferencia no se incluye en snapshots ni respaldos comerciales.
- **Persistencia tolerante**: `readTheme` y `saveTheme` capturan excepciones de `localStorage`. Si no se puede guardar, el tema cambia en memoria durante la sesión y la aplicación no se bloquea.
- **Selector de dos botones**: `#theme-selector` con `role="group"` y dos opciones `[data-theme-option="light"|"dark"]` con `aria-pressed`. Es más explícito que un único botón y evita ambigüedad entre “estado actual” y “acción”. En pantalla angosta se oculta el texto visible, no el nombre accesible.
- **Cobertura por tokens**: las paletas se declaran completas en `[data-theme="light"]` y `[data-theme="dark"]`; `:root` conserva escalas comunes. Los componentes no llevan colores por vista. El chrome (topbar/sidebar) conserva su identidad oscura de marca en ambos temas; las superficies de contenido, overlays y banners sí cambian.
- **Bordes**: se agregan `--control-border` y `--control-border-hover` para controles interactivos (≥ 3:1) y se ajusta `--border` estructural para que siga visible en ambos temas (≥ 1.5:1). Los inputs, selects y botones secundarios que hoy usan `--border` pasan a `--control-border`; `--field-border-hover` se alinea con `--control-border-hover`. Los anillos de foco usan `--focus-ring` en contenido —`#0F766E` en claro y `#2DD4BF` en oscuro— y `--focus-on-dark` en el chrome.
- **Sin recarga ni re-render de datos**: el cambio solo actualiza el atributo, `colorScheme` y `aria-pressed`; no vuelve a cargar colecciones, no cierra overlays y no altera filtros ni formularios.
- **Arranque temprano mínimo**: el script inline de `<head>` solo lee `crm:theme`, valida `light`/`dark` y escribe `data-theme`; no duplica el resto de la API. `src/theme.js` es la fuente de verdad para el selector y la persistencia, y las pruebas fijan la misma clave y los mismos valores en ambos puntos.

### 15.2 Contraste medido

| Par | Tema | Ratio | ¿Cumple? |
|---|---|---|---|
| Texto `#0F172A` sobre superficie `#FFFFFF` | Claro | 17.85:1 | Sí (AA) |
| Texto atenuado `#52606F` sobre `#FFFFFF` | Claro | 6.44:1 | Sí (AA) |
| Borde de control `#7C8A9C` sobre `#FFFFFF` | Claro | 3.52:1 | Sí (no textual) |
| Borde estructural `#C3CDDE` sobre `#F7F8FA` | Claro | 1.51:1 | Sí (visible) |
| Foco `#0F766E` sobre `#FFFFFF` | Claro | 5.47:1 | Sí (no textual) |
| Texto `#F1F5F9` sobre superficie `#111A2B` | Oscuro | 15.89:1 | Sí (AA) |
| Texto atenuado `#AAB6C8` sobre `#111A2B` | Oscuro | 8.48:1 | Sí (AA) |
| Borde de control `#64748B` sobre `#111A2B` | Oscuro | 3.66:1 | Sí (no textual) |
| Borde estructural `#334155` sobre `#111A2B` | Oscuro | 1.68:1 | Sí (visible) |
| Foco `#2DD4BF` sobre `#111A2B` | Oscuro | 9.35:1 | Sí (no textual) |
| Borde del selector `#94A3B8` sobre chrome `#123C36` | Claro | 4.75:1 | Sí (no textual) |
| Borde del selector `#94A3B8` sobre chrome `#0A101C` | Oscuro | 7.42:1 | Sí (no textual) |
| Banner de aviso `#8A6100` sobre `#FFF8E1` | Claro | 5.21:1 | Sí (AA) |
| Banner de aviso `#FBBF24` sobre `#3A2F12` | Oscuro | 7.89:1 | Sí (AA) |
| Banner de error `#B42318` sobre `#FDECEA` | Claro | 5.75:1 | Sí (AA) |
| Banner de error `#F87171` sobre `#3A1518` | Oscuro | 5.84:1 | Sí (AA) |

**Regla**: si un valor de la paleta no alcanza el mínimo, se ajusta el token del tema correspondiente y se registra aquí; no se introduce un color fijo en el componente.

### 15.3 Alternativas descartadas

- **Mantener `prefers-color-scheme` y agregar un toggle solo visual**: no permite forzar el tema ni garantizar el default oscuro; el sistema seguiría decidiendo.
- **Guardar el tema dentro del snapshot comercial**: contamina el esquema `v5`, obliga a migrar y mezcla preferencia de presentación con datos del CRM.
- **Dos hojas de estilo separadas**: duplica reglas y dificulta mantener un único sistema de tokens.
- **Un solo botón con `aria-pressed`**: es válido, pero el par de opciones *Claro*/*Oscuro* hace visible la elección y reduce la ambigüedad para usuarios y pruebas.
- **Sincronizar entre pestañas con `storage` en esta iteración**: agrega listeners y casos de foco que no son necesarios para el requisito; se documenta como fuera de alcance y la preferencia se aplica al abrir o recargar.
