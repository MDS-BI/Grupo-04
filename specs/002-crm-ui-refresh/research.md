# Investigación (Fase 0): rediseño de interfaz del CRM

**Fecha**: 2026-11-16 · **Revisión**: 2026-11-28 · **Especificación**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md) · **Dominio heredado**: [../001-crm-module/spec.md](../001-crm-module/spec.md)

Este documento resuelve las decisiones técnicas de la iteración de interfaz. No quedan `NEEDS CLARIFICATION`. Cada decisión indica qué se eligió, por qué y qué alternativas se descartaron. La línea base verificada antes de diseñar es: **29 archivos y 280 pruebas en verde**, `npm run lint` sin errores.

La **revisión 2026-11-28** extiende este documento con las decisiones del UI Refresh del Panel y la navegación (`D1`–`D7` de `spec.md`). Las secciones nuevas están al final, antes del resumen, y corrigen las decisiones anteriores que quedaron obsoletas: la distribución ya no muestra ceros cuando no hay oportunidades abiertas y el tablero se oculta en ese caso.

## Navegación: búsqueda global en la cabecera

**Decisión**: mover el criterio de búsqueda a un único control `#global-search-input` en `.topbar`. Al enfocar o escribir, la aplicación navega a `#/search` mediante `showModule('search')` y reutiliza `refreshSearch()`. La vista de búsqueda conserva filtros, resultados y ficha, pero **no** tiene input propio. La entrada “Buscar” desaparece de la barra lateral.

**Justificación**: la búsqueda es una acción transversal y hoy compite con las secciones en el menú. Un único input elimina la duplicación de estado entre cabecera y vista, y mantiene una sola fuente de verdad (`FR-UX-001`). jsdom permite probar el flujo sin dependencias nuevas.

**Alternativas consideradas**:

- **Dos inputs sincronizados** (cabecera y vista): duplica estado, foco y pruebas, y permite divergencias. Descartada.
- **Command palette con atajo de teclado**: buena para usuarios expertos, pero oculta la búsqueda a quien no conoce el atajo y añade un componente y un patrón nuevo. Descartada para el MVP.
- **Mantener “Buscar” solo en la barra lateral**: es el problema actual; no resuelve la encontrabilidad.
- **Mantener ambos, con la entrada lateral enfocando la cabecera**: conserva un elemento de menú sin función propia. Descartada.

## Formularios: drawer lateral reutilizable

**Decisión**: implementar `src/components/ui-overlay.js` como controlador genérico de drawer y modal. El drawer aloja los formularios existentes **moviéndolos** en el DOM, sin reescribir `entity-form.js`, `document-form.js` ni `ticket-form.js`. Ancho de 480 px; pantalla completa bajo 640 px.

**Justificación**: los formularios ya están probados y sus ids forman parte del contrato de pruebas. Mover el contenedor en lugar de reescribir el formulario reduce el riesgo de regresión y satisface `FR-UX-003`. Una sola primitiva para drawer y modal evita dos implementaciones de foco, cierre y confirmación.

**Alternativas consideradas**:

- **Modal centrado**: incómodo para el formulario de oportunidad, que es largo y tiene dos columnas de campos. Descartada.
- **Página completa con `max-w-3xl` y panel lateral**: cumple el ancho, pero obliga a abandonar la lista y a resolver manualmente el retorno y el estado de la vista. Descartada.
- **Duplicar el formulario dentro de un diálogo**: duplica validación, ids y pruebas. Descartada.
- **Navegación a una ruta de edición**: exige router, que queda fuera del alcance.

## Submenús: “Listado” y “Nuevo”, sin “Reportes”

**Decisión**: Clientes y Oportunidades se convierten en grupos expandibles con dos entradas: “Listado” y “Nuevo”. Se generan desde `ModuleConfig`, reflejan el estado con `aria-expanded` y marcan la vista activa con `aria-current="page"`.

**Justificación**: son las dos acciones reales y ya implementadas. “Reportes” no tiene requisito, dato ni vista; añadirlo crearía un flujo muerto y contradiría el Principio III de la constitución (claridad y recuperación sin ambigüedad).

**Alternativas consideradas**:

- **Añadir “Reportes” con la distribución por etapa**: exige una historia nueva, una vista propia y un requisito que hoy no existe. Descartada.
- **Mantener navegación plana**: no mejora la encontrabilidad ni reduce el ruido del menú.
- **Acordeón con submenú siempre visible**: ocupa espacio vertical y compite con el contenido; se prefiere expandible.

## Alta de cliente al vuelo

**Decisión**: modal con los cinco campos obligatorios de cliente (nombre, código, tipo, responsable y origen) y correo y teléfono opcionales. Al guardar con `addEntity` se actualiza `#document-entity`, se selecciona el nuevo `entity_id` y se devuelve el foco al botón que abrió el modal. El formulario de oportunidad **no se limpia**.

**Justificación**: convierte el bloqueo de `CA-04-03` en un flujo continuo sin salir del contexto. Reutiliza `validateClient` y `addEntity`, por lo que no duplica reglas ni persistencia (`FR-UX-006`, `FR-019` de `001`).

**Alternativas consideradas**:

- **Navegar a Clientes y volver**: es el flujo actual y el que se quiere eliminar.
- **Crear el cliente con datos mínimos sin validar catálogos**: rompería `FR-005` y `FR-002`.
- **Precargar el cliente como borrador dentro de la oportunidad**: crea referencias huérfanas y contradice `FR-019`.

## Panel: estado vacío, KPIs y distribución por etapa

**Decisión**: el panel expone **dos presentaciones de una sola fuente**. `stageDistribution(documents, statuses)` se extrae del cálculo inline de `src/components/commercial-board.js` (commit `5aa9799`) a `src/crm-metrics.js`. Sobre esa función se montan:

1. `#stage-distribution`: banda compacta y no interactiva, con una fila por estado (etiqueta, conteo, monto y barra `aria-hidden` proporcional al **conteo**) cuando existe al menos una oportunidad abierta; si no existe ninguna, muestra el estado vacío informativo de `FR-UX-024`.
2. `#commercial-board`: el tablero del equipo, que conserva su marcado, sus clases y sus tarjetas accionables, y que pasa a consumir la misma función.

Si `entities` y `documents` están vacíos, se muestra `#dashboard-empty-state` con **composición de icono** (círculo tenue de 72 px + icono de 48 px), título, explicación y CTA “Registra tu primer cliente”, ocultando banda de indicadores, distribución y tablero. Si hay clientes pero ninguna oportunidad abierta, la banda se muestra con ceros, la distribución muestra el estado vacío informativo de `FR-UX-024` y el tablero queda oculto.

**Justificación**: seis tarjetas de “0” no aportan contexto (`CA-07-03` de `001`), pero el tablero del equipo resuelve la lectura accionable y sería un desperdicio reescribirlo. Al mismo tiempo, seis columnas de tarjetas en una grilla de tres por fila no son una distribución: no se leen de un vistazo y crecen en altura con cada oportunidad. Separar las dos presentaciones resuelve ambos problemas sin duplicar datos: la objeción original a `#stage-distribution` era el riesgo de divergencia, y ese riesgo desaparece cuando ambas consumen la misma llamada en el mismo render. La barra se escala por conteo porque una sola oportunidad grande distorsionaría la lectura de la cartera; el monto sigue disponible como texto. La distribución usa solo `status` y `totalAmount` existentes, se recalcula en cada render y no se persiste (`FR-024`, `NFR-003`). Es descriptiva, no una predicción. Formalizarla atiende además el hallazgo del Avance 03, que marcó el embudo como funcionalidad sin cobertura en `spec.md` ni `tasks.md`.

**Alternativas consideradas**:

- **Una sola vista: el tablero como distribución**: era la decisión anterior. Se descarta porque la grilla 3×2 con tarjetas no comunica proporción ni permite comparar etapas de un vistazo, que es exactamente lo que pide el usuario.
- **Una sola vista: solo la banda, sin tablero**: pierde la tarjeta accionable y la prueba del equipo (`commercial-board.test.js`).
- **Dos cálculos independientes**: sí permitiría divergencia. Prohibido: ambas presentaciones leen el mismo `StageDistributionResult` del render.
- **Barras escaladas por monto**: una oportunidad dominante aplana el resto y confunde “cuántas” con “cuánto”. El monto queda como texto.
- **Reescribir el embudo como tabla nueva**: descarta el marcado, las clases y la prueba del equipo sin ganar nada.
- **Ocultar el panel cuando está vacío**: impide descubrir la sección y empeora la navegación.
- **Persistir el embudo**: viola la regla de no guardar derivados y genera desincronización.
- **Calcular una tasa de conversión histórica**: requiere eventos y marcas de cambio de etapa que el modelo no tiene.
- **Mantener seis tarjetas grandes de KPI**: ocupa espacio vertical sin jerarquía.

## Tablas ordenables y densidad

**Decisión**: `src/components/data-table.js` renderiza `<table>` con `<caption class="sr-only">`, `<th scope="col">` y `aria-sort` dentro de `.table-wrap` (`role="region"`, `aria-label`, `tabindex="0"`, `overflow-x: auto`). Ordena en memoria, alterna ascendente y descendente, deja los valores vacíos al final y usa un orden por defecto estable (clientes por nombre, oportunidades por folio). El encabezado es `position: sticky`, las filas miden 44–48 px, los montos y fechas se alinean a la derecha con `font-variant-numeric: tabular-nums` y el texto largo se trunca solo visualmente con `text-overflow: ellipsis`.

**Justificación**: una tabla es más legible que una lista para cinco columnas y habilita comparación y ordenamiento sin perder accesibilidad (`FR-UX-007`, `FR-UX-008`). No requiere virtualización para 500/1000 filas. La densidad y la alineación numérica no son adorno: sin cifras de ancho fijo y sin columna alineada, comparar montos exige leer dígito a dígito, y sin encabezado fijo se pierde la referencia de columna a la décima fila. Ambas decisiones son CSS puro, sin dependencias.

**Alternativas consideradas**:

- **Listas con ordenamiento manual**: no permite comparar columnas ni exponer `aria-sort`.
- **Tarjetas en grilla**: útiles en pocos registros, inmanejables en 500.
- **Librería de tablas**: dependencia no justificada para el alcance.
- **Virtualización**: introduce una dependencia y un patrón nuevo; el presupuesto de 500 ms se cumple sin ella.
- **Tooltip obligatorio para el texto truncado**: el texto completo sigue en el DOM y en el lector de pantalla; un `title` añadiría una dependencia de ratón sin beneficio accesible.

## Acciones por fila y estado vacío de tablas

**Decisión**: la única acción por fila es “Editar”, que abre el drawer con ese registro. El borrado no se ofrece en la fila: sigue exclusivamente en la barra compacta sobre la tabla, con `#delete-entity` y `#delete-document`. La barra conserva también `#edit-entity` y `#edit-document` con sus ids, textos, selección y comportamiento. El estado vacío se muestra sin `<tbody>` y con dos variantes de CTA: “Limpiar filtros” cuando hay criterio o filtros activos —sin borrar el texto— y “Nuevo cliente” o “Nueva oportunidad” cuando no existe ningún registro.

**Justificación**: `FR-UX-013` prohíbe sustituir los controles heredados y exige conservar una sola vía de borrado, mientras `FR-UX-007` pide acciones por fila. “Editar” es la única acción que gana valor en la fila y reutiliza el drawer ya especificado. Distinguir el vacío por filtro del vacío por datos evita ofrecer “crear” cuando el problema es un filtro, y “limpiar” cuando la cuenta está vacía (`FR-UX-007`, casos límite de `spec.md`).

**Alternativas consideradas**:

- **“Editar” y “Eliminar” por fila**: duplica la eliminación y deja dos caminos destructivos con confirmaciones distintas. Descartada.
- **Sin acciones por fila**: obliga a seleccionar con un `<select>` antes de editar y mantiene el flujo torpe que la iteración quiere eliminar. Descartada.
- **“Ver detalle” por fila**: la ficha ya existe en la vista de búsqueda; añadirla a la tabla duplica navegación sin requisito. Descartada.
- **Un único estado vacío con CTA “Nuevo”**: ofrece crear cuando lo que falta es limpiar filtros. Descartada.

## Confirmación de descarte: modal propio

**Decisión**: la confirmación de cambios sin guardar se implementa con `openOverlay({ variant: 'modal' })`, título asociado, acción “Descartar” con variante visual `danger` y acción segura “Seguir editando”. No se usa `window.confirm()`.

**Justificación**: reutiliza la primitiva de foco, cierre y pila que ya existe para el drawer, mantiene el foco atrapado y devuelto, y es verificable en jsdom sin simular diálogos del navegador (`FR-UX-005`, `CA-UX-01-07`, `CA-UX-02-04`). El diálogo nativo no es estilizable, no expone `role="dialog"` verificable y bloquea el hilo de la prueba.

**Alternativas consideradas**:

- **`window.confirm()`**: excluye el control visual, rompe la consistencia del sistema y complica las pruebas. Descartada.
- **Cerrar siempre descartando**: pierde datos por accidente y contradice `FR-UX-005`. Descartada.
- **Nativo al navegar y modal al cerrar**: dos patrones para la misma decisión. Descartada.

## Filtros con chips sincronizados

**Decisión**: mantener los tres `<select>` actuales (`#search-filter-category`, `#search-filter-owner`, `#search-filter-source`) dentro de una barra colapsable y añadir chips `aria-pressed` que escriben en ellos. Un contador anuncia los filtros activos y “Limpiar” desactiva ambos sin borrar el criterio. La barra y los chips viven **solo** en `#view-search`; los listados “Listado” de Clientes y Oportunidades ofrecen tabla y orden, sin barra de filtros, y reutilizan criterio y filtros al volver a la búsqueda.

**Justificación**: los selectores conservan `readSearchFilters()` y las pruebas existentes (`CA-02-14`), mientras los chips dan la lectura rápida que pide el usuario (`FR-UX-009`). La sincronización en ambos sentidos evita estados contradictorios. Limitar los filtros a la búsqueda mantiene una sola fuente de estado y evita duplicar la barra en dos vistas (`FR-UX-009`).

**Alternativas consideradas**:

- **Solo chips, sin selectores**: rompe las pruebas y pierde la selección nativa accesible.
- **Solo selectores apilados**: es el problema actual.
- **Filtros también en “Listado”, con estado compartido**: exige montar y sincronizar la misma barra en dos vistas y decidir qué pasa al navegar entre ambas. Descartada.
- **Filtros independientes por vista**: duplica estado y permite resultados contradictorios entre listado y búsqueda. Descartada.
- **Persistir filtros en `localStorage`**: no hay requisito y añade estado que sobrevive a la sesión.

## Búsqueda sin criterio

**Decisión**: al borrar por completo `#global-search-input`, la aplicación permanece en `#view-search`, muestra la pista “Escribe para buscar”, no lista resultados y no borra los filtros activos. No navega a la vista anterior.

**Justificación**: conserva el comportamiento actual de `renderSearchResults()` (`hasCriterion: false`) y evita saltos de vista mientras el usuario edita el criterio (`FR-UX-001`, `CA-UX-01-02`). Los filtros siguen visibles y activos para el siguiente criterio.

**Alternativas consideradas**:

- **Volver a la vista anterior**: el foco y el contexto saltan con cada borrado del campo. Descartada.
- **Listar todos los registros**: convierte un campo vacío en un listado no solicitado y degrada el rendimiento con 500/1000 filas. Descartada.
- **Mostrar el estado vacío con CTA**: confunde “sin criterio” con “sin coincidencias” y ofrece limpiar filtros que quizá no existen. Descartada.

## Sistema visual y tokens

**Decisión**: ampliar `src/styles.css` con `--radius-lg`, `--radius-xl`, `--shadow-sm`, `--shadow-md`, una **escala tipográfica cerrada** (`--text-xs` 12 px, `--text-sm` 14 px, `--text-base` 16 px, `--text-lg` 20 px, `--text-xl` 28 px) con pesos `--weight-regular` 400, `--weight-medium` 500 y `--weight-semibold` 600, `--text-muted: #52606F`, `.req` para obligatorios y las variantes `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.chip`, `.kpi`, `.data-table`, `.empty-state` y `.card-header`. Los gráficos son SVG en línea.

El estado vacío usa una **composición de icono** (contenedor circular de 72 px con `--accent-soft` + icono de 48 px `aria-hidden`), no una ilustración figurativa. La búsqueda global, que vive sobre la cabecera oscura, se especifica con ancho máximo de 480 px, alto de 40 px, fondo claro, icono de lupa decorativo, placeholder ≥ 4.5:1 y anillo de foco ≥ 3:1.

**Justificación**: resuelve jerarquía, contraste y pesos visuales con CSS puro, sin dependencias. La escala cerrada ataca la causa real de la falta de jerarquía: hoy conviven tamaños de 0.82, 0.85, 0.88, 0.9, 0.92, 0.95, 1, 1.02, 1.05, 1.5 y 2 rem sin un criterio, lo que hace que todo pese lo mismo. Un icono compuesto es más predecible que un dibujo hecho a mano, que en un proyecto sin diseñador tiende a envejecer mal. Los SVG en línea evitan binarios, permiten `currentColor` y cumplen `NFR-UX-004`.

**Alternativas consideradas**:

- **Framework CSS**: añade dependencia y obliga a reescribir toda la hoja.
- **Imágenes PNG**: binarios difíciles de revisar y de tematizar.
- **Estilos por componente en JS**: dispersa el sistema y dificulta el mantenimiento.
- **Ilustración figurativa en SVG**: bonita en el papel, difícil de dibujar bien y de mantener coherente; se sustituye por icono en contenedor tenue.
- **Input de búsqueda con el estilo por defecto del navegador sobre la cabecera oscura**: contraste impredecible y foco invisible; se especifica explícitamente.
- **Escala fluida con `clamp()` en todos los títulos**: rompe la consistencia entre vistas y complica verificarla; solo el `h1` del panel la usa.

## Identidad neutra en lugar de paleta teñida

**Decisión**: la base pasa a ser neutra —fondo `--bg` `#F7F8FA`, superficie `--surface` `#FFFFFF`, borde `--border` `#E4E7EC`, texto `--text` `#0F172A`— y el verde queda como acento (`--accent` `#0F766E`) para CTA, estado activo y dato destacado. El `--text-muted` se oscurece de `#64748B` a `#52606F`. Se añaden los detalles nativos `accent-color`, `::selection`, `color-scheme`, `caret-color` y scrollbar fina.

**Justificación**: el tema actual tiñe de verde el fondo (`#F2F6F4`), el borde (`#D8E5DE`) y el texto (`#183B36`); cuando todo comparte el mismo matiz, nada destaca y la interfaz envejece. Además hay un defecto real de contraste: `#64748B` da 4.76:1 sobre blanco, pero 4.32:1 sobre `#F2F4F8` y ≈3.97:1 sobre `#E6EDE9`, y el texto secundario se usa sobre ambos. `#52606F` supera 4.5:1 en los cuatro fondos reales. Mover todos los hexadecimales a `:root` hace que la auditoría de `NFR-UX-009` sea una búsqueda de texto y no una revisión manual.

**Alternativas consideradas**:

- **Conservar la paleta verde y solo cambiar tipografía**: el tinte global sigue dominando la percepción; es el cambio de mayor impacto y menor esfuerzo.
- **Verde como color de fondo de página con superficie blanca**: mantiene el sesgo cromático y reduce el contraste entre niveles.
- **Mantener `#64748B` y confiar en que casi siempre cae sobre blanco**: falso en la práctica; el texto secundario aparece sobre columnas del tablero y fondos de sección.
- **Paleta oscura fija sin tokens**: impide el tema opcional y duplica reglas.

## Escala de espacio y jerarquía de superficies

**Decisión**: declarar `--space-1…8` (4/8/12/16/24/32/48/64 px) y aplicarla a todo `padding`, `gap` y `margin`. La jerarquía de superficies tiene tres niveles: página plana (`--bg`, sin borde ni sombra), sección (`--surface` + borde de 1 px) y elevado (solo drawer, modal y popover con `--shadow-md`). Se elimina la franja `border-left: 4px` de `.stat-card` y se sustituye por un chip de icono tenue.

**Justificación**: los valores sueltos de espaciado son la causa silenciosa de que una interfaz “no se sienta bien”: con todo a 10, 14, 18 o 22 px nada se alinea visualmente. Una escala de 8 px da ritmo sin discusión. La acumulación de borde + sombra + radio + franja en el mismo bloque hace que todos los niveles pesen igual; una sola señal por nivel crea profundidad real sin añadir decoración. El chip de icono comunica la categoría del indicador mejor que una franja de color, que compite con el borde de la tarjeta.

**Alternativas consideradas**:

- **Escala de 4 px**: más granularidad, más decisiones y más heterogeneidad; 8 px es suficiente para este producto.
- **Sombras grandes en todas las tarjetas**: look de plantilla y ruido visual.
- **Solo bordes, sin sombra en ningún caso**: el drawer y el modal pierden separación del fondo.
- **Mantener la franja de 4 px en los indicadores**: cuarta señal en un bloque que ya tiene radio, borde y sombra.

## Componentes unificados y movimiento intencional

**Decisión**: un solo vocabulario de botones (`.btn` + `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`), dos tamaños (32 y 40 px) y estados `hover`, `active`, `disabled`, `loading` y foco visible; se elimina el alias `.primary`. Tokens de movimiento `--dur-fast: 120ms`, `--dur-base: 160ms` y `--ease-out`, con `@media (prefers-reduced-motion: reduce)` que anula transiciones y animaciones.

**Justificación**: hoy conviven `.primary` y `.btn-primary` para el mismo componente, sin estados completos; eso produce botones que se comportan distinto según la vista. La duración de 120–160 ms es perceptible como respuesta y no como espera; por encima de 200 ms la interfaz se siente lenta aunque no lo sea. Respetar `prefers-reduced-motion` es requisito de accesibilidad y cuesta un bloque de CSS.

**Alternativas consideradas**:

- **Mantener ambos vocabularios y mapear uno al otro**: deja deuda y dos fuentes de verdad.
- **Un solo tamaño de botón**: 40 px en tablas densas rompe el ritmo y 32 px como CTA principal es demasiado pequeño.
- **Animaciones de 300 ms**: se perciben como lentitud.
- **Animaciones de rebote o escala**: distraen en una herramienta de trabajo.

## Navegación responsive y tabla como tarjetas

**Decisión**: bajo 900 px el sidebar deja de ser un rail de iconos y se abre como panel desplegable con `#nav-toggle`, `aria-expanded`, submenús “Listado / Nuevo” completos, cierre con Esc, cierre por clic en el fondo y devolución del foco. Bajo 640 px la tabla se presenta como tarjetas, con una etiqueta por celda tomada del `th`, sin desplazamiento horizontal forzado.

**Justificación**: el rail de 60 px bajo 900 px deja inalcanzables los submenús que `FR-UX-002` exige; es un hueco funcional, no una preferencia estética. Un panel desplegable conserva toda la navegación y reutiliza el patrón de foco del overlay. La tabla de cinco columnas no cabe a 390 px: convertir cada fila en tarjeta mantiene la lectura y evita el scroll horizontal, que en móvil oculta la columna de acciones.

**Alternativas consideradas**:

- **Mantener el rail y mostrar tooltips**: los submenús siguen sin estar disponibles y el tooltip no existe en táctil.
- **Menú inferior fijo**: añade un patrón nuevo y compite con la cabecera.
- **Tabla con scroll horizontal también en móvil**: oculta columnas y la acción “Editar”.
- **Ocultar columnas en móvil**: pierde información sin ofrecer sustituto.

## Tema oscuro opcional (decisión histórica de 002)

**Decisión original**: el tema oscuro era opcional y respondía a `prefers-color-scheme` sin clave persistida. **Esta decisión fue supersedida por la feature 005**: el tema actual usa selector claro/oscuro, paletas `[data-theme]`, oscuro por defecto y persistencia independiente en `crm:theme`. No usar este apartado como contrato actual.

**Justificación**: con la paleta ya neutralizada y los hexadecimales centralizados en `:root`, el tema oscuro es un bloque de tokens, no una reescritura. Hacerlo antes de la Fase 8 obligaría a mantener dos paletas teñidas. No se ofrece un conmutador manual porque exigiría persistir la preferencia y el requisito prohíbe claves nuevas.

**Alternativas consideradas**:

- **Conmutador manual con `localStorage`**: se descartó en el alcance original de 002; se incorporó posteriormente, de forma aislada y fuera del esquema comercial, en 005.
- **Tema oscuro con reglas por selector**: duplica el mantenimiento y garantiza inconsistencias.
- **Tema oscuro obligatorio en esta iteración**: amplía el alcance sin requisito del usuario.

## Sin cambios de datos ni de esquema

**Decisión**: no se agregan entidades, campos, claves, versiones de esquema ni migraciones. Todo lo nuevo es una vista derivada en memoria.

**Justificación**: la iteración es de presentación. Mantener `schemaVersion` evita migraciones y conserva la compatibilidad con los datos existentes (`NFR-UX-002`, `NFR-008` de `001`).

**Alternativas consideradas**:

- **Agregar una entidad `Actividad`** para el panel del cliente: no existe en el modelo, exige eventos y backend, y amplía el alcance. Descartada.
- **Guardar preferencias de orden y filtros**: podría hacerse en `sessionStorage`, pero no es necesario y añade superficie de error.

## Migración de pruebas acopladas al DOM

**Decisión**: los doce archivos que dependen de `nav-search` o `search-input` —`workspace-shell`, `search-entities`, `search-clients`, `tickets`, `custom-fields`, `critical-journey`, `manage-document`, `manage-tabs`, `relabeling`, `dashboard`, `security-render` y `search-performance`— se actualizan en la misma tarea que cambia el shell. Se conservan los ids de los controles de formulario y de los filtros.

**Justificación**: el Principio II exige que las pruebas pasen antes de declarar terminada una historia. Migrarlas en una tarea posterior deja la suite roja entre incrementos y oculta regresiones reales.

**Alternativas consideradas**:

- **Mantener `nav-search` oculto para compatibilidad**: deja un elemento muerto y contradice `FR-UX-001`.
- **Reescribir toda la suite**: pierde cobertura y trazabilidad histórica.
- **Saltar las pruebas afectadas temporalmente**: viola la constitución.

## Título de vista único en la cabecera

**Decisión**: el nombre completo del módulo vive solo en el `<h1>` de la vista. `#brand-name` muestra la marca del producto (“Módulo Base ERP”) o el contexto de navegación, nunca el mismo texto que el `<h1>`. `document.title` puede conservar el nombre del módulo porque no es contenido visible.

**Justificación**: la cabecera y el `<h1>` compiten hoy por la misma jerarquía y duplican el texto (`D4`). Un solo título de vista aclara qué se está viendo y deja la cabecera como chrome estable. La corrección es de contenido y DOM, no de datos (`FR-UX-020`, `CA-UX-06-07`).

**Alternativas consideradas**:

- **Eliminar `#brand-name`**: pierde la marca y deja la cabecera sin contexto. Descartada.
- **Cambiar el `<h1>` por el contexto de la vista**: rompe la jerarquía semántica y los `aria-labelledby` existentes. Descartada.
- **Mantener ambos y ocultar uno con CSS**: el texto duplicado sigue en el DOM y en el lector de pantalla. Descartada.

## Grilla de KPIs, formato CLP y estados ausentes

**Decisión**: `.kpi-grid` usa CSS Grid con `grid-template-columns: repeat(4, minmax(0, 1fr))` desde `900 px` y reduce columnas: 2 entre `640 px` y `899 px` y 1 bajo `640 px`. Las 8 tarjetas del Panel se reparten en 2×4 y las 6 de *Soporte* en 4+2. Cada celda lleva `min-width: 0`; no hay `max-width` individual ni `flex-grow`. Los montos se formatean con `formatClp()` sobre `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })`. Un KPI sin datos muestra “Sin datos” con `--text-muted` y sin `tabular-nums`.

**Justificación**: la grilla actual mezcla `flex` con `max-width` y `flex-grow`, y la tarjeta de prioridades ensancha su columna (`D2`). CSS Grid con columnas iguales elimina la causa, no el síntoma. Formatear el monto como CLP evita que `0` parezca un conteo y hace reconocible el dinero; `Intl` es nativo y no agrega dependencias (`FR-UX-021`, `FR-UX-022`, `CA-UX-06-02…04`).

**Alternativas consideradas**:

- **Mantener `flex` con `flex: 1 1 150px`**: cada tarjeta negocia su ancho según el contenido. Descartada.
- **Grilla de 8 columnas**: duplica la densidad y hace ilegibles las etiquetas a 1024 px. Descartada.
- **Formateador manual con `toLocaleString`**: repite la lógica y depende del mismo ICU sin ganar nada. Descartada.
- **Aplicar `tabular-nums` también a “Sin datos”**: le da peso de cifra a un estado ausente. Descartada.

## Tickets por prioridad como badges

**Decisión**: la tarjeta muestra tres *badges* compactos —Alta, Media y Baja—, cada uno con etiqueta textual y conteo, dentro de un contenedor con `flex-wrap`. El texto `Alta 1 · Media 0 · Baja 0` desaparece.

**Justificación**: una cadena ancha es la causa directa del desalineamiento (`D2`). Los *badges* permiten envolver dentro de la celda sin forzar el ancho de la columna y mantienen la etiqueta y el número como señales no cromáticas (`FR-UX-023`, `CA-UX-06-05`, `DS-UX-06`).

**Alternativas consideradas**:

- **Tres líneas de texto**: alarga la tarjeta y rompe la altura uniforme de la grilla. Descartada.
- **Solo color por prioridad**: excluye a quien no distingue colores y no comunica el conteo. Descartada.
- **Badges con icono y sin etiqueta**: depende de un dibujo para un dato que debe leerse. Descartada.

## Distribución con estado vacío informativo

**Decisión**: `stage-distribution.js` recibe `{ buckets, hasOpen }` y renderiza dos modos. Con `hasOpen === false`, muestra un estado vacío con icono SVG inline, título “Sin oportunidades abiertas” y una explicación breve, sin CTA. Con `hasOpen === true`, muestra una fila por estado del ciclo de vida, incluidas las que están en cero. El componente no conoce `ModuleConfig`: el llamador calcula `hasOpen` con los estados abiertos.

**Justificación**: el rectángulo blanco vacío (`D3`) no distingue “cargando”, “roto” y “sin datos”. Un estado explícito resuelve la ambigüedad y evita seis filas en cero que no informan. Mantener las filas en cero cuando sí hay una oportunidad abierta conserva la lectura comparativa del resto de la cartera (`FR-UX-024`, `CA-UX-04-11`, `CA-UX-06-06`). La CTA se omite porque las *Acciones rápidas* ya ofrecen “Registrar oportunidad”; duplicarla añade ruido.

**Alternativas consideradas**:

- **Mantener seis filas en cero**: no distingue ausencia de datos de una cartera vacía y ocupa espacio. Descartada.
- **Ocultar la banda por completo**: el usuario pierde la sección y no sabe si existe. Descartada.
- **Mostrar un spinner**: sugiere una carga que no existe; los datos son locales. Descartada.
- **Añadir CTA “Registrar oportunidad” en la banda**: duplica la acción rápida y compite con ella. Descartada.

## Sidebar: activo único, densidad y pie

**Decisión**: solo el ítem de la vista actual expone `aria-current="page"` y estilo activo. El grupo padre se marca con `aria-expanded="true"` cuando contiene la vista activa, pero no recibe `.active` ni `aria-current`. Los grupos restantes se muestran colapsados. Las filas de submenú miden 32 px de alto y no agregan márgenes verticales. *Papelera* vive en el pie del sidebar, tras un divisor, con `margin-top: auto` y tratamiento secundario.

**Justificación**: hoy *Panel* y *Clientes > Listado* aparecen activos a la vez y el sidebar no expone dónde está el usuario (`D5`). Separar “expandido” de “activo” elimina la ambigüedad. Colapsar los grupos inactivos reduce el espacio vertical y las filas de 32 px mantienen la densidad sin perder el objetivo táctil. *Papelera* deja de competir con los módulos operativos (`FR-UX-025`, `FR-UX-026`, `CA-UX-06-09`, `CA-UX-06-10`).

**Alternativas consideradas**:

- **Marcar el grupo padre como activo**: repite el defecto actual y confunde el nivel de navegación. Descartada.
- **Mantener todos los grupos expandidos**: ocupa espacio y compite con el contenido. Descartada.
- **Mover *Papelera* a un menú de configuración**: la oculta más de lo necesario y añade un patrón nuevo. Descartada.
- **Rail de iconos bajo 900 px**: deja inalcanzables “Listado” y “Nuevo”. Descartada.

## Acciones rápidas como botones

**Decisión**: las cuatro acciones conservan sus ids y se presentan como `button.action-card` con icono, superficie interactiva, estados `hover`, `active` y `:focus-visible`, y un indicador de avance. El microcopy pasa a “Registrar oportunidad”, “Crear cliente”, “Abrir clientes” y “Buscar registros”; en el perfil genérico se conservan equivalentes sin redundancia. No llevan sombra ni franja lateral.

**Justificación**: hoy comparten el tratamiento estático de un KPI y el texto “Registrar un registro de oportunidad” agrega ruido (`D6`). Un botón con affordance y microcopy directo distingue acción de información y respeta la terminología de `001` (`FR-UX-027`, `CA-UX-06-11`).

**Alternativas consideradas**:

- **Enlaces de texto**: pierden el área de clic y no se distinguen de la navegación. Descartada.
- **Mantener el microcopy actual**: repite “registro” y alarga la tarjeta. Descartada.
- **Convertirlas en tarjetas con sombra al hover**: reintroduce la elevación que el sistema reserva a overlays. Descartada.

## Estados de tabla: hover, selección y orden

**Decisión**: la tabla expone tres estados. `tr:hover` cambia el fondo. La fila elegida en la barra compacta recibe `data-selected="true"`, `aria-current="true"`, fondo tenue `--accent-soft` y un indicador no cromático con texto accesible (`.sr-only`). La columna ordenada conserva `aria-sort` y se distingue por peso o borde, no solo por color. No se agrega selección por clic de fila ni se cambia el `<select>`.

**Justificación**: sin estado de selección, el usuario no sabe qué registro editará o borrará la barra compacta (`D5`/`FR-UX-029`). Usar `aria-current` en lugar de `aria-selected` evita una semántica de grid que la tabla no tiene. Mantener el `<select>` como fuente de verdad conserva el comportamiento y las pruebas de `001` (`CA-UX-06-14`).

**Alternativas consideradas**:

- **Selección por clic de fila**: introduce un segundo mecanismo de selección y puede disparar acciones por accidente. Descartada.
- **`aria-selected` en `<tr>`**: no es válido fuera de roles de grid o treegrid. Descartada.
- **Resaltar solo con color de fondo**: no es perceptible para todos y no informa al lector de pantalla. Descartada.

## Auditoría del sistema de diseño

**Decisión**: las reglas `DS-UX-01…06` se verifican con búsquedas de texto y revisión visual: un solo vocabulario de clases, escala tipográfica cerrada, escala de espacio de 8 px, hexadecimales solo en bloques de tokens (`:root` y `[data-theme]`), una sola señal de elevación por bloque y color que nunca es la única señal de estado.

**Justificación**: sin reglas auditables, el rediseño vuelve a acumular valores sueltos (`D7`). Convertir cada regla en una búsqueda de texto permite repetir la auditoría y demuestra el cumplimiento sin depender de una revisión subjetiva (`FR-UX-030`, `SC-UX-009`, `SC-UX-012…016`).

**Alternativas consideradas**:

- **Confiar en revisión visual únicamente**: no es repetible ni verificable por otra persona. Descartada.
- **Adoptar un linter de CSS**: agrega una dependencia de desarrollo no permitida. Descartada.
- **Documentar las reglas sin verificarlas**: produce un sistema que se degrada en la siguiente iteración. Descartada.

## Resumen de decisiones

| # | Decisión | Alternativa principal descartada |
|---|---|---|
| 1 | Búsqueda global única en cabecera | Dos inputs sincronizados |
| 2 | Drawer lateral como patrón de alta y edición | Modal centrado / página completa |
| 3 | Submenús “Listado / Nuevo” | “Reportes” sin requisito |
| 4 | Alta de cliente al vuelo reutilizando dominio | Navegar a Clientes y volver |
| 5 | Distribución por etapa y tablero accionable como dos presentaciones de `stageDistribution()` | Una sola vista (tablero como distribución) / dos cálculos independientes |
| 6 | Tablas ordenables con `aria-sort`, encabezado fijo, cifras tabulares y truncado visual | Listas con orden manual / virtualización |
| 7 | Chips sincronizados con los selectores | Solo chips |
| 8 | Tokens, escala tipográfica cerrada y SVG en línea, sin dependencias | Framework CSS / tamaños sueltos |
| 9 | Cero cambios de esquema | Entidad `Actividad` |
| 10 | “Editar” como única acción por fila; borrado solo en la barra compacta | Editar y eliminar por fila |
| 11 | Estado vacío con dos variantes de CTA (filtros vs. sin registros) | Un único estado vacío |
| 12 | Confirmación de descarte con modal propio de `ui-overlay`, sin `window.confirm()` | Diálogo nativo |
| 13 | Filtros y chips solo en la vista de búsqueda | Filtros también en “Listado” |
| 14 | Búsqueda sin criterio permanece en la vista con pista | Volver a la vista anterior |
| 15 | Estado vacío con icono en contenedor tenue | Ilustración figurativa en SVG |
| 16 | Búsqueda con estilo explícito sobre la cabecera oscura | Estilo por defecto del navegador |
| 17 | Barra de distribución escalada por conteo, monto como texto | Barra escalada por monto |
| 18 | Tablero oculto cuando no hay oportunidades | Seis columnas vacías |
| 19 | Base neutra con verde solo como acento; `--text-muted` `#52606F` | Conservar la paleta teñida / mantener `#64748B` |
| 20 | Escala de espacio de 8 px y una sola señal de elevación por bloque | Valores sueltos / borde + sombra + franja |
| 21 | Un vocabulario de botones y campos, dos tamaños y estados completos | Mantener `.primary` y `.btn-primary` en paralelo |
| 22 | Movimiento de 120–160 ms con `prefers-reduced-motion` | Animaciones largas o decorativas |
| 23 | Nav desplegable bajo 900 px y tabla como tarjetas bajo 640 px | Rail de 60 px / scroll horizontal en móvil |
| 24 | Tema oscuro opcional solo por tokens y `prefers-color-scheme` | Conmutador manual con `localStorage` |
| 25 | Cabecera con marca/contexto y nombre del módulo solo en el `<h1>` | Duplicar el título en cabecera y contenido |
| 26 | Grilla `.kpi-grid` de máximo 4 columnas con celdas iguales | `flex` con `max-width` y `flex-grow` |
| 27 | Montos CLP con `Intl.NumberFormat('es-CL')` y “Sin datos” atenuado | Formateador manual / `tabular-nums` en ausencias |
| 28 | Prioridades en tres *badges* con etiqueta y conteo | Cadena ancha `Alta 1 · Media 0 · Baja 0` |
| 29 | Distribución con estado vacío informativo; filas con ceros solo si hay oportunidad abierta | Seis filas en cero / ocultar la banda |
| 30 | Sidebar con activo único, grupos colapsados y *Papelera* al pie | Grupo padre activo / rail de iconos |
| 31 | Acciones rápidas como botones con microcopy directo | Tarjetas estáticas / enlaces de texto |
| 32 | Estados de tabla hover, selección no cromática y orden con `aria-sort` | Selección por clic / solo color |
| 33 | Auditoría `DS-UX-01…06` con búsquedas de texto | Revisión visual únicamente |
