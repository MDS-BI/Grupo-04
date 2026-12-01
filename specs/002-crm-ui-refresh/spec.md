# Especificación de la funcionalidad: UI Refresh del CRM

**Rama de la funcionalidad**: `main` (sin ramas secundarias, según la instrucción del curso)

**Creada**: 2026-11-16

**Actualizada**: 2026-11-29

**Estado**: Implementado; recorrido manual pendiente (T051)

**Entrada**: “UI Refresh de un CRM frontend ya existente, enfocado exclusivamente en interfaz, estilo, sistema de diseño, transiciones, accesibilidad y navegación responsive, sin tocar el modelo de datos.”

**Feature previa**: [`specs/001-crm-module/spec.md`](../001-crm-module/spec.md)

**Punto de partida**: integración visual del equipo (`5aa9799`), que ya aporta el tablero comercial de seis etapas (“Embudo comercial”), la identidad verde —que esta iteración convierte en acento y chrome de marca sobre una base neutra— y el MER en SVG.

> **Relación con `001-crm-module`**: esta especificación **no redefine** el dominio. Hereda íntegramente las entidades, los campos, las reglas, el ciclo de vida, la persistencia y los indicadores de `001`. Solo especifica la capa de navegación, presentación, accesibilidad y flujo de pantallas. Toda regla de negocio sigue viviendo en `001` y en `contracts/entity-storage.md` de esa feature.

> **Relación con la integración visual del equipo**: el tablero comercial de `src/components/commercial-board.js` (commit `5aa9799`, título visible heredado “Embudo comercial”) **se conserva y se adopta** como el **tablero accionable** del panel. Esta especificación no lo reemplaza: extrae su cálculo a una función con pruebas, lo mantiene como tablero y añade una **banda compacta de distribución por etapa** que lee esa misma función, de modo que ambas presentaciones nunca pueden divergir. Con eso se atiende el hallazgo del Avance 03 de `feedback.md`, que señaló funcionalidades del sitio sin cobertura en `spec.md` ni en `tasks.md`.

> **Alcance de esta revisión (2026-11-28)**: esta versión incorpora el diagnóstico visual del Panel y de la navegación, cierra las reglas auditables del sistema de diseño y añade criterios de aceptación verificables para los defectos concretos observados. No cambia el dominio ni abre secciones nuevas.

---

## 1. Propósito y Resumen del Cambio

### 1.1 Qué problema resuelve

El CRM funciona, pero la interfaz no acompaña el trabajo del ejecutivo: las tarjetas de indicadores acumulan señales visuales, la grilla de métricas se desalinea, la banda de distribución puede aparecer como un rectángulo vacío, la cabecera duplica el título y su buscador no se integra con el fondo oscuro, la barra lateral muestra más de un estado activo y no tiene comportamiento utilizable bajo `900 px`, y las acciones rápidas no se distinguen de las métricas informativas.

Esta iteración convierte la interfaz en una herramienta **densa, predecible, accesible y navegable**, sin tocar el modelo de datos, las fórmulas ni la persistencia.

### 1.2 Diagnóstico de la interfaz actual

Los defectos siguientes son los que esta especificación debe resolver de forma explícita. Cada uno tiene un resultado esperado y una trazabilidad verificable.

| ID | Hallazgo observable en el estado actual | Efecto actual | Resultado esperado | Trazabilidad |
|---|---|---|---|---|
| **D1** | Las tarjetas de KPI combinan borde, sombra, radio pronunciado y franja gruesa verde en el borde izquierdo (`border-left: 4px`), lo que produce curvaturas toscas en las esquinas. | Se rompe la jerarquía de superficies: todo parece “elevado” y la franja compite con la cifra. | Tarjeta blanca + borde sutil de 1 px + radio moderado; sin sombra y sin franja lateral. La sombra queda reservada a overlays y drawers. | `FR-UX-015`, `FR-UX-021`, `DS-UX-05`; `T063`, `T066` |
| **D2** | El Panel muestra dos filas densas: 8 tarjetas arriba y 6 en *Soporte*. La tarjeta *Tickets por prioridad* (`Alta 1 · Media 0 · Baja 0`) ensancha su columna y desalinea la grilla. `Monto abierto (CLP)` muestra `0` sin formato monetario. Los estados `Sin datos` tienen el mismo peso visual que las cifras reales. | La lectura vertical se pierde, el monto no se reconoce como dinero y un dato ausente parece un dato medido. | Grilla uniforme de máximo 4 columnas, celdas de igual ancho y altura; prioridades en *badges* compactos que no ensanchan la tarjeta; montos CLP con `$` y separador de miles; `Sin datos` atenuado y sin peso de cifra. | `FR-UX-021`, `FR-UX-022`, `FR-UX-023`; `T063`, `T064` |
| **D3** | Entre *Soporte* y *Acciones rápidas* aparece la barra de `stage-distribution` como un rectángulo blanco redondeado vacío, sin estado explícito. | El usuario no sabe si el componente está cargando, roto o sin datos; el bloque ocupa espacio sin informar. | Si no hay oportunidades abiertas, la banda muestra un estado vacío informativo con icono SVG inline, título y explicación, sin CTA duplicada. Si hay al menos una oportunidad abierta, muestra una fila por estado, incluidas las que están en cero. | `FR-UX-024`, `FR-UX-011`; `T056`, `T057`, `T058` |
| **D4** | El título “CRM — Clientes y Oportunidades” se duplica en la barra superior (`#brand-name`) y en el `<h1>` principal (`#dashboard-heading`). El input de búsqueda blanco puro genera un contraste brusco sobre la cabecera verde oscura. | La cabecera compite con el contenido y el buscador parece un elemento pegado, no integrado. | Un solo título de vista en el contenido; la cabecera muestra marca o contexto, nunca el mismo texto. El buscador usa una superficie clara integrada, borde, placeholder con contraste AA y anillo de foco visible. | `FR-UX-001`, `FR-UX-020`; `T059` |
| **D5** | En la vista *Panel* aparecen resaltados al mismo tiempo *Panel* y *Clientes > Listado*. Los submenús *Listado* / *Nuevo* ocupan espacio vertical innecesario. *Papelera* está pegada a los módulos operativos diarios sin separación. Falta comportamiento responsive bajo `900 px`: el sidebar colapsa a un rail de 60 px sin etiquetas. | El usuario no sabe dónde está; la navegación pierde jerarquía y, en tablet, los submenús quedan inalcanzables. | Un único estado activo gobernado por `aria-current="page"`; grupos colapsados salvo el activo; filas de submenú compactas; *Papelera* separada al fondo; bajo `900 px`, panel desplegable con submenús completos, `aria-expanded`, Esc y retorno de foco. | `FR-UX-002`, `FR-UX-018`, `FR-UX-025`, `FR-UX-026`; `T062`, `T070` |
| **D6** | Las tarjetas de *Acciones rápidas* tienen el mismo estilo estático que las métricas informativas, sin affordance clara de interacción, y contienen microcopy redundante (*“Registrar un registro de oportunidad”*). | El usuario no distingue qué es informativo y qué es accionable; el texto agrega ruido. | Acciones con superficie interactiva, icono o indicador de avance, estados `hover`/`active`/foco y microcopy directo (“Registrar oportunidad”, “Crear cliente”, “Abrir clientes”, “Buscar registros”). | `FR-UX-027`; `T067` |
| **D7** | Textos secundarios con jerarquía débil y convivencia de convenciones CSS: `.primary` y `.btn-primary`, hexadecimales fuera de `:root` y valores fuera de las escalas. | La interfaz no es consistente ni auditable; el contraste puede quedar bajo AA. | Un solo vocabulario de clases, tokens de color en `:root`, escalas cerradas de tipografía y espaciado, y contraste AA medido sobre los fondos reales. | `FR-UX-012`, `FR-UX-014`, `FR-UX-016`, `FR-UX-030`, `DS-UX-01…06`; `T060`, `T064`, `T065`, `T067` |

### 1.3 Resumen del cambio

- **Sistema de diseño cerrado**: tokens en `:root`, escala tipográfica de cinco pasos, escala de espacio de 8 px, un único vocabulario de botones y campos, y superficies con una sola señal de elevación.
- **Panel legible y accionable**: KPIs en grilla uniforme de máximo 4 columnas, montos CLP, estados vacíos atenuados, prioridades en *badges*, distribución por etapa con estado vacío informativo y acciones rápidas visualmente interactivas.
- **Distribución por etapa (nueva)**: `src/components/stage-distribution.js`, banda compacta sobre `stageDistribution()`; no reemplaza el tablero comercial.
- **Cabecera integrada**: un solo título de vista, buscador con tratamiento propio sobre la cabecera oscura y foco visible.
- **Navegación con jerarquía**: un único estado activo, submenús compactos, *Papelera* separada al fondo y panel desplegable accesible bajo `900 px`.
- **Tablas densas comparables**: encabezado fijo, cifras tabulares, truncado seguro, estados de hover/selección/orden y presentación como tarjetas bajo `640 px`.
- **Accesibilidad y movimiento**: `aria-expanded`, `aria-sort`, `aria-pressed`, `aria-current`, `role="dialog"`, trampa y retorno de foco, contraste AA, transiciones de 120–160 ms y respeto a `prefers-reduced-motion`.
- **Evidencia honesta**: lo que se mida o se pruebe se registra en `README.md`; lo que no se ejecute no se declara cumplido.

### 1.4 Qué permanece intacto

- Entidades, campos, catálogos, estados, transiciones, fórmulas, validaciones y `schemaVersion` de `001`.
- Claves de `localStorage` (`erp_base_module:*`) y totales derivados recalculados en cada render; no se persisten totales.
- Módulos existentes: `ui-overlay`, `ui.js`, `data-table`, `filter-chips`, navegación por `showModule()` y hash.
- Ids y comportamiento de los controles heredados `#edit-entity`, `#delete-entity`, `#edit-document`, `#delete-document`, `#view-trash-action`.
- Datos sintéticos y fixtures existentes; no se carga demo automáticamente al iniciar.
- Backend, autenticación, permisos, sincronización, exportación, correo real y adjuntos: fuera de alcance.

### 1.5 Relación con `001-crm-module` y con la versión anterior de esta spec

| Aspecto | Decisión |
|---|---|
| `FR-001` a `FR-035` de `001` | Sin cambios; se heredan y se siguen verificando con sus pruebas |
| `FR-036` de `001` | Se reformula: la búsqueda deja de estar en la barra lateral y pasa a la cabecera, accesible desde toda vista |
| `CA-06-11` de `001` | Se reformula: Clientes y Oportunidades exponen submenú “Listado / Nuevo”; “Nuevo” abre el drawer |
| `FR-024` de `001` | Sin cambios: los indicadores conservan sus fórmulas; el Panel cambia su presentación y añade vistas derivadas alimentadas por el mismo cálculo |
| Entidades y campos | Sin cambios; `data-model.md` de esta feature solo describe vistas derivadas |
| Persistencia | Sin cambios; mismas claves y `schemaVersion`, sin migración |
| Pruebas | Las 280 pruebas de la línea base (278 de `001` y 2 del embudo) deben seguir pasando; las acopladas al DOM se migran en la misma tarea que el shell |
| `CA-UX-04-11` y `CA-UX-04-12` | Se ajustan en esta revisión: cuando **no hay oportunidades abiertas**, la distribución muestra un estado vacío informativo en lugar de seis filas en cero; las filas en cero se conservan cuando existe al menos una oportunidad abierta |
| `FR-UX-014` | Se precisa: el verde puede usarse como *chrome* de marca en cabecera y sidebar; nunca como fondo de página, sección de contenido o tarjeta |
| `T056`, `T057` y `T058` | Deben leerse con `FR-UX-024`: el estado vacío de la banda se prueba además del caso con filas y ceros |

### 1.6 Clarificaciones registradas

#### Sesión 2026-11-16 — estructura y flujo

- **Q**: ¿Dónde deben quedar los controles actuales de “editar o eliminar”, que hoy seleccionan un registro con un `<select>` y un botón de borrado, ahora que el alta y la edición pasan al drawer? → **A**: Se mueven, con sus ids y textos, a una barra compacta sobre la tabla de registros; su comportamiento de selección y borrado no cambia.
- **Q**: ¿Qué debe hacer el botón de cada fila en las tablas de clientes y oportunidades, si la edición y el borrado heredados ya están en la barra compacta sobre la tabla? → **A**: Cada fila ofrece solo “Editar”, que abre el drawer con ese registro; el borrado no se ofrece por fila y sigue únicamente en la barra compacta con `#delete-entity` / `#delete-document`.
- **Q**: Cuando una tabla no muestra resultados, ¿qué debe ofrecer su estado vacío como acción principal y debe distinguir entre “no hay registros” y “ningún registro coincide con el filtro”? → **A**: Dos variantes: con filtros o criterio activo, CTA “Limpiar filtros” que no borra el texto; sin registros en absoluto, CTA “Nuevo cliente” o “Nueva oportunidad”.
- **Q**: ¿Cómo debe mostrarse la confirmación para descartar cambios sin guardar? → **A**: Modal propio sobre `ui-overlay` con `data-variant="modal"`, título, “Descartar” con variante `danger` y “Seguir editando” como acción segura; no se usa `window.confirm()`.
- **Q**: ¿Dónde deben vivir la barra de filtros y los chips: solo en la vista de búsqueda o también en los listados “Listado” de Clientes y Oportunidades? → **A**: Solo en la vista de búsqueda; “Listado” ofrece tabla y orden, sin filtros.
- **Q**: Cuando el ejecutivo borra por completo el criterio de la búsqueda global estando en la vista de resultados, ¿qué debe ocurrir? → **A**: Se queda en la vista de búsqueda y muestra la pista “Escribe para buscar”, sin listar resultados y sin borrar los filtros activos.

#### Sesión 2026-11-16 — revisión gráfica

- **Q**: ¿Cómo se evita que la interfaz siga teniendo tamaños tipográficos sueltos que impiden percibir jerarquía? → **A**: Se declara una escala cerrada de cinco pasos (12/14/16/20/28 px) con pesos 400/500/600; ningún tamaño queda fuera de la escala, salvo el `clamp()` del `h1` del panel.
- **Q**: ¿Qué sustituye a la “ilustración” del estado vacío? → **A**: Una composición de icono: contenedor circular tenue de 72 px con un icono SVG en línea de 48 px, `aria-hidden="true"`, más título, explicación y CTA. El significado lo llevan el título y el texto, no el dibujo.
- **Q**: ¿Qué tratamiento visual recibe la búsqueda global, que vive sobre una cabecera oscura? → **A**: Ancho máximo de 480 px, alto de 40 px, superficie clara integrada sobre la cabecera oscura, icono de lupa decorativo, placeholder con contraste ≥ 4.5:1 y anillo de foco visible de ≥ 3:1.
- **Q**: ¿Cómo se vuelve comparable una tabla de 500 a 1000 filas? → **A**: Encabezado fijo al hacer scroll, filas de 44–48 px, montos y fechas alineados a la derecha con cifras tabulares y truncado visual del texto largo sin perder el texto completo del DOM.
- **Q**: ¿La distribución por etapa y el tablero comercial del equipo son la misma vista? → **A**: No. Se separan en dos presentaciones de una misma fuente: `#stage-distribution` es una banda compacta y no interactiva (una fila por estado con etiqueta, conteo, monto y barra), y `#commercial-board` es el tablero comercial accionable con tarjetas. Ambas consumen `stageDistribution()`, por lo que no pueden divergir.
- **Q**: ¿Con qué se escala la barra de cada etapa: conteo o monto? → **A**: Con el conteo de oportunidades; el monto se muestra como texto a la derecha. Una sola oportunidad grande no debe dominar la lectura de la cartera.
- **Q**: ¿Qué ocurre cuando existen clientes pero ninguna oportunidad? → **A**: La banda de indicadores se muestra con ceros; la distribución pasa a estado vacío informativo y el tablero comercial se oculta. Seis columnas o seis filas vacías no aportan información.

#### Sesión 2026-11-16 — sistema visual y responsive

- **Q**: ¿Cómo se evita que toda la interfaz se vea teñida de verde? → **A**: La base es neutra (fondo `#F7F8FA`, superficie `#FFFFFF`, borde `#E4E7EC`, texto `#0F172A`) y el acento verde se reserva para acciones, estado activo y datos destacados; el verde deja de usarse como fondo de página o de sección de contenido. La cabecera y el sidebar pueden conservar un `--chrome-bg` verde oscuro como chrome de marca, con contraste AA.
- **Q**: ¿Cuántas señales visuales puede usar un mismo bloque para indicar que es una tarjeta? → **A**: Una sola. La página es plana, las secciones usan borde de 1 px y solo lo elevado (drawer, modal, popover) usa sombra. Se elimina la combinación de borde + sombra + radio + franja de color en el mismo bloque.
- **Q**: ¿Qué escala rige paddings, gaps y márgenes? → **A**: Una escala de 8 px (4/8/12/16/24/32/48/64); ningún valor arbitrario fuera de ella.
- **Q**: ¿Cómo se unifican botones y campos si hoy conviven `.primary` y `.btn-primary`? → **A**: Un solo vocabulario de clases (`.btn` + variantes), dos tamaños (32 y 40 px), cuatro variantes y estados `hover`, `active`, `disabled`, `loading` y foco visible.
- **Q**: ¿Qué política de movimiento se adopta? → **A**: Transiciones de 120–160 ms con tokens, y cero animación cuando el sistema declara `prefers-reduced-motion: reduce`.
- **Q**: ¿Qué ocurre con la navegación en tablet y móvil, donde el sidebar colapsa a un rail de 60 px que no puede mostrar “Listado / Nuevo”? → **A**: Bajo 900 px el sidebar deja de ser un rail de iconos y se abre como panel desplegable con los submenús completos, `aria-expanded`, cierre con Esc y foco devuelto al botón que lo abrió. Bajo 640 px la tabla se presenta como tarjetas por registro.
- **Q (alcance histórico de 002)**: ¿Se incluye tema oscuro? → **A**: En esta iteración se planteó opcional y por tokens. El selector explícito implementado después, el default oscuro y la persistencia en `crm:theme` se especifican en `005-crm-ui-polish`; esa feature es el contrato vigente.

#### Sesión 2026-11-28 — UI Refresh del Panel y navegación

- **Q**: ¿Cuántas columnas puede tener la grilla de KPIs y cómo se reparten las 8 tarjetas del panel y las 6 de *Soporte*? → **A**: Máximo 4 columnas, celdas de igual ancho y altura. Las 8 del panel se reparten en 2 filas de 4; las 6 de *Soporte* usan la misma grilla (4 + 2) sin que ninguna tarjeta ensanche su columna. Ningún KPI usa `max-width` individual ni `flex-grow` dispar.
- **Q**: ¿Cómo se presenta *Tickets por prioridad* para que no desalinee la grilla? → **A**: Con tres *badges* compactos —Alta, Media y Baja— cada uno con etiqueta textual y conteo. Los badges pueden envolver dentro de la celda; nunca se concatenan en una sola cadena ancha. El color no es la única señal: la etiqueta y el número siempre están presentes.
- **Q**: ¿Cómo se muestra un monto en CLP y cómo se distingue un dato ausente? → **A**: Los montos usan `$` y separador de miles, sin decimales (`$0`, `$1.234.567`) y cifras tabulares. `Sin datos` se muestra con el token de texto atenuado, peso medio y sin cifras tabulares; nunca con el peso de una cifra real.
- **Q**: ¿Qué muestra `stage-distribution` cuando no hay oportunidades abiertas? → **A**: Un estado vacío informativo con icono SVG inline, título “Sin oportunidades abiertas” y una explicación breve; sin CTA duplicada, porque las *Acciones rápidas* ya ofrecen “Registrar oportunidad”. El contenedor no queda como rectángulo vacío.
- **Q**: ¿Cuándo se muestran las filas en cero de la distribución? → **A**: Cuando existe al menos una oportunidad abierta; se muestran todos los estados del ciclo de vida, incluidos los que están en cero. Si no hay ninguna oportunidad abierta (solo cerradas o ninguna), se muestra el estado vacío.
- **Q**: ¿Cómo se elimina la duplicación del título? → **A**: El `<h1>` de la vista es el único lugar donde aparece el nombre completo del módulo. La cabecera muestra la marca del producto o el contexto de navegación, nunca el mismo texto; `document.title` puede conservar el nombre del módulo.
- **Q**: ¿Cómo se integra el buscador sobre la cabecera oscura sin un blanco puro? → **A**: Con una superficie clara integrada mediante token (`--field-on-dark`), borde de 1 px, altura de 40 px, icono decorativo, placeholder con contraste ≥ 4.5:1 y anillo de foco ≥ 3:1. No se usa `#FFFFFF` directo ni un input sin borde.
- **Q**: ¿Cómo se evita que *Panel* y *Clientes > Listado* aparezcan activos a la vez? → **A**: Solo el elemento de la vista actual expone `aria-current="page"` y recibe el estilo activo. El grupo padre puede estar expandido (`aria-expanded="true"`) pero no se pinta como activo. Se elimina cualquier clase `.active` redundante en el grupo.
- **Q**: ¿Cómo se reduce el espacio vertical de los submenús y dónde va *Papelera*? → **A**: Los grupos se muestran colapsados salvo el que contiene la vista activa; las filas de submenú miden 32 px de alto y no agregan márgenes extra. *Papelera* se separa en el pie del sidebar con un divisor y `margin-top: auto`, visualmente secundaria.
- **Q**: ¿Cómo se distingue una acción rápida de un KPI? → **A**: La acción rápida es un botón con superficie interactiva, icono o indicador de avance, estados `hover`/`active`/foco y microcopy directo. No usa sombra ni franja; no comparte el tratamiento estático de una métrica.
- **Q**: ¿Cómo se marca la fila del registro elegido en la barra compacta? → **A**: La fila correspondiente al registro seleccionado expone un estado de selección perceptible (fondo tenue + indicador no cromático), sin introducir selección por clic de fila ni cambiar el comportamiento del `<select>`.
- **Q**: ¿El tema oscuro es obligatorio? → **A**: No. Solo se entrega si cumple contraste AA en toda la interfaz; si no, se retira y se declara pendiente en `README.md`. Nunca se entrega a medias.

---

## 2. Alcance y Exclusiones

### 2.1 Incluye

- **Cabecera y búsqueda**: búsqueda global accesible desde cualquier vista, título de vista único, tratamiento integrado del campo sobre la cabecera oscura y acción principal con contraste AA.
- **Barra lateral**: grupos expandibles con “Listado” y “Nuevo”, estado activo único, submenús compactos, *Papelera* separada al fondo y navegación desplegable bajo `900 px`.
- **Panel**: estado vacío con icono y CTA, banda de indicadores, distribución por etapa en banda propia, tablero comercial accionable y acciones rápidas diferenciadas.
- **KPIs**: grilla uniforme de máximo 4 columnas, cifras tabulares, formato monetario CLP, atenuación de estados vacíos y *badges* de prioridad.
- **Tablas densas**: encabezado fijo, cifras alineadas, truncado visual, estados de hover/selección/ordenamiento y presentación como tarjetas bajo `640 px`.
- **Overlays**: alta y edición en drawer, modales de confirmación y alta mínima de cliente, montados sobre `ui-overlay`, con `role="dialog"`, trampa y retorno de foco.
- **Sistema visual**: tokens, escala tipográfica cerrada, escala de espacio de 8 px, jerarquía de superficies, un único vocabulario de botones y campos, y movimiento con `prefers-reduced-motion`.
- **Detalles nativos**: `accent-color`, `::selection`, `caret-color`, scrollbar fina y `:focus-visible`.
- **Accesibilidad**: `aria-expanded`, `aria-sort`, `aria-pressed`, `aria-current="page"`, `role="dialog"`, contraste WCAG AA y navegación por teclado.
- **Responsive**: cortes en `900 px` (navegación) y `640 px` (tabla y drawer).
- **Tema oscuro (alcance original de 002, supersedido)**: la implementación por `prefers-color-scheme` sin preferencia persistida fue reemplazada por `005-crm-ui-polish`, que define el selector claro/oscuro y la clave independiente `crm:theme`.
- **Datos y pruebas**: fixtures y datos sintéticos existentes, Vitest + jsdom, `npm run lint`, `npm run format:check` y `npm run build`.
- **Documentación**: registro transparente en `README.md` de lo generado con IA, lo revisado, lo medido y lo pendiente.

### 2.2 No incluye

Esta sección es obligatoria y no admite zonas grises. Nada de lo siguiente se implementa en esta iteración.

- **Dependencias nuevas**: Bootstrap, Tailwind, Material, shadcn, Alpine, React, Vue, Svelte, Chart.js, DataTables, AG Grid, virtualización, GSAP, Framer Motion, Lottie, librerías de toasts, Font Awesome, Lucide npm, Google Fonts, CDN, imágenes remotas, routers, stores, Playwright, Cypress o Storybook. Tampoco `npm install` de cualquier otro paquete.
- **Infraestructura nueva**: servidor adicional, CDN, binarios externos, fuentes de iconos o claves nuevas de datos. La aplicación sigue ejecutándose con el stack y los módulos existentes.
- **Mecanismos de UI prohibidos**: `window.confirm()`; `<dialog>` nativo; Popover API. Toda confirmación y todo overlay se mantiene sobre `ui-overlay`.
- **Modelo de datos**: nuevas entidades, campos, catálogos, estados, fórmulas, cambios en `schemaVersion`, nuevas claves de `localStorage` o persistencia de totales derivados.
- **Backend y operación**: backend, autenticación, permisos, sincronización, exportación, correo real o adjuntos.
- **Secciones nuevas sin requisito**: *Reportes*, bitácora estructurada, campañas, facturación, cotizaciones con partidas, widgets nuevos fuera del alcance del Panel, *command palette* o *drag & drop*.
- **Datos de demo**: carga automática de datos demo al iniciar, porque alteraría las pruebas y el estado de `localStorage`.
- **Ramas**: ramas secundarias; todo el trabajo se realiza en `main`.
- **Evidencia no ejecutada**: declarar pruebas manuales, métricas de usabilidad o sesiones con participantes sin haberlas ejecutado y medido realmente.
- **Persistencia de preferencias nuevas**: claves de tema, densidad, sidebar o búsqueda en `localStorage`.
- **Nuevas reglas de negocio**: validaciones, transiciones o cálculos que no existan en `001`.
- **Automatización visual**: capturas automatizadas, pruebas end-to-end con navegador real o comparación de píxeles.

### 2.3 Condiciones de borde (opcionales, sin entrega a medias)

- **Tema oscuro**: es la única entrega opcional. Se incluye solo si cumple contraste AA en todos los pares reales; si no, se retira por completo y se declara pendiente en `README.md`. No se acepta un tema parcial.
- **Tema oscuro y `localStorage`**: no puede agregar claves, no puede cambiar `schemaVersion` y no puede duplicar reglas por selector; solo sobrescribe tokens.
- **Movimiento**: si `prefers-reduced-motion: reduce` está activo, no hay transiciones ni animaciones; el comportamiento, el foco y la jerarquía no cambian.
- **Navegador**: la solución debe funcionar en el entorno de Vite + jsdom de las pruebas. Por eso no se usan `<dialog>` ni Popover API aunque el navegador los soporte.
- **Compatibilidad de tabla**: entre `640 px` y `900 px` la tabla puede desplazarse horizontalmente dentro de `.table-wrap`; bajo `640 px` no se fuerza desplazamiento horizontal.

### 2.4 Suposiciones y límites

- Una sola empresa, un navegador y CLP, igual que `001`.
- La validación visual es manual; no se adoptan capturas automatizadas.
- El rediseño no promete conformidad legal ni seguridad productiva.
- Las métricas del Panel siguen siendo descriptivas; la distribución por etapa no es una predicción ni una tasa de conversión histórica.
- Los cortes responsive son `900 px` para la navegación y `640 px` para la tabla y el drawer; no se promete soporte de impresión ni de orientaciones exóticas.
- El tema oscuro es opcional: su ausencia no bloquea la entrega, pero tampoco puede declararse cumplido sin medición de contraste.
- Las cifras de la línea base (280 pruebas) son las declaradas por `001`; el número final se actualiza con la salida real de la suite, no con una estimación.

### 2.5 Entidades y datos (sin cambios)

No se crean entidades ni campos. Las únicas “vistas” nuevas son derivadas y no persistentes:

- **Distribución por etapa**: conteo y monto por estado del ciclo de vida, calculados desde las oportunidades existentes.
- **Banda de indicadores**: los seis indicadores de `FR-024` de `001` más las dos métricas de actividades (ocho tarjetas), sin fórmulas nuevas.
- **Estado de selección de fila**: derivado del registro elegido en la barra compacta; no se guarda.

---

## 3. Escenarios de Usuario y Flujos Afectados

### 3.1 Actores

Los mismos de `001`: **ejecutivo comercial**, **jefe comercial** y **técnico de soporte**. Siguen siendo actores de diseño, no permisos reales; la demo no implementa autenticación.

### 3.2 Historias de usuario

| Historia | Tema | Prioridad | Requisitos | Criterios |
|---|---|---|---|---|
| **US-UX-01** | Navegar y buscar desde cualquier vista | P1 | `FR-UX-001`, `FR-UX-002`, `FR-UX-020`, `FR-UX-025`, `FR-UX-026` | `CA-UX-01-01…08`, `CA-UX-06-07…10` |
| **US-UX-02** | Registrar y editar sin abandonar la lista | P1 | `FR-UX-003…006`, `FR-UX-013` | `CA-UX-02-01…12`, `CA-UX-06-16` |
| **US-UX-03** | Encontrar y comparar registros | P1 | `FR-UX-007…009`, `FR-UX-029` | `CA-UX-03-01…12`, `CA-UX-06-13…15` |
| **US-UX-04** | Consultar un panel accionable y legible | P2 | `FR-UX-010…012`, `FR-UX-021…024`, `FR-UX-027` | `CA-UX-04-01…12`, `CA-UX-06-01…06`, `CA-UX-06-11` |
| **US-UX-05** | Sistema visual, accesibilidad y responsive | P1/P2 | `FR-UX-014…019`, `FR-UX-028`, `FR-UX-030`, `NFR-UX-001…016` | `CA-UX-05-01…09`, `CA-UX-06-12`, `CA-UX-06-17…19`, `SC-UX-001…016` |

#### US-UX-01 — Navegar y buscar desde cualquier vista (P1)

Como **ejecutivo comercial**, quiero **buscar desde cualquier pantalla y moverme por listados y altas**, para **no perder el contexto ni recorrer menús antes de encontrar lo que necesito**.

**Por qué esta prioridad**: la búsqueda es transversal y hoy compite con las secciones. Sin este cambio, el resto del rediseño no mejora la encontrabilidad.

**Prueba independiente**: desde el Panel, escribir un código de cliente en la cabecera y comprobar que se llega a la vista de búsqueda con resultados. Expandir Clientes y Oportunidades, verificar “Listado / Nuevo”, abrir “Nuevo” y confirmar que aparece el drawer vacío. Verificar que no existe una entrada “Buscar” en la barra lateral y que solo un elemento de navegación está activo.

#### US-UX-02 — Registrar y editar sin abandonar la lista (P1)

Como **ejecutivo comercial**, quiero **crear y editar clientes, oportunidades y tickets en un panel lateral**, para **mantener la lista a la vista y no reiniciar el trabajo cuando falta un dato**.

**Por qué esta prioridad**: los formularios actuales ocupan una tarjeta de 720 px con media pantalla vacía al lado y, en oportunidades, bloquean el alta cuando no hay clientes.

**Prueba independiente**: desde el listado de clientes, abrir “Nuevo”, guardar un cliente válido y ver la fila nueva sin recargar. Repetir con una oportunidad sin clientes previos, usando “Crear cliente ahora”, y comprobar que el formulario de oportunidad conserva lo escrito y queda el cliente seleccionado. Verificar teclado, cierre con Esc y retorno de foco.

#### US-UX-03 — Encontrar y comparar registros (P1)

Como **jefe comercial**, quiero **ver los registros en tablas ordenables con filtros visibles**, para **comparar carteras y detectar pendientes sin leer listas desordenadas**.

**Por qué esta prioridad**: con 500 clientes y 1000 oportunidades, una lista de elementos sueltos no permite comparar ni priorizar.

**Prueba independiente**: buscar clientes, ordenar por responsable en ambos sentidos, activar dos chips de filtro y comprobar contador, resultados y sincronización con los selectores. Repetir con datos de volumen y medir el ordenamiento.

#### US-UX-04 — Consultar un panel accionable y legible (P2)

Como **jefe comercial**, quiero **un panel que me diga qué hacer cuando está vacío y que muestre la cartera de forma compacta y comparable cuando hay datos**, para **empezar rápido y priorizar el trabajo diario**.

**Por qué esta prioridad**: mejora la consulta una vez disponible el flujo central. Se implementa al final, sin bloquear las historias P1.

**Prueba independiente**: abrir el Panel con `localStorage` vacío y verificar el icono, el título y la CTA; crear datos, volver y comprobar la banda de indicadores, la distribución con sus filas y el tablero accionable; comprobar que ambas vistas muestran los mismos conteos y montos; marcar una oportunidad como ganada y otra como perdida y verificar el recálculo. Revisar que la grilla de KPIs no se desalinee y que los montos se lean en CLP.

#### US-UX-05 — Sistema visual, accesibilidad y responsive (P1/P2, transversal)

Como **cualquier integrante del equipo**, quiero **una interfaz consistente, legible y navegable en escritorio, tablet y móvil**, para **trabajar sin ambigüedad visual ni barreras de acceso**.

**Por qué esta prioridad**: es la condición que hace sostenible el resto del rediseño y la que permite auditar el resultado.

**Prueba independiente**: recorrer las cuatro vistas con teclado, medir contraste en los fondos reales, auditar hexadecimales y escalas con búsqueda de texto, y comprobar los cortes de `900 px` y `640 px`.

### 3.3 Flujos afectados

#### 3.3.1 Flujo del Panel

1. El ejecutivo abre el Panel desde `#nav-dashboard` o por hash.
2. Si no hay clientes ni oportunidades, ve el estado vacío con icono, título, explicación y CTA “Registra tu primer cliente”; no ve KPIs, distribución ni tablero.
3. Si hay datos, ve la banda de indicadores en grilla uniforme de máximo 4 columnas.
4. Revisa *Soporte*: los seis indicadores usan la misma grilla; *Tickets por prioridad* muestra tres *badges* compactos.
5. Revisa la banda de distribución:
   - con al menos una oportunidad abierta, ve una fila por estado, incluidos los ceros;
   - sin oportunidades abiertas, ve un estado vacío informativo con icono SVG inline y explicación.
6. Si hay oportunidades, ve el tablero comercial accionable; si no, el tablero queda oculto.
7. Usa *Acciones rápidas*: cada tarjeta se comporta como botón, muestra affordance y abre el drawer o la vista correspondiente sin modificar datos.
8. Al volver al Panel tras cambiar una etapa, los indicadores, la distribución y el tablero se recalculan.

#### 3.3.2 Flujo de sidebar y navegación responsive

1. En escritorio, el sidebar muestra Panel, Clientes, Oportunidades, Tickets, Actividades y, separada al fondo, Papelera.
2. Solo la vista actual expone `aria-current="page"` y estilo activo; el grupo padre puede estar expandido pero no activo.
3. Al abrir un grupo, `aria-expanded` cambia y el submenú muestra “Listado” y “Nuevo” en filas compactas.
4. Al elegir “Nuevo”, se abre el drawer correspondiente con el formulario vacío y el foco en el primer campo.
5. Bajo `900 px`, el sidebar no es un rail de iconos: se abre como panel desplegable sobre `ui-overlay`, con submenús completos y etiquetas.
6. El botón que abre el panel expone `aria-expanded`; Esc y el clic fuera lo cierran; el foco vuelve al botón que lo abrió.
7. *Papelera* conserva su separación y su etiqueta en ambos modos.

#### 3.3.3 Flujo de tablas densas y listados

1. El ejecutivo entra a “Listado” de Clientes u Oportunidades.
2. La tabla muestra `<caption>` accesible, encabezados con `scope="col"` y una columna de acciones con “Editar”.
3. Al desplazarse, el encabezado permanece visible; montos y fechas se alinean a la derecha con cifras tabulares.
4. Al ordenar, `aria-sort` refleja la columna y el sentido; los valores vacíos van al final.
5. La fila del registro elegido en la barra compacta muestra un estado de selección; el hover no depende solo del color.
6. Un texto más ancho que su columna se trunca visualmente sin perder el texto completo del DOM.
7. Si no hay filas, no se renderiza `<tbody>`: se muestra el estado vacío correspondiente (“Limpiar filtros” o “Nuevo cliente / Nueva oportunidad”).
8. Bajo `640 px`, cada fila se presenta como tarjeta con etiquetas de columna y sin desplazamiento horizontal forzado.

#### 3.3.4 Flujo de modales y drawers

1. El ejecutivo activa “Nuevo” o “Editar”.
2. Se abre un drawer sobre `ui-overlay` con `role="dialog"`, `aria-modal="true"`, título asociado y foco en el primer campo.
3. Tab y Shift+Tab ciclan dentro del drawer; el contenido de fondo no recibe foco.
4. Al guardar un formulario válido, el drawer se cierra, se confirma la acción y la lista se actualiza sin recargar.
5. Ante un formulario inválido, los errores se muestran dentro del drawer, asociados a los campos, y el foco va al primero con error.
6. Al cerrar con cambios sin guardar, se abre un modal de confirmación con “Descartar” (`danger`) y “Seguir editando”; no se usa `window.confirm()`.
7. Al cerrar, el foco vuelve al control que abrió el drawer.
8. Bajo `640 px`, el drawer ocupa todo el viewport.

#### 3.3.5 Flujo de búsqueda y cabecera

1. El ejecutivo enfoca `#global-search-input` desde cualquier vista.
2. Escribe un criterio: la aplicación muestra la vista de búsqueda con resultados, sin exigir un clic adicional en el menú.
3. El campo conserva el criterio al navegar y volver.
4. Si borra todo el criterio estando en la vista de búsqueda, permanece en ella con la pista “Escribe para buscar”, sin listar resultados y sin borrar los filtros activos.
5. El campo mantiene placeholder y texto con contraste AA sobre la cabecera, y un anillo de foco visible.
6. El `<h1>` de la vista es el único texto que repite el nombre completo del módulo; la cabecera no lo duplica.

### 3.4 Casos límite

- **Drawer con cambios y navegación por hash**: se pide confirmación una sola vez con el modal; “Seguir editando” restaura la vista anterior y “Descartar” no persiste cambios.
- **Dos overlays**: el alta al vuelo se abre sobre el drawer de oportunidad y el modal de confirmación se apila sobre el drawer o el modal que lo origina; solo el superior recibe foco y al cerrarse devuelve el foco al control que lo abrió.
- **Sin clientes**: el selector queda vacío, el mensaje deja de ser un bloqueo y ofrece la CTA de alta al vuelo.
- **Cliente eliminado en otra pestaña**: al guardar la oportunidad se mantiene el rechazo de referencia huérfana de `FR-019`.
- **Tabla vacía**: no se renderiza `<tbody>`; se distingue el vacío por filtro (CTA “Limpiar filtros”, que conserva el texto) del vacío por ausencia de registros (CTA “Nuevo cliente” o “Nueva oportunidad”), y nunca se muestra una tabla con encabezados sin filas.
- **Valores ausentes al ordenar**: van al final en ambos sentidos y se muestran como “sin información”.
- **Filtros y criterio**: limpiar filtros no borra el texto; limpiar el texto no borra los filtros.
- **Búsqueda sin criterio**: con el campo vacío, la vista de búsqueda permanece, muestra la pista “Escribe para buscar”, no lista resultados y no navega a otra vista.
- **Panel sin oportunidades cerradas**: “Sin datos” en la tasa de cierre; la distribución mantiene su estado vacío o sus filas según existan oportunidades abiertas.
- **Panel vacío**: se aplica `FR-UX-010`; no se muestran seis columnas de “Sin oportunidades”.
- **Panel con clientes y sin oportunidades abiertas**: la banda de indicadores aparece con ceros; la distribución muestra el estado vacío informativo y el tablero se oculta. No se renderizan seis filas ni seis columnas vacías.
- **Panel con oportunidades abiertas y estados en cero**: la distribución muestra todas las filas; las barras de los estados sin oportunidades miden cero y no se divide por cero.
- **Distribución y tablero en el mismo render**: leen la misma llamada a `stageDistribution()`; si una cifra cambia, cambian las dos a la vez.
- **Tabla larga**: al desplazarse, el encabezado permanece fijo y las cifras siguen alineadas; el truncado es solo visual y no altera el texto del DOM.
- **Tablet y móvil**: a `768 px` la navegación es un panel desplegable con submenús completos; a `390 px` cada fila de tabla se convierte en tarjeta con etiqueta de columna. No queda ningún punto donde “Listado / Nuevo” sea inalcanzable.
- **Preferencia de movimiento reducido**: con `prefers-reduced-motion: reduce`, los overlays y los hover aparecen sin transición; el comportamiento y el foco no cambian.
- **Tema oscuro no entregado**: se declara pendiente en `README.md`; no se simula ni se documenta como cumplido.
- **Tema de interfaz vigente**: el selector de `005-crm-ui-polish` permite elegir claro u oscuro, inicia en oscuro, persiste en `crm:theme` y aplica las paletas en toda la interfaz.
- **Pantalla estrecha**: el drawer ocupa todo el viewport. Bajo `640 px` cada fila de tabla se presenta como tarjeta con etiquetas de columna y **sin desplazamiento horizontal forzado** (`CA-UX-05-08`, `FR-UX-018`); entre `640 px` y `900 px` la tabla puede desplazarse horizontalmente dentro de `.table-wrap` sin romper el layout.
- **Sidebar con la vista activa en un grupo**: solo el subitem activo expone `aria-current="page"`; el grupo padre queda expandido pero sin estilo activo. Si la vista activa es Panel, no hay ningún subitem activo.
- **KPI con valor ausente**: “Sin datos” se lee como estado, no como cifra; no se aplica `font-variant-numeric: tabular-nums` ni peso de número.
- **Monto abierto en cero**: se muestra `$0`, no `0`; el formato se aplica también a los montos de la distribución y del tablero.
- **Prioridades todas en cero**: los tres *badges* se muestran con `0` y etiqueta; la tarjeta no se ensancha ni deja de ser legible.

---

## 4. Requisitos Funcionales de UI/UX

### 4.1 Reglas auditables del sistema de diseño

Estas reglas son criterios de cumplimiento obligatorios y se verifican por búsqueda de texto, revisión de CSS o inspección visual, según se indica.

| ID | Regla | Verificación | Requisitos relacionados |
|---|---|---|---|
| **DS-UX-01** | **Un único vocabulario de clases.** No conviven `.primary` y `.btn-primary` para el mismo componente. Botones: `.btn` + `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`. Campos: una sola familia de clases. | `grep` de `.primary` en `index.html` y `src/`; revisión de `styles.css`. | `FR-UX-016` |
| **DS-UX-02** | **Escala tipográfica cerrada.** Solo `12 px`, `14 px`, `16 px`, `20 px` y `28 px`. Pesos `400`, `500` y `600`. Única excepción: `clamp()` del `h1` del Panel. | `grep` de `font-size` en `src/styles.css`; inspección de las cuatro vistas. | `FR-UX-012`, `NFR-UX-006` |
| **DS-UX-03** | **Escala de espaciado cerrada (base 8 px).** Solo `4`, `8`, `12`, `16`, `24`, `32`, `48` y `64 px` para `padding`, `gap` y `margin`. | `grep` de `padding`, `gap`, `margin`; revisión de tokens `--space-*`. | `FR-UX-015` |
| **DS-UX-04** | **Cero hexadecimales fuera de las declaraciones de tokens.** Todo color se consume con `var(--...)`. Las paletas actuales viven en `:root` y `[data-theme="light"]` / `[data-theme="dark"]`. | `grep` de `#[0-9a-fA-F]{3,8}` en `src/styles.css`, excluyendo bloques de tokens; las paletas y el selector se verifican en 005. | `FR-UX-014`, `FR-UX-030`, `NFR-UX-009` |
| **DS-UX-05** | **Jerarquía de superficies limpia.** Prohibido combinar borde + sombra + radio + franja lateral en un mismo bloque. Tarjetas: fondo blanco + borde sutil + radio moderado; sombras solo en overlays y drawers. | Inspección de `.stat-card`, `.card`, `.action-card`, `.commercial-column`, `.drawer`, `.modal`; `grep` de `box-shadow` y `border-left`. | `FR-UX-015`, `FR-UX-021` |
| **DS-UX-06** | **Uso del color.** Prohibido el verde como fondo de página o de sección de contenido. Ningún estado (prioridad, SLA, vencimiento) depende solo del color: siempre lleva etiqueta textual o icono y cumple AA. | Inspección de `body`, `.view`, `.card` y estados; medición de contraste; revisión de badges y filas. | `FR-UX-014`, `FR-UX-023`, `NFR-UX-008` |

### 4.2 Requisitos por componente

#### 4.2.1 Shell, cabecera y búsqueda

- **FR-UX-001**: El sistema DEBE ofrecer un único control de búsqueda global en la cabecera superior, `#global-search-input`, disponible en todas las vistas, que al recibir un criterio muestre la vista de búsqueda con resultados, y NO DEBE mostrar una entrada de búsqueda en la barra lateral. Al borrar por completo el criterio, la vista de búsqueda permanece y muestra la pista “Escribe para buscar”, sin listar resultados ni borrar los filtros activos. El control DEBE tener 40 px de alto, ancho máximo de 480 px, superficie clara integrada mediante el token `--field-on-dark` definido en `:root`, borde de 1 px, icono de lupa decorativo, placeholder y texto con contraste ≥ 4.5:1 y anillo de foco ≥ 3:1 sobre la cabecera oscura. NO DEBE usar `#FFFFFF` directo ni un input sin borde. *(T059; `CA-UX-01-01`, `CA-UX-01-02`, `CA-UX-06-08`)*
- **FR-UX-020**: El sistema DEBE mostrar el nombre completo del módulo en un solo lugar visible: el `<h1>` de la vista. La cabecera (`#brand-name`) DEBE mostrar la marca del producto o el contexto de navegación, nunca el mismo texto que el `<h1>`. `document.title` PUEDE conservar el nombre del módulo. Si la vista activa es el Panel, `#dashboard-heading` es el único texto que repite el nombre del módulo en la interfaz. *(T049, T059; `CA-UX-06-07`)*

#### 4.2.2 Sidebar y navegación

- **FR-UX-002**: El sistema DEBE presentar Clientes y Oportunidades como grupos expandibles con las entradas “Listado” y “Nuevo”, generadas desde `ModuleConfig`, con `aria-expanded` y `aria-current`, sin inventar secciones sin requisito. El grupo padre NO DEBE recibir el estilo activo; solo el subitem de la vista actual. *(T062, T070; `CA-UX-01-03…06`, `CA-UX-06-09`)*
- **FR-UX-018**: Bajo `900 px` el sidebar NO DEBE colapsar a un rail de iconos sin etiquetas: DEBE abrirse como panel desplegable sobre `ui-overlay`, con los submenús “Listado” y “Nuevo” completos, `aria-expanded` en el botón que lo abre, cierre con Esc y con clic fuera, desplazamiento bloqueado del fondo y devolución de foco. Bajo `640 px` la tabla DEBE presentarse como tarjetas por registro, con etiqueta de columna y sin desplazamiento horizontal forzado. *(T070, T071; `CA-UX-05-07`, `CA-UX-05-08`)*
- **FR-UX-025**: El sidebar DEBE tener exactamente un estado activo gobernado por `aria-current="page"`. En la vista Panel, solo `#nav-dashboard` está activo; en Clientes > Listado, solo el subitem correspondiente. NO DEBE quedar ninguna clase `.active` o atributo `aria-current` en el grupo padre ni en otro elemento de navegación. *(T062; `CA-UX-06-09`)*
- **FR-UX-026**: Los grupos de navegación DEBEN mostrarse colapsados salvo el que contiene la vista activa. Las filas de submenú DEBEN medir 32 px de alto, sin márgenes verticales adicionales. *Papelera* DEBE separarse en el pie del sidebar con un divisor visible, alineación al fondo (`margin-top: auto`) y tratamiento visual secundario, sin quedar pegada a Tickets o Actividades. *(T062, T070; `CA-UX-06-10`)*

#### 4.2.3 Panel, KPIs y distribución

- **FR-UX-010**: Dado un almacenamiento sin clientes ni oportunidades, el Panel DEBE mostrar un estado vacío con icono en contenedor tenue, título, explicación y CTA primaria “Registra tu primer cliente”, y ocultar la banda de indicadores, la banda de distribución y el tablero comercial. *(T039, T044, T045, T047; `CA-UX-04-01`, `CA-UX-04-02`)*
- **FR-UX-011**: Dados datos existentes, el Panel DEBE mostrar en una banda compacta los seis indicadores de `FR-024` más las dos métricas de actividades ya existentes, ocho tarjetas en total, una **banda de distribución por etapa** en `#stage-distribution` y, como presentación separada, el **tablero comercial** `#commercial-board` con las tarjetas accionables por oportunidad. Ambas presentaciones DEBEN derivarse de `stageDistribution()` y recalcularse en cada render, sin persistirse y sin calcular tasas de conversión nuevas. La tasa de cierre es el indicador heredado de `FR-024` y se muestra como “Sin datos” cuando no hay oportunidades cerradas. Si no hay oportunidades abiertas, la distribución muestra el estado de `FR-UX-024` y el tablero queda oculto; si hay al menos una, muestra todos los estados del ciclo de vida, incluidos los ceros, sin dividir por cero. *(T042, T056…T058; `CA-UX-04-03…07`, `CA-UX-04-10…12`)*
- **FR-UX-012**: El sistema DEBE aplicar un sistema visual consistente: tokens de radio, sombra y color; una escala tipográfica cerrada de cinco pasos (12/14/16/20/28 px) con pesos 400/500/600; tarjetas de contenido con cabecera e icono cuando corresponda —los KPI usan valor y etiqueta—; etiquetas de formulario en peso medio; asterisco de obligatorio en tono de acento; texto secundario con token `--text-muted`; estados de fila y de columna activa perceptibles sin depender solo del color; una sola CTA sólida por bloque —entendiendo “bloque” como cada tarjeta o sección con cabecera propia— y acciones secundarias con borde fino. *(T060, T065…T067; `CA-UX-05-01…05`)*
- **FR-UX-021**: La grilla de KPIs DEBE usar máximo 4 columnas, con celdas de igual ancho y altura, tanto en la banda principal (8 tarjetas) como en *Soporte* (6 tarjetas). En el corte de escritorio, las 8 tarjetas principales DEBEN distribuirse en 2 filas de 4 y las 6 de *Soporte* DEBEN usar la misma grilla (4 + 2) sin que ninguna tarjeta ensanche su columna; la grilla usa 4 columnas desde `900 px`, 2 columnas entre `640 px` y `899 px`, y 1 columna bajo `640 px`. Ningún KPI DEBE usar `max-width` individual, `flex-grow` dispar o contenido que fuerce el ancho de su celda. La grilla DEBE mantener el orden de lectura y no desalinearse cuando un valor es largo o ausente. *(T063, T066; `CA-UX-06-02`)*
- **FR-UX-022**: Los valores de KPI DEBEN usar cifras tabulares (`font-variant-numeric: tabular-nums`) y alineación estable. Los montos DEBEN formatearse como CLP con símbolo `$`, separador de miles y sin decimales (`$0`, `$1.234.567`); NO DEBEN mostrarse como `0` crudo. Los estados ausentes DEBEN mostrarse como “Sin datos” con el token de texto atenuado, peso medio y sin cifras tabulares; NO DEBEN tener el mismo peso visual que una cifra real. Las cifras no DEBEN mostrar `NaN`, `Infinity` ni cadenas sin formato. *(T063A, T063C, T063; `CA-UX-06-03`, `CA-UX-06-04`)*
- **FR-UX-023**: La tarjeta *Tickets por prioridad* DEBE mostrar tres *badges* compactos —Alta, Media y Baja—, cada uno con etiqueta textual y conteo. Los badges DEBEN poder envolver dentro de la celda, mantener el ancho de la grilla y no concatenarse en una sola cadena ancha (`Alta 1 · Media 0 · Baja 0`). El color del badge NO DEBE ser la única señal de prioridad; la etiqueta y el número siempre están presentes y cumplen contraste AA. *(T063; `CA-UX-06-05`)*
- **FR-UX-024**: Cuando no exista ninguna oportunidad abierta (estados `Nueva`, `Contactada`, `Propuesta` o `Negociación`), `#stage-distribution` DEBE mostrar un estado vacío informativo con icono SVG inline, título “Sin oportunidades abiertas” y una explicación breve, sin CTA duplicada. NO DEBE mostrarse como un rectángulo blanco vacío, como seis filas en cero ni como un bloque sin texto. Cuando exista al menos una oportunidad abierta, DEBE mostrar una fila por estado del ciclo de vida —incluidos los estados sin oportunidades— con etiqueta, conteo, monto y barra proporcional al conteo; las barras en cero miden cero y no producen `NaN`. *(T056…T058; `CA-UX-04-05`, `CA-UX-04-11`, `CA-UX-04-12`, `CA-UX-06-06`)*

#### 4.2.4 Acciones rápidas

- **FR-UX-027**: Las *Acciones rápidas* DEBEN distinguirse visualmente de los KPIs informativos: cada tarjeta es un botón con superficie interactiva, icono o indicador de avance, estados `hover`, `active` y `:focus-visible`, y sin sombra ni franja lateral. En el perfil CRM, el microcopy DEBE ser directo y no redundante: “Registrar oportunidad”, “Crear cliente”, “Abrir clientes” y “Buscar registros”, en lugar de “Registrar un registro de oportunidad” o equivalentes; en el perfil genérico se conservan los equivalentes sin la redundancia. Al activarlas, DEBEN abrir el drawer o la vista correspondiente sin modificar el almacenamiento. *(T067; `CA-UX-04-08`, `CA-UX-06-11`)*

#### 4.2.5 Tablas y listados

- **FR-UX-007**: El sistema DEBE mostrar clientes y oportunidades en tablas con `<caption>` accesible, encabezados con `scope="col"`, monograma decorativo, columnas claras y una columna de acciones cuya única acción por fila es “Editar”, que abre el drawer del registro. La tabla DEBE mantener el encabezado visible al desplazarse (`position: sticky`), usar filas de 44–48 px, alinear montos y fechas a la derecha con cifras tabulares y truncar visualmente el texto largo (`text-overflow: ellipsis`) sin retirarlo del DOM. Cuando no haya filas NO DEBE renderizar `<tbody>` y DEBE mostrar un estado vacío con icono y CTA: “Limpiar filtros” si hay filtros o criterio activo —sin borrar el texto—, y “Nuevo cliente” o “Nueva oportunidad” si no existe ningún registro. *(T055, T069; `CA-UX-03-01…04`, `CA-UX-03-11`, `CA-UX-03-12`, `CA-UX-06-13`)*
- **FR-UX-008**: El sistema DEBE permitir ordenar por columna alternando ascendente y descendente, exponer `aria-sort` en la columna activa, dejar los valores vacíos al final y usar un orden por defecto estable. La columna activa DEBE ser perceptible sin depender solo del color (peso, borde o icono). *(T055, T069; `CA-UX-03-03`, `CA-UX-03-04`)*
- **FR-UX-009**: La vista de búsqueda DEBE ofrecer los filtros en una barra colapsable con chips `aria-pressed` sincronizados con los selectores de tipo, responsable y origen, un contador de filtros activos y una acción de limpieza que no borre el criterio. Los listados “Listado” de Clientes y Oportunidades NO DEBEN mostrar esa barra: ofrecen tabla y orden, y reutilizan el criterio y los filtros de la búsqueda al volver a ella. *(T055, T069; `CA-UX-03-05…08`)*
- **FR-UX-029**: La tabla DEBE exponer tres estados perceptibles y accesibles: `hover` de fila, **selección** del registro elegido en la barra compacta y **ordenamiento** de la columna activa. La selección DEBE mostrar fondo tenue y un indicador no cromático, sin introducir selección por clic de fila ni cambiar el comportamiento del `<select>`. El hover NO DEBE ser la única señal de interactividad y el estado de ordenamiento DEBE acompañarse de `aria-sort`. *(T069; `CA-UX-06-14`)*

#### 4.2.6 Overlays, drawers y modales

- **FR-UX-003**: El sistema DEBE abrir el alta y la edición de cliente, oportunidad y ticket en un drawer lateral, sin abandonar la vista de lista y reutilizando los formularios y validaciones existentes. *(T018, T021; `CA-UX-02-01…03`)*
- **FR-UX-004**: El drawer DEBE comportarse como diálogo modal accesible: `role="dialog"`, `aria-modal="true"`, título asociado, trampa de foco, cierre con Esc, cierre con el velo, devolución de foco y ancho completo bajo `640 px`. *(T006, T008, T021; `CA-UX-02-04…07`)*
- **FR-UX-005**: El sistema DEBE pedir confirmación antes de descartar cambios sin guardar al cerrar el drawer o cambiar de vista, mediante un modal propio sobre `ui-overlay` con `data-variant="modal"`, título asociado, acción “Descartar” con variante `danger` y acción segura “Seguir editando”; NO DEBE usar `window.confirm()`. “Seguir editando” conserva los datos y “Descartar” no persiste ni muestra éxito. *(T015, T022; `CA-UX-02-04`)*
- **FR-UX-006**: Dado el formulario de oportunidad sin clientes, el sistema DEBE ofrecer “Crear cliente ahora” con un modal de alta mínima; al guardar DEBE crear el cliente, actualizar y seleccionar el selector, y conservar el resto del formulario de oportunidad. *(T019, T023, T024; `CA-UX-02-08`, `CA-UX-02-09`)*
- **FR-UX-013**: El sistema DEBE conservar los selectores y botones de eliminación de `001` (`#edit-entity`, `#delete-entity`, `#edit-document`, `#delete-document`) con sus ids, textos y comportamiento, reubicados en una barra compacta sobre la tabla de registros. La eliminación NO DEBE ofrecerse como acción de fila; la acción “Editar” de la fila no sustituye a `#edit-entity` ni a `#edit-document`, que conservan su selección y su comportamiento. *(T036A; `CA-UX-02-11`)*

#### 4.2.7 Sistema visual, tokens y movimiento

- **FR-UX-014**: El sistema DEBE usar una base neutra —fondo `#F7F8FA`, superficie `#FFFFFF`, borde `#E4E7EC` y texto `#0F172A`— y reservar el acento verde para CTA, estado activo, datos destacados y `--chrome-bg` de cabecera/sidebar, con valor definido en `:root` y contraste AA. El verde NO DEBE usarse como fondo de página, sección de contenido ni tarjeta. El texto secundario DEBE alcanzar contraste ≥ 4.5:1 y los controles y el foco ≥ 3:1 sobre los fondos reales donde se usan. *(T060, T064; `CA-UX-05-01`, `CA-UX-05-02`, `CA-UX-06-17`)*
- **FR-UX-015**: El sistema DEBE declarar una escala de espacio de 8 px (4/8/12/16/24/32/48/64) y usarla en todos los paddings, gaps y márgenes. Cada bloque DEBE exponer una sola señal de elevación: superficie plana para la página, borde de 1 px para las secciones y sombra solo para lo elevado; NO DEBE combinar borde, sombra, radio y franja de color en el mismo bloque. Las tarjetas de KPI DEBEN usar fondo blanco, borde de 1 px y radio moderado, sin sombra ni franja lateral. *(T063, T065, T066; `CA-UX-05-03`, `CA-UX-05-04`, `CA-UX-06-01`)*
- **FR-UX-016**: El sistema DEBE ofrecer un único vocabulario de clases para botones y campos: `.btn` + `.btn-primary`, `.btn-secondary`, `.btn-ghost` y `.btn-danger`, con dos tamaños (32 y 40 px), cuatro variantes visuales y estados `hover`, `active`, `disabled`, `loading` y foco visible. NO DEBE mantener `.primary` como alias ni dos nombres para el mismo componente. *(T067; `CA-UX-05-05`, `CA-UX-06-12`)*
- **FR-UX-017**: El sistema DEBE usar transiciones de 120–160 ms declaradas en tokens (`--dur-fast`, `--dur-base`, `--ease-out`) y NO DEBE animar cuando el sistema operativo declara `prefers-reduced-motion: reduce`. Las transiciones NO DEBEN provocar desplazamientos de layout ni bloquear la interacción. *(T068; `CA-UX-05-06`, `CA-UX-06-16`)*
- **FR-UX-028**: El sistema DEBE aplicar detalles nativos consistentes: `accent-color` con el token de acento, `::selection` con acento tenue, `caret-color`, `color-scheme` coherente con el tema, scrollbar fina (`scrollbar-width: thin`, `scrollbar-color`) con degradación a los valores por defecto y `:focus-visible` en todos los controles interactivos. NO DEBE requerir JavaScript ni dependencias para estos detalles. *(T061; `CA-UX-06-12`)*
- **FR-UX-030**: Todo color DEBE consumirse mediante custom properties; los hexadecimales solo pueden aparecer en bloques de tokens (`:root` y paletas `[data-theme]`). Los tamaños tipográficos y los espaciados DEBEN pertenecer a las escalas cerradas de `DS-UX-02` y `DS-UX-03`. La auditoría DEBE poder repetirse con búsquedas de texto sobre `src/styles.css`. *(T060, T065, T067; `CA-UX-06-12`, `CA-UX-06-17`)*

#### 4.2.8 Responsive y tema oscuro

- **FR-UX-019 (alcance histórico, supersedido por 005)**: La entrega de tema oscuro opcional de esta iteración se limitaba a tokens y `prefers-color-scheme`. El contrato actual es el selector de `005-crm-ui-polish`: paletas claras/oscuras explícitas, default oscuro y preferencia en `crm:theme`, independiente del esquema comercial.

### 4.3 Trazabilidad con las tareas `T048–T072`

| Tarea | Qué cubre | Requisitos | Criterios |
|---|---|---|---|
| `T048` | Registro honesto en `README.md` de datos, capturas, mediciones y estado real | `NFR-UX-014` | `DoD` |
| `T049` | Limpieza de referencias muertas (`#nav-search`, `#search-input`, `opts.focusSearch`) | `FR-UX-001`, `FR-UX-020` | `CA-UX-06-07`, `CA-UX-06-08` |
| `T050` | `npm test -- --run`, `npm run lint`, `npm run format:check`, `npm run build` | `NFR-UX-016` | `DoD` |
| `T051` | Recorrido manual 1–5 a 1440/1024/768/390 px y contraste | `NFR-UX-008`, `NFR-UX-014` | `CA-UX-05-*`, `CA-UX-06-*` |
| `T052` | Rendimiento de búsqueda y ordenamiento con 500/1000 registros | `NFR-UX-003` | `SC-UX-005` |
| `T053` | Comparación de `localStorage` antes/después | `NFR-UX-010` | `CA-UX-06-19` |
| `T054` | Coherencia documental y auditorías `SC-UX-007`, `SC-UX-009`, `SC-UX-010`, `SC-UX-011` | `FR-UX-030`, `NFR-UX-009` | `DoD` |
| `T055` | Tabla densa: `.table-wrap`, encabezado fijo, filas 44–48 px, cifras tabulares, truncado | `FR-UX-007`, `FR-UX-029` | `CA-UX-03-11`, `CA-UX-03-12`, `CA-UX-06-13` |
| `T056` | `stage-distribution.js` con filas por estado, conteo, monto y barra; **crear** además el estado vacío informativo cuando no hay oportunidades abiertas | `FR-UX-024` | `CA-UX-04-05`, `CA-UX-04-11`, `CA-UX-06-06` |
| `T057` | Pruebas de distribución: filas, ceros, barras, coincidencia con tablero, recálculo, vacío; **añadir** caso de estado vacío informativo | `FR-UX-011`, `FR-UX-024` | `CA-UX-04-10…12`, `CA-UX-06-06` |
| `T058` | Montaje de `#stage-distribution` y una sola llamada a `stageDistribution()` | `FR-UX-011`, `FR-UX-024` | `CA-UX-04-10`, `CA-UX-06-06` |
| `T059` | Estilo de `#global-search-input` y `#topbar-primary-action` sobre cabecera oscura | `FR-UX-001`, `FR-UX-020` | `CA-UX-06-08` |
| `T060` | Paleta neutra en `:root`; hexadecimales fuera de reglas | `FR-UX-014`, `FR-UX-030` | `CA-UX-05-01`, `CA-UX-06-12` |
| `T061` | Detalles nativos: `accent-color`, `::selection`, scrollbar, `caret-color` | `FR-UX-028` | `CA-UX-06-12` |
| `T062` | Sidebar: activo único, fondo tenue + indicador 3 px, etiquetas 12 px, iconos 20 px | `FR-UX-002`, `FR-UX-025`, `FR-UX-026` | `CA-UX-06-09`, `CA-UX-06-10` |
| `T063` | Sustituir franja de `.stat-card` por chip tenue, cifra tabular, sin borde+sombra+radio acumulados; **añadir** grilla de 4 columnas, CLP y badges de prioridad | `FR-UX-021`, `FR-UX-022`, `FR-UX-023` | `CA-UX-06-01…05` |
| `T064` | Contraste de texto secundario `--text-muted` sobre fondos reales | `FR-UX-014`, `NFR-UX-008` | `CA-UX-05-02`, `CA-UX-06-17` |
| `T065` | Escala `--space-1…8` aplicada a paddings, gaps y márgenes | `FR-UX-015`, `FR-UX-030` | `CA-UX-05-03`, `CA-UX-06-12` |
| `T066` | Jerarquía de superficies; sombra solo en overlays; una CTA sólida por bloque | `FR-UX-015`, `FR-UX-021` | `CA-UX-05-04`, `CA-UX-06-01` |
| `T067` | Unificar `.btn` y retirar `.primary`; acciones rápidas diferenciadas y microcopy | `FR-UX-016`, `FR-UX-027` | `CA-UX-05-05`, `CA-UX-06-11`, `CA-UX-06-12` |
| `T068` | Tokens de movimiento y `prefers-reduced-motion` | `FR-UX-017` | `CA-UX-05-06`, `CA-UX-06-16` |
| `T069` | Estados de tabla: hover, selección desde la barra compacta, columna ordenada | `FR-UX-007`, `FR-UX-008`, `FR-UX-029` | `CA-UX-06-14` |
| `T070` | Navegación desplegable bajo 900 px con `#nav-toggle`, `aria-expanded`, Esc y foco | `FR-UX-018`, `FR-UX-025`, `FR-UX-026` | `CA-UX-05-07`, `CA-UX-06-09`, `CA-UX-06-10` |
| `T071` | Tabla como tarjetas bajo 640 px, con etiquetas y sin scroll horizontal forzado | `FR-UX-018` | `CA-UX-05-08`, `CA-UX-06-15` |
| `T072` | Entrega histórica opcional de tema por tokens; el selector actual está en `005` | `FR-UX-019` (histórico) | `CA-UX-05-09`, `CA-UX-06-18` (históricos) |

> **Nota de ajuste**: `T056`, `T057` y `T058` fueron redactadas antes de `FR-UX-024` y describen filas en cero cuando el total es `0`. En la implementación deben cubrir además el estado vacío informativo cuando no hay oportunidades abiertas, sin eliminar el caso de filas con estados en cero cuando sí existe al menos una oportunidad abierta.

---

## 5. Requisitos No Funcionales

Se heredan `NFR-001` a `NFR-009` de `001`. Además:

- **NFR-UX-001**: No se permiten dependencias nuevas de ejecución ni de desarrollo para esta iteración. `package.json` y `package-lock.json` no agregan paquetes.
- **NFR-UX-002**: No se agregan entidades, campos, claves de `localStorage` ni versiones de esquema; no hay migración. Los totales derivados se recalculan en cada render y no se persisten.
- **NFR-UX-003**: Con 500 clientes y 1000 oportunidades, ordenar o filtrar debe completarse en menos de 500 ms en al menos 19 de 20 mediciones.
- **NFR-UX-004**: Todo gráfico o icono DEBE ser SVG en línea o CSS, sin archivos binarios, y los decorativos DEBEN ser `aria-hidden="true"` con alternativa textual cuando transmitan información.
- **NFR-UX-005**: Todo control interactivo situado sobre la cabecera oscura —búsqueda global y acción principal— DEBE cumplir contraste de texto ≥ 4.5:1 y de indicador de foco ≥ 3:1, medidos sobre el color real de fondo de la cabecera.
- **NFR-UX-006**: Ningún tamaño tipográfico del sistema DEBE quedar fuera de la escala declarada en `FR-UX-012`; la única excepción es el `clamp()` del `h1` del Panel.
- **NFR-UX-007**: El sistema DEBE respetar `prefers-reduced-motion` sin dependencias. El tema no lo decide `prefers-color-scheme`: el selector vigente está definido en `005-crm-ui-polish`.
- **NFR-UX-008**: El contraste DEBE medirse sobre los fondos reales de uso (página, tarjeta, columna del tablero y chrome de cabecera/sidebar; la cabecera y el sidebar comparten `--chrome-bg`, por lo que son cuatro colores distintos), no solo sobre blanco, aplicando los umbrales de `FR-UX-014`. La medición se registra en `README.md` con el par, el valor y el fondo.
- **NFR-UX-009**: `src/styles.css` NO DEBE contener colores hexadecimales fuera de los bloques de tokens (`:root` y `[data-theme]`), ni tamaños o espaciados fuera de la escala; la auditoría debe poder repetirse con una búsqueda de texto.
- **NFR-UX-010**: Las acciones de solo lectura y presentación —navegar, ordenar, filtrar, abrir y cerrar drawers sin guardar y consultar el Panel— NO DEBEN modificar `localStorage`. Las acciones de negocio existentes —crear, editar, borrar o cambiar de etapa— pueden modificar los registros afectados con las mismas claves `erp_base_module:*` y el mismo `schemaVersion`, sin totales nuevos y sin datos demo cargados automáticamente.
- **NFR-UX-011**: Las transiciones DEBEN durar entre 120 y 160 ms, ejecutarse en propiedades que no disparen *layout* (color, `background-color`, `border-color`, `outline-color`, opacidad, `transform`) y no deben retrasar la interacción ni el foco. Con `prefers-reduced-motion: reduce`, la duración es `0`.
- **NFR-UX-012**: La interfaz DEBE ser operable con teclado y comprensible con lector de pantalla: foco visible, orden lógico, nombres accesibles, `aria-expanded`, `aria-sort`, `aria-pressed`, `aria-current="page"`, `role="dialog"`, `aria-modal="true"`, trampa y retorno de foco.
- **NFR-UX-013**: Los cortes responsive son exactamente `900 px` para la navegación y `640 px` para la tabla y el drawer. No se introducen cortes intermedios no declarados para el layout principal.
- **NFR-UX-014**: Toda evidencia registrada en `README.md` DEBE corresponder a una ejecución real: comandos, fechas, navegador, dimensiones, tiempos y resultados. NO DEBE declararse una prueba manual, una medición de usabilidad o una sesión con participantes que no se haya ejecutado.
- **NFR-UX-015**: La solución DEBE funcionar en Vite + jsdom: no se usan `<dialog>` nativo, Popover API ni APIs que jsdom no implemente. Los overlays siguen en `ui-overlay`.
- **NFR-UX-016**: `npm run lint`, `npm run format:check`, la suite de Vitest y `npm run build` DEBEN terminar sin errores antes de declarar la feature terminada.

---

## 6. Criterios de Aceptación

### 6.1 Convención de verificación

Cada criterio termina con una etiqueta que indica cómo se valida:

- **`[V]` Vitest + jsdom**: prueba automatizada de DOM, ARIA, estado o cálculo. Se ejecuta con `npm test -- --run`.
- **`[G]` grep / lint / format / build**: verificación estática o de comandos. Se ejecuta con `grep`, `npm run lint`, `npm run format:check` o `npm run build`.
- **`[M]` inspección visual manual**: revisión en navegador con dimensiones y medición registradas en `README.md`. No se declara cumplida sin evidencia.
- **`[D]` integridad de datos**: comparación de `localStorage` antes/después, con las mismas claves y `schemaVersion`.

### 6.2 CA-UX-01 — Navegación y búsqueda

1. **CA-UX-01-01** — Dado cualquier vista, cuando el ejecutivo enfoca la búsqueda de la cabecera y escribe un criterio, entonces la aplicación muestra la vista de búsqueda y los resultados correspondientes sin exigir un clic adicional en el menú. **`[V]`**
2. **CA-UX-01-02** — Dado un criterio escrito en la cabecera, cuando el ejecutivo navega a otra vista y vuelve, entonces el criterio y los filtros se conservan en el mismo control. **`[V]`**
3. **CA-UX-01-03** — Dada la barra lateral, cuando el ejecutivo la revisa, entonces contiene Panel, Clientes y Oportunidades, y **no** contiene una entrada de búsqueda. **`[V]`**
4. **CA-UX-01-04** — Dado un grupo de navegación, cuando el ejecutivo lo expande o contrae, entonces el submenú muestra “Listado” y “Nuevo”, y `aria-expanded` refleja el estado real. **`[V]`**
5. **CA-UX-01-05** — Dado el submenú de Clientes u Oportunidades, cuando el ejecutivo activa “Nuevo”, entonces se abre el drawer correspondiente con el formulario vacío y el foco en el primer campo. **`[V]`**
6. **CA-UX-01-06** — Dada una vista activa, cuando el ejecutivo la consulta con teclado o lector de pantalla, entonces el control correspondiente expone `aria-current="page"` y se resalta visualmente. **`[V]`**
7. **CA-UX-01-07** — Dado un formulario con cambios sin guardar, cuando el ejecutivo navega a otra vista, entonces se abre el modal de confirmación; “Seguir editando” conserva los datos y “Descartar” no persiste cambios. **`[V]`**
8. **CA-UX-01-08** — Dado un enlace directo o el botón Atrás, cuando la aplicación restaura una vista, entonces abre una vista válida o la ruta de respaldo, sin estado inconsistente. **`[V]`**

### 6.3 CA-UX-02 — Registro y edición en drawer

1. **CA-UX-02-01** — Dado el listado de clientes, cuando el ejecutivo activa “Nuevo cliente”, entonces se abre un drawer con el formulario vacío, los campos obligatorios marcados y el foco en el primer campo. **`[V]`**
2. **CA-UX-02-02** — Dado un drawer con datos válidos, cuando el ejecutivo guarda, entonces el drawer se cierra, se confirma la creación y la fila aparece en la lista sin recargar la página. **`[V]`**
3. **CA-UX-02-03** — Dada una fila existente, cuando el ejecutivo elige editar, entonces el drawer se abre con sus datos y al guardar se conservan `id` y `entity_id` y se actualizan solo los campos modificados. **`[V]`**
4. **CA-UX-02-04** — Dado un drawer con cambios, cuando el ejecutivo cierra con Esc, con el velo o con “Cancelar”, entonces se abre el modal de confirmación con “Descartar” y “Seguir editando”; “Seguir editando” conserva los valores, y “Descartar” cierra sin persistir y sin mostrar éxito. **`[V]`**
5. **CA-UX-02-05** — Dado un formulario inválido, cuando el ejecutivo intenta guardar, entonces los errores se muestran dentro del drawer, se asocian a los campos y el foco va al primero con error, sin perder lo escrito. **`[V]`**
6. **CA-UX-02-06** — Dado un drawer abierto, cuando el ejecutivo lo cierra, entonces el foco vuelve al control que lo abrió. **`[V]`**
7. **CA-UX-02-07** — Dado un drawer abierto, cuando el ejecutivo usa Tab y Shift+Tab, entonces el foco cicla dentro del drawer y no alcanza el contenido de fondo. **`[V]`**
8. **CA-UX-02-08** — Dado el formulario de oportunidad sin clientes, cuando el ejecutivo activa “Crear cliente ahora”, completa los obligatorios y guarda, entonces se crea el cliente, se actualiza el selector, queda seleccionado y el formulario de oportunidad conserva asunto, folio, fechas y monto. **`[V]`**
9. **CA-UX-02-09** — Dado el alta de cliente al vuelo, cuando el ejecutivo cancela o envía datos inválidos, entonces no se crea ningún registro y el formulario de oportunidad no se altera. **`[V]`**
10. **CA-UX-02-10** — Dado el drawer de oportunidad o de ticket, cuando el ejecutivo edita y guarda, entonces se aplican las mismas validaciones, estados y mensajes de `001`, sin duplicar reglas. **`[V]`**
11. **CA-UX-02-11** — Dados los registros listados, cuando el ejecutivo consulta la barra de acciones de la vista, entonces encuentra el selector de registro y el botón de eliminación con los ids y textos de `001`, ubicados sobre la tabla y con el mismo comportamiento de selección y borrado. **`[V]`**
12. **CA-UX-02-12** — Dado el detalle de un cliente, cuando el ejecutivo lo consulta, entonces ve el resumen en dos columnas y puede abrir el drawer de alta de ticket con el cliente preseleccionado, sin abandonar el detalle. **`[V]`**

### 6.4 CA-UX-03 — Tablas y listados

1. **CA-UX-03-01** — Dados resultados de clientes, cuando el ejecutivo los consulta, entonces se muestran en una tabla con columnas de cliente, tipo, responsable, origen, próximo contacto y acciones, donde la única acción de cada fila es “Editar” y abre el drawer del registro. **`[V]`**
2. **CA-UX-03-02** — Dado un cliente en la tabla, cuando el ejecutivo lo revisa, entonces ve su monograma con iniciales, su nombre y su código, y el monograma no se anuncia como información adicional a un lector de pantalla. **`[V]`**
3. **CA-UX-03-03** — Dado un encabezado ordenable, cuando el ejecutivo lo activa, entonces el orden alterna ascendente y descendente, `aria-sort` refleja el estado y los valores vacíos quedan al final. **`[V]`**
4. **CA-UX-03-04** — Dados clientes y oportunidades sin orden explícito, cuando se renderiza la tabla, entonces los clientes se ordenan por nombre ascendente y las oportunidades por folio ascendente. **`[V]`**
5. **CA-UX-03-05** — Dada la barra de filtros, cuando el ejecutivo la abre o cierra, entonces `aria-expanded` refleja el estado y el contador de filtros activos se anuncia al cambiar. **`[V]`**
6. **CA-UX-03-06** — Dado un chip de filtro, cuando el ejecutivo lo activa, entonces el selector correspondiente toma el mismo valor y ambos quedan sincronizados; al cambiar el selector, el chip refleja el cambio. **`[V]`**
7. **CA-UX-03-07** — Dado un conjunto de filtros activos, cuando el ejecutivo pulsa “Limpiar”, entonces se desactivan chips y selectores y el criterio de búsqueda escrito se conserva. **`[V]`**
8. **CA-UX-03-08** — Dados varios filtros activos, cuando el ejecutivo busca, entonces se combinan con AND y se mantiene el comportamiento de `CA-02-14`. **`[V]`**
9. **CA-UX-03-09** — Dados resultados de oportunidades, cuando el ejecutivo los consulta, entonces aparecen en su propia sección de tabla con el cliente vinculado, sin mezclarse sin etiqueta con los clientes. **`[V]`**
10. **CA-UX-03-10** — Dado el recorrido con teclado, cuando el ejecutivo recorre tabla, encabezados y chips, entonces alcanza todos los controles, identifica el foco y conoce el orden aplicado. **`[V]`** + **`[M]`**
11. **CA-UX-03-11** — Dado un listado con más filas que la pantalla, cuando el ejecutivo se desplaza por la tabla, entonces el encabezado permanece visible y los montos y fechas se alinean a la derecha con cifras de ancho fijo, de modo que las columnas se comparan verticalmente. **`[V]`** (estructura) + **`[M]`** (efecto visual)
12. **CA-UX-03-12** — Dado un valor de texto más ancho que su columna, cuando se renderiza la fila, entonces el texto se trunca visualmente con puntos suspensivos sin desbordar la tabla, y el valor completo permanece en el DOM para lectores de pantalla y búsqueda del navegador. **`[V]`** + **`[M]`**

### 6.5 CA-UX-04 — Panel, KPIs y distribución

1. **CA-UX-04-01** — Dado un almacenamiento vacío, cuando el ejecutivo abre el Panel, entonces ve una composición de icono decorativo (`aria-hidden`), un título, una explicación y la CTA “Registra tu primer cliente”, y no ve ni la banda de indicadores, ni la distribución por etapa, ni el tablero comercial. **`[V]`**
2. **CA-UX-04-02** — Dado el estado vacío, cuando el ejecutivo activa la CTA, entonces se abre el drawer de nuevo cliente con el formulario vacío. **`[V]`**
3. **CA-UX-04-03** — Dados clientes u oportunidades registrados, cuando el ejecutivo abre el Panel, entonces el estado vacío desaparece y aparece la banda compacta con los seis indicadores de `FR-024` y las dos métricas de actividades (ocho tarjetas) y la banda de distribución por etapa. **`[V]`**
4. **CA-UX-04-04** — Dados datos almacenados, cuando se muestran los seis indicadores de `FR-024`, entonces sus valores coinciden exactamente con las fórmulas de `FR-024` y `data-model.md` de `001`, y las dos métricas de actividades conservan sus fórmulas existentes. **`[V]`**
5. **CA-UX-04-05** — Dados al menos una oportunidad abierta en distintas etapas, cuando el ejecutivo consulta la banda de distribución, entonces ve una fila por estado con su etiqueta, su conteo, su monto y una barra proporcional al conteo, incluidos los estados sin registros en cero; y el tablero comercial muestra esas mismas oportunidades como tarjetas accionables agrupadas por estado. **`[V]`**
6. **CA-UX-04-06** — Dada una oportunidad que cambia de etapa, cuando el ejecutivo vuelve al Panel, entonces los indicadores, la distribución y el tablero se recalculan. **`[V]`**
7. **CA-UX-04-07** — Dado que no hay oportunidades cerradas, cuando se muestra la tasa de cierre, entonces dice “Sin datos” y nunca “NaN” ni una división por cero. **`[V]`**
8. **CA-UX-04-08** — Dados los accesos directos del Panel (`#action-new-entity`, `#action-new-document`, `#action-open-entities`, `#action-find`), cuando el ejecutivo activa uno, entonces se abre el drawer o la vista correspondiente sin modificar el almacenamiento. **`[V]`**
9. **CA-UX-04-09** — Dado que el ejecutivo navega, ordena, filtra y consulta el Panel, cuando compara el almacenamiento antes y después, entonces no aparecen claves, campos ni totales nuevos. **`[D]`**
10. **CA-UX-04-10** — Dados los mismos datos, cuando el ejecutivo compara la banda de distribución con el tablero, entonces ambos muestran exactamente los mismos conteos y montos por estado, porque leen una única función y no dos cálculos distintos. **`[V]`**
11. **CA-UX-04-11** — Dados clientes registrados y **ninguna oportunidad abierta**, cuando el ejecutivo abre el Panel, entonces la banda de indicadores aparece con valores en cero, la distribución muestra el estado vacío informativo de `FR-UX-024` y el tablero comercial queda oculto, sin seis columnas ni seis filas vacías. **`[V]`**
12. **CA-UX-04-12** — Dado un estado sin oportunidades pero con al menos una oportunidad abierta en otro estado, cuando se dibuja su barra de distribución, entonces el ancho es cero, no se produce una división por cero y no aparece “NaN” en ningún conteo ni monto. **`[V]`**

### 6.6 CA-UX-05 — Sistema visual, accesibilidad y responsive

1. **CA-UX-05-01** — Dados los cuatro colores de fondo reales (página, tarjeta, columna del tablero y chrome de cabecera/sidebar; cabecera y sidebar comparten `--chrome-bg`), cuando el ejecutivo los revisa, entonces la base es neutra (fondo, superficie, borde y texto neutros) y el verde aparece únicamente en la CTA, el estado activo, los datos destacados y el chrome de cabecera/sidebar, nunca como fondo de página, sección de contenido o tarjeta. **`[M]`**
2. **CA-UX-05-02** — Dados el texto secundario, el placeholder y los indicadores de foco, cuando se mide su contraste sobre el fondo real donde se usan, entonces todos cumplen ≥ 4.5:1 para texto y ≥ 3:1 para controles y foco. **`[M]`**
3. **CA-UX-05-03** — Dados los paddings, gaps y márgenes del sistema, cuando se auditan, entonces todos pertenecen a la escala de 8 px y no hay valores arbitrarios. **`[G]`**
4. **CA-UX-05-04** — Dado un bloque cualquiera, cuando se inspecciona su superficie, entonces usa una sola señal de elevación: borde si es sección y sombra solo si está elevado; nunca borde, sombra, radio y franja de color a la vez. **`[G]`** + **`[M]`**
5. **CA-UX-05-05** — Dados los botones y campos, cuando el ejecutivo los recorre con teclado y ratón, entonces comparten alturas, radios y tipografía, exponen `hover`, `active`, `disabled` y foco visible, y no conviven dos vocabularios de clase para el mismo componente. **`[G]`** + **`[M]`**
6. **CA-UX-05-06** — Dado que el sistema declara `prefers-reduced-motion: reduce`, cuando el ejecutivo navega, abre el drawer o hace hover, entonces no hay transiciones ni animaciones; sin esa preferencia, las transiciones duran entre 120 y 160 ms. **`[G]`** + **`[M]`**
7. **CA-UX-05-07** — Dado un viewport de 768 px, cuando el ejecutivo abre la navegación, entonces aparece un panel desplegable con “Listado” y “Nuevo” completos, `aria-expanded` refleja el estado, Esc lo cierra y el foco vuelve al botón que lo abrió; no existe un rail de iconos sin etiquetas. **`[V]`** + **`[M]`**
8. **CA-UX-05-08** — Dado un viewport de 390 px, cuando el ejecutivo consulta una tabla, entonces cada registro se presenta como tarjeta con sus etiquetas de columna y no hay desplazamiento horizontal forzado. **`[V]`** (estructura) + **`[M]`** (visual)
9. **CA-UX-05-09 (histórico de 002)** — El criterio original verificaba el tema opcional por preferencia del sistema. El comportamiento actual se verifica en `005-crm-ui-polish`: selector claro/oscuro, default oscuro, persistencia independiente en `crm:theme` y contraste de ambas paletas. **`[V]`** + **`[M]`**

### 6.7 CA-UX-06 — Defectos del UI Refresh

1. **CA-UX-06-01** — Dada una tarjeta de KPI, cuando se inspecciona su superficie, entonces tiene fondo blanco, borde de 1 px y radio moderado, sin sombra y sin franja lateral; no combina borde + sombra + radio + franja. **`[G]`** + **`[M]`**
2. **CA-UX-06-02** — Dadas las 8 tarjetas del Panel y las 6 de *Soporte*, cuando se renderizan en un viewport de escritorio, entonces la grilla usa máximo 4 columnas, las celdas tienen igual ancho y altura, las 8 se reparten en 2 filas de 4 y ninguna tarjeta ensancha su columna por contenido largo. **`[V]`** (estructura/clases) + **`[M]`** (visual)
3. **CA-UX-06-03** — Dado un monto abierto de cero o de un valor con miles, cuando se muestra en un KPI o en la distribución, entonces se lee como `$0` o `$1.234.567`, con separador de miles, sin decimales y con cifras tabulares; nunca como `0` crudo. **`[V]`** (formato) + **`[M]`** (lectura)
4. **CA-UX-06-04** — Dado un KPI sin datos, cuando se muestra, entonces dice “Sin datos” con el token de texto atenuado, peso medio y sin cifras tabulares; no tiene el mismo peso visual que una cifra real y no aparece `NaN`. **`[V]`** (texto/ausencia de NaN) + **`[M]`** (peso visual)
5. **CA-UX-06-05** — Dada la tarjeta *Tickets por prioridad*, cuando se renderiza, entonces muestra tres *badges* compactos con etiqueta y conteo (Alta, Media, Baja), pueden envolver dentro de la celda, no concatenan una sola cadena ancha y no dependen solo del color. **`[V]`** (estructura/etiquetas) + **`[M]`** (envoltura y contraste)
6. **CA-UX-06-06** — Dado un Panel sin oportunidades abiertas, cuando se renderiza `#stage-distribution`, entonces muestra un estado vacío informativo con icono SVG inline, título y explicación, sin CTA duplicada; no queda un rectángulo blanco vacío ni seis filas en cero. **`[V]`** + **`[M]`**
7. **CA-UX-06-07** — Dada cualquier vista, cuando se compara la cabecera con el `<h1>`, entonces el nombre completo del módulo aparece una sola vez en el contenido y la cabecera muestra marca o contexto, no el mismo texto. **`[V]`** (DOM) + **`[M]`** (visual)
8. **CA-UX-06-08** — Dado el buscador sobre la cabecera oscura, cuando se enfoca y se escribe, entonces usa una superficie clara integrada por token, borde de 1 px, 40 px de alto, placeholder y texto con contraste ≥ 4.5:1 y anillo de foco ≥ 3:1; no es un blanco puro sin borde. **`[G]`** (token/estilo) + **`[M]`** (medición)
9. **CA-UX-06-09** — Dada la vista Panel, cuando se inspecciona la navegación, entonces solo `#nav-dashboard` expone `aria-current="page"` y estilo activo; *Clientes > Listado* no está activo. En la vista Clientes > Listado ocurre lo inverso. **`[V]`**
10. **CA-UX-06-10** — Dado el sidebar en escritorio, cuando se revisa, entonces los grupos distintos del activo están colapsados, las filas de submenú miden 32 px de alto y *Papelera* está separada al fondo por un divisor, sin quedar pegada a Tickets o Actividades. Bajo 900 px, el panel desplegable conserva etiquetas y submenús completos. **`[V]`** (ARIA/estructura) + **`[M]`** (espaciado y separación)
11. **CA-UX-06-11** — Dadas las *Acciones rápidas*, cuando el ejecutivo las recorre con ratón y teclado, entonces cada una se comporta como botón, muestra `hover`/`active`/foco y un indicador de avance, y su microcopy es directo (“Registrar oportunidad”, “Crear cliente”, “Abrir clientes”, “Buscar registros”), sin “Registrar un registro de…”. **`[V]`** (texto/rol) + **`[M]`** (affordance)
12. **CA-UX-06-12** — Dado `src/styles.css`, cuando se audita con búsqueda de texto, entonces no hay hexadecimales fuera de `:root` ni del bloque de tema oscuro, todos los `font-size` pertenecen a 12/14/16/20/28 px (salvo el `clamp()` del `h1` del Panel), todos los espaciados pertenecen a 4/8/12/16/24/32/48/64 px y no existe `.primary` como alias de botón. **`[G]`**
13. **CA-UX-06-13** — Dada una tabla con más filas que la pantalla, cuando el ejecutivo se desplaza, entonces el encabezado permanece fijo, las cifras usan `tabular-nums`, los montos y fechas se alinean a la derecha y el texto largo se trunca con puntos suspensivos sin perder el valor completo del DOM. **`[V]`** (estructura) + **`[M]`** (efecto)
14. **CA-UX-06-14** — Dados los estados de tabla, cuando el ejecutivo hace hover, elige un registro en la barra compacta u ordena una columna, entonces la fila muestra hover, la fila seleccionada muestra fondo tenue más un indicador no cromático, la columna activa se distingue sin depender solo del color y `aria-sort` refleja el orden. **`[V]`** (ARIA/selección) + **`[M]`** (percepción visual)
15. **CA-UX-06-15** — Dado un viewport de 390 px, cuando se consulta una tabla, entonces cada fila se presenta como tarjeta con etiqueta de columna, conserva `<caption>`, `aria-sort` y la acción “Editar”, y no hay desplazamiento horizontal forzado. **`[V]`** + **`[M]`**
16. **CA-UX-06-16** — Dado un drawer o modal, cuando el ejecutivo lo abre, recorre con Tab, lo cierra con Esc y vuelve al control de origen, entonces el foco entra, cicla y retorna; no se usa `window.confirm()`, `<dialog>` nativo ni Popover API. **`[V]`** + **`[G]`**
17. **CA-UX-06-17** — Dados los pares de texto y fondo reales (página, tarjeta, tablero, cabecera, sidebar), cuando se mide el contraste, entonces el texto normal cumple ≥ 4.5:1 y los controles/foco ≥ 3:1, con los valores registrados en `README.md`. **`[M]`**
18. **CA-UX-06-18 (histórico de 002)** — El requisito original opcional de `prefers-color-scheme` fue supersedido por el selector claro/oscuro de `005`; las pruebas vigentes cubren `crm:theme`, el default oscuro y las paletas completas. **`[V]`** + **`[M]`**
19. **CA-UX-06-19** — Dado el estado inicial de `localStorage`, cuando el ejecutivo navega, ordena, filtra, abre y cierra drawers sin guardar y consulta el Panel, entonces las claves `erp_base_module:*`, el `schemaVersion` y los datos no cambian. Cuando realiza una acción de negocio existente (crear, editar, borrar o cambiar de etapa), entonces solo cambian los registros afectados, con las mismas claves y `schemaVersion`, sin totales nuevos y sin datos demo automáticos. **`[D]`**

### 6.8 Matriz de métodos de verificación

| Grupo | Vitest + jsdom `[V]` | grep / lint / build `[G]` | Manual / medición `[M]` | Integridad `[D]` |
|---|---|---|---|---|
| Navegación y búsqueda | `CA-UX-01-*`, `CA-UX-06-07`, `CA-UX-06-09`, `CA-UX-06-10` | `CA-UX-06-08` (token), `CA-UX-06-12` | `CA-UX-06-08` (contraste), `CA-UX-06-10` (espaciado) | — |
| Drawers y modales | `CA-UX-02-*`, `CA-UX-06-16` | `CA-UX-06-16` (prohibiciones) | `CA-UX-06-16` (percepción de foco) | — |
| Tablas | `CA-UX-03-01…09`, `CA-UX-06-13`, `CA-UX-06-14`, `CA-UX-06-15` | `CA-UX-05-05` | `CA-UX-03-10…12`, `CA-UX-06-13…15` | — |
| Panel y KPIs | `CA-UX-04-*`, `CA-UX-06-02…06` | `CA-UX-06-01` | `CA-UX-06-01…05` | `CA-UX-04-09`, `CA-UX-06-19` |
| Sistema visual | `CA-UX-05-07`, `CA-UX-05-09` | `CA-UX-05-03…05`, `CA-UX-06-12` | `CA-UX-05-01…06`, `CA-UX-06-17` | `CA-UX-05-09` |
| Acciones rápidas | `CA-UX-06-11` (texto/rol) | — | `CA-UX-06-11` (affordance) | `CA-UX-04-08` |

### 6.9 Criterios de éxito medibles

Son metas verificables, no resultados obtenidos.

| ID | Meta | Verificación |
|---|---|---|
| **SC-UX-001** | La búsqueda está a un clic o foco desde cualquier vista | Recorrido manual en las cuatro vistas y prueba de integración |
| **SC-UX-002** | Crear un cliente desde el drawer no abandona la lista y se completa en menos de 2 minutos desde formulario vacío con los datos sintéticos de `quickstart.md`, sin regresión frente al flujo anterior | Cronometraje de cinco altas: mediana < 2 min y máximo registrado; ambos anotados en `README.md` |
| **SC-UX-003** | Cero regresiones: la suite heredada (280 pruebas) y las nuevas pasan | `npm test -- --run` |
| **SC-UX-004** | Cero violaciones de foco: el foco siempre entra, cicla y vuelve | Pruebas de `ui-overlay` y recorrido con teclado |
| **SC-UX-005** | Ordenar y filtrar 500/1000 registros bajo 500 ms en 19 de 20 mediciones | Prueba de rendimiento extendida con el protocolo de `quickstart.md`: 20 mediciones tras un calentamiento, con equipo y navegador registrados |
| **SC-UX-006** | Cero cambios en `localStorage` después de navegar, ordenar, filtrar y consultar el Panel | Comparación antes/después |
| **SC-UX-007** | Cero tamaños tipográficos fuera de la escala declarada | Búsqueda de `font-size` en `src/styles.css` y auditoría de las cuatro vistas |
| **SC-UX-008** | Distribución y tablero nunca muestran cifras distintas para el mismo estado | Prueba de integración que compara ambas salidas en un mismo render |
| **SC-UX-009** | Cero hex fuera de `:root` o del bloque de tema oscuro, cinco tamaños tipográficos y espaciados solo de la escala | Auditoría por búsqueda de texto en `src/styles.css` |
| **SC-UX-010** | Contraste AA en los pares reales (página, tarjeta, columna del tablero, cabecera, sidebar) | Medición registrada en `README.md` |
| **SC-UX-011** | A 768 px la navegación expone “Listado / Nuevo” completos; a 390 px la tabla es una lista de tarjetas | Recorrido manual con capturas a 768 y 390 px |
| **SC-UX-012** | La grilla de KPIs usa máximo 4 columnas y ninguna tarjeta ensancha su columna | Prueba de estructura y captura a 1440 px |
| **SC-UX-013** | Todo monto CLP se lee con `$` y separador de miles; ningún dato ausente se confunde con una cifra | Prueba de formato y revisión visual |
| **SC-UX-014** | Cero aparición de `stage-distribution` como rectángulo vacío | Prueba del estado vacío y revisión visual |
| **SC-UX-015** | Un solo elemento de navegación activo por vista | Prueba de `aria-current` en cada vista |
| **SC-UX-016** | Cero transiciones fuera de 120–160 ms y cero animación con `prefers-reduced-motion` | Búsqueda de tokens y revisión con la preferencia activada |

---

## 7. Checklist de Definición de Hecho (DoD)

- [ ] La especificación fue validada contra `checklists/requirements.md` y no quedan marcadores de aclaración pendientes.
- [ ] Todos los `FR-UX-001…030` tienen al menos un criterio de aceptación y una tarea asociada en la matriz de `4.3`.
- [ ] Las cuatro historias y la historia transversal tienen prueba independiente y criterios verificables.
- [ ] `npm test -- --run` pasa la suite completa: las 280 pruebas heredadas y las nuevas, sin regresiones.
- [ ] `npm run lint` termina sin errores.
- [ ] `npm run format:check` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] La auditoría `[G]` confirma cero hexadecimales fuera de `:root` (y del bloque de tema oscuro), solo los cinco tamaños tipográficos y solo los ocho espaciados de la escala.
- [ ] La auditoría `[G]` confirma que no existe `.primary` como alias de botón ni dos vocabularios para el mismo componente.
- [ ] La revisión `[M]` confirma el contraste AA en página, tarjeta, tablero, cabecera y sidebar, con valores registrados en `README.md`.
- [ ] La revisión `[M]` a 1440/1024/768/390 px confirma la grilla de KPIs, el estado vacío de la distribución, la navegación desplegable y la tabla como tarjetas.
- [ ] La comparación `[D]` confirma que las acciones de solo lectura conservan claves, `schemaVersion` y datos; que las acciones de negocio solo cambian los registros afectados; y que no aparecen totales persistidos ni datos demo automáticos.
- [ ] El tema oscuro se entrega con AA medido o se declara pendiente; no se reporta como cumplido sin medición.
- [ ] `T056`, `T057` y `T058` se ajustaron para cubrir el estado vacío informativo de `FR-UX-024` sin eliminar el caso de filas con ceros.
- [ ] `README.md` registra qué se generó con IA, qué se revisó, qué se midió, con qué comandos y qué queda pendiente; no se declaran pruebas manuales ni métricas de usabilidad no ejecutadas.
- [ ] `data-model.md` confirma que no hay cambios de esquema y `contracts/ui-shell.md` describe ids, ARIA, estados y el sistema visual.
- [ ] `quickstart.md` permite validar los escenarios de navegación, drawer, tablas, Panel, sistema visual y responsive.
- [ ] No se agregaron dependencias, no se modificó `package-lock.json` por paquetes nuevos, no se usó `window.confirm()`, `<dialog>` nativo ni Popover API.
- [ ] Todo el trabajo permanece en `main`; no se crearon ramas secundarias.

---

## Anexo técnico

- Plan, arquitectura y estrategia: [`plan.md`](plan.md)
- Decisiones y alternativas: [`research.md`](research.md)
- Vistas derivadas y ausencia de cambios de esquema: [`data-model.md`](data-model.md)
- Contrato de DOM y ARIA: [`contracts/ui-shell.md`](contracts/ui-shell.md)
- Escenarios de validación: [`quickstart.md`](quickstart.md)
- Tareas y trazabilidad: [`tasks.md`](tasks.md)
- Dominio heredado: [`../001-crm-module/spec.md`](../001-crm-module/spec.md) y [`../001-crm-module/contracts/entity-storage.md`](../001-crm-module/contracts/entity-storage.md)

> **Nota de coherencia documental**: `plan.md`, `research.md`, `data-model.md`, `contracts/ui-shell.md`, `quickstart.md` y `tasks.md` provienen de la versión 2026-11-16 de esta especificación. Esta revisión (2026-11-28) es la fuente de verdad. La siguiente fase (`/speckit.plan` y `/speckit.tasks`) debe alinearlos, en particular: el estado vacío de `stage-distribution` (`FR-UX-024`), el estado activo único del sidebar (`FR-UX-025`), la densidad y el pie del sidebar (`FR-UX-026`), la grilla de KPIs y el formato CLP (`FR-UX-021`, `FR-UX-022`), los *badges* de prioridad (`FR-UX-023`), las acciones rápidas (`FR-UX-027`) y los estados de tabla (`FR-UX-029`). Mientras no se alineen, no deben citarse como contrato vigente para esos puntos.
