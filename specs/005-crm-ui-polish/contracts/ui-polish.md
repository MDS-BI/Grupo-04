# Contrato de interfaz: pulido visual y consistencia del CRM

**Feature**: `005-crm-ui-polish` | **Fecha**: 2026-11-29 | **Plan**: [plan.md](../plan.md) | **Especificación**: [spec.md](../spec.md)

Este contrato fija lo que las pruebas de DOM y la revisión visual pueden verificar. Es la fuente compartida entre implementación y validación; cualquier cambio de nombre, atributo o valor aquí obliga a actualizar la prueba correspondiente.

## 1. Tokens

### 1.1 Tokens nuevos o modificados (tema claro)

| Token | Valor | Uso | Requisito |
|---|---|---|---|
| `--on-accent` | `#FFFFFF` | Texto sobre acción primaria y navegación activa | `FR-UI-001`, `FR-UI-002` |
| `--accent` | `#0F766E` | Fondo de acción primaria y estado activo | `FR-UI-001` |
| `--accent-dark` | `#115E59` | Hover/activo de la acción primaria | `FR-UI-001` |
| `--field-on-dark` | `#111827` | Fondo del buscador | `FR-UI-003` |
| `--field-on-dark-text` | `#F8FAFC` | Texto del buscador | `FR-UI-003` |
| `--field-on-dark-muted` | `#94A3B8` | Placeholder del buscador | `FR-UI-003` |
| `--focus-on-dark` | `#F8FAFC` | Anillo de foco del topbar | `NFR-UI-002` |
| `--stage-open` | `#38BDF8` | Franja de Nueva/Contactada/Propuesta | `FR-UI-010` |
| `--stage-negotiation` | `#F59E0B` | Franja de Negociación | `FR-UI-010` |
| `--stage-won` | `#10B981` | Franja de Ganada | `FR-UI-010` |
| `--stage-lost` | `#EF4444` | Franja de Perdida | `FR-UI-010` |
| `--chart-open` | `#0EA5E9` | Barra de etapa abierta | `FR-UI-014` |
| `--chart-won` | `#10B981` | Barra de Ganada | `FR-UI-014` |
| `--chart-lost` | `#EF4444` | Barra de Perdida | `FR-UI-014` |
| `--kpi-alert-text` | `#B42318` | Cifra de KPI crítico (claro) | `FR-UI-015` |
| `--kpi-alert-border` | `#EF4444` | Franja de KPI crítico | `FR-UI-015` |
| `--view-max` | `1200px` | Ancho máximo de Clientes/Actividades | `FR-UI-005` |
| `--card-gap` | `6px` | Separación interna de la tarjeta del embudo | `FR-UI-007` |
| `--stage-rail` | `3px` | Grosor de franja de etapa y KPI crítico | `FR-UI-010`, `FR-UI-015` |

### 1.2 Tokens que no cambian de nombre

`--field-on-dark` conserva el nombre aunque cambie de valor; así el buscador y el anillo del topbar no requieren selectores nuevos.

### 1.3 Temas explícitos

Las paletas se declaran completas en `[data-theme="light"]` y `[data-theme="dark"]` sobre `<html>`. `:root` conserva escalas y tokens comunes. El tema no se decide con `@media (prefers-color-scheme)`.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | `#F7F8FA` | `#0B1220` | Fondo de página |
| `--surface` | `#FFFFFF` | `#111A2B` | Tarjetas, tablas, overlays |
| `--text` | `#0F172A` | `#F1F5F9` | Texto principal |
| `--text-muted` / `--muted` | `#52606F` | `#AAB6C8` | Texto secundario |
| `--border` | `#C3CDDE` | `#334155` | Bordes estructurales visibles |
| `--control-border` | `#7C8A9C` | `#64748B` | Bordes de controles interactivos (≥ 3:1) |
| `--control-border-hover` | `#64748B` | `#94A3B8` | Hover de controles |
| `--field-bg` | `#FBFCFE` | `#0F1726` | Fondo de campos |
| `--accent` | `#0F766E` | `#0F766E` | Acento y acción primaria |
| `--accent-dark` | `#115E59` | `#115E59` | Hover de acción primaria |
| `--on-accent` | `#FFFFFF` | `#FFFFFF` | Texto sobre acento |
| `--chrome-bg` | `#123C36` | `#0A101C` | Cabecera de marca |
| `--chrome-border` | `#94A3B8` | `#94A3B8` | Borde del selector sobre chrome |
| `--sidebar-bg` | `#101B30` | `#0A101C` | Menú lateral |
| `--sidebar-text` | `#C6D3EA` | `#CBD5E1` | Texto del menú lateral |
| `--field-on-dark` | `#111827` | `#111827` | Buscador de la cabecera |
| `--focus-ring` | `2px solid #0F766E` | `2px solid #2DD4BF` | Anillo de foco sobre superficies de contenido (≥ 3:1) |
| `--focus-on-dark` | `#F8FAFC` | `#F8FAFC` | Foco sobre chrome |
| `--kpi-alert-text` | `#B42318` | `#F87171` | Cifra de KPI crítico |
| `--overlay-backdrop` | `rgba(16,24,40,0.45)` | `rgba(0,0,0,0.6)` | Velo de overlays |

### 1.4 Tokens nuevos del selector de tema

| Token | Valor | Uso | Requisito |
|---|---|---|---|
| `--control-border` | Claro `#7C8A9C` / Oscuro `#64748B` | Borde de campos, selectores, botones secundarios y selector de tema | `FR-UI-033` |
| `--control-border-hover` | Claro `#64748B` / Oscuro `#94A3B8` | Hover/foco de controles | `FR-UI-033` |
| `--chrome-border` | `#94A3B8` | Borde del selector de tema sobre la cabecera de marca | `FR-UI-029`, `FR-UI-033` |
| `--focus-ring` | Claro `2px solid #0F766E` / Oscuro `2px solid #2DD4BF` | Anillo de foco sobre superficies de contenido | `FR-UI-033`, `NFR-UI-008` |

## 2. Contraste exigido

| Par | Mínimo | Verificación |
|---|---|---|
| Acción primaria (texto/fondo) en reposo, hover y foco | 4.5:1 | Medición con el color computado |
| Ítem activo de navegación (texto/fondo) | 4.5:1 | Medición |
| Buscador: texto y placeholder sobre fondo | 4.5:1 | Medición |
| Badges de estado y prioridad | 4.5:1 | Medición sobre el fondo tenue |
| Cifra de KPI crítico sobre tarjeta | 4.5:1 | Medición |
| Anillo de foco sobre su superficie | 3:1 | Medición |
| Texto principal y atenuado en ambos temas | 4.5:1 | Medición con `--text`/`--text-muted` sobre `--surface` y `--bg` |
| Borde de controles interactivos (`--control-border`) | 3:1 | Medición sobre `--surface` y `--field-bg` |
| Borde estructural (`--border`) | 1.5:1 y visible | Inspección en tarjetas, tablas y separadores |
| Borde del selector sobre chrome (`--chrome-border`) | 3:1 | Medición sobre `--chrome-bg` |
| Banner de aviso y error en ambos temas | 4.5:1 | Medición de `--warning-text`/`--danger` sobre sus fondos tenues |

Regla de sustitución: si un hexadecimal del enunciado no alcanza el mínimo, se usa el tono AA más cercano del mismo matiz y se registra en `research.md` §2 y §15.

## 3. Contrato de DOM

### 3.1 Shell y navegación

| Elemento | Contrato |
|---|---|
| `body` / `html` | Sin `text-transform: uppercase` en etiquetas de módulo |
| `.nav-module` | `font-size: 14px`, `font-weight: 500` |
| `.nav-module.active` | Fondo `var(--accent)`, texto `var(--on-accent)`, peso 600, `aria-current="page"` |
| `.nav-section .nav-label` | `text-transform: none`, `letter-spacing: normal`, 14 px, peso 500 |
| `#global-search-input` | Fondo `--field-on-dark`, borde `1px solid #334155`, texto `--field-on-dark-text`, placeholder `--field-on-dark-muted`, alto 40 px |
| `.view--standard` | `width: 100%`, `max-width: var(--view-max)` |
| `.view--full` | `width: 100%`, `max-width: none` |

### 3.2 Embudo

| Elemento | Contrato |
|---|---|
| `.commercial-column` | `border-top: 3px solid` con color según `data-status` |
| `.commercial-column[data-status="Nueva"\|"Contactada"\|"Propuesta"]` | `var(--stage-open)` |
| `.commercial-column[data-status="Negociación"]` | `var(--stage-negotiation)` |
| `.commercial-column[data-status="Ganada"]` | `var(--stage-won)` |
| `.commercial-column[data-status="Perdida"]` | `var(--stage-lost)` |
| `.commercial-card` | `display: flex`, `flex-direction: column`, `gap: var(--card-gap)`, `text-align: left`, `padding: 12px`, `border-radius: 8px`, un solo borde |
| `.commercial-card__open` | Sin borde, sin fondo, sin padding, `text-align: left`, cuatro hijos de texto en orden título → cliente → monto → cierre |
| `.commercial-card__open strong` | 14 px, peso 600, `#F8FAFC` |
| `.commercial-card__open span` | 13 px, `#94A3B8` |
| `.commercial-card__open b` | 14 px, peso 600, `#E2E8F0` |
| `.commercial-card__open small` | 12 px, `#64748B` |
| `.commercial-card *` | `overflow-wrap: break-word`, `hyphens: none` |

### 3.3 Resumen del embudo

| Elemento | Contrato |
|---|---|
| `#stage-distribution-heading` | Texto exacto `Resumen del embudo`, `<h2>` |
| `#stage-distribution` | `aria-labelledby="stage-distribution-heading"` |
| `.stage-row` | Una fila por etapa con `data-status` |
| `.stage-bar-track` | Ancho completo de la cuarta columna, contiene la barra |
| `.stage-bar` | `width: calc(ratio × 100%)`, `data-result="open\|won\|lost"`, `aria-hidden="true"` |
| Monto máximo | `width: 100%`; monto máximo 0 → todas las barras en `0%` |

### 3.4 KPIs

| Elemento | Contrato |
|---|---|
| `#stat-overdue-followups-card` | `data-critical="true"` solo si el valor es > 0 |
| `#stat-activities-overdue-card` | Idem |
| `#stat-overdue-tickets-card` | Idem |
| `.kpi[data-critical="true"]` | `border-left: 3px solid var(--kpi-alert-border)` |
| `.kpi[data-critical="true"] .kpi__value` | `color: var(--kpi-alert-text)` |
| `.kpi:not([data-critical])` | Sin franja y con color neutro |
| Formatos | Porcentaje `50%`, `66.7%` sin espacio; horas `80.0 h`; escala `4.0 / 5` |

### 3.5 Tickets

| Elemento | Contrato |
|---|---|
| `.view-header` | Contiene `<h1>` y `#new-ticket-inbox` alineado a la derecha |
| `.ticket-inbox-toolbar` | Fila con `display: flex`, `flex-wrap: wrap`, `gap: 12px`, `align-items: flex-end` |
| `.filter-field` | `display: flex`, `flex-direction: column`, `gap: 4px`, un `<label>` y un `<select>` |
| `.filter-field label` | Sin margen inferior heredado |
| `#ticket-clear-filters` | Último control de la fila |
| `.table-wrap` | `overflow-x: auto`, `max-width: 100%` |
| `.col-folio`, `.col-assignee`, `.col-priority`, `.col-status` | `white-space: nowrap` |
| `.status-badge` | `white-space: nowrap` |
| `.col-subject` | `min-width: 220px` |
| `.priority-badge` en Prioridad | Mismas clases y colores que el Panel |
| `.sort-indicator` | `aria-hidden="true"`, texto `↑` o `↓`, presente solo en la columna activa |

### 3.6 Formularios

| Elemento | Contrato |
|---|---|
| `.form-grid` | `display: grid`, `grid-template-columns: repeat(2, minmax(0, 1fr))`, `gap: 16px` |
| `.form-grid__full` | `grid-column: 1 / -1` en Descripción |
| `.required-mark` | Color `#F87171`, `aria-hidden="true"` |
| `#category` primera opción | `Seleccionar tipo…`, `value=""` |
| `#activity-type` primera opción | `Seleccionar tipo…`, `value=""` |
| `#activity-owner` primera opción | `Seleccionar responsable…`, `value=""` |
| `.form-grid` bajo `640 px` | Una columna |

### 3.7 Actividades

| Elemento | Contrato |
|---|---|
| `.client-summary-headline` | `display: flex`, `justify-content: space-between`, `align-items: center` |
| `.status-badge--completada` | Fondo `--success-soft`, texto `--success`, borde `--success-border` |
| `.status-badge--pendiente`, `.status-badge--para-hoy` | Fondo `--warning-soft`, texto `--warning-text` |
| `.status-badge--vencida` | Fondo `--overdue-soft`, texto `--overdue-text` |
| `.inline-actions` | `display: flex`, `gap: 8px` |
| `.btn.btn-compact` | `padding: 4px 10px`, `border-radius: 6px`, `font-size: 13px`, `text-decoration: none` |
| `.btn-compact--complete` | Fondo `--accent-soft`, texto `--accent-dark` |
| `.btn-compact--neutral` | Borde `#CBD5E1`, texto `--text` |
| `.btn-compact--danger` | Texto `--danger`, fondo `--danger-soft` |
| Etiquetas de tipo | `Reunión`, `Llamada`, `Nota`, `Correo`, `Tarea` |

### 3.8 Selector de tema

| Elemento | Contrato |
|---|---|
| `<html>` | Nace con `data-theme="dark"`; el atributo solo puede ser `"light"` o `"dark"` |
| Script de arranque | En `<head>`, lee `crm:theme`, valida `"light"`/`"dark"` y aplica `data-theme` antes del primer pintado; si falla, usa `"dark"` |
| `#theme-selector` | Dentro de `.topbar-actions`, junto a `#topbar-primary-action`; `role="group"`, `aria-label="Tema de la interfaz"` |
| `[data-theme-option="light"]` | Botón *Claro*; `aria-pressed="true"` solo cuando el tema activo es `light` |
| `[data-theme-option="dark"]` | Botón *Oscuro*; `aria-pressed="true"` solo cuando el tema activo es `dark` |
| Estado visible | La opción activa usa `var(--accent)`/`var(--on-accent)`; la inactiva usa `var(--sidebar-text)`; el borde del grupo usa `var(--chrome-border)` |
| Persistencia | Al cambiar, `localStorage['crm:theme']` queda en `"light"` o `"dark"`; no se tocan claves `erp_base_module:*` ni `schemaVersion` |
| Storage no disponible | La lectura/escritura se captura; el tema se aplica en memoria y el selector sigue operable |
| Pantalla angosta | Puede ocultarse el texto visible, pero cada botón conserva `aria-label`, estado y foco visible |

### 3.9 Módulo `src/theme.js`

| Export | Contrato |
|---|---|
| `THEME_KEY` | `'crm:theme'` |
| `DEFAULT_THEME` | `'dark'` |
| `THEME_VALUES` | `['dark', 'light']` (o equivalente congelado) |
| `resolveTheme(value)` | Devuelve `'light'` solo para `'light'` y `'dark'` solo para `'dark'`; cualquier otro valor, ausencia, mayúsculas o JSON devuelve `'dark'` |
| `toggleTheme(theme)` | `'dark'` → `'light'`; `'light'` → `'dark'`; un valor inválido se resuelve primero con `resolveTheme` |
| `readTheme(storage = localStorage)` | Devuelve `{ theme, source }`; `source` es `'stored'`, `'default'` o `'memory'`; si `storage` lanza al leer, devuelve `{ theme: 'dark', source: 'memory' }` |
| `saveTheme(theme, storage = localStorage)` | Persiste solo `'dark'`/`'light'`; devuelve `true` si la escritura terminó sin excepción y `false` si falló; nunca lanza |
| `applyTheme(theme, root = document.documentElement)` | Aplica `data-theme` y `colorScheme` con el valor resuelto; devuelve el tema aplicado; no escribe `localStorage` ni toca datos comerciales |

**Reglas del módulo**: no importa `storage.js`; no lee ni escribe `erp_base_module:*`; no ejecuta migraciones; no depende del DOM más allá del `root` que recibe; sus funciones son puras salvo `readTheme`, `saveTheme` y `applyTheme`, que reciben explícitamente el storage o la raíz.

## 4. Interacción y accesibilidad

1. `aria-sort` sigue siendo la fuente del orden para tecnologías de asistencia; la flecha es decorativa.
2. El badge de estado conserva su texto visible; el color no es la única señal.
3. El asterisco de obligatorio es decorativo (`aria-hidden`); el campo mantiene `aria-required="true"`.
4. El foco visible se conserva en botones, campos, filas y selectores; el topbar usa `--focus-on-dark`.
5. Los cambios no alteran el orden de tabulación ni el retorno de foco del drawer.
6. Ninguna transición nueva se ejecuta con `prefers-reduced-motion: reduce`.
7. El selector de tema expone dos botones con `aria-pressed`; el tema activo se anuncia por texto y estado, no solo por color.
8. El cambio de tema no mueve el foco, no cierra overlays y no altera el estado de la vista, filtros o formularios.
9. La paleta se aplica antes del primer pintado; no se acepta un destello del tema contrario.

## 5. No regresión (contratos que no cambian)

| Contrato | Debe permanecer |
|---|---|
| `#new-ticket-inbox` | Mismo id y listener |
| `#ticket-filter-status`, `-priority`, `-assignee`, `#ticket-sort` | Mismo id, valores y comportamiento |
| `#ticket-clear-filters` | Mismo id y acción |
| `#global-search-input` | Mismo id, placeholder y view de resultados |
| `#commercial-columns`, `.commercial-card__open`, `.board-move` | Mismos `data-*`, drag & drop y cambio de etapa |
| `#entity-form`, `#name`, `#code`, `#category`, `#email`, `#phone`, `#description`, `#targetDate`, `#submit-button` | Mismos ids y validaciones |
| `data-complete-activity`, `data-edit-activity`, `data-delete-activity` | Mismos atributos y acciones |
| `renderDataTable` | Misma firma y `aria-sort` |
| `stageDistribution()` | Misma firma y cálculo de conteo/monto |
| Claves comerciales `erp_base_module:*` y `schemaVersion` | Sin cambios; `v5` se conserva |
| `crm:theme` | Única clave nueva; valores `"dark"`/`"light"`; no se incluye en snapshots, respaldos ni migraciones |
| `#theme-selector` y `[data-theme-option]` | Ids/atributos estables; no reemplazan ni interfieren con `#topbar-primary-action` |
| `prefers-color-scheme` | No decide el tema; la elección explícita o el default oscuro prevalecen |

## 6. Criterios de aceptación del contrato

- `SC-UI-001` a `SC-UI-026` de [spec.md](../spec.md) se verifican contra este contrato.
- Una prueba de DOM se considera suficiente cuando comprueba clases, atributos, textos y estilos en línea de las barras; la medición de contraste y proporción real se completa en [quickstart.md](../quickstart.md).
- Para el tema, la prueba de DOM comprueba `data-theme`, `aria-pressed`, `crm:theme`, la ausencia de `prefers-color-scheme` como decisor y la presencia de ambas paletas; la medición de contraste se completa en [quickstart.md](../quickstart.md) §10 y §12.
