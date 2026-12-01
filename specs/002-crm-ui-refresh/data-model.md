# Modelo de datos: rediseño de interfaz del CRM

**Feature**: `002-crm-ui-refresh` · **Fecha**: 2026-11-16 · **Revisión**: 2026-11-30 · **Modelo de dominio**: [`../001-crm-module/data-model.md`](../001-crm-module/data-model.md) · **Contrato de almacenamiento**: [`../001-crm-module/contracts/entity-storage.md`](../001-crm-module/contracts/entity-storage.md)

## Decisión central

La feature `002` **no modificó el modelo comercial**: sus entregables son vistas derivadas que se calculan en el render. El esquema común del CRM evolucionó después a `v5` en `003`; por tanto, ese es el esquema vigente, no una versión introducida por el rediseño. El selector de tema se agregó en `005` como preferencia de presentación separada.

| Elemento | Estado |
|---|---|
| Cliente (`Entity`) | Sin cambios, según `001` |
| Oportunidad (`Document`) | Sin cambios, según `001` |
| Ticket | Sin cambios, según `001` |
| `ModuleConfig` (etiquetas, catálogos, ciclo de vida) | Sin cambios; ahora alimenta también los submenús |
| Instantánea CRM `erp_base_module:crmSnapshot:v5` | Esquema vigente heredado de `003`; no fue creado por `002` |
| `schemaVersion` | Vigente `5`; `002` no lo modificó |
| `crm:theme` | Preferencia independiente agregada en `005`; no pertenece al modelo comercial |
| Operaciones de `storage.js` | `002` no las cambió; las operaciones actuales se describen en `003` |

## Entidades heredadas

Se heredan sin modificación:

- **Cliente (`Entity`)**: `id`, `entity_id`, `name`, `code`, `category`, `accountOwner`, `acquisitionSource`, `email`, `phone`, `contactName`, `description`, `targetDate`, `createdAt`, `updatedAt`.
- **Oportunidad (`Document`)**: `id`, `entity_id`, `opportunityTitle`, `folio`, `series`, `startDate`, `endDate`, `totalAmount`, `currency`, `opportunityOwner`, `notes`, `status`, `lossReason`, `createdAt`, `updatedAt`.
- **Ticket**: `id`, `entity_id`, `productId`, `productName`, `reason`, `description`, `priority`, `status`, `createdAt`, `updatedAt`.

Los campos, obligatoriedad, validaciones y transiciones están definidos en `001` y **no se repiten aquí** para evitar dos fuentes de verdad.

## Vistas derivadas

| Vista | Origen | Campos | Regla | ¿Se persiste? |
|---|---|---|---|---|
| `ClientRow` | `Entity` | `entity_id`, `name`, `code`, `category`, `accountOwner`, `acquisitionSource`, `targetDate` | Estado de `targetDate` con `getTargetDateStatus` de `001` | No |
| `OpportunityRow` | `Document` | `id`, `entity_id`, `opportunityTitle`, `series`, `folio`, `status`, `totalAmount`, `opportunityOwner`, `startDate`, `endDate` | Cliente asociado resuelto por `entity_id` | No |
| `KpiBand` | `crm-metrics.js` | Los seis indicadores de `FR-024` y las dos métricas de actividades (ocho tarjetas) | Fórmulas exactas de `001` | No |
| `StageBucket` | `Document` | `status`, `count`, `amount` | Un bucket por estado del ciclo de vida; fuente única de la distribución y del tablero | No |
| `StageBar` | `StageBucket[]` | `status`, `share` | Ancho proporcional al conteo sobre el total de oportunidades; `0` cuando el total es `0` | No |
| `StageDistributionView` | `StageBucket[]` | `mode`, `title`, `description`, `rows` | `empty` si no hay oportunidades abiertas; `rows` si hay al menos una, con ceros incluidos | No |
| `KpiCard` | `crm-metrics.js` | `id`, `label`, `value`, `valueType`, `display`, `isMissing` | Monto CLP formateado, cifra tabular; “Sin datos” atenuado y sin peso de cifra | No |
| `PriorityBadge` | Ticket | `priority`, `label`, `count` | Un badge por prioridad (Alta, Media, Baja), siempre con etiqueta y conteo | No |
| `FilterChip` | `ModuleConfig` | `filterKey`, `value`, `label`, `active` | Activo si coincide con el `<select>` correspondiente | No |
| `TableRowAction` | UI | `entityId`, `entityType`, `label` | Única acción por fila: “Editar”; abre el drawer y nunca elimina | No |
| `TableRowSelection` | UI | `key`, `selected` | Derivada del `<select>` de la barra compacta; fondo tenue e indicador no cromático | No |
| `TableEmptyState` | UI | `reason`, `ctaLabel`, `ctaAction` | `no-records` → “Nuevo cliente/oportunidad”; `no-matches` → “Limpiar filtros” | No |
| `OverlayEntry` | UI | `id`, `variant`, `returnFocus`, `dirty` | Pila en memoria para drawer y modal, incluida la confirmación de descarte | No |
| `NavPanelState` | UI | `open`, `returnFocus` | Panel de navegación desplegable bajo 900 px; estado en memoria | No |
| `NavItemState` | UI | `id`, `level`, `active`, `expanded`, `parentId` | Exactamente un `active`; el padre puede estar `expanded` pero no activo | No |
| `QuickAction` | UI | `id`, `label`, `target`, `icon` | Botón con destino; no modifica datos ni almacenamiento | No |

### `ClientRow`

Es la fila de la tabla de clientes y de resultados de búsqueda.

```text
ClientRow
  entity_id   string   obligatorio, estable
  name        string
  code        string   normalizado para comparar, mostrado como se guardó
  category    string
  accountOwner string
  acquisitionSource string
  targetDateStatus 'Sin programar' | 'Vencido' | 'Para hoy' | 'Programado'
  monogram    string   2 iniciales, decorativo
```

`monogram` se calcula con `monogramFor()` y es `aria-hidden`; no reemplaza el nombre.

### `OpportunityRow`

```text
OpportunityRow
  id                  string
  entity_id           string
  clientName          string   resuelto desde Entity; 'Cliente desconocido' si no existe
  opportunityTitle    string
  series              'OPP'
  folio               entero > 0
  status              uno de los estados de ModuleConfig
  totalAmount         entero >= 0
  opportunityOwner    string
  startDate           'YYYY-MM-DD'
  endDate             'YYYY-MM-DD'
```

No se duplica el cliente dentro de la oportunidad; se resuelve en el render por `entity_id`.

### `StageBucket` y `stageDistribution()`

```text
stageDistribution(documents, statuses) -> StageBucket[]

StageBucket
  status  string   uno de los estados del ciclo de vida
  count   entero   oportunidades en ese estado
  amount  entero   suma de totalAmount de ese estado
```

Reglas:

- `stageDistribution()` vive en `src/crm-metrics.js` y se extrae del cálculo que hoy está inline en `src/components/commercial-board.js` (commit `5aa9799`); ese componente pasa a consumirla sin cambiar su marcado.
- Recibe `statuses` como segundo argumento para que `crm-metrics.js` siga sin depender de `ModuleConfig`; el llamador pasa `getConfig().statusLifecycle.statuses`, en ese orden.
- Se incluye un `StageBucket` por estado, aunque `count` y `amount` sean `0`.
- Los documentos con `status` desconocido no se agregan a ningún bucket y no se corrigen en silencio; se informa como dato inconsistente si el cargador lo permite.
- `totalAmount` se suma tal como está almacenado; no se convierten monedas ni se aplican impuestos.
- Es **descriptivo**: no calcula probabilidades, no pondera etapas y no es una tasa de conversión.
- Se recalcula en cada render del panel; nunca se escribe en `localStorage`.
- **Dos consumidores, una fuente**: `src/components/stage-distribution.js` (banda compacta) y `src/components/commercial-board.js` (tablero accionable) leen la misma llamada a `stageDistribution()` en el mismo render. No existe un segundo cálculo ni un agregado persistido, de modo que ambas presentaciones no pueden divergir.

### `StageBar`

```text
StageBar
  status  string   estado del ciclo de vida
  share   número   0..1, count / total de oportunidades del render
```

Reglas:

- `share` es una vista de presentación del ancho de la barra; el conteo y el monto visibles siguen siendo texto del `StageBucket`.
- Si no hay ninguna oportunidad abierta, no se renderizan filas: la vista pasa a `StageDistributionView.mode = 'empty'`. Si hay al menos una abierta, `share` se calcula sobre el total de oportunidades y los estados en cero valen `0`, sin división por cero ni `NaN` (`CA-UX-04-12`).
- La barra es decorativa (`aria-hidden="true"`); la información accesible está en la etiqueta, el conteo y el monto.
- No se persiste ni se guarda entre renders.

### `StageDistributionView`

Vista de presentación que decide entre el estado vacío informativo y las filas por etapa.

```text
StageDistributionView
  mode         'empty' | 'rows'
  title        string       “Sin oportunidades abiertas” solo en `empty`
  description  string       explicación breve solo en `empty`
  rows         StageBar[]   vacío en `empty`; una fila por estado en `rows`
```

Reglas:

- `mode = 'empty'` cuando no existe ninguna oportunidad en un estado abierto (`Nueva`, `Contactada`, `Propuesta` o `Negociación`), incluidas las oportunidades cerradas o la ausencia total de oportunidades.
- `mode = 'rows'` en cuanto existe al menos una oportunidad abierta; incluye las filas en cero del resto de estados.
- `hasOpen` lo calcula el llamador con los estados abiertos de `ModuleConfig`; `stage-distribution.js` no conoce el catálogo.
- El modo `empty` no lleva CTA: las *Acciones rápidas* ya ofrecen “Registrar oportunidad”.
- No se persiste ni se guarda entre renders.

### `KpiCard`

```text
KpiCard
  id         string              identificador estable del indicador
  label      string              etiqueta visible
  value      number | null
  valueType  'count' | 'currency' | 'text'
  display    string              texto listo para render
  isMissing  boolean             true cuando no hay dato
```

Reglas:

- `valueType: 'currency'` usa `formatClp()`; `count` usa separador de miles sin símbolo; `text` conserva el literal (“Sin datos”).
- `isMissing = true` implica `display = 'Sin datos'`, `--text-muted` y ausencia de `tabular-nums`.
- `formatClp()` no produce `NaN` ni `Infinity`; un valor inválido se trata como `0`.
- La grilla no depende del contenido: máximo 4 columnas, celdas de igual ancho y alto y `min-width: 0`.
- No se persiste; se recalcula con las fórmulas de `FR-024` en cada render.

### `PriorityBadge`

```text
PriorityBadge
  priority  'Alta' | 'Media' | 'Baja'
  label     string    etiqueta visible
  count     entero >= 0
```

Reglas:

- Siempre hay tres badges, incluso con `count = 0`.
- La etiqueta y el número son la señal principal; el color es refuerzo y cumple AA.
- Los badges se envuelven dentro de la celda; no se concatenan en una cadena ancha.
- No se persisten; derivan de los tickets del render.

### `FilterChip`

```text
FilterChip
  filterKey  'category' | 'accountOwner' | 'acquisitionSource'
  value      string del catálogo
  label      string visible
  active     booleano
```

El chip y el `<select>` comparten el mismo valor. Al activar un chip se escribe en el selector; al cambiar el selector se recalcula `active`. La fuente de verdad es el selector, por compatibilidad con `readSearchFilters()` de `001`. La barra solo se monta en `#view-search`; los listados “Listado” no tienen filtros propios.

### `TableRowAction`

```text
TableRowAction
  entityId    string   identificador estable del registro
  entityType  'client' | 'opportunity'
  type        'edit'   único valor admitido
  label       string   “Editar <nombre o folio>”
```

Reglas:

- Abre el drawer del registro con `openOverlay({ variant: 'drawer' })`.
- No existe acción `delete` por fila: el borrado se hace solo con `#delete-entity` / `#delete-document` en la barra compacta.
- La acción no modifica el registro ni `localStorage`; solo navegación de interfaz.

### `TableRowSelection`

```text
TableRowSelection
  key       string    `data-key` de la fila
  selected  boolean
```

Reglas:

- Se deriva del `<select>` de la barra compacta; no se introduce selección por clic de fila.
- La fila seleccionada expone `data-selected="true"` y `aria-current="true"`, fondo `--accent-soft` e indicador no cromático con texto accesible.
- Es estado de render: no se persiste ni modifica el registro, el orden o los filtros.

### `TableEmptyState`

```text
TableEmptyState
  reason    'no-records' | 'no-matches'
  ctaLabel  'Nuevo cliente' | 'Nueva oportunidad' | 'Limpiar filtros'
  ctaAction 'open-create' | 'clear-filters'
```

Reglas:

- `no-matches` cuando hay criterio en `#global-search-input` o algún filtro activo; la CTA limpia filtros y **no** borra el criterio.
- `no-records` cuando no hay criterio, ni filtros, ni registros del tipo; la CTA abre el drawer de alta.
- Con estado vacío no se renderiza `<tbody>`.
- El icono del estado vacío es presentación pura: no forma parte del registro, es `aria-hidden` y no se persiste.
- Es una vista de render: no se persiste ni se calcula antes de conocer los resultados.

### `OverlayEntry`

Estado en memoria de la pila de overlays. Permite abrir el alta de cliente sobre el drawer de oportunidad y la confirmación de descarte sobre cualquiera de ellos sin perder el formulario de fondo.

```text
OverlayEntry
  id            'client-drawer' | 'opportunity-drawer' | 'ticket-drawer' | 'quick-client' | 'confirm-discard'
  variant       'drawer' | 'modal'
  returnFocus   HTMLElement que abrió el overlay
  dirty         booleano, para confirmar el descarte
```

Reglas:

- Solo el overlay superior recibe foco y responde a Esc.
- Al cerrar el superior, el foco vuelve a `returnFocus`.
- `confirm-discard` siempre usa `variant: 'modal'` y dos acciones: “Descartar” (`danger`) y “Seguir editando”.
- La pila no se persiste ni sobrevive a una recarga.

### `NavPanelState`

```text
NavPanelState
  open         booleano   panel de navegación desplegable abierto (< 900 px)
  returnFocus  HTMLElement  `#nav-toggle`, destino del foco al cerrar
```

Reglas:

- Solo existe bajo 900 px; por encima de ese ancho la navegación es la barra lateral fija y no hay estado que guardar.
- Se abre y cierra sin escribir en `localStorage`; una recarga vuelve al estado cerrado.
- Al cerrar con `Escape`, clic en el fondo o el propio botón, el foco vuelve a `#nav-toggle`.
- No sustituye a `OverlayEntry`: es navegación, no un diálogo, y no participa de la pila de overlays.

### `NavItemState`

```text
NavItemState
  id        string        `#nav-dashboard`, subitem o `#nav-trash`
  level     'top' | 'group' | 'subitem'
  active    boolean       exactamente uno por vista
  expanded  boolean       solo grupos; true si contiene la vista activa
  parentId  string | null
```

Reglas:

- `active = true` solo en el ítem de la vista actual; el grupo padre nunca es activo.
- Un grupo que contiene la vista activa queda `expanded = true`; los demás, colapsados.
- Los subitems miden 32 px de alto y no agregan márgenes verticales.
- *Papelera* es un ítem `top` del pie, separado por un divisor, y no participa del estado activo de los módulos.
- Se deriva de `showModule()` y del hash; no se persiste.

### `QuickAction`

```text
QuickAction
  id      '#action-new-entity' | '#action-new-document' | '#action-open-entities' | '#action-find'
  label   string    microcopy directo
  target  'drawer' | 'view'
  icon    string    nombre del SVG en línea
```

Reglas:

- Se renderiza como `button.action-card`; conserva el id y el destino heredado.
- No modifica `localStorage`; abre un drawer vacío o navega a la vista.
- El microcopy no repite “registro” en el perfil CRM.
- No se persiste.

## Reglas de formato y ausencia

| Dato | Formato | Ejemplo | Regla |
|---|---|---|---|
| Monto CLP | `formatClp()` con `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })` | `$0`, `$1.234.567` | Símbolo `$`, separador de miles, sin decimales y con `tabular-nums` |
| Conteo | Entero sin decimales | `0`, `12` | Cifras tabulares; nunca `NaN` ni `Infinity` |
| Ausencia | Literal “Sin datos” | `Sin datos` | `--text-muted`, peso medio y sin `tabular-nums` |
| Fecha | `YYYY-MM-DD` visible | `2026-11-30` | Alineada a la derecha en tablas |

- `formatClp()` vive en `src/crm-metrics.js` y es la única fuente de formato monetario para KPIs, distribución y tablero.
- Un valor monetario inválido se normaliza a `0`; nunca se muestra `NaN` ni una cadena sin formato.
- Estos formatos son de presentación: no alteran el valor almacenado ni agregan campos.

## Relaciones e integridad

Sin cambios respecto de `001`:

- Cliente 1 → N Oportunidades por `Document.entity_id`.
- Cliente 1 → N Tickets por `Ticket.entity_id`.
- `entity_id` es el contrato de vinculación y no cambia con el rediseño.
- No se crean referencias huérfanas: el alta al vuelo persiste el cliente **antes** de asignarlo al selector.
- No se duplican datos del cliente dentro de la oportunidad ni de la tabla.

## Persistencia y compatibilidad

- El tema activo se resuelve por `data-theme`; la preferencia válida se guarda en `localStorage['crm:theme']` con `dark` o `light`, según `005-crm-ui-polish`.
- `crm:theme` no forma parte de `erp_base_module:crmSnapshot:v5`, no cambia `schemaVersion` y no participa de migraciones.
- Las claves históricas v4 y la compatibilidad con ellas se definen en `001` y `003`; el esquema comercial vigente es v5.
- Los datos guardados con la interfaz anterior deben seguir siendo legibles y editables con el drawer.
- El orden de tabla y los filtros no se persisten; una recarga vuelve al orden por defecto y a la barra de filtros sin chips activos.
- El criterio de `#global-search-input` y los filtros activos viven en memoria de la sesión de página; al vaciar el criterio se conservan los filtros y la vista de búsqueda permanece.
- Las acciones por fila y los estados vacíos son vistas de render: no se escriben en `localStorage`.
- El movimiento reducido sigue respondiendo a `prefers-reduced-motion`; el tema ya no depende de `prefers-color-scheme` y se conserva en `crm:theme`, sin afectar `schemaVersion`.
- El panel de navegación móvil vive en memoria (`NavPanelState`) y no se persiste.

## Modelo entidad-relación

El MER oficial sigue siendo el de `001` (`data-model.md`, sección “Modelo entidad-relación”). Esta iteración no agrega entidades ni relaciones, por lo que no se duplica el diagrama. Las vistas derivadas no forman parte del MER porque no se almacenan.

## Trazabilidad

| Documento | Qué aporta |
|---|---|
| `spec.md` de `002` | Historias, FR-UX, NFR-UX, criterios y éxito |
| `../001-crm-module/data-model.md` | Entidades, campos, validaciones y fórmulas canónicas |
| `plan.md` de `002` | Arquitectura y estrategia técnica |
| `research.md` de `002` | Decisiones y alternativas |
| `contracts/ui-shell.md` de `002` | Contrato de DOM y ARIA |
| `quickstart.md` de `002` | Validación ejecutable de la iteración |
