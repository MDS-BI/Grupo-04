# Especificación de la funcionalidad: Pulido visual y consistencia del CRM

**Rama de la funcionalidad**: `main` (sin ramas secundarias, según la instrucción del curso)

**Creada**: 2026-11-29

**Estado**: Borrador

**Iteración**: sexta iteración de interfaz, sobre el CRM ya implementado (`001` a `004`)

**Especificaciones relacionadas**: [Módulo CRM](../001-crm-module/spec.md), [Rediseño de interfaz](../002-crm-ui-refresh/spec.md), [Campañas y partidas](../003-crm-campanas/spec.md), [Ticket de post-venta](../004-ticket-postventa/spec.md)

**Entrada**: Descripción del usuario: «Correcciones globales de contraste, buscador, tipografía del menú y ancho de contenedores; separación y alineación de los datos de las tarjetas del embudo; título, escala y color del resumen del embudo en el Panel; reorganización de filtros y legibilidad de la tabla de Tickets; formulario de Clientes en dos columnas; y diferenciación de estados y acciones en Actividades registradas».

## Propósito

El CRM ya cubre el flujo comercial y de soporte, pero la capa visual todavía obliga a leer de más o directamente impide leer:

- Las acciones principales y los ítems activos del menú usan texto oscuro sobre verde petróleo oscuro, con contraste insuficiente.
- El buscador de la cabecera conserva una superficie clara que rompe la cabecera oscura.
- Los módulos del menú lateral no comparten ni formato ni tamaño: unos van en mayúsculas y otros en formato oración.
- Tres vistas quedan encajonadas a la izquierda en menos de la mitad del ancho disponible.
- Las tarjetas del embudo concatenan título, cliente, monto y fecha en un bloque centrado que corta palabras.
- El resumen del embudo del Panel no tiene título propio, todas sus barras miden lo mismo y el color no distingue ganadas de perdidas.
- Los KPIs críticos se ven igual que un KPI informativo en cero, y las cifras mezclan formatos (`66.7 %`, `80.0 h`, `4.0 / 5`).
- Los filtros de Tickets se apilan y la tabla recorta la columna Estado, el folio y el técnico.
- El formulario de Clientes apila siete campos y empuja el guardado fuera de la primera pantalla.
- En Actividades, «Completada» y «Pendiente» comparten color, las acciones parecen enlaces y los tipos aparecen en minúscula.

Esta iteración **no agrega funcionalidad de negocio**. Corrige legibilidad, jerarquía y consistencia para que el producto existente se pueda usar y demostrar sin fricción visual.

## Diagnóstico y alcance del cambio

| ID | Hallazgo observable | Efecto actual | Resultado esperado |
|---|---|---|---|
| **D1** | Botones *Nuevo Cliente*, *Nuevo ticket* y *Registrar actividad*, y los ítems activos del menú (*Panel*, *Actividades*), muestran texto oscuro sobre verde petróleo oscuro. | Texto de bajo contraste, por debajo de WCAG AA. | Texto blanco puro y peso 600 sobre el verde de marca; contraste ≥ 4.5:1 en todos los estados. |
| **D2** | El campo *Buscar clientes y oportunidades…* tiene fondo claro sobre la cabecera oscura. | El buscador parece pegado, no integrado; deslumbra en modo oscuro. | Superficie oscura (#111827), borde sutil, texto claro y placeholder atenuado, coherentes con la cabecera. |
| **D3** | *CLIENTES* y *OPORTUNIDADES* se muestran en mayúsculas; *Panel*, *Tickets* y *Actividades* en formato oración. | El menú lateral parece mezclar dos sistemas tipográficos. | Todos los módulos con el mismo tamaño (14 px), peso (500) y formato oración. |
| **D4** | Clientes, Tickets y Actividades se encierran en contenedores estrechos alineados a la izquierda (~45 %–60 % del ancho). | Se desperdicia la mitad derecha y el contenido se recorta. | Contenedores a todo el ancho disponible; máximo 1200 px en formularios y listados; ancho completo en vistas con tabla. |
| **D5** | Las tarjetas del embudo concatenan los datos en un bloque centrado (`industrialMinera, SpA$8.500.000Cierre:`), con cortes de palabra (`Agroindu-strial`, `Cierr-e:`). | La tarjeta es ilegible y no se puede escanear. | Cuatro líneas alineadas a la izquierda, con jerarquía tipográfica y sin cortes de palabra. |
| **D6** | Cada oportunidad tiene un recuadro con borde dentro de otro recuadro con borde. | Se roba ancho horizontal en columnas ya angostas. | Un único contenedor de tarjeta que envuelve la información y el selector *Mover a…*. |
| **D7** | Todas las columnas del embudo se ven iguales; el estado solo se deduce leyendo el encabezado. | No hay lectura instantánea del avance comercial. | Franja superior de 3 px con color semántico por etapa. |
| **D8** | El resumen del embudo aparece sin título y visualmente parece parte de *Soporte*. | El bloque no se entiende como sección propia. | Título de sección *Resumen del embudo* sobre la tarjeta. |
| **D9** | Las barras del resumen miden lo mismo aunque los montos difieran ($8.500.000, $12.400.000, $3.200.000), y *Perdida* se pinta igual que *Ganada*. | La gráfica no informa ni distingue resultados. | Ancho proporcional al monto máximo de la fila y color por resultado. |
| **D10** | *Seguimientos vencidos*, *Actividades vencidas* y *Tickets vencidos de SLA* (todos en 1) tienen el mismo estilo neutro que *Clientes registrados*. | Un pendiente crítico no se distingue de un dato informativo. | Marca roja condicional solo cuando el valor es mayor que cero. |
| **D11** | Las cifras mezclan formatos: `66.7 %`, `80.0 h`, `4.0 / 5`. | Inconsistencia de unidades y separadores. | Formatos únicos: porcentaje sin espacio, horas con una unidad explícita y escala con separador uniforme. |
| **D12** | En Tickets, *Nuevo ticket* y *Limpiar filtros* comparten línea con etiquetas, y los cuatro selectores se apilan ocupando todo el ancho. | La barra de filtros es alta, desordenada y empuja la tabla. | *Nuevo ticket* junto al título; filtros en una sola fila horizontal con etiqueta sobre selector. |
| **D13** | La tabla recorta la columna Estado (`En esper`, `Resuelto`, `En proce`), parte el folio en tres líneas (`TKT-` / `2026-` / `0003`) y el técnico en dos. | Datos clave quedan ilegibles o ambiguos. | Tabla con desplazamiento horizontal contenido, celdas sin salto de línea y proporciones legibles. |
| **D14** | La prioridad se muestra como texto plano (`Alta`, `Media`) y el encabezado ordenado no indica el sentido. | Se pierde la señal visual usada en el Panel y el orden es adivinanza. | Pills de prioridad equivalentes a las del Panel y flecha de orden en el encabezado activo. |
| **D15** | El formulario de Clientes apila sus siete campos y deja el guardado fuera de la primera pantalla. | El usuario hace scroll para completar una tarea simple. | Grilla de dos columnas con pares de campos y descripción a todo el ancho. |
| **D16** | Los selectores vacíos muestran `--` y los campos obligatorios no se distinguen. | No se sabe qué elegir ni qué es obligatorio. | Placeholders descriptivos y asterisco de obligatorio en rojo suave. |
| **D17** | «Completada» y «Pendiente» usan el mismo verde; el badge no se alinea al extremo del encabezado. | Hay que leer el texto para distinguir estados. | Completada en verde, Pendiente en ámbar, Vencida en rojo; badge al extremo derecho. |
| **D18** | *Marcar como completada*, *Editar* y *Eliminar* parecen enlaces subrayados, del mismo color y demasiado juntos. | No hay jerarquía entre acción segura y acción destructiva. | Botones compactos, sin subrayado, separados y con jerarquía visual por variante. |
| **D19** | Los tipos de actividad aparecen como `reunion`, `llamada`, `nota`, `correo`. | Ortografía y capitalización inconsistentes con el resto de la interfaz. | `Reunión`, `Llamada`, `Nota`, `Correo`. |

## Alcance

### Incluido

- **Correcciones globales**: contraste de acciones primarias y estado activo de navegación; buscador integrado a la cabecera oscura; tipografía uniforme del menú lateral; ancho normalizado de los contenedores de Clientes, Tickets y Actividades.
- **Embudo comercial**: tarjeta en cuatro líneas alineadas a la izquierda, contenedor único sin doble borde, franja superior semántica por etapa y selector *Mover a…* dentro de la misma tarjeta.
- **Panel principal**: título *Resumen del embudo*, barras proporcionales al monto máximo, color por resultado, resaltado de KPIs críticos y formatos numéricos unificados.
- **Tickets**: *Nuevo ticket* junto al título de la vista, filtros en una fila con etiquetas sobre selectores, tabla con desplazamiento horizontal contenido, celdas sin salto de línea, pills de prioridad y flecha de orden.
- **Clientes**: formulario en grilla de dos columnas, descripción a todo el ancho, placeholders descriptivos y asterisco de obligatorio diferenciado.
- **Actividades**: badges de estado diferenciados y alineados, acciones como botones compactos con jerarquía, y capitalización correcta de los tipos.
- **Accesibilidad**: contraste WCAG AA en los pares de color tocados, foco visible conservado y señal no cromática en todos los estados (texto o icono además del color).

### Fuera de alcance

- Modelo de datos, entidades, campos, catálogos, estados, fórmulas, validaciones, `schemaVersion` y claves de almacenamiento.
- Nuevas funcionalidades de negocio, módulos, vistas, secciones o rutas.
- Backend, autenticación, permisos, sincronización, exportación, correo real o adjuntos.
- Nuevas dependencias, librerías de UI, iconos remotos, fuentes externas, CDN o frameworks de CSS.
- Rediseño del sistema de diseño vigente de `002`: esta iteración corrige y completa sus reglas, no las reemplaza.
- Tema oscuro completo, cambio de identidad de marca o cambio de paleta general.
- Drag & drop del embudo, nuevas métricas, nuevos indicadores o nuevos cálculos de negocio.
- Pruebas visuales automatizadas, capturas comparativas o auditorías con participantes reales.
- Datos de demostración nuevos o carga automática de datos.

### Supuestos de alcance

- Los valores de color y medida indicados en esta especificación son **requisitos visuales verificables**, no una prescripción de implementación: se pueden expresar con los tokens existentes siempre que el resultado medido coincida.
- Las vistas afectadas son las que ya existen: Panel, Embudo comercial, Clientes, Tickets y Actividades.
- El ancho de referencia para validar es una pantalla de escritorio de 1280 px o más; los cortes responsive existentes (`900 px` y `640 px`) se conservan.
- *Pendiente* se resuelve en **ámbar** (#F59E0B), porque el rojo queda reservado a *Vencida* y el azul ya identifica etapas abiertas del embudo.
- Donde el texto actual ya está correctamente escrito, solo se elimina el formato en mayúsculas; no se reescribe el nombre del módulo.

## Escenarios de usuario y pruebas

### US-UI-01 — Leer la interfaz sin esfuerzo (Prioridad: P1)

Como **ejecutivo comercial**, quiero que las acciones, el menú y el buscador tengan contraste y tipografía consistentes, para **usar la aplicación sin forzar la vista ni dudar de dónde estoy**.

**Por qué esta prioridad**: el contraste y la tipografía afectan todas las pantallas; sin esto, cualquier mejora puntual queda opacada.

**Prueba independiente**: abrir cada vista y medir el contraste de los botones primarios, del ítem activo del menú y del buscador; revisar que todos los módulos del menú compartan tamaño, peso y formato; comprobar que Clientes, Tickets y Actividades ocupan el ancho disponible.

**Escenarios de aceptación**:

1. **Dado** el Panel con el ítem *Panel* activo, **cuando** se inspecciona el texto del ítem, **entonces** es blanco, peso 600 y su contraste sobre el fondo verde es ≥ 4.5:1.
2. **Dado** el botón *Nuevo ticket*, **cuando** se compara con el fondo del botón, **entonces** el texto es blanco, peso 600 y el contraste es ≥ 4.5:1 en reposo, hover y foco.
3. **Dado** cualquier vista, **cuando** se enfoca el buscador de la cabecera, **entonces** su superficie es oscura (#111827), su borde es visible (#334155), el texto es claro (#F8FAFC), el placeholder es atenuado (#94A3B8) y el anillo de foco se distingue.
4. **Dado** el menú lateral, **cuando** se comparan *Clientes*, *Oportunidades*, *Panel*, *Tickets* y *Actividades*, **entonces** los cinco se muestran en formato oración, 14 px y peso 500.
5. **Dado** un escritorio de 1280 px, **cuando** se abren Clientes, Tickets y Actividades, **entonces** el contenido ocupa el ancho disponible, sin quedar encajonado a la izquierda ni recortar la mitad derecha.

### US-UI-02 — Escanear el embudo comercial (Prioridad: P1)

Como **jefe comercial**, quiero que cada tarjeta del embudo muestre título, cliente, monto y cierre en líneas separadas y que cada columna anuncie su etapa, para **leer el avance de la cartera de un vistazo**.

**Por qué esta prioridad**: el embudo es la vista de decisión comercial; hoy no se puede leer.

**Prueba independiente**: abrir el Panel con datos, revisar tres tarjetas de distintas columnas y verificar que ningún dato se concatena ni se corta a mitad de palabra, que no hay bordes anidados y que cada columna tiene su franja de color.

**Escenarios de aceptación**:

1. **Dado** una oportunidad con título, cliente, monto, fecha de cierre y ejecutivo, **cuando** se muestra su tarjeta, **entonces** el título, el cliente, el monto y la línea de cierre/ejecutivo aparecen en bloques separados, alineados a la izquierda.
2. **Dado** un título largo como *Agroindustrial*, **cuando** no cabe en el ancho de la columna, **entonces** la tarjeta crece en alto y el texto se parte solo entre palabras, nunca dentro de una palabra.
3. **Dado** cualquier tarjeta del embudo, **cuando** se inspecciona su contorno, **entonces** existe un único borde exterior y el selector *Mover a…* está dentro de ese mismo contenedor.
4. **Dado** las columnas *Nueva*, *Contactada*, *Propuesta*, *Negociación*, *Ganada* y *Perdida*, **cuando** se comparan, **entonces** todas tienen una franja superior de 3 px: azul en las tres primeras, ámbar en *Negociación*, verde en *Ganada* y rojo en *Perdida*.

### US-UI-03 — Confiar en el resumen del embudo del Panel (Prioridad: P2)

Como **gerente comercial**, quiero que el resumen del embudo tenga título, barras proporcionales y colores por resultado, y que los pendientes críticos se destaquen, para **tomar decisiones sin interpretar mal la gráfica ni pasar por alto vencimientos**.

**Por qué esta prioridad**: depende de que el embudo y el Panel ya sean legibles; aporta valor de decisión una vez resuelto lo anterior.

**Prueba independiente**: abrir el Panel con montos distintos por etapa, medir el ancho de cada barra contra el monto máximo, revisar los colores de *Ganada* y *Perdida*, provocar un vencimiento y comprobar el resaltado del KPI.

**Escenarios de aceptación**:

1. **Dado** el Panel con datos, **cuando** se recorre la sección inferior, **entonces** existe un título *Resumen del embudo* que separa esa tarjeta de *Soporte*.
2. **Dado** montos de $8.500.000, $12.400.000 y $3.200.000, **cuando** se dibujan las barras, **entonces** la mayor ocupa el 100 % del ancho de la fila y las demás son proporcionales a ella.
3. **Dado** una etapa abierta, *Ganada* y *Perdida*, **cuando** se comparan sus barras, **entonces** las abiertas son azules (#0EA5E9), *Ganada* verde (#10B981) y *Perdida* roja (#EF4444).
4. **Dado** *Seguimientos vencidos* con valor 1, **cuando** se muestra su tarjeta, **entonces** tiene franja izquierda roja de 3 px y la cifra en rojo suave (#F87171).
5. **Dado** el mismo KPI con valor 0, **cuando** se muestra, **entonces** no tiene franja ni color de alerta.
6. **Dado** los indicadores del Panel, **cuando** se leen sus cifras, **entonces** los porcentajes no llevan espacio antes del símbolo, las horas muestran su unidad y la escala se lee de forma uniforme (`50%`, `66.7%`, `80.0 h`, `4.0 / 5`).

### US-UI-04 — Filtrar y leer tickets sin perder datos (Prioridad: P2)

Como **técnico de soporte**, quiero filtrar la bandeja en una sola fila y ver folio, técnico, prioridad y estado completos, para **encontrar y comparar tickets sin adivinar valores recortados**.

**Por qué esta prioridad**: la bandeja es operativa a diario, pero su corrección no bloquea las historias P1.

**Prueba independiente**: abrir Tickets, aplicar los cuatro filtros en una fila, ordenar por prioridad dos veces y verificar que ningún badge, folio o técnico se corta.

**Escenarios de aceptación**:

1. **Dado** la vista Tickets, **cuando** se carga, **entonces** *Nuevo ticket* aparece en la esquina superior derecha, junto al título de la vista.
2. **Dado** los filtros Estado, Prioridad, Técnico y Orden, **cuando** se muestran, **entonces** cada etiqueta está encima de su selector y los cuatro filtros más *Limpiar filtros* comparten una sola fila horizontal, con salto automático solo si no caben.
3. **Dado** un ticket con folio `TKT-2026-0003`, estado *En espera*, prioridad *Alta* y técnico asignado, **cuando** se muestra en la tabla, **entonces** el folio, el técnico, la prioridad y el badge de estado se leen completos, sin cortes ni saltos de línea.
4. **Dado** un ancho de pantalla menor al de la tabla, **cuando** se desplaza horizontalmente, **entonces** solo se desplaza el contenedor de la tabla, nunca la página completa.
5. **Dado** la columna Prioridad con valores *Alta*, *Media* y *Baja*, **cuando** se muestran, **entonces** usan las mismas pills de color del Panel (rojo, ámbar, gris) y no texto plano.
6. **Dado** la tabla ordenada por Prioridad, **cuando** se revisa el encabezado, **entonces** muestra una flecha ↓ o ↑ coherente con el sentido, y la flecha cambia al invertir el orden.

### US-UI-05 — Registrar clientes y actividades con menos fricción (Prioridad: P3)

Como **ejecutivo comercial**, quiero completar el formulario de Clientes en dos columnas, reconocer los campos obligatorios y distinguir las acciones de una actividad, para **guardar rápido y sin errores de interpretación**.

**Por qué esta prioridad**: mejora la captura diaria; se implementa al final sin bloquear las correcciones de lectura.

**Prueba independiente**: abrir el alta de Clientes en 1366 × 768, comprobar que el guardado es visible sin scroll, revisar los selectores vacíos y el asterisco; luego abrir Actividades y comparar los tres estados y las tres acciones.

**Escenarios de aceptación**:

1. **Dado** el formulario de Clientes, **cuando** se abre, **entonces** Nombre y Código comparten fila, Tipo y Próximo contacto comparten fila, Correo electrónico y Teléfono comparten fila, y Descripción ocupa las dos columnas.
2. **Dado** una pantalla de 1366 × 768, **cuando** se abre el formulario de Clientes, **entonces** el botón de guardar es visible sin desplazamiento vertical.
3. **Dado** un selector vacío, **cuando** se despliega, **entonces** ofrece un texto descriptivo (*Seleccionar tipo…*, *Seleccionar responsable…*) en lugar de `--`.
4. **Dado** un campo obligatorio, **cuando** se muestra su etiqueta, **entonces** el asterisco se distingue en rojo suave (#F87171).
5. **Dado** una actividad *Completada*, una *Pendiente* y una *Vencida*, **cuando** se comparan sus badges, **entonces** son verde (#10B981), ámbar (#F59E0B) y rojo (#EF4444) respectivamente, con etiqueta textual.
6. **Dado** el encabezado de una actividad, **cuando** se muestra su estado, **entonces** el badge se alinea al extremo derecho del encabezado.
7. **Dado** las acciones de una actividad, **cuando** se muestran, **entonces** aparecen como botones compactos sin subrayado, separados entre sí: *Marcar como completada* con fondo turquesa sutil, *Editar* neutro con borde, *Eliminar* en rojo suave.
8. **Dado** una actividad de tipo reunión, llamada, nota o correo, **cuando** se muestra su metadato, **entonces** se lee `Reunión`, `Llamada`, `Nota` o `Correo`.

### Casos límite

- **KPI crítico en cero**: no recibe franja ni color de alerta; vuelve al estilo neutro sin dejar de mostrar `0`.
- **Sin oportunidades**: el resumen del embudo muestra su estado vacío o sus filas en cero sin barras, sin `NaN` y sin divisiones por cero. Si el monto máximo es cero, ninguna barra se dibuja con ancho distinto de cero.
- **Oportunidad sin ejecutivo o sin fecha de cierre**: la cuarta línea de la tarjeta muestra solo los datos disponibles; no aparece un separador huérfano ni el texto `undefined`.
- **Título o cliente muy largos**: la tarjeta crece en alto y el texto se parte entre palabras; nunca se recorta el contenido ni se parte una palabra.
- **Columna del embudo muy angosta**: la tarjeta conserva el orden de líneas y el selector *Mover a…* sigue siendo accesible y legible.
- **Tabla de tickets sin resultados**: se mantiene el estado vacío y las acciones de filtros; la tabla no se muestra con encabezados sin filas.
- **Asunto muy largo**: se muestra en su columna con un ancho mínimo legible de 220 px y puede envolver; no empuja ni recorta las demás columnas.
- **Filas con datos faltantes**: prioridad o técnico ausentes se muestran como texto atenuado, sin pill de color inventada y sin romper la alineación.
- **Menú lateral ya en formato oración**: el cambio elimina el formato en mayúsculas; no altera el texto ni el orden de los módulos.
- **Pantalla angosta**: los filtros de Tickets pueden saltar de línea y el formulario de Clientes pasa a una columna; ningún control queda inaccesible ni fuera del área visible.
- **Actividad vencida y pendiente a la vez**: prevalece el estado *Vencida*; no se muestran dos badges contradictorios.
- **Actividad completada sin acciones destructivas**: *Marcar como completada* desaparece o queda inutilizable; *Editar* y *Eliminar* conservan su jerarquía.
- **Foco por teclado**: todos los botones y badges interactivos conservan un anillo de foco visible sobre el nuevo fondo; el cambio de contraste no lo elimina.
- **Datos existentes**: ningún ajuste visual altera registros, totales ni el contenido almacenado.

## Requisitos

### Acciones primarias y navegación (FR-UI-001 a FR-UI-004)

- **FR-UI-001**: Las acciones primarias —*Nuevo Cliente*, *Nuevo ticket*, *Registrar actividad* y cualquier otra acción principal existente— DEBEN mostrar texto blanco puro (#FFFFFF) con peso 600 sobre el verde de marca (#0D9488 o #0F766E), alcanzando un contraste ≥ 4.5:1 en reposo, hover, foco y estado deshabilitado perceptible. NO DEBEN usar texto oscuro sobre el verde.
- **FR-UI-002**: El ítem activo de la navegación lateral DEBE usar el mismo tratamiento de texto blanco y peso 600 sobre el verde de marca, con contraste ≥ 4.5:1, y DEBE conservar una señal no cromática de selección (posición, indicador o `aria-current`). NO DEBE haber más de un ítem activo a la vez.
- **FR-UI-003**: El buscador global de la cabecera DEBE presentar superficie oscura (#111827), borde de 1 px (#334155), texto claro (#F8FAFC) y placeholder atenuado (#94A3B8), coherente con la cabecera oscura. DEBE conservar un anillo de foco visible con contraste ≥ 3:1 y NO DEBE mostrar fondo blanco o gris claro en ningún estado.
- **FR-UI-004**: Los módulos del menú lateral DEBEN compartir tamaño de 14 px, peso 500 y formato oración. NO DEBEN usar mayúsculas forzadas en los elementos desplegables ni en sus encabezados.

### Contenedores y composición (FR-UI-005 a FR-UI-006)

- **FR-UI-005**: Las vistas de Clientes y Actividades DEBEN ocupar el ancho disponible con un máximo de 1200 px, centradas o alineadas de forma consistente con el Panel y el Embudo. NO DEBEN quedar encajonadas al 45 %–60 % del ancho ni recortar contenido.
- **FR-UI-006**: La vista de Tickets DEBE ocupar el ancho completo disponible, sin un máximo que fuerce recortes, y su tabla DEBE vivir en un contenedor con desplazamiento horizontal propio cuando el ancho no alcance.

### Embudo comercial (FR-UI-007 a FR-UI-011)

- **FR-UI-007**: Cada tarjeta de oportunidad DEBE presentar cuatro bloques alineados a la izquierda y separados: título (14 px, peso 600, #F8FAFC), cliente (13 px, #94A3B8), monto (14 px, peso 600, #E2E8F0) y cierre/ejecutivo (12 px, #64748B). Los bloques NO DEBEN concatenarse en una sola línea ni centrarse.
- **FR-UI-008**: La tarjeta DEBE partir el texto solo entre palabras; NO DEBE partir palabras a mitad ni usar guiones automáticos que produzcan lecturas como `Agroindu-strial`.
- **FR-UI-009**: Cada oportunidad DEBE tener un único contenedor con borde, relleno de 12 px y radio de 8 px, que envuelva tanto la información como el selector *Mover a…*. NO DEBE existir un recuadro con borde dentro de otro recuadro con borde.
- **FR-UI-010**: Cada columna del embudo DEBE mostrar una franja superior de 3 px con el color de su etapa: azul #38BDF8 en *Nueva*, *Contactada* y *Propuesta*; ámbar #F59E0B en *Negociación*; verde #10B981 en *Ganada*; rojo #EF4444 en *Perdida*. El nombre de la etapa SIEMPRE permanece visible como texto, por lo que el color no es la única señal.
- **FR-UI-011**: El selector *Mover a…* DEBE conservar su comportamiento actual de cambio de etapa; esta iteración solo cambia su presentación, no sus transiciones ni validaciones.

### Panel y resumen del embudo (FR-UI-012 a FR-UI-016)

- **FR-UI-012**: El resumen del embudo DEBE llevar un título de sección *Resumen del embudo* visible encima de su tarjeta, separado de la sección *Soporte*, con la misma jerarquía de títulos de sección del Panel.
- **FR-UI-013**: Cada barra del resumen DEBE calcular su ancho como `(monto de la etapa / monto máximo de la fila) × 100 %` sobre el ancho disponible de la fila. La etapa con el monto mayor DEBE ocupar el 100 %; si el monto máximo es cero, todas las barras miden cero sin producir valores inválidos.
- **FR-UI-014**: El color de cada barra DEBE corresponder al resultado de la etapa: azul #0EA5E9 para las etapas abiertas, verde #10B981 para *Ganada* y rojo #EF4444 para *Perdida*. *Perdida* NO DEBE compartir el color de *Ganada*.
- **FR-UI-015**: Los KPIs *Seguimientos vencidos*, *Actividades vencidas* y *Tickets vencidos de SLA* DEBEN aplicar, solo cuando su valor sea mayor que cero, una franja izquierda de 3 px #EF4444 y el color #F87171 en la cifra. Con valor cero DEBEN conservar el estilo neutro del resto de KPIs.
- **FR-UI-016**: Las cifras del Panel DEBEN usar un formato único y consistente: porcentajes sin espacio antes del símbolo (`50%`, `66.7%`), duración con una unidad explícita y un espacio (`80.0 h`) y escala con separador espaciado (`4.0 / 5`). NO DEBEN aparecer formatos mezclados como `66.7 %` ni unidades ausentes como `80.0`.

### Tickets (FR-UI-017 a FR-UI-021)

- **FR-UI-017**: La acción *Nuevo ticket* DEBE ubicarse en la esquina superior derecha de la vista, junto al título, y NO DEBE compartir fila con etiquetas de filtro ni con *Limpiar filtros*.
- **FR-UI-018**: Cada filtro DEBE agrupar su etiqueta encima de su selector, en un bloque vertical con 4 px de separación. Los cuatro filtros y *Limpiar filtros* DEBEN compartir una única fila horizontal con 12 px de separación y alineación inferior, permitiendo salto de línea solo cuando el ancho no alcance.
- **FR-UI-019**: La tabla de tickets DEBE vivir en un contenedor con desplazamiento horizontal propio y el contenedor padre DEBE ocupar el ancho completo. Las celdas de Folio, Técnico y Prioridad y los badges de Estado NO DEBEN partirse en varias líneas; el Asunto DEBE tener un ancho mínimo de 220 px.
- **FR-UI-020**: La prioridad DEBE mostrarse con las mismas pills de color del Panel —Alta rojo, Media ámbar, Baja gris— con etiqueta textual, en lugar de texto plano. El color no es la única señal.
- **FR-UI-021**: El encabezado de la columna ordenada DEBE indicar el sentido con una flecha ↓ o ↑ junto a la etiqueta. La flecha DEBE cambiar al invertir el orden y NO DEBE aparecer en columnas no ordenadas.

### Formularios de Clientes (FR-UI-022 a FR-UI-024)

- **FR-UI-022**: El formulario de Clientes DEBE organizarse en una grilla de dos columnas con 16 px de separación: Nombre + Código, Tipo + Próximo contacto, Correo electrónico + Teléfono, y Descripción ocupando las dos columnas. En pantallas angostas DEBE colapsar a una columna sin perder campos.
- **FR-UI-023**: Los selectores vacíos DEBEN mostrar textos descriptivos (*Seleccionar tipo…*, *Seleccionar responsable…* y equivalentes) en lugar de `--`, sin alterar el valor enviado ni las validaciones existentes.
- **FR-UI-024**: El asterisco de los campos obligatorios DEBE mostrarse en rojo suave (#F87171) y DEBE acompañar siempre a la etiqueta del campo, no solo al placeholder.

### Actividades registradas (FR-UI-025 a FR-UI-028)

- **FR-UI-025**: Los badges de estado de actividad DEBEN diferenciarse: *Completada* en verde #10B981, *Pendiente* en ámbar #F59E0B y *Vencida* en rojo #EF4444, siempre con etiqueta textual y contraste AA. Una actividad vencida NO DEBE mostrar simultáneamente *Pendiente* y *Vencida*.
- **FR-UI-026**: El encabezado de cada actividad DEBE alinear su badge de estado al extremo derecho, manteniendo el título al inicio de la fila.
- **FR-UI-027**: Las acciones *Marcar como completada*, *Editar* y *Eliminar* DEBEN presentarse como botones compactos (relleno 4×10 px, radio 6 px, 13 px), sin subrayado y separados por 8 px. *Marcar como completada* DEBE usar un fondo turquesa sutil; *Editar* un estilo neutro (#CBD5E1) con borde sutil; *Eliminar* rojo suave (#F87171). La jerarquía destructiva DEBE ser reconocible sin leer el texto.
- **FR-UI-028**: Los tipos de actividad DEBEN mostrarse capitalizados y con tilde: `Reunión`, `Llamada`, `Nota` y `Correo`, en todos los lugares donde aparezcan (lista, detalle, formulario y metadatos).

### Calidad transversal (NFR-UI-001 a NFR-UI-006)

- **NFR-UI-001**: Todos los pares texto/fondo tocados por esta iteración DEBEN alcanzar contraste WCAG AA (≥ 4.5:1 para texto normal, ≥ 3:1 para texto grande y elementos de foco).
- **NFR-UI-002**: Los cambios DEBEN conservar la navegación por teclado, los nombres accesibles, el foco visible y el orden de tabulación existentes.
- **NFR-UI-003**: Ningún cambio visual DEBE alterar datos almacenados, totales, fórmulas, validaciones ni el esquema de persistencia.
- **NFR-UI-004**: Los cambios DEBEN respetar `prefers-reduced-motion`: ninguna transición nueva se ejecuta cuando el usuario pide movimiento reducido.
- **NFR-UI-005**: La interfaz NO DEBE generar desplazamiento horizontal de página en escritorio; el único desplazamiento horizontal permitido es el interno de la tabla de tickets y el de una tabla entre 640 px y 900 px.
- **NFR-UI-006**: Los estilos DEBEN seguir el sistema de tokens y escalas vigente (tipografía de cinco pasos, espaciado en base 8 px, colores consumidos como tokens); los valores puntuales de esta especificación pueden registrarse como tokens nuevos cuando sean necesarios.

### Entidades y datos

Esta iteración **no crea ni modifica entidades, campos ni datos persistentes**. Las únicas estructuras tocadas son vistas derivadas que ya existen:

- **Resumen por etapa del embudo**: monto y resultado por etapa, calculados desde las oportunidades existentes; no se persiste.
- **Indicadores críticos del Panel**: los tres KPIs de vencimientos ya existentes; solo cambia su presentación condicional.
- **Badge de estado de actividad**: derivado del estado y la fecha de la actividad; no se guarda un estado nuevo.

## Criterios de éxito

### Resultados medibles

- **SC-UI-001**: El 100 % de las acciones primarias y del ítem activo del menú alcanza contraste ≥ 4.5:1 medido sobre su fondo real, en reposo, hover y foco.
- **SC-UI-002**: El 100 % de los módulos del menú lateral comparte tamaño, peso y formato oración; no queda ningún módulo en mayúsculas forzadas.
- **SC-UI-003**: El buscador de la cabecera muestra superficie oscura, borde, texto y placeholder en los tonos indicados en todas las vistas, sin ningún estado con fondo claro.
- **SC-UI-004**: En un escritorio de 1280 px, Clientes y Actividades usan al menos el 95 % del ancho disponible hasta 1200 px, y Tickets usa el 100 %; ninguna vista queda por debajo del 60 % del ancho.
- **SC-UI-005**: El 100 % de las tarjetas del embudo muestra sus cuatro datos en líneas separadas y ningún texto se parte a mitad de palabra en anchos de 1280 px y 1024 px.
- **SC-UI-006**: Ninguna tarjeta del embudo presenta más de un borde exterior; el selector *Mover a…* queda dentro del contenedor único.
- **SC-UI-007**: Las seis columnas del embudo muestran su franja superior de 3 px con el color semántico correspondiente, verificable por inspección.
- **SC-UI-008**: El ancho de cada barra del resumen coincide con `monto / monto máximo` con una tolerancia de ±2 puntos porcentuales; la barra mayor ocupa el 100 % de la fila.
- **SC-UI-009**: *Ganada* y *Perdida* se distinguen por color en el 100 % de los casos, y ninguna etapa abierta comparte color con un resultado cerrado.
- **SC-UI-010**: Los tres KPIs críticos cambian de estilo en el mismo render en que su valor pasa de 0 a mayor que 0, y vuelven al estilo neutro al volver a 0.
- **SC-UI-011**: El 100 % de las cifras del Panel cumple los patrones `50%`, `66.7%`, `80.0 h` y `4.0 / 5`; no aparecen espacios antes de `%` ni unidades ausentes.
- **SC-UI-012**: La vista de Tickets muestra *Nuevo ticket* junto al título y los cuatro filtros más *Limpiar filtros* en una sola fila en un escritorio de 1280 px.
- **SC-UI-013**: En la tabla de tickets, el 100 % de los folios, técnicos, prioridades y badges de estado se lee completo, sin cortes ni saltos de línea, en un escritorio de 1280 px.
- **SC-UI-014**: El indicador de orden aparece solo en la columna ordenada y se invierte en el mismo clic que invierte el orden.
- **SC-UI-015**: En 1366 × 768, el formulario de Clientes muestra su botón de guardar sin desplazamiento vertical, y la descripción ocupa las dos columnas.
- **SC-UI-016**: El 100 % de los selectores vacíos muestra un texto descriptivo y el 100 % de los campos obligatorios muestra su asterisco en rojo suave.
- **SC-UI-017**: Los tres estados de actividad se distinguen por color y etiqueta en el 100 % de los casos, y los tres tipos se leen capitalizados y con tilde.
- **SC-UI-018**: Las tres acciones de una actividad se distinguen entre sí por variante visual, no tienen subrayado y mantienen al menos 8 px de separación.
- **SC-UI-019**: La suite de pruebas existente sigue aprobando sin regresiones y no se modifica ningún dato almacenado ni el esquema de persistencia.
- **SC-UI-020**: Una persona que recorre Panel, Embudo, Clientes, Tickets y Actividades completa el recorrido sin encontrar texto recortado, contraste bajo ni controles fuera del área visible.

## Supuestos

- La aplicación sigue siendo una demo local de una sola empresa, un navegador y CLP, sin backend ni autenticación.
- Los datos de validación son los ya existentes o los que el equipo cargue manualmente; esta iteración no crea un conjunto de demostración nuevo.
- La validación de contraste y de proporciones es manual y por inspección, coherente con las iteraciones anteriores; no se incorporan herramientas de auditoría automatizada.
- Los cortes responsive vigentes (`900 px` para navegación y `640 px` para tabla/drawer) se mantienen y esta iteración no introduce cortes nuevos.
- El verde de marca se conserva; lo que cambia es el color del texto que se apoya sobre él, no la identidad cromática del producto.
- Los valores exactos de color, tamaño y separación provienen del diagnóstico del usuario y se consideran requisitos de aceptación, no sugerencias.
- *Pendiente* se resuelve en ámbar por decisión de diseño; si el equipo prefiere azul, el cambio es de un solo token y no altera el resto de la especificación.
- Las mejoras descritas se aplican a las vistas existentes; cualquier pantalla nueva o rediseño estructural queda para una iteración posterior.
