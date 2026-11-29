# Modelo de datos (Fase 1): pulido visual y consistencia del CRM

**Feature**: `005-crm-ui-polish` | **Fecha**: 2026-11-29 | **Especificación**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

## 1. Sin cambios en el dominio

Esta iteración **no crea, modifica ni migra** entidades, campos, catálogos, estados, fórmulas ni claves de `localStorage`. El esquema persistente sigue siendo el de `001`/`004` (`schemaVersion` vigente), y las claves `erp_base_module:*` no cambian.

Las únicas estructuras que se describen aquí son **vistas derivadas en memoria**, calculadas en cada render y nunca persistidas.

## 2. `StageSummaryBar` (vista derivada del resumen del embudo)

Representa una fila del bloque *Resumen del embudo* del Panel.

| Campo | Tipo | Origen | Regla |
|---|---|---|---|
| `status` | string | `StageBucket.status` de `stageDistribution()` | Uno de los estados del ciclo de vida (`Nueva`, `Contactada`, `Propuesta`, `Negociación`, `Ganada`, `Perdida`) |
| `amount` | number | `StageBucket.amount` | Monto acumulado de la etapa; valores no numéricos o negativos se normalizan a `0` |
| `ratio` | number (0–1) | `amount / maxAmount` | `0` si `maxAmount === 0`; nunca `NaN` ni `Infinity` |
| `result` | `'open' \| 'won' \| 'lost'` | Derivado del estado | Abiertas: `Nueva`, `Contactada`, `Propuesta`, `Negociación`; `Ganada` → `won`; `Perdida` → `lost` |

**Reglas de presentación**

- `width = ratio × 100 %` sobre la pista de la fila.
- La barra con el monto mayor mide 100 %.
- El color se elige por `result`: `open → #0EA5E9`, `won → #10B981`, `lost → #EF4444`.
- La fila siempre muestra etapa, conteo y monto en texto; la barra es refuerzo visual.

**Invariantes**

1. `0 ≤ ratio ≤ 1`.
2. Si todos los montos son `0`, todas las barras miden `0 %` y no hay división por cero.
3. La suma de `amount` por etapa coincide con la que muestra el tablero comercial, porque ambas leen `stageDistribution()`.

## 3. `KpiCriticalState` (vista derivada de los KPIs del Panel)

| Campo | Tipo | Origen |
|---|---|---|
| `id` | string | `stat-overdue-followups`, `stat-activities-overdue`, `stat-overdue-tickets` |
| `value` | number | Conteo ya calculado por `crm-metrics.js` |
| `critical` | boolean | `value > 0` |

**Reglas**

- `critical === true` → el contenedor expone `data-critical="true"` y la cifra usa el token de alerta del tema.
- `critical === false` → se retira el atributo y la tarjeta vuelve al estilo neutro.
- El estado se recalcula en cada render; no se guarda.
- El color no es la única señal: el número y la etiqueta siguen visibles.

## 4. `SortIndicatorState` (vista derivada de la tabla ordenable)

| Campo | Tipo | Origen |
|---|---|---|
| `sortKey` | string | Columna activa resuelta por `resolveSortKey()` |
| `direction` | `'asc' \| 'desc'` | Estado de orden actual |
| `arrow` | `'↑' \| '↓'` | `asc → ↑`, `desc → ↓` |
| `visible` | boolean | `true` solo en la columna activa |

**Reglas**

- El indicador es decorativo (`aria-hidden="true"`); el sentido accesible sigue en `aria-sort`.
- Al invertir el orden, la flecha cambia en el mismo render.
- Las columnas no ordenadas no muestran flecha.

## 5. `ActivityBadge` (vista derivada del estado de una actividad)

| Bucket (`activityBucket`) | Etiqueta | Variante CSS | Color de identidad | Texto AA |
|---|---|---|---|---|
| `completada` | Completada | `status-badge--completada` | Verde `#10B981` | `--success` sobre `--success-soft` |
| `pendiente` | Pendiente | `status-badge--pendiente` | Ámbar `#F59E0B` | `--warning-text` sobre `--warning-soft` |
| `para-hoy` | Para hoy | `status-badge--para-hoy` | Ámbar `#F59E0B` | `--warning-text` sobre `--warning-soft` |
| `vencida` | Vencida | `status-badge--vencida` | Rojo `#EF4444` | `--overdue-text` sobre `--overdue-soft` |

**Reglas**

1. `completada` tiene prioridad sobre cualquier fecha.
2. `vencida` tiene prioridad sobre `pendiente`; nunca se muestran dos badges.
3. El badge se alinea al extremo derecho del encabezado.
4. El bucket se deriva del estado y la fecha; no se persiste.

## 6. `ActivityTypeLabel` (mapa de presentación)

| Valor almacenado | Etiqueta visible |
|---|---|
| `llamada` | Llamada |
| `correo` | Correo |
| `reunion` | Reunión |
| `nota` | Nota |
| `tarea` | Tarea |
| otro | primera letra en mayúscula, resto igual |

**Regla**: el valor almacenado no cambia; solo se transforma para mostrar. Los filtros y comparaciones siguen usando el valor en minúsculas.

## 7. `FormFieldLayout` (composición, no dato)

| Campo | Columna | Notas |
|---|---|---|
| Nombre | 1 | Obligatorio |
| Código | 2 | Obligatorio |
| Tipo | 1 | Obligatorio; selector con placeholder descriptivo |
| Próximo contacto | 2 | Fecha |
| Correo electrónico | 1 | Opcional |
| Teléfono | 2 | Opcional |
| Descripción | 1–2 (`span 2`) | Opcional |

**Regla**: bajo `640 px` la grilla colapsa a una columna conservando el orden de lectura y tabulación.

## 8. Resumen de impacto

| Elemento | Cambia | Persistencia |
|---|---|---|
| Entidades y campos | No | Sin cambios |
| Estados del ciclo de vida | No | Sin cambios |
| Fórmulas de indicadores | No | Sin cambios |
| `schemaVersion` | No | Sin cambios |
| Vistas derivadas | Sí (presentación) | No se persisten |
| Tokens CSS | Sí (nuevos y ajustados) | N/A |
| Pruebas | Sí (nuevas y ampliadas) | N/A |
