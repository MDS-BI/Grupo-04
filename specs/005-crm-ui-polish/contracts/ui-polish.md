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

### 1.3 Tema oscuro

| Token | Valor oscuro | Motivo |
|---|---|---|
| `--on-accent` | `#FFFFFF` | Mismo texto blanco sobre `#0F766E` para no perder contraste |
| `--accent` | `#0F766E` | Se mantiene oscuro para soportar texto blanco |
| `--field-on-dark` | `#111827` | Igual que en claro; la cabecera ya es oscura |
| `--kpi-alert-text` | `#F87171` | Cumple AA sobre superficie oscura |

## 2. Contraste exigido

| Par | Mínimo | Verificación |
|---|---|---|
| Acción primaria (texto/fondo) en reposo, hover y foco | 4.5:1 | Medición con el color computado |
| Ítem activo de navegación (texto/fondo) | 4.5:1 | Medición |
| Buscador: texto y placeholder sobre fondo | 4.5:1 | Medición |
| Badges de estado y prioridad | 4.5:1 | Medición sobre el fondo tenue |
| Cifra de KPI crítico sobre tarjeta | 4.5:1 | Medición |
| Anillo de foco sobre su superficie | 3:1 | Medición |

Regla de sustitución: si un hexadecimal del enunciado no alcanza el mínimo, se usa el tono AA más cercano del mismo matiz y se registra en `research.md` §2.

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

## 4. Interacción y accesibilidad

1. `aria-sort` sigue siendo la fuente del orden para tecnologías de asistencia; la flecha es decorativa.
2. El badge de estado conserva su texto visible; el color no es la única señal.
3. El asterisco de obligatorio es decorativo (`aria-hidden`); el campo mantiene `aria-required="true"`.
4. El foco visible se conserva en botones, campos, filas y selectores; el topbar usa `--focus-on-dark`.
5. Los cambios no alteran el orden de tabulación ni el retorno de foco del drawer.
6. Ninguna transición nueva se ejecuta con `prefers-reduced-motion: reduce`.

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
| Claves de `localStorage` y `schemaVersion` | Sin cambios |

## 6. Criterios de aceptación del contrato

- `SC-UI-001` a `SC-UI-020` de [spec.md](../spec.md) se verifican contra este contrato.
- Una prueba de DOM se considera suficiente cuando comprueba clases, atributos, textos y estilos en línea de las barras; la medición de contraste y proporción real se completa en [quickstart.md](../quickstart.md).
