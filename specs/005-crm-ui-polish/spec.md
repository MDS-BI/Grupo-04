# Especificación de la funcionalidad: Pulido visual y consistencia del CRM

**Rama de la funcionalidad**: `main` (sin ramas secundarias, según la instrucción del curso)

**Creada**: 2026-11-29

**Estado**: Implementado; verificación final pendiente (T056–T058)

**Iteración**: sexta iteración de interfaz, sobre el CRM ya implementado (`001` a `004`)

**Ampliación**: 2026-11-29 — selector de tema claro/oscuro (US-UI-06)

**Especificaciones relacionadas**: [Módulo CRM](../001-crm-module/spec.md), [Rediseño de interfaz](../002-crm-ui-refresh/spec.md), [Campañas y partidas](../003-crm-campanas/spec.md), [Ticket de post-venta](../004-ticket-postventa/spec.md)

**Entrada**: Descripción del usuario: «Correcciones globales de contraste, buscador, tipografía del menú y ancho de contenedores; separación y alineación de los datos de las tarjetas del embudo; título, escala y color del resumen del embudo en el Panel; reorganización de filtros y legibilidad de la tabla de Tickets; formulario de Clientes en dos columnas; y diferenciación de estados y acciones en Actividades registradas».

**Ampliación solicitada**: «Agregar al spec 005 todo lo necesario para implementar un selector de modo claro/oscuro. La preferencia debe guardarse en una clave independiente de `localStorage` (`crm:theme` con valores `"dark"` o `"light"`), sin alterar el esquema comercial `v5` ni las migraciones. El modo oscuro actual queda como predeterminado si no hay preferencia guardada. Las variables CSS `[data-theme="light"]` y `[data-theme="dark"]` deben aplicarse en toda la interfaz —Panel, Clientes, Oportunidades, Tickets, Campañas, modales y banners— con buen contraste de texto y bordes».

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
- No existe un control dentro de la aplicación para elegir entre modo claro y oscuro: la apariencia la decide el sistema operativo.
- Sin una preferencia guardada, la demo puede abrir en claro aunque el producto se haya diseñado y validado en oscuro; además, la elección no se conserva entre sesiones.

Esta iteración **no agrega funcionalidad de negocio**. Corrige legibilidad, jerarquía y consistencia para que el producto existente se pueda usar y demostrar sin fricción visual. La ampliación del tema agrega únicamente una preferencia local de presentación: no crea entidades, campos ni reglas comerciales.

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
| **D20** | No hay un control visible para cambiar entre modo claro y oscuro; el tema lo decide el sistema operativo. | El usuario no puede elegir la apariencia que necesita en cada entorno. | Selector de dos estados, visible y accesible en la cabecera de todas las vistas. |
| **D21** | Sin preferencia guardada, la interfaz hereda el tema del sistema; puede abrir en claro aunque la demo se haya preparado en oscuro. | La primera impresión y la legibilidad dependen del equipo, no del producto. | Sin preferencia válida, la interfaz abre siempre en modo oscuro. |
| **D22** | El tema oscuro se activa solo con `prefers-color-scheme`; no existe un ámbito explícito que permita forzar claro u oscuro. | No se puede ofrecer una elección estable ni probar ambos temas de forma determinista. | Paletas completas bajo `[data-theme="light"]` y `[data-theme="dark"]` aplicadas a toda la interfaz. |
| **D23** | Modales, banners, Campañas y tableros dependen de tokens globales, pero no hay una verificación de que todos respondan al tema activo. | Una superficie puede quedar con texto o borde ilegible al cambiar de tema. | Todas las superficies consumen las variables del tema activo, con contraste de texto y bordes verificado. |
| **D24** | No existe un criterio de persistencia separado del esquema comercial. | Guardar la preferencia podría confundirse con datos del CRM o con una migración. | Clave independiente `crm:theme`, fuera del esquema `v5` y de las migraciones existentes. |

## Alcance

### Incluido

- **Correcciones globales**: contraste de acciones primarias y estado activo de navegación; buscador integrado a la cabecera oscura; tipografía uniforme del menú lateral; ancho normalizado de los contenedores de Clientes, Tickets y Actividades.
- **Embudo comercial**: tarjeta en cuatro líneas alineadas a la izquierda, contenedor único sin doble borde, franja superior semántica por etapa y selector *Mover a…* dentro de la misma tarjeta.
- **Panel principal**: título *Resumen del embudo*, barras proporcionales al monto máximo, color por resultado, resaltado de KPIs críticos y formatos numéricos unificados.
- **Tickets**: *Nuevo ticket* junto al título de la vista, filtros en una fila con etiquetas sobre selectores, tabla con desplazamiento horizontal contenido, celdas sin salto de línea, pills de prioridad y flecha de orden.
- **Clientes**: formulario en grilla de dos columnas, descripción a todo el ancho, placeholders descriptivos y asterisco de obligatorio diferenciado.
- **Actividades**: badges de estado diferenciados y alineados, acciones como botones compactos con jerarquía, y capitalización correcta de los tipos.
- **Tema claro/oscuro**: selector de dos estados en la cabecera, modo oscuro como predeterminado, preferencia persistente en `crm:theme`, paletas completas bajo `[data-theme="light"]` y `[data-theme="dark"]`, y cobertura de Panel, Clientes, Oportunidades, Tickets, Campañas, Actividades, modales, cajones y banners.
- **Accesibilidad**: contraste WCAG AA en los pares de color tocados, foco visible conservado y señal no cromática en todos los estados (texto o icono además del color).

### Fuera de alcance

- Modelo de datos comercial, entidades, campos, catálogos, estados, fórmulas, validaciones, `schemaVersion` y claves de almacenamiento comercial (`erp_base_module:*`).
- Nuevas funcionalidades de negocio, módulos, vistas, secciones o rutas.
- Backend, autenticación, permisos, sincronización, exportación, correo real o adjuntos.
- Nuevas dependencias, librerías de UI, iconos remotos, fuentes externas, CDN o frameworks de CSS.
- Rediseño del sistema de diseño vigente de `002`: esta iteración corrige y completa sus reglas, no las reemplaza.
- Temas automáticos por horario o por sistema operativo, más de dos temas, modo de alto contraste, temas personalizados por usuario o empresa, y sincronización del tema entre dispositivos.
- Cambio de identidad de marca, de la paleta de acento o de la estructura del chrome; el modo claro cambia las superficies de contenido, no la identidad visual.
- Sincronización en vivo del tema entre pestañas abiertas; la preferencia se aplica al abrir o recargar cada pestaña.
- Drag & drop del embudo, nuevas métricas, nuevos indicadores o nuevos cálculos de negocio.
- Pruebas visuales automatizadas, capturas comparativas o auditorías con participantes reales.
- Datos de demostración nuevos o carga automática de datos.

### Supuestos de alcance

- Los valores de color y medida indicados en esta especificación son **requisitos visuales verificables**, no una prescripción de implementación: se pueden expresar con los tokens existentes siempre que el resultado medido coincida.
- Las vistas afectadas son las que ya existen: Panel, Embudo comercial, Clientes, Oportunidades, Tickets, Campañas, Actividades y Papelera, además de modales, cajones y banners. Las correcciones de lectura de `US-UI-01` a `US-UI-05` se concentran en Panel, Embudo, Clientes, Tickets y Actividades; el tema cubre toda la aplicación.
- El ancho de referencia para validar es una pantalla de escritorio de 1280 px o más; los cortes responsive existentes (`900 px` y `640 px`) se conservan.
- *Pendiente* se resuelve en **ámbar** (#F59E0B), porque el rojo queda reservado a *Vencida* y el azul ya identifica etapas abiertas del embudo.
- Donde el texto actual ya está correctamente escrito, solo se elimina el formato en mayúsculas; no se reescribe el nombre del módulo.
- La preferencia de tema es local al navegador y al perfil: no viaja con los datos comerciales, no se sincroniza entre dispositivos y no se asocia a un cliente ni a un usuario del CRM.
- `crm:theme` es la única clave nueva de `localStorage`; las claves `erp_base_module:*`, el `schemaVersion` `v5` y las migraciones existentes no se tocan.
- Si `crm:theme` falta, está vacía, contiene otro valor o no se puede leer, la interfaz usa **oscuro** como valor seguro.
- La cabecera y el menú lateral conservan su identidad oscura de marca en ambos temas; el modo claro afecta las superficies de contenido, tarjetas, tablas, formularios, modales, cajones y banners. Todos esos elementos consumen variables del tema activo.
- La elección explícita del usuario prevalece sobre `prefers-color-scheme`; el sistema operativo no vuelve a decidir el tema mientras exista una preferencia válida.
- El selector se prueba en escritorio y en pantalla angosta; en anchos reducidos puede mostrar solo iconos, pero conserva nombre accesible y estado.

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

### US-UI-06 — Elegir el modo de lectura de la interfaz (Prioridad: P2)

Como **usuario del CRM**, quiero elegir entre modo claro y oscuro desde la cabecera, con mi elección recordada, para **leer la aplicación cómodamente en entornos de luz distinta sin depender de la configuración del sistema operativo**.

**Por qué esta prioridad**: la preferencia afecta todas las pantallas y la demo se presenta en oscuro; se entrega después de las correcciones de lectura, pero antes del cierre de la iteración porque condiciona la validación visual de todas las vistas.

**Prueba independiente**: abrir la aplicación en un perfil sin preferencia y comprobar que inicia en oscuro; cambiar a claro y recorrer Panel, Clientes, Oportunidades, Tickets y Campañas; abrir un modal, un cajón y un banner; recargar y confirmar que la elección se conserva; inspeccionar `crm:theme`; probar un valor inválido y un almacenamiento no disponible.

**Escenarios de aceptación**:

1. **Dado** un navegador sin `crm:theme`, **cuando** se abre la aplicación, **entonces** la raíz del documento declara el tema oscuro, la paleta oscura se aplica desde el primer pintado y el selector muestra *Oscuro* como opción activa.
2. **Dado** el tema oscuro activo, **cuando** se elige *Claro*, **entonces** la interfaz cambia de inmediato sin recargar, `crm:theme` queda en `"light"` y el selector muestra *Claro* como opción activa.
3. **Dado** `crm:theme = "light"`, **cuando** se recarga la aplicación, **entonces** vuelve a abrir en claro, sin destello de la paleta oscura y con el selector en *Claro*.
4. **Dado** cualquiera de las vistas Panel, Clientes, Oportunidades, Tickets y Campañas, **cuando** se cambia el tema, **entonces** fondos, superficies, texto, bordes, tablas, formularios y estados vacíos usan la paleta activa y mantienen contraste AA.
5. **Dado** un modal, un cajón de edición o un banner de advertencia, **cuando** se abre con un tema activo, **entonces** hereda ese tema y no muestra texto oscuro sobre fondo oscuro ni texto claro sobre fondo claro.
6. **Dado** `crm:theme` con un valor inválido o un `localStorage` que lanza error, **cuando** se abre o se usa la aplicación, **entonces** se aplica oscuro, el selector sigue siendo operable y no aparece un error bloqueante.
7. **Dado** el selector de tema, **cuando** se recorre con Tab y se activa con Enter o Espacio, **entonces** recibe foco visible, anuncia su nombre y estado, y cambia el tema sin perder el contexto de la vista ni los datos en curso.
8. **Dado** un recorrido de diez cambios de tema, **cuando** se comparan las claves de `localStorage` antes y después, **entonces** solo aparece o cambia `crm:theme`; `schemaVersion` sigue en `v5`, las claves `erp_base_module:*` no cambian y no se ejecuta ninguna migración.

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
- **Preferencia ausente o inválida**: si `crm:theme` no existe, está vacía, contiene `"system"`, mayúsculas, JSON u otro valor, se usa oscuro; el valor inválido no se interpreta como una tercera opción.
- **Almacenamiento no disponible**: si leer o escribir `crm:theme` lanza una excepción (modo privado, cuota, permisos), la aplicación abre en oscuro y permite cambiar de tema en memoria durante la sesión; no se muestra un error de almacenamiento comercial.
- **Primer pintado**: la paleta correcta se aplica antes de mostrar contenido; no se acepta un destello visible del tema contrario al recargar.
- **Sistema operativo en sentido contrario**: un sistema en claro no fuerza el modo claro si la preferencia guardada es oscura, y viceversa; la elección explícita prevalece.
- **Cambio de tema con un modal abierto**: el cambio no cierra ni re-renderiza un overlay abierto; si el selector queda detrás del velo y no es alcanzable, el tema se cambia al cerrarlo y el siguiente overlay usa el tema vigente.
- **Pantalla angosta**: el selector puede reducirse a iconos, pero conserva nombre accesible, estado, foco visible y área táctil suficiente; no se solapa con el buscador ni con la acción principal.
- **Movimiento reducido**: el cambio de tema no ejecuta una transición nueva cuando el usuario prefiere movimiento reducido.
- **Campañas, banners y estados vacíos**: las tarjetas de campaña, los banners de almacenamiento/migración y los estados vacíos usan la paleta activa; ningún texto o borde desaparece por falta de token.
- **Datos existentes**: ningún ajuste visual altera registros, totales ni el contenido almacenado. La preferencia de tema no se guarda dentro del esquema comercial ni cuenta como operación del CRM.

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

### Tema claro/oscuro (FR-UI-029 a FR-UI-035)

- **FR-UI-029**: La cabecera DEBE ofrecer un selector de tema de dos estados —*Claro* y *Oscuro*— visible en todas las vistas. El estado activo DEBE ser reconocible por texto o icono además del color, y el control DEBE ser operable con teclado (Tab, Enter y Espacio), conservar foco visible y exponer nombre accesible y estado (`aria-pressed` o equivalente) a tecnologías de asistencia.
- **FR-UI-030**: Si no existe una preferencia válida, la interfaz DEBE abrir en modo **oscuro**. La preferencia DEBE guardarse en la clave independiente `crm:theme` con los valores exactos `"dark"` o `"light"`; cualquier otro valor, ausencia o error de lectura DEBE resolverse como oscuro.
- **FR-UI-031**: El tema DEBE aplicarse como atributo `data-theme="light"` o `data-theme="dark"` sobre la raíz del documento y DEBE quedar aplicado antes del primer pintado. El cambio DEBE ser inmediato, sin recargar la página, sin perder el estado de la vista, filtros, formularios o modales, y DEBE persistir al recargar.
- **FR-UI-032**: Las paletas DEBEN declararse completas bajo los selectores `[data-theme="light"]` y `[data-theme="dark"]`, incluyendo fondo, superficie, superficie de campo, texto, texto atenuado, bordes, acento, estados de éxito/aviso/peligro, chrome, sidebar, overlays y sombras. Las vistas y componentes NO DEBEN introducir colores fijos por vista que ignoren el tema activo.
- **FR-UI-033**: En ambos temas, el texto normal DEBE alcanzar contraste ≥ 4.5:1 sobre su fondo real; el texto grande y los elementos no textuales DEBEN alcanzar ≥ 3:1. Los bordes de controles interactivos (campos, selectores, botones secundarios y selector de tema) y los anillos de foco DEBEN alcanzar ≥ 3:1; los bordes estructurales de tarjetas, tablas y separadores DEBEN permanecer visibles en ambos temas. Ningún texto o borde puede desaparecer por cambiar de tema.
- **FR-UI-034**: El tema activo DEBE aplicarse a Panel, Clientes, Oportunidades, Tickets, Campañas, Actividades, Papelera, modales, cajones, banners de almacenamiento y migración, estados vacíos, tablas, formularios y tarjetas del embudo. Una superficie abierta después del cambio DEBE usar el tema vigente.
- **FR-UI-035**: La preferencia de tema DEBE ser independiente del esquema comercial: NO DEBE modificar `schemaVersion` `v5`, las claves `erp_base_module:*`, las migraciones, los registros, los totales ni las validaciones. Si `localStorage` no está disponible, el cambio de tema DEBE seguir funcionando en memoria sin bloquear la aplicación.

### Calidad transversal (NFR-UI-001 a NFR-UI-009)

- **NFR-UI-001**: Todos los pares texto/fondo tocados por esta iteración DEBEN alcanzar contraste WCAG AA (≥ 4.5:1 para texto normal, ≥ 3:1 para texto grande y elementos de foco).
- **NFR-UI-002**: Los cambios DEBEN conservar la navegación por teclado, los nombres accesibles, el foco visible y el orden de tabulación existentes.
- **NFR-UI-003**: Ningún cambio visual DEBE alterar datos almacenados, totales, fórmulas, validaciones ni el esquema de persistencia. La única escritura nueva permitida es `crm:theme`, que no forma parte del esquema comercial ni de las migraciones.
- **NFR-UI-004**: Los cambios DEBEN respetar `prefers-reduced-motion`: ninguna transición nueva se ejecuta cuando el usuario pide movimiento reducido.
- **NFR-UI-005**: La interfaz NO DEBE generar desplazamiento horizontal de página en escritorio; el único desplazamiento horizontal permitido es el interno de la tabla de tickets y el de una tabla entre 640 px y 900 px.
- **NFR-UI-006**: Los estilos DEBEN seguir el sistema de tokens y escalas vigente (tipografía de cinco pasos, espaciado en base 8 px, colores consumidos como tokens); los valores puntuales de esta especificación pueden registrarse como tokens nuevos cuando sean necesarios.
- **NFR-UI-007**: La paleta del tema elegido DEBE estar aplicada antes del primer pintado; no se acepta un destello perceptible del tema contrario al abrir o recargar.
- **NFR-UI-008**: El selector de tema DEBE conservar el orden de tabulación, el foco visible, el nombre accesible y el estado anunciado; el cambio de tema NO DEBE mover el foco ni cerrar overlays.
- **NFR-UI-009**: El cambio de tema DEBE completarse sin recargar ni bloquear la interfaz; en un equipo de referencia, el nuevo tema debe verse en el mismo ciclo de interacción y no debe ejecutar trabajo de datos.

### Entidades y datos

Esta iteración **no crea ni modifica entidades, campos ni datos comerciales persistentes**. Las vistas derivadas que ya existen siguen sin persistirse:

- **Resumen por etapa del embudo**: monto y resultado por etapa, calculados desde las oportunidades existentes; no se persiste.
- **Indicadores críticos del Panel**: los tres KPIs de vencimientos ya existentes; solo cambia su presentación condicional.
- **Badge de estado de actividad**: derivado del estado y la fecha de la actividad; no se guarda un estado nuevo.

La ampliación del tema agrega una única **preferencia local de presentación**:

- **ThemePreference**: valor `"dark"` o `"light"` guardado en la clave `crm:theme` de `localStorage`. No es una entidad del CRM, no se asocia a clientes ni usuarios, no se incluye en `schemaVersion` `v5`, no se migra y no altera ninguna colección comercial. Si falta o es inválida, se resuelve como `"dark"`.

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
- **SC-UI-019**: La suite de pruebas existente sigue aprobando sin regresiones y no se modifica ningún dato comercial almacenado ni el esquema de persistencia; la única escritura nueva es `crm:theme`.
- **SC-UI-020**: Una persona que recorre Panel, Embudo, Clientes, Tickets y Actividades completa el recorrido sin encontrar texto recortado, contraste bajo ni controles fuera del área visible.
- **SC-UI-021**: El 100 % de las aperturas en un perfil sin `crm:theme` muestra el modo oscuro desde el primer pintado, sin destello del modo claro.
- **SC-UI-022**: El selector cambia de tema en una sola acción en ambos sentidos; tras recargar, la elección se conserva en `crm:theme` con el valor exacto `"light"` o `"dark"`.
- **SC-UI-023**: En los dos temas, el 100 % del texto normal de las vistas y overlays alcanza ≥ 4.5:1, y los bordes de controles y anillos de foco alcanzan ≥ 3:1; ningún borde estructural desaparece.
- **SC-UI-024**: Un valor inválido, ausente o un `localStorage` no disponible produce modo oscuro y una aplicación usable; no se muestra un error bloqueante ni se pierde el cambio de tema en memoria.
- **SC-UI-025**: Tras diez cambios de tema, `schemaVersion` sigue en `v5`, las claves `erp_base_module:*` y los registros comerciales permanecen idénticos, y la única clave nueva es `crm:theme`.
- **SC-UI-026**: El selector se opera con teclado en el 100 % de los intentos, anuncia su estado, conserva el foco visible y no cierra ni altera el estado de la vista, filtros, formularios o modales abiertos.

## Supuestos

- La aplicación sigue siendo una demo local de una sola empresa, un navegador y CLP, sin backend ni autenticación.
- Los datos de validación son los ya existentes o los que el equipo cargue manualmente; esta iteración no crea un conjunto de demostración nuevo.
- La validación de contraste y de proporciones es manual y por inspección, coherente con las iteraciones anteriores; no se incorporan herramientas de auditoría automatizada.
- Los cortes responsive vigentes (`900 px` para navegación y `640 px` para tabla/drawer) se mantienen y esta iteración no introduce cortes nuevos.
- El verde de marca se conserva; lo que cambia es el color del texto que se apoya sobre él, no la identidad cromática del producto.
- Los valores exactos de color, tamaño y separación provienen del diagnóstico del usuario y se consideran requisitos de aceptación, no sugerencias.
- *Pendiente* se resuelve en ámbar por decisión de diseño; si el equipo prefiere azul, el cambio es de un solo token y no altera el resto de la especificación.
- Las mejoras descritas se aplican a las vistas existentes; cualquier pantalla nueva o rediseño estructural queda para una iteración posterior.
