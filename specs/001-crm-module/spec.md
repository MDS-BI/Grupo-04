# Especificación de la funcionalidad: Módulo CRM

**Rama de la funcionalidad**: `main` (sin ramas secundarias, según la instrucción del curso)
**Creada**: 2026-10-26
**Actualizada**: 2026-11-29
**Estado**: Implementado; validación manual pendiente (T066, T069, T142, T162)
**Rediseño de interfaz (iteración 3)**: [`specs/002-crm-ui-refresh/spec.md`](../002-crm-ui-refresh/spec.md)
**Actualización frontend-only (iteración 4)**: contactos múltiples, actividades, timeline y papelera de clientes; ver “Actualización frontend-only del CRM” al final.
**Entrada**: Descripción del usuario: "La empresa vende equipos industriales a otras empresas de la Región del Biobío y pierde ventas porque no tiene un registro ordenado de sus clientes ni de las cotizaciones que manda. Se necesita un módulo CRM para guardar los clientes, seguir las oportunidades de venta y anotar los tickets de soporte después de la venta."

> **Nota de consolidación**: este archivo reemplaza a `specs.md`. Las historias, requisitos y criterios de éxito que estaban en `specs.md` se fusionaron aquí para mantener una sola especificación. `specs.md` queda reemplazado por este documento.

## Propósito

El módulo tiene que resolver un problema bien concreto: hoy las cotizaciones quedan repartidas entre correos y planillas, y nadie sabe en qué quedó cada una. Con el CRM el ejecutivo de ventas guarda los datos de sus clientes, va anotando las oportunidades con su monto y su etapa, y el técnico de soporte deja registradas las fallas de cada máquina. Así todo queda en el mismo lugar y siempre asociado a un cliente.

## Alcance y decisiones de alcance

- **MVP de la primera versión integrada (iteración 1, P1)**: clientes, oportunidades, búsqueda, ciclo de vida, terminología y persistencia local.
- **Segunda iteración (P2)**: tickets de soporte (US-03) y panel con indicadores (US-07), que igual quedan especificados aquí y en `data-model.md` para no dejarlos a medias.
- **Tercera iteración (rediseño de interfaz)**: navegación, drawers, tablas, filtros y panel accionable. Se especifica en [`specs/002-crm-ui-refresh/spec.md`](../002-crm-ui-refresh/spec.md); no modifica entidades, reglas, indicadores ni persistencia.
- **Fuera del MVP original**: envío de correos o WhatsApp, automatizaciones externas, campañas, agenda con alarmas, registro estructurado de cada interacción, cotizaciones con partidas, facturación, predicción de ventas, sincronización entre computadores y acceso simultáneo. La actualización frontend-only de la iteración 4 incorpora contactos, actividades, timeline y papelera; no incorpora envío de correos, automatizaciones, campañas, facturación ni sincronización.
- **Ampliación comercial implementada (iteración 6, esquema vigente v5; US-17 a US-22)**: [campañas, partidas y descuentos](../003-crm-campanas/spec.md). Para nuevas oportunidades del esquema comercial, US-19 y US-20 calculan en CLP el total canónico a partir de partidas y descuentos; al cerrar se congelan las condiciones económicas. Los casos históricos se migran de v4 a v5 con respaldo.
- **Ticket de post-venta implementado (iteración 5; el ticket v4 se conserva dentro del esquema vigente v5)**: [ticket completo US-25 a US-32](../004-ticket-postventa/spec.md). Amplía US-03/US-11 con bandeja global, folio `TKT-AAAA-####`, asunto, solicitante, canal, técnico, equipo, garantía, vínculo de origen opcional, SLA, historial, CSAT e indicadores. Cada ticket es un registro independiente asociado a un cliente y no requiere oportunidad. La migración v3 → v4 con respaldo `erp_base_module:crmBackup:v3` describe la evolución histórica del ticket.

**Estado de arranque del piloto**: `src/main.js` configura la migración comercial como automática. Un perfil vacío obtiene una instantánea v5 vacía y datos v4 se migran con respaldo `erp_base_module:crmBackup:v4`; en ambos casos el piloto no presenta un banner bloqueante. El banner de confirmación corresponde al modo alternativo `prompt` o a informar fallos.
- **Solo frontend**: los datos viven en `localStorage` del mismo navegador. No hay backend, autenticación ni permisos reales.
- **Datos sintéticos**: la demo usa únicamente empresas, contactos y oportunidades ficticios. No se afirma que el caso haya sido investigado ni validado con una empresa real.
- **Una oportunidad no es una factura ni un pedido**: el monto es una expectativa comercial, no un ingreso contable.

### Roles

- **Ejecutivo comercial** y **ejecutivo de ventas** designan el mismo rol operativo: registra clientes, oportunidades y seguimientos. En este documento se usa “ejecutivo” cuando el criterio aplica a ambos.
- **Jefe comercial** es el rol que consulta el panel y la cartera. En la ampliación US-17 también administra campañas y sus condiciones; el ejecutivo sigue a cargo de las oportunidades.
- **Técnico de soporte** registra y resuelve tickets (P2).
- Los roles describen personas de diseño, no permisos de acceso: la demo no implementa autenticación ni restringe vistas. Por eso el panel ofrece accesos rápidos a “Nuevo cliente” y “Nueva oportunidad” sin validar el rol.

## Organización por integrante

Cada historia tiene un responsable de documentación y de implementación. Completar los nombres al iniciar la iteración; no se inventan integrantes.

| Historia | Tema | Prioridad | Iteración | Responsable | Requisitos | Criterios |
|---|---|---|---|---|---|---|
| US-01 | Registrar clientes y prospectos | P1 | 1 | `[asignar]` | FR-001…FR-007, FR-013, FR-031, FR-032 | CA-01-01…CA-01-14 |
| US-02 | Buscar clientes y consultar su ficha | P1 | 1 | `[asignar]` | FR-008…FR-012, FR-035 | CA-02-01…CA-02-17 |
| US-03 | Registrar tickets de soporte | P2 | 2 | `[asignar]` | FR-025, FR-026 | CA-03-01…CA-03-08 |
| US-04 | Registrar una oportunidad comercial | P1 | 1 | `[asignar]` | FR-014…FR-019 | CA-04-01…CA-04-14 |
| US-05 | Gestionar oportunidades y ciclo de vida | P1 | 1 | `[asignar]` | FR-020…FR-023 | CA-05-01…CA-05-11 |
| US-06 | Usar terminología comercial consistente | P1 | 1 | `[asignar]` | FR-029, FR-030, FR-036 | CA-06-01…CA-06-12 |
| US-07 | Consultar el panel CRM | P2 | 2 | `[transversal]` | FR-024 | CA-07-01…CA-07-08 |
| Transversal | Privacidad, persistencia, seguridad, rendimiento y accesibilidad | P1 | 1–2 | `[transversal]` | FR-027, FR-028, FR-031…FR-036 | NFR-001…NFR-009 |

> **Nota de alcance**: las historias de esta tabla cubren el dominio. El rediseño de interfaz de la iteración 3 se especifica por separado en [`002-crm-ui-refresh`](../002-crm-ui-refresh/spec.md) con sus propias historias `US-UX-01` a `US-UX-04`, para no mezclar criterios de negocio con criterios de presentación.

## Escenarios de usuario y pruebas

### Historia de Usuario 1 — Registrar clientes y prospectos (Prioridad: P1)

Como ejecutivo comercial, quiero registrar empresas clientes y prospectos con sus datos de identificación, clasificación, responsable comercial y contacto principal, cuando esté disponible, para centralizar la cartera y disponer de información organizada para el seguimiento comercial.

**Por qué esta prioridad**: el registro de clientes y prospectos constituye la base del módulo. Sin una empresa registrada no es posible vincular oportunidades comerciales ni organizar su seguimiento.

**Prueba independiente**: un usuario puede abrir la gestión de Clientes, registrar una empresa ficticia con nombre, código único, tipo, responsable y origen de captación, y encontrarla en la lista de clientes. Al recargar la aplicación en el mismo navegador, los datos permanecen disponibles y el cliente sigue en la lista. La búsqueda y la ficha se validan en US-02. Esta prueba puede realizarse sin crear oportunidades.

**Escenarios de aceptación**:

1. **CA-01-01** — Dado que el ejecutivo está en la gestión de clientes, cuando selecciona crear un nuevo cliente, entonces se muestra un formulario vacío con los campos obligatorios claramente identificados.
2. **CA-01-02** — Dado un formulario de nuevo cliente, cuando completa nombre de la empresa, código único, tipo, responsable comercial y origen de captación con valores válidos y guarda, entonces el sistema confirma la creación y la empresa aparece en la lista de clientes; la búsqueda y la consulta de la ficha se validan en US-02.
3. **CA-01-03** — Dado que se registra una empresa que aún no ha comprado, cuando el ejecutivo selecciona el tipo prospecto y guarda el formulario válido, entonces la empresa queda identificada como prospecto y disponible para vincular oportunidades.
4. **CA-01-04** — Dado que el ejecutivo dispone de información del contacto principal, cuando registra su nombre, un correo con formato válido y un teléfono, entonces esos datos quedan asociados a la empresa y se conservan al editarla.
5. **CA-01-05** — Dado que aún no se dispone de información del contacto principal, cuando el ejecutivo deja esos campos opcionales vacíos y completa los obligatorios, entonces el sistema permite guardar y conserva la información de contacto como incompleta para mostrarla en la ficha (US-02).
6. **CA-01-06** — Dado un formulario con uno o más campos obligatorios vacíos o compuestos únicamente por espacios, cuando el ejecutivo intenta guardar, entonces el sistema impide la creación, identifica los campos que debe completar y conserva los datos introducidos.
7. **CA-01-07** — Dado un cliente con código `CLI-001` ya registrado, cuando el ejecutivo intenta crear otro con el código `cli-001`, entonces el sistema rechaza el duplicado al comparar sin espacios al inicio o al final y sin distinguir mayúsculas de minúsculas, conserva el formulario y no altera el registro existente.
8. **CA-01-08** — Dado un correo informado con formato inválido o un valor de tipo, responsable u origen que no pertenece a las opciones configuradas, cuando el ejecutivo intenta guardar, entonces el sistema explica qué debe corregir y no crea el registro.
9. **CA-01-09** — Dado un cliente o prospecto guardado correctamente, cuando el ejecutivo cambia de pantalla y recarga la aplicación en el mismo navegador, entonces el registro conserva sus datos y continúa disponible en la lista de clientes.
10. **CA-01-10** — Dado que el almacenamiento del navegador no permite guardar el registro, cuando el ejecutivo intenta confirmar la creación, entonces el sistema informa que la operación no se completó, conserva los datos del formulario y no muestra una confirmación de éxito.
11. **CA-01-11** — Dado un cliente existente, cuando el ejecutivo modifica nombre, contacto, tipo, responsable u origen y guarda, entonces se conservan `id` y `entity_id`, se validan los mismos campos obligatorios y no se permite duplicar el código de otro cliente.
12. **CA-01-12** — Dado un cliente con oportunidades asociadas y, en P2, con tickets, cuando el ejecutivo solicita eliminarlo, entonces se informa cuántas oportunidades, tickets (P2), contactos y actividades se moverán con él; se exige confirmación explícita y, si confirma, el cliente y sus relaciones pasan a la papelera en una sola operación atómica, desde donde pueden restaurarse (US-16); la purga definitiva exige una segunda confirmación; si cancela, nada se modifica.
13. **CA-01-13** — Dado un cliente con `targetDate` vacía, anterior a hoy, igual a hoy o posterior, cuando se guarda, entonces la lista de clientes lo muestra respectivamente como “Sin programar”, “Vencido”, “Para hoy” o “Programado”, calculado con el día local del dispositivo y sin convertir la fecha a UTC.
14. **CA-01-14** — Dado que la configuración del módulo define los catálogos de tipo, responsable y origen, cuando el ejecutivo abre el formulario, entonces las opciones visibles provienen de `ModuleConfig` y cualquier valor ajeno se rechaza.

**Notas técnicas (implementación asistida por IA)**:

- Campos y tipos: ver `data-model.md`, entidad Cliente. Obligatorios: `name`, `code`, `category`, `accountOwner`, `acquisitionSource`. Opcionales: `email`, `phone`, `contactName`, `description`, `targetDate`. Generados: `id`, `entity_id`, `createdAt`, `updatedAt`.
- Persistencia: `src/storage.js` con `loadEntities`, `saveEntities`, `addEntity`, `updateEntity`, `deleteEntity`, `deleteDocumentsForEntity`, `deleteTicketsForEntity`; claves `erp_base_module:entities`, `erp_base_module:documents` y `erp_base_module:tickets`.
- Validación: `src/crm-rules.js` con `normalizeCode`, `validateClient`, `isValidEmail` y `isValidCatalogValue`. La validación se comparte entre formulario y almacenamiento.
- Interfaz: `src/components/entity-form.js`, `src/components/entity-list.js` y `src/components/search-bar.js`.
- Configuración: `src/module-config.js` con `labels`, `customFields`, catálogos y `theme`.
- Pruebas: `tests/unit/crm-rules.test.js`, `tests/unit/storage.test.js` y `tests/integration/create-edit-delete-client.test.js`.

---

### Historia de Usuario 2 — Buscar clientes y consultar su ficha (Prioridad: P1)

Como ejecutivo de ventas, quiero buscar un cliente por su nombre o código y consultar su ficha, para encontrar rápidamente la información necesaria antes de contactarlo.

La búsqueda se realiza con un único criterio que se compara tanto con el nombre como con el código del cliente o prospecto. Los resultados se actualizan automáticamente a medida que el ejecutivo escribe el criterio.

**Por qué esta prioridad**: la búsqueda y la consulta de la ficha permiten reutilizar los clientes ya registrados y acceder a su información sin recorrer manualmente la cartera.

**Prueba independiente**: con clientes previamente registrados, buscar por nombre completo, por una parte del nombre y por código; seleccionar un resultado y comprobar que se muestra su ficha. Verificar los mensajes de “sin criterio” y “sin coincidencias”, y confirmar que los datos almacenados no cambian.

**Escenarios de aceptación**:

1. **CA-02-01** — Dado que existen clientes registrados, cuando el ejecutivo busca por el nombre completo de uno de ellos, entonces el resultado incluye a ese cliente.
2. **CA-02-02** — Dado que existen clientes registrados, cuando el ejecutivo busca por una parte del nombre, entonces se muestran los clientes cuyos nombres contienen esa parte.
3. **CA-02-03** — Dado que existen clientes registrados, cuando el ejecutivo busca por el código completo de un cliente, entonces se muestra el cliente correspondiente.
4. **CA-02-04** — Dado que el ejecutivo introduce un criterio con mayúsculas o minúsculas distintas a las almacenadas, cuando busca, entonces la búsqueda devuelve las mismas coincidencias.
5. **CA-02-05** — Dado que varios clientes coinciden con el criterio, cuando el ejecutivo consulta los resultados, entonces se muestran todos los clientes coincidentes.
6. **CA-02-06** — Dado que la búsqueda produce coincidencias, cuando el ejecutivo selecciona un resultado, entonces se muestra la ficha del cliente con todos los datos registrados.
7. **CA-02-07** — Dado que la búsqueda no produce coincidencias, cuando el ejecutivo consulta los resultados, entonces se muestra un mensaje claro de que no hay coincidencias.
8. **CA-02-08** — Dado que el ejecutivo no ha ingresado ningún criterio, cuando abre la búsqueda, entonces se muestra un mensaje que indica que debe ingresar un criterio.
9. **CA-02-09** — Dado un cliente consultado, cuando el ejecutivo vuelve a la búsqueda o recarga la aplicación, entonces la información del cliente permanece sin cambios.
10. **CA-02-10** — Dado un cliente sin información de contacto principal, cuando el ejecutivo abre su ficha, entonces se muestra la información disponible sin bloquear la consulta.
11. **CA-02-11** — Dado un prospecto registrado, cuando el ejecutivo busca por su nombre o código, entonces el prospecto también aparece en los resultados y puede abrirse su ficha.
12. **CA-02-12** — Dado un cliente cuyo nombre contiene tildes o diéresis, cuando el ejecutivo busca escribiendo esas palabras sin tilde, entonces el cliente aparece entre los resultados.
13. **CA-02-13** — Dado un cliente con datos registrados, cuando el ejecutivo abre su ficha, entonces se muestran nombre, código, tipo, responsable comercial, origen de captación, correo, teléfono, contacto principal, descripción, próximo contacto y fecha de registro; los campos opcionales vacíos se indican como “sin información” y, si correo y teléfono están ambos vacíos, se muestra además “Contacto incompleto”.
14. **CA-02-14** — Dado un conjunto de resultados, cuando el ejecutivo combina el texto con filtros de tipo, responsable u origen, entonces los filtros se aplican con AND y se ofrece una acción para limpiarlos.
15. **CA-02-15** — Dado que el ejecutivo busca por asunto o folio de una oportunidad, cuando consulta el resultado, entonces se muestra en la sección de oportunidades con su cliente vinculado, distinguiéndolo de los resultados de clientes.
16. **CA-02-16** — Dado un cliente con oportunidades, cuando el ejecutivo abre su ficha, entonces ve la lista de oportunidades con asunto, etapa, monto, responsable y notas, sin editar desde la ficha.
17. **CA-02-17** — Dado que el ejecutivo usa solo teclado, cuando recorre la búsqueda, los resultados y la ficha, entonces puede alcanzar los controles, identificar el foco y leer los mensajes de estado.

**Notas técnicas (implementación asistida por IA)**:

- Búsqueda: una sola función `searchClients(criterion, filters)` en `src/crm-rules.js`, con normalización `trim → minúsculas → eliminación de diacríticos` para comparar nombre y código.
- Filtros: `category`, `accountOwner`, `acquisitionSource`; se combinan con AND. La búsqueda de oportunidades usa `opportunityTitle` y `folio` y devuelve el cliente asociado por `entity_id`.
- Interfaz: `src/components/search-bar.js`, `src/components/entity-list.js`, `src/components/document-list.js` y la vista de detalle.
- Estados: “Ingresa un criterio”, “Sin coincidencias”, “Sin información” y “Sin programar”.
- Pruebas: `tests/integration/search-clients.test.js` y un test de no mutación que compare el almacenamiento antes y después de buscar y consultar.

---

### Historia de Usuario 3 — Registrar tickets de soporte (Prioridad: P2)

Como técnico de soporte, quiero anotar un ticket asociado a un cliente y a un producto, para tener el historial de fallas y saber qué se le hizo a cada máquina.

**Por qué esta prioridad**: corresponde a la etapa de después de la venta. Aporta bastante, pero el módulo ya sirve con los clientes y las oportunidades. Se implementa en la segunda iteración.

**Prueba independiente**: se elige un cliente, se registra un ticket con su motivo y descripción, y aparece en la lista de tickets con su estado.

**Escenarios de aceptación**:

1. **CA-03-01** — Dado que el técnico está en la lista de tickets, cuando registra uno con cliente, producto, motivo (soporte, reclamo o consulta) y descripción, entonces el ticket se guarda y aparece con estado “En proceso”.
2. **CA-03-02** — Dado que el ticket está en proceso, cuando el técnico lo pasa a “Resuelto” indicando un resumen de solución, entonces se guardan la solución, el estado Resuelto y `resolvedAt` como una sola operación y la falla queda registrada; sin resumen no se permite el cambio.
3. **CA-03-03** — Dado que el técnico está registrando un ticket, cuando no elige un cliente, entonces el sistema no deja guardarlo.
4. **CA-03-04** — Dado que falta el producto, cuando el técnico intenta guardar, entonces el sistema no deja guardarlo y pide indicar a qué máquina se le hizo la mantención o cuál falló.
5. **CA-03-05** — Dado un ticket nuevo, cuando el técnico elige la prioridad, entonces solo puede seleccionar Alta, Media o Baja; cualquier otro valor se rechaza.
6. **CA-03-06** — Dado un cliente con tickets, cuando el técnico consulta su ficha, entonces se muestran los tickets asociados con motivo, prioridad, estado y fecha.
7. **CA-03-07** — Dado un ticket resuelto, cuando el técnico intenta volver a “En proceso”, entonces el MVP lo rechaza; editar descripción o prioridad conservando el estado sigue permitido.
8. **CA-03-08** — Dado un ticket guardado, cuando el técnico recarga la aplicación, entonces el ticket y su estado permanecen disponibles.

**Notas técnicas (implementación asistida por IA)**:

- Entidad `Ticket` en `data-model.md`: `id`, `entity_id`, `productId`, `productName`, `reason`, `description`, `priority`, `status`, `createdAt`, `updatedAt`.
- Producto es una referencia externa: se guarda `productId` cuando exista y un `productName` de respaldo para la demo; no se crea el módulo Producto.
- Prioridades: `Alta`, `Media`, `Baja`. Estados: `En proceso → Resuelto`; sin reapertura en el MVP.
- Interfaz: `src/components/ticket-form.js` y `src/components/ticket-list.js` (propuestos). Persistencia: `src/storage.js` con `loadTickets`, `saveTickets`, `addTicket` y `updateTicket`.
- Pruebas: `tests/unit/ticket-rules.test.js` y `tests/integration/tickets.test.js`.

---

### Historia de Usuario 4 — Registrar una oportunidad comercial (Prioridad: P1)

**Identificador**: US-04
**Actor principal**: Ejecutivo de ventas
**Módulo**: Customer Relationship Management (CRM)
**Estado**: Implementado.

> **Como** ejecutivo de ventas, **quiero** registrar una oportunidad comercial asociada a un cliente, **para** hacer seguimiento de una posible venta de equipamiento industrial.

**Justificación de la prioridad P1**: registrar oportunidades es una función central del CRM. Sin ella no existe un registro sobre el cual consultar el avance de las negociaciones ni organizar las posibles ventas.

#### Alcance

Incluye abrir el formulario, seleccionar un cliente existente, ingresar y validar los datos, guardar la oportunidad y comprobar su disponibilidad posterior. El resultado es una oportunidad en estado **Nueva**, vinculada a un único cliente.

La edición, los cambios de etapa, las cotizaciones con partidas o envíos, las alarmas, la facturación y los tickets de posventa corresponden a funcionalidades distintas. La edición y el cambio de etapa se cubren en **US-05**. El registro de la oportunidad no confirma una venta ni genera una cotización. El equipamiento requerido se describe en el asunto y las notas, sin exigir un catálogo de productos ni una integración con inventario.

El MVP es solo frontend: persiste los datos en el mismo navegador mediante el almacenamiento local previsto por el proyecto. El ejecutivo es un perfil de uso; esta historia no presupone autenticación, permisos reales ni sincronización entre equipos.

#### Precondiciones y dependencias

- Existe al menos un cliente registrado en el CRM; la gestión de clientes es una dependencia funcional (US-01).
- El catálogo de responsables de demostración está disponible en `ModuleConfig`.
- El almacenamiento se puede leer y su estructura es válida. Un problema de almacenamiento debe informarse, sin reiniciar los datos automáticamente.
- Para probar esta historia de manera independiente se puede precargar un cliente sintético, sin implementar el resto del proceso comercial.

#### Datos del formulario y reglas de validación

| Dato visible | Campo del modelo | Obligatoriedad | Regla |
|---|---|---|---|
| Cliente asociado | `entity_id` | Obligatorio | Seleccionar un cliente existente, identificado por nombre y código. Guardar su `entity_id`, no su nombre ni su RUT. |
| Asunto / equipamiento de interés | `opportunityTitle` | Obligatorio | Texto no vacío después de quitar espacios iniciales y finales; debe describir la posible venta. |
| Folio de oportunidad | `folio` | Obligatorio | Introducido manualmente; entero mayor que cero. La pareja `series` + `folio` debe ser única en todo el módulo. |
| Serie | `series` | Automático | Valor fijo `OPP`; no editable al crear y sin validez tributaria. |
| Fecha de apertura | `startDate` | Obligatoria | Fecha real de calendario, almacenada como `YYYY-MM-DD`. |
| Fecha estimada de cierre | `endDate` | Obligatoria | Fecha real, igual o posterior a la apertura. Una fecha vencida es válida; no se exige que sea posterior a hoy. |
| Monto estimado (CLP) | `totalAmount` | Obligatorio | Número finito, entero y mayor o igual que cero. Cero es válido; vacío, negativo, decimal o texto no lo son. |
| Moneda | `currency` | Automático | Valor fijo `CLP`. |
| Ejecutivo responsable | `opportunityOwner` | Obligatorio | Selección de una opción válida del catálogo configurado. |
| Notas / necesidad del cliente | `notes` | Opcional | Texto libre para características del equipo, contexto o último contacto; se muestra como texto, sin ejecutar HTML o scripts. |
| Etapa comercial | `status` | Automático | Valor inicial `Nueva`. No se permite seleccionar una etapa diferente durante el registro. |
| Identificador interno | `id` | Automático | Único, generado por el sistema y distinto del folio comercial. |
| Fecha y hora de creación y actualización | `createdAt`, `updatedAt` | Automático | Marcas de tiempo ISO 8601; ambas representan el momento de creación en el alta inicial. |

**Reglas complementarias**:

- Un cliente puede tener varias oportunidades y cada oportunidad pertenece a exactamente un cliente.
- Se permite asociar oportunidades a clientes de tipo Prospecto, Activo o Inactivo; crear una oportunidad no cambia el tipo del cliente.
- El responsable de la oportunidad se selecciona explícitamente y puede diferir del responsable del cliente.
- El monto estimado es una expectativa comercial, no un ingreso contable. No se calcula a partir de impuestos, descuentos o cantidades de otros campos del template.
- No se exige motivo de pérdida al registrar, porque la etapa inicial es Nueva.
- Dos oportunidades pueden compartir cliente y asunto si sus folios son distintos; la duplicidad se controla por serie y folio.
- Las validaciones se aplican tanto al formulario como a la capa de dominio/almacenamiento del frontend.

#### Flujo principal

1. El ejecutivo selecciona **Nueva oportunidad** desde el área Oportunidades o la ficha de un cliente; el acceso desde el panel se agrega en P2.
2. El sistema presenta el formulario de creación sin datos residuales de otro registro, con serie OPP, moneda CLP y etapa Nueva.
3. El ejecutivo selecciona el cliente mediante su nombre y código.
4. Ingresa asunto, folio, fechas, monto estimado y responsable; opcionalmente añade notas.
5. Selecciona **Guardar oportunidad**.
6. El sistema valida los campos, la existencia del cliente y la unicidad de la pareja serie/folio.
7. Si todo es válido, genera los identificadores y marcas de tiempo y persiste el registro completo.
8. Solo después de guardar correctamente, muestra **“Oportunidad registrada correctamente”** y permite consultar el registro, su cliente y sus datos.

#### Criterios de aceptación

**CA-04-01 — Registro exitoso y asociación correcta**

- Dado un cliente existente y un formulario con todos los datos obligatorios válidos,
- cuando el ejecutivo guarda la oportunidad,
- entonces se crea exactamente un registro con los datos ingresados, asociado al `entity_id` seleccionado, con identificador único, serie OPP, moneda CLP, etapa Nueva y marcas de tiempo generadas; se confirma el guardado y el registro queda disponible para consulta.

**CA-04-02 — Campos obligatorios incompletos**

- Dado que falta cliente, asunto, folio, fecha de apertura, fecha de cierre, monto o responsable, o que el asunto contiene solo espacios,
- cuando se intenta guardar,
- entonces se identifican los campos que requieren corrección mediante mensajes visibles, se conserva el resto del formulario y no se crea una oportunidad.

**CA-04-03 — Ausencia de clientes**

- Dado que no existen clientes registrados,
- cuando el ejecutivo intenta crear una oportunidad,
- entonces se explica que primero debe registrar un cliente, se ofrece acceso a esa acción y se impide guardar una oportunidad sin cliente.

**CA-04-04 — Cliente inexistente o referencia desactualizada**

- Dado que el cliente seleccionado ya no existe al momento de guardar o se proporciona un identificador inexistente,
- cuando se valida la oportunidad,
- entonces se rechaza la creación, se informa el problema y se solicita seleccionar un cliente válido, sin generar registros huérfanos ni asociar la oportunidad a otro cliente automáticamente.

**CA-04-05 — Folio válido y único**

- Dado un folio vacío, no entero, menor o igual que cero, o una pareja OPP/folio ya registrada para cualquier cliente,
- cuando se intenta guardar,
- entonces se rechaza el registro y se explica el error del folio.
- Dado un cliente con una oportunidad existente,
- cuando se registra otra con un folio válido y diferente,
- entonces se permite el alta aunque el asunto coincida.

**CA-04-06 — Validación del monto**

- Dado un monto vacío, negativo, decimal, no numérico o no finito,
- cuando se intenta guardar,
- entonces se rechaza el valor y se solicita un entero no negativo en CLP.
- Dado un monto igual a cero y los demás datos válidos,
- cuando se guarda,
- entonces se acepta el registro y se conserva el cero como monto estimado.

**CA-04-07 — Consistencia de fechas**

- Dado una fecha inexistente o una fecha estimada de cierre anterior a la apertura,
- cuando se intenta guardar,
- entonces se rechaza el registro con un mensaje asociado a las fechas.
- Dado fechas reales con cierre igual o posterior a la apertura,
- cuando se guarda con los demás campos válidos,
- entonces se aceptan y se conservan los días ingresados sin desplazamientos por zona horaria, incluso si el cierre ya está vencido.

**CA-04-08 — Responsable válido y etapa inicial**

- Dado un responsable ausente o ajeno al catálogo,
- cuando se intenta guardar,
- entonces se exige seleccionar una opción válida.
- Dado un intento de crear la oportunidad con una etapa distinta de Nueva,
- cuando se valida en la capa de dominio/almacenamiento,
- entonces se rechaza el intento; una creación válida siempre empieza en Nueva.

**CA-04-09 — Persistencia y consulta**

- Dado un registro guardado correctamente,
- cuando el ejecutivo navega a otra vista y después recarga la aplicación en el mismo navegador y origen, sin borrar su almacenamiento,
- entonces la oportunidad conserva su identificador, cliente, folio y demás datos, y continúa disponible en la consulta de oportunidades o del cliente asociado.

**CA-04-10 — Cancelación y cambios sin guardar**

- Dado un formulario modificado,
- cuando el ejecutivo cancela o intenta cambiar de vista,
- entonces se solicita elegir entre continuar editando o descartar los cambios; continuar mantiene los datos y descartar abandona el formulario sin crear registros ni modificar oportunidades existentes.

**CA-04-11 — Error de almacenamiento**

- Dado que el almacenamiento está lleno, no disponible o contiene datos corruptos,
- cuando se intenta guardar,
- entonces se informa que no se pudo registrar la oportunidad, no se muestra una confirmación de éxito ni se sobrescriben silenciosamente los datos previos, y los datos ingresados permanecen disponibles en el formulario para corregir o reintentar.

**CA-04-12 — Envío repetido**

- Dado un formulario válido,
- cuando el ejecutivo hace doble clic en Guardar o repite el envío de la misma serie y folio,
- entonces existe como máximo una oportunidad persistida con esa pareja y no se duplican registros.

**CA-04-13 — Texto seguro y uso con teclado**

- Dado un asunto o notas que contienen etiquetas HTML o texto similar a un script,
- cuando se guardan y consultan,
- entonces se muestran como texto sin ejecutarse.
- Dado un ejecutivo que utiliza solo teclado,
- cuando completa y envía el formulario,
- entonces puede alcanzar los controles, identificar el foco y conocer los campos obligatorios y sus errores mediante etiquetas y mensajes asociados.

**CA-04-14 — Formulario obsoleto por cambios en otra pestaña**

- Dado que otra pestaña modifica los datos mientras el formulario permanece abierto,
- cuando la aplicación detecta el cambio del almacenamiento,
- entonces informa que los datos cambiaron y bloquea el guardado obsoleto hasta actualizar la vista, advirtiendo antes de descartar lo ingresado. Esto no implica soporte multiusuario transaccional.

#### Prueba independiente de la historia

Usar exclusivamente datos sintéticos. Precargar un cliente llamado **Empresa Demo 1**, código **CLI-DEMO-003**, y el responsable **Ejecutivo A**. Verificar previamente que el folio 3001 no exista.

| Campo | Valor de prueba |
|---|---|
| Asunto | Adquisición de compresor industrial para planta de producción |
| Folio | 3001 |
| Fecha de apertura | 2026-11-02 |
| Fecha estimada de cierre | 2026-11-30 |
| Monto estimado | 8500000 CLP |
| Responsable | Ejecutivo A |
| Notas | Cliente solicita evaluar un compresor para ampliar su capacidad productiva. Pendiente precisar características técnicas. |

**Resultado esperado**: se crea una sola oportunidad OPP/3001, asociada al cliente seleccionado y en estado Nueva. Sus datos permanecen al navegar y recargar. Repetir el folio debe fallar. También deben verificarse monto cero, campos vacíos, fechas invertidas, cliente inexistente y cancelación, según los criterios anteriores.

La meta de tiempo para este recorrido es SC-003; no se repite aquí.

**Notas técnicas (implementación asistida por IA)**:

- Dominio: `validateOpportunity` en `src/crm-rules.js`; unicidad `series + folio` con `isFolioUnique`; transición inicial forzada a `Nueva`.
- Persistencia: `src/storage.js` con `loadDocuments`, `saveDocuments`, `addDocument`, `updateDocument` y `deleteDocument`; `entity_id` debe existir en `erp_base_module:entities`.
- Interfaz: `src/components/document-form.js` y `src/components/document-list.js`; el cliente se selecciona por nombre y código.
- Fechas: comparar cadenas `YYYY-MM-DD` construidas con año, mes y día locales; no convertir a UTC.
- Pruebas: `tests/unit/opportunity-rules.test.js` y `tests/integration/create-opportunity.test.js`.

#### Datos y justificación para el modelo entidad-relación

- **Cliente (Entity)**: conserva los datos maestros de la empresa compradora.
- **Oportunidad (Document)**: representa una posible venta y contiene los datos definidos en esta historia.
- **Relación**: Cliente 1 a N Oportunidades; `Document.entity_id` referencia `Entity.entity_id`. No se duplican los datos completos del cliente dentro de cada oportunidad.
- **Identidad**: el `id` identifica técnicamente el registro; la pareja serie/folio permite reconocerlo comercialmente sin confundirlo con una factura.
- **Seguimiento**: responsable, fechas, asunto, notas y estado aportan el contexto inicial necesario para continuar la negociación.
- **Análisis**: el monto puede contribuir a la suma de oportunidades abiertas; no expresa probabilidad de cierre ni ingresos efectivos. No se exige capturar atributos personales o información bancaria.

#### Definición de terminado

- [ ] El formulario y la consulta permiten completar el flujo principal con datos sintéticos.
- [ ] Se verifican todos los criterios CA-04-01 a CA-04-14 y se documentan los resultados reales.
- [ ] La validación evita referencias huérfanas y duplicados de serie/folio.
- [ ] El registro permanece después de navegar y recargar el mismo navegador.
- [ ] Los errores y cancelaciones no crean registros ni muestran éxitos falsos.
- [ ] La especificación, el modelo de datos, las tareas y el MER describen los mismos campos y relación.
- [ ] Se documenta cómo ejecutar y demostrar esta funcionalidad en el frontend.

---

### Historia de Usuario 5 — Gestionar oportunidades y ciclo de vida comercial (Prioridad: P1)

Como **ejecutivo comercial**, quiero **editar una oportunidad y actualizar su etapa** para **conocer el avance de la negociación y distinguir las ventas pendientes de las ganadas o perdidas**.

**Por qué esta prioridad**: es necesaria para completar el ciclo comercial del CRM y hacer seguimiento continuo al estado de las ventas.

**Prueba independiente**: ejecutar transiciones entre etapas de una oportunidad existente y verificar restricciones, persistencia tras recargar y el registro del motivo en caso de pérdida. También editar y eliminar una oportunidad con confirmación. Esta prueba puede realizarse sin afectar otras historias.

**Escenarios de aceptación**:

1. **CA-05-01** — Dado que el usuario edita una oportunidad en estado Nueva, cuando la avanza a Contactada, entonces el estado se actualiza y se conserva el resto de los datos.
2. **CA-05-02** — Dado una oportunidad en Contactada, cuando la avanza a Propuesta, entonces el estado se actualiza.
3. **CA-05-03** — Dado una oportunidad en Propuesta, cuando la avanza a Negociación, entonces el estado se actualiza.
4. **CA-05-04** — Dado una oportunidad en Negociación, cuando la marca como Ganada, entonces el estado se actualiza y la oportunidad deja de contar como abierta.
5. **CA-05-05** — Dado una oportunidad en cualquier etapa abierta (Nueva, Contactada, Propuesta o Negociación), cuando el usuario decide cerrarla sin éxito, entonces permite marcarla como Perdida.
6. **CA-05-06** — Dado que se marca una oportunidad como Perdida, cuando se intenta guardar sin motivo, entonces el sistema exige obligatoriamente un `lossReason` no vacío y no guarda.
7. **CA-05-07** — Dado un intento de salto no permitido (por ejemplo, Nueva → Ganada o Propuesta → Ganada) o de reapertura de una oportunidad Ganada o Perdida, cuando se ejecuta la acción, entonces el sistema rechaza la transición en la interfaz y en la capa de almacenamiento, e indica la restricción.
8. **CA-05-08** — Dado una oportunidad Ganada o Perdida, cuando el usuario edita notas, asunto, fechas, monto o responsable conservando el estado, entonces se permite guardar y no se reabre.
9. **CA-05-09** — Dado una oportunidad existente, cuando el usuario edita asunto, fechas, monto, responsable, notas o folio, entonces se conservan `id` y `entity_id`, se validan las mismas reglas de US-04 y el folio sigue siendo único.
10. **CA-05-10** — Dado una oportunidad existente, cuando el usuario solicita eliminarla, entonces se pide confirmación explícita, se elimina solo la oportunidad y el cliente permanece intacto; cancelar no modifica datos.
11. **CA-05-11** — Dado un cambio de etapa o una edición guardada, cuando el usuario recarga la aplicación, entonces el estado y los datos modificados permanecen.

**Notas técnicas (implementación asistida por IA)**:

- Ciclo canónico: `Nueva → Contactada → Propuesta → Negociación → Ganada`; desde cualquier estado abierto se puede pasar a `Perdida`; `Ganada` y `Perdida` son finales.
- Dominio: `canTransition(from, to)` y `nextStatuses(status)` en `src/crm-rules.js`; `lossReason` obligatorio solo al entrar en `Perdida`.
- Persistencia: `updateDocument` y `deleteDocument` en `src/storage.js`; no se permite reabrir un estado final.
- Interfaz: selector de etapa en `src/components/document-form.js` y acciones de editar/eliminar en `src/components/document-list.js`.
- Pruebas: `tests/unit/lifecycle.test.js` y `tests/integration/opportunity-lifecycle.test.js`.

---

### Historia de Usuario 6 — Usar terminología comercial consistente (Prioridad: P1)

Como ejecutivo comercial, quiero que las pantallas, formularios, botones y mensajes utilicen los términos cliente y oportunidad de manera consistente, para comprender las operaciones del CRM y distinguir la información de cada empresa de sus posibles ventas.

**Por qué esta prioridad**: la terminología comercial permite identificar claramente qué información se registra y qué acción se está realizando. Utilizar cliente y oportunidad evita confusiones con los términos genéricos entidad y documento del módulo base.

**Prueba independiente**: con un perfil configurado que establezca entidad → cliente y documento → oportunidad, un usuario recorre la gestión de clientes, la gestión de oportunidades, la búsqueda y, en P2, el panel. Verifica que los encabezados, botones, formularios y mensajes emplean los términos comerciales, tanto en singular como en plural. Con una empresa ficticia y una oportunidad vinculada, comprueba que la navegación y los datos guardados mantienen su comportamiento.

**Escenarios de aceptación**:

1. **CA-06-01** — Dado un perfil CRM que define los términos cliente/clientes y oportunidad/oportunidades, cuando se inicia la aplicación, entonces las etiquetas de dominio visibles se obtienen de esa configuración y utilizan la terminología comercial correspondiente.
2. **CA-06-02** — Dado que el ejecutivo consulta la barra lateral y, en P2, el panel, cuando revisa las opciones de navegación y —cuando exista el panel— las acciones rápidas y las tarjetas de estadísticas, entonces encuentra etiquetas coherentes como clientes, oportunidades, nuevo cliente y nueva oportunidad, sin referencias a entidades o documentos para esas funciones.
3. **CA-06-03** — Dado que el ejecutivo abre un formulario de creación o edición, cuando consulta su encabezado, campos y botones de acción, entonces el sistema identifica claramente si está trabajando con un cliente o una oportunidad y utiliza el singular o plural según corresponda.
4. **CA-06-04** — Dado que una operación genera una confirmación, un error de validación o una solicitud de eliminación, cuando el sistema muestra el mensaje, entonces utiliza el término comercial del registro afectado y explica la acción de forma clara.
5. **CA-06-05** — Dado que no existen clientes u oportunidades, o que una búsqueda no devuelve coincidencias, cuando se muestra el estado vacío, entonces el mensaje utiliza la terminología CRM e indica cómo continuar, por ejemplo, “No hay clientes registrados” o “No se encontraron oportunidades”.
6. **CA-06-06** — Dado que el ejecutivo consulta los resultados de búsqueda o el detalle de un cliente, cuando revisa sus oportunidades asociadas, entonces los títulos y etiquetas distinguen al cliente de sus oportunidades y mantienen los mismos términos que las pantallas de gestión.
7. **CA-06-07** — Dado un cliente guardado con una oportunidad vinculada, cuando el ejecutivo navega entre Clientes, Oportunidades, la vista de búsqueda y, en P2, el Panel, entonces cada opción abre la vista correspondiente y se conservan los identificadores, los datos y la relación entre ambos registros.
8. **CA-06-08** — Dado que la terminología CRM está configurada, cuando el usuario recarga la aplicación en el mismo navegador, entonces las pantallas vuelven a mostrar los términos configurados y los registros guardados permanecen disponibles sin modificaciones causadas por el cambio de etiquetas.
9. **CA-06-09** — Dado que el módulo base se inicia sin mapeos de terminología, cuando se muestran sus pantallas, entonces utiliza los términos predeterminados entidad/entidades y documento/documentos sin errores, conservando el comportamiento de navegación.
10. **CA-06-10** — Dado un cambio de configuración con una clave personalizada que colisiona con un campo base, cuando se carga el módulo, entonces se informa el conflicto y se conserva el respaldo genérico sin sobrescribir datos.
11. **CA-06-11** — Dado la barra lateral, cuando el ejecutivo expande Clientes u Oportunidades, entonces encuentra las entradas “Listado” y “Nuevo”, el grupo expone `aria-expanded`, la vista activa queda resaltada con `aria-current="page"` y “Nuevo” abre el alta en el drawer especificado en `002-crm-ui-refresh` con el formulario vacío.
12. **CA-06-12** — Dado una pantalla estrecha, cuando se contrae la barra lateral, entonces sus iconos conservan nombres accesibles y la vista activa sigue identificada.

**Notas técnicas (implementación asistida por IA)**:

- `ModuleConfig` en `src/module-config.js`: `moduleName`, `labels` (`entity`, `entities`, `document`, `documents`), `customFields`, `statusLifecycle`, `theme.accentColor`.
- El cargador base ya valida tipos, colisiones con campos base, opciones de select, estados y color; conservar ese comportamiento y no duplicarlo en `crm-rules.js`.
- Interfaz: `src/components/shell.js` para barra superior/lateral y todos los componentes que usan `labelFor(kind)`.
- Pruebas: `tests/unit/module-config.test.js` y `tests/integration/relabeling.test.js`.

---

### Historia de Usuario 7 — Consultar el panel CRM (Prioridad: P2, transversal)

Como **jefe comercial**, quiero ver la cartera y los seguimientos pendientes para priorizar el trabajo diario y evaluar el estado actual de las oportunidades.

**Por qué esta prioridad**: mejora la consulta y priorización una vez disponible el flujo central. Es transversal a las historias de clientes y oportunidades.

**Prueba independiente**: con datos sintéticos, abrir el panel, revisar los seis indicadores y comprobar que se recalculan al volver después de crear, editar, ganar o perder una oportunidad.

**Escenarios de aceptación**:

1. **CA-07-01** — Dado que existen datos almacenados, cuando el jefe comercial abre el panel, entonces ve los seis indicadores: clientes registrados, oportunidades abiertas, monto abierto, seguimientos vencidos, contactos para hoy y tasa de cierre.
2. **CA-07-02** — Dado el panel, cuando el usuario activa Nuevo cliente, Nueva oportunidad, Gestionar clientes o Buscar, entonces se abre la vista correspondiente y los formularios de creación están vacíos.
3. **CA-07-03** — Dado un almacenamiento vacío, cuando se abre el panel, entonces los indicadores muestran cero y se explica cómo comenzar.
4. **CA-07-04** — Dado oportunidades abiertas por 100000 y 200000 CLP y una ganada por 50000 CLP, cuando se vuelve al panel, entonces el monto abierto es 300000 CLP y hay dos oportunidades abiertas.
5. **CA-07-05** — Dado una oportunidad abierta, cuando se marca Perdida con motivo y se vuelve al panel, entonces deja de aportar al monto y al conteo abierto.
6. **CA-07-06** — Dado un cambio de día local, cuando se vuelve al panel, entonces los seguimientos se clasifican usando el día local actual.
7. **CA-07-07** — Dado que no hay oportunidades cerradas, cuando se muestra la tasa de cierre, entonces se muestra “Sin datos” en lugar de una división por cero.
8. **CA-07-08** — Dado cualquier cambio en clientes u oportunidades, cuando se vuelve al panel, entonces los indicadores se recalculan y no se leen totales persistidos.

**Notas técnicas (implementación asistida por IA)**:

- Métricas puras en `src/crm-metrics.js`: `countClients`, `countOpenOpportunities`, `sumOpenAmount`, `overdueFollowUps`, `todayContacts`, `closeRate`.
- Fórmulas exactas en `data-model.md`, sección “Variables e indicadores descriptivos”. No persistir totales derivados.
- Interfaz: `src/components/dashboard.js`; reutilizar las tarjetas de estadísticas del template base.
- Pruebas: `tests/unit/crm-metrics.test.js` y `tests/integration/dashboard.test.js`.

---

## Casos límite

- **Sin clientes**: bloquear la creación de oportunidades y ofrecer crear un cliente.
- **Registro eliminado o referencia obsoleta**: avisar y actualizar selectores, sin guardar sobre otro registro.
- **Campos vacíos y espacios**: recortar texto; comparar códigos con trim y mayúsculas; no confundir monto cero con campo vacío.
- **Fechas imposibles**: rechazar, incluso si el navegador deja introducirlas; comparar fechas de calendario sin convertirlas a medianoche UTC.
- **Contacto opcional**: permitir email y teléfono vacíos y señalar información incompleta en el detalle.
- **Eliminar un cliente**: confirmar cuántas oportunidades, tickets, contactos y actividades irán a la papelera; aclarar que la restauración es posible mientras el elemento siga en la papelera y que la purga es irreversible; cancelar no muta datos.
- **Estado final**: mantenerlo al editar otros campos; no ofrecer reapertura en el MVP.
- **JSON corrupto o cuota agotada**: mostrar error recuperable; no reiniciar automáticamente ni afirmar que se guardó.
- **Varias pestañas**: detectar cambios con el evento `storage` y solicitar recarga antes de guardar un formulario obsoleto; no prometer concurrencia transaccional.
- **Configuración modificada**: preservar valores desconocidos ya guardados, informar incompatibilidades y exigir migración explícita antes de reinterpretarlos.
- **Enlace directo o botón Atrás**: restaurar una vista válida; proteger cambios sin guardar y usar Clientes como ruta de respaldo en P1 y Panel en P2.
- **Ticket sin producto**: bloquear el guardado y pedir la referencia del producto o un nombre de respaldo.
- **Ticket resuelto**: no permitir volver a “En proceso” en el MVP; editar otros campos conservando el estado.

## Requisitos

### Requisitos funcionales

- **FR-001**: El sistema DEBE registrar clientes con `name`, `code`, `category`, `accountOwner` y `acquisitionSource` obligatorios; `email`, `phone`, `contactName`, `description` y `targetDate` opcionales; `id`, `entity_id`, `createdAt` y `updatedAt` generados. La fecha de registro no se ingresa manualmente.
- **FR-002**: El sistema DEBE rechazar cualquier campo obligatorio vacío o compuesto solo por espacios, identificar los campos afectados, conservar lo ingresado y no persistir el registro.
- **FR-003**: El sistema DEBE normalizar `code` con trim y mayúsculas, rechazar duplicados y conservar una representación normalizada sin alterar el registro existente.
- **FR-004**: El sistema DEBE validar el correo cuando esté presente, exigiendo al menos “@” y dominio; si está vacío, el cliente se guarda y el detalle muestra “Contacto incompleto” cuando correo y teléfono están ambos vacíos.
- **FR-005**: El sistema DEBE validar `category`, `accountOwner` y `acquisitionSource` contra los catálogos de `ModuleConfig` y rechazar valores ajenos.
- **FR-006**: El sistema DEBE permitir editar un cliente conservando `id` y `entity_id`, aplicando las mismas validaciones y la unicidad de código.
- **FR-007**: El sistema DEBE mover a la papelera un cliente solo con confirmación explícita, informando cuántas oportunidades se moverán y, cuando la colección de tickets exista (P2), cuántos tickets, contactos y actividades. En P1 la operación atómica cubre cliente y oportunidades; en P2 se extiende a tickets, contactos y actividades. El conjunto queda recuperable mientras permanezca en la papelera (US-16); la purga definitiva exige una segunda confirmación. Cancelar no modifica nada.
- **FR-008**: El sistema DEBE buscar clientes con un único criterio comparado con nombre o código, sin distinguir mayúsculas, tildes ni espacios al inicio o al final.
- **FR-009**: El sistema DEBE mostrar todos los clientes coincidentes, permitir seleccionar uno y consultar su ficha con los campos registrados y los estados “sin información” y “sin programar”.
- **FR-010**: El sistema DEBE mostrar un mensaje cuando no se haya ingresado criterio y otro cuando no existan coincidencias.
- **FR-011**: La búsqueda y la consulta DEBEN ser de solo lectura: no modifican ni eliminan clientes, oportunidades ni tickets.
- **FR-012**: El sistema DEBE permitir filtrar resultados por tipo, responsable y origen, combinados con AND, y ofrecer limpiar filtros; también DEBE buscar oportunidades por asunto o folio mostrando el cliente vinculado en una sección identificada, sin mezclarlas sin etiqueta con los resultados de clientes.
- **FR-013**: El sistema DEBE guardar una `targetDate` opcional por cliente y distinguir “Vencido”, “Para hoy”, “Programado” y “Sin programar” usando el día local.
- **FR-014**: El sistema DEBE registrar oportunidades con cliente existente, `opportunityTitle`, `folio`, `series = OPP`, `startDate`, `endDate`, `totalAmount`, `currency = CLP`, `opportunityOwner`, `status = Nueva` y `notes` opcional; DEBE ofrecer el alta desde el área Oportunidades y la ficha del cliente; el acceso directo desde el panel se habilita en P2 (US-07).
- **FR-015**: El sistema DEBE validar la unicidad global de la pareja `series + folio` al crear y editar, excluyendo el registro actual.
- **FR-016**: El sistema DEBE validar `totalAmount` como número finito, entero y mayor o igual que cero en CLP; cero es válido.
- **FR-017**: El sistema DEBE validar fechas reales de calendario y exigir `endDate >= startDate`; una fecha vencida es válida y no se desplaza por zona horaria.
- **FR-018**: El sistema DEBE validar `opportunityOwner` contra el catálogo y forzar `status = Nueva` al crear, rechazando cualquier otra etapa inicial en la capa de dominio/almacenamiento.
- **FR-019**: El sistema DEBE impedir oportunidades huérfanas: el `entity_id` debe existir al guardar y no se asigna otro cliente automáticamente.
- **FR-020**: El sistema DEBE permitir editar oportunidades conservando `id` y `entity_id`, y eliminar oportunidades con confirmación; la eliminación solo borra la oportunidad y no altera al cliente.
- **FR-021**: El sistema DEBE aplicar el ciclo `Nueva → Contactada → Propuesta → Negociación → Ganada`, permitir `Perdida` desde cualquier estado abierto y rechazar saltos no declarados en interfaz y almacenamiento.
- **FR-022**: El sistema DEBE exigir `lossReason` no vacío al pasar a `Perdida` y tratar `Ganada` y `Perdida` como estados finales.
- **FR-023**: El sistema DEBE impedir reabrir oportunidades cerradas en el MVP y permitir editar otros campos conservando el estado.
- **FR-024**: El sistema DEBE mostrar los seis indicadores del panel con las fórmulas de `data-model.md`, recalcularlos al volver al panel y después de cada mutación, y no persistir totales derivados. “Seguimientos vencidos” y “Contactos para hoy” excluyen clientes `Inactivo`.
- **FR-025**: El sistema DEBE registrar tickets con cliente, producto, motivo (soporte, reclamo o consulta), descripción, prioridad y estado; `productId` es opcional y se acepta como cadena no vacía (el módulo Producto está fuera del alcance); `productName` es un respaldo de demo. **Ampliado por US-25 a US-27 (esquema v4)**: el alta exige además asunto, canal y folio generado, y admite solicitante, técnico, equipo, garantía y vínculo de origen.
- **FR-026**: El sistema DEBE mostrar los tickets por cliente, permitir `En proceso → Resuelto` únicamente con un resumen de solución no vacío, generando `resolvedAt` en la misma operación (US-11), y permitir editar motivo, descripción, prioridad y referencia del equipo conservando el estado; no se permite reapertura en el MVP y la prioridad se limita a Alta, Media o Baja. **Ampliado por US-25 a US-30 (esquema v4)**: bandeja global, ciclo `Nuevo → En proceso → En espera → En proceso → Resuelto → Cerrado`, historial append-only, SLA derivado y cierre terminal; la prioridad se congela desde `Resuelto`.
- **FR-027**: El sistema DEBE guardar solo los datos de contacto necesarios del cliente. En el MVP no se ofrece exportación del listado completo.
- **FR-028**: El sistema NO DEBE usar la ubicación geográfica del cliente para ordenar ni para priorizar oportunidades o tickets.
- **FR-029**: El sistema DEBE aplicar `moduleName`, etiquetas, campos personalizados, catálogos, ciclo de vida y color desde `ModuleConfig`; DEBE informar conflictos y conservar el respaldo genérico del template.
- **FR-030**: El sistema DEBE usar Cliente/Clientes y Oportunidad/Oportunidades en panel, gestión, formularios, búsqueda, detalle, mensajes y estados vacíos, en singular y plural, con fallback entidad/documento cuando no haya perfil.
- **FR-031**: El sistema DEBE persistir los registros tras navegar y recargar el mismo navegador, versionar explícitamente el esquema y no migrar datos en silencio.
- **FR-032**: El sistema DEBE manejar cuota agotada, JSON corrupto y formularios obsoletos por cambios en otra pestaña sin mostrar éxito falso ni sobrescribir datos previos.
- **FR-033**: El sistema DEBE renderizar asunto, notas y descripciones como texto seguro, sin ejecutar HTML o scripts.
- **FR-034**: El sistema DEBE mantener búsquedas correctas con 500 clientes y 1000 oportunidades y actualizar en menos de 500 ms en al menos 19 de 20 búsquedas.
- **FR-035**: El sistema DEBE permitir navegar y operar con teclado, con foco visible, etiquetas asociadas, mensajes de error comprensibles y contraste suficiente.
- **FR-036**: El sistema DEBE mantener una barra superior con la búsqueda global y la acción principal, y una barra lateral con Clientes, Oportunidades y Panel (este último en P2); DEBE organizar Clientes y Oportunidades en los submenús “Listado” y “Nuevo”, resaltar la vista activa y proteger los cambios sin guardar al navegar. La búsqueda deja de ser una entrada del menú lateral; el detalle está en `002-crm-ui-refresh`.

> **Nota de trazabilidad**: FR-027 a FR-035 reformulan el requisito no funcional correspondiente para que cada requisito funcional sea autónomo y verificable por separado. Es una redundancia intencional; ante cualquier conflicto de redacción, prevalece el NFR.

### Requisitos de extensibilidad

- **XR-001**: Configurar identidad, etiquetas, campos adicionales, estados y color mediante el perfil del módulo.
- **XR-002**: Centralizar las validaciones CRM adicionales en una capa de dominio, sin duplicar persistencia ni generación de identidad.
- **XR-003**: Mantener `entity_id` como contrato de vinculación para una futura integración con otros módulos.
- **XR-004**: Separar almacenamiento e interfaz para permitir sustituir `localStorage` por una API posteriormente.

## Entidades clave

- **Cliente (Entity)**: empresa prospecto, activa o inactiva; incluye nombre, código, tipo, responsable, origen, contacto principal y próxima fecha. De acá cuelgan las oportunidades y los tickets.
- **Oportunidad (Document)**: posible venta perteneciente a un solo cliente, con asunto, folio, fechas, monto y etapa.
- **Ticket (P2)**: falla, reclamo o consulta de un cliente sobre un producto, con descripción, prioridad y estado.
- **ModuleConfig**: configuración técnica estática; no es una tabla de transacciones ni de usuarios.
- **Producto y Empleado**: módulos externos previstos, fuera de este repositorio y del alcance del MVP; el CRM no los implementa y solo los referenciará cuando existan. En la demo, `productId` es opcional y `productName` actúa como respaldo.

El detalle de campos, tipos y relaciones está en `data-model.md`.

## Requisitos no funcionales

- **NFR-001 Accesibilidad**: la interfaz debe poder usarse con teclado, con foco visible, etiquetas asociadas a los campos, errores anunciados y contraste suficiente. Como objetivo verificable se adopta WCAG 2.1 AA: 4.5:1 para texto normal y 3:1 para texto grande y controles de interfaz. Las imágenes decorativas no deben transmitir información sin alternativa textual.
- **NFR-002 Rendimiento**: con 500 clientes y 1000 oportunidades, la búsqueda debe actualizarse en menos de 500 ms en al menos 19 de 20 mediciones; el panel debe recalcular sin bloquear la interfaz. Registrar navegador, equipo y mediciones.
- **NFR-003 Persistencia y recuperación**: ante cuota agotada, JSON corrupto o pestaña obsoleta, conservar la información previa, mostrar un error recuperable y no reiniciar el almacenamiento automáticamente.
- **NFR-004 Seguridad de renderizado**: todo texto ingresado se muestra como texto; no se inyecta HTML ni se ejecutan scripts.
- **NFR-005 Privacidad y minimización**: solo datos de contacto necesarios, sin datos bancarios ni contraseñas, y sin usar ubicación geográfica para ordenar o priorizar. En el MVP no se ofrece exportación masiva.
- **NFR-006 Compatibilidad**: navegadores modernos de escritorio y móvil; como mínimo Chrome y Firefox actuales, con Edge y Safari cuando estén disponibles. Vite y Vanilla JS según el template base. Registrar los navegadores realmente probados.
- **NFR-007 Integridad**: las operaciones de cascada y las transiciones de estado deben ser atómicas a nivel de la instantánea en memoria; no se aceptan escrituras parciales.
- **NFR-008 Versionado**: el esquema CRM debe tener versión explícita y cualquier migración debe ser visible y confirmada, nunca silenciosa.
- **NFR-009 Evidencia**: cada iteración debe registrar pruebas ejecutadas, resultados y decisiones; no se declaran pruebas no ejecutadas.

## Criterios de éxito

Son metas de aceptación pendientes de medir, no resultados obtenidos. El protocolo de medición se detalla en `plan.md` y en el anexo técnico. SC-001 a SC-004 requieren participantes reales (T069): no bloquean la implementación, pero deben medirse o declararse explícitamente pendientes antes de afirmar que se cumplen. No se inventan participantes ni resultados.

| ID | Meta | Verificación |
|---|---|---|
| SC-001 | Registrar un cliente válido en menos de 2 minutos desde formulario vacío | Prueba de uso con datos sintéticos |
| SC-002 | Crear una oportunidad desde la ficha de un cliente, con datos conocidos, en menos de 30 segundos | Recorrido con cliente precargado |
| SC-003 | Registrar una oportunidad completa desde formulario vacío en menos de 3 minutos | Recorrido con datos sintéticos |
| SC-004 | Al menos 90% de éxito en crear, editar, eliminar y buscar sin ayuda | 5 usuarios, 4 tareas cada uno; al menos 18 de 20 completadas |
| SC-005 | Actualización de búsqueda menor a 500 ms en al menos 19 de 20 búsquedas | 500 clientes y 1000 oportunidades; registrar navegador, equipo y mediciones |
| SC-006 | Cero referencias huérfanas y cero transiciones inválidas aceptadas | Pruebas de dominio y persistencia |
| SC-007 | Indicadores coinciden exactamente con la muestra de control definida en `data-model.md` | Cálculo manual contra el panel usando el fixture de control |
| SC-008 | Datos guardados permanecen tras recargar y navegar | Prueba de integración |
| SC-009 | Todas las etiquetas del perfil CRM usan Clientes/Oportunidades; el módulo base sin configuración conserva el fallback entidad/documento | Revisión de panel, gestión, búsqueda y detalle con el perfil CRM activo |
| SC-010 | `spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `contracts/entity-storage.md` y el MER describen las mismas entidades | Revisión de coherencia documental |

## Suposiciones, privacidad y sesgos

- Una sola empresa, un único navegador y moneda CLP. Se usa la fecha local del dispositivo.
- Los responsables se seleccionan de un catálogo de demostración; no representan cuentas autenticadas.
- No se requieren RUT ni domicilios para priorizar contactos.
- No se guardan contraseñas, datos bancarios ni información sensible en notas.
- `localStorage` no proporciona control de acceso ni seguridad equivalente a un sistema empresarial: cualquier persona con acceso al perfil del navegador puede consultar los datos y estos pueden perderse al borrar el almacenamiento. Antes de uso real se necesitarían autenticación, permisos, backend seguro, respaldo y una política de tratamiento y retención de datos.
- Los indicadores son descriptivos. Un monto elevado no demuestra mayor probabilidad de compra; un registro sin contacto no demuestra desinterés. No se puntúa a clientes por atributos personales ni se elaboran rankings de desempeño de ejecutivos. La tasa de cierre se interpreta junto con el número de casos cerrados y no como inferencia causal.

## Anexo técnico

Esta sección satisface el requerimiento del curso de incluir la parte técnica en las historias, sin contaminar los criterios de aceptación funcionales. Los criterios de aceptación siguen siendo la fuente de verdad para QA; este anexo es la guía de implementación.

### Arquitectura

- **Stack**: Vite + JavaScript ES2022 + HTML + CSS, sin framework. El template base está descrito en el `README.md`.
- **Punto de entrada**: `src/main.js`; coordinación en `src/app.js`.
- **Persistencia**: `src/storage.js`, sobre `localStorage`.
- **Configuración**: `src/module-config.js`.
- **Reglas de dominio**: `src/crm-rules.js` (funciones puras).
- **Indicadores**: `src/crm-metrics.js` (funciones puras).
- **Componentes**: `src/components/shell.js`, `custom-fields.js`, `entity-form.js`, `entity-list.js`, `entity-detail.js`, `document-form.js`, `document-list.js`, `search-bar.js`, `search-results.js`, `dashboard.js` y, para P2, `ticket-form.js` y `ticket-list.js`. La vista de edición de la oportunidad (`document-form.js` en modo edición) cumple la función de detalle; no se crea un componente separado.
- **Estilos**: `src/styles.css`, con tokens de color.

### Almacenamiento

Contrato completo de módulos, API pública, claves y cadena de versiones: [`contracts/module-api.md`](contracts/module-api.md).

- Claves documentadas por el template base: `erp_base_module:entities` y `erp_base_module:documents`.
- Clave de tickets: `erp_base_module:tickets`.
- Clave de versión de esquema: `erp_base_module:schemaVersion`.
- Operaciones base: `loadEntities`, `saveEntities`, `addEntity`, `updateEntity`, `deleteEntity`, `deleteDocumentsForEntity`; `loadDocuments`, `saveDocuments`, `addDocument`, `updateDocument`, `deleteDocument`; para P2, `loadTickets`, `saveTickets`, `addTicket`, `updateTicket`, `deleteTicketsForEntity`.
- La validación de dominio se ejecuta antes de escribir. Si la escritura falla, no se actualiza la instantánea en memoria ni se muestra éxito.

### Configuración del módulo (`ModuleConfig`)

| Clave | Valor propuesto |
|---|---|
| `moduleName` | CRM — Clientes y Oportunidades |
| `labels.entity` / `entities` | Cliente / Clientes |
| `labels.document` / `documents` | Oportunidad / Oportunidades |
| `customFields` | `contactName` (entity/text/opcional), `accountOwner` (entity/select/obligatorio), `acquisitionSource` (entity/select/obligatorio), `opportunityTitle` (document/text/obligatorio), `opportunityOwner` (document/select/obligatorio), `lossReason` (document/text/condicional) |
| `statusLifecycle.statuses` | Nueva, Contactada, Propuesta, Negociación, Ganada, Perdida |
| `statusLifecycle.transitions` | Nueva → Contactada, Perdida; Contactada → Propuesta, Perdida; Propuesta → Negociación, Perdida; Negociación → Ganada, Perdida; Ganada → ∅; Perdida → ∅ |
| `theme.accentColor` | `#0F766E` |

Catálogos de demostración:

- `category`: Prospecto, Activo, Inactivo.
- `accountOwner` / `opportunityOwner`: Ejecutivo A, Ejecutivo B.
- `acquisitionSource`: Sitio web, Referido, Contacto directo, Otro.
- `priority` de tickets (P2): Alta, Media, Baja.

### Funciones de dominio propuestas (lista no exhaustiva)

| Función | Responsabilidad |
|---|---|
| `normalizeCode(value)` | `trim` + mayúsculas para comparar códigos |
| `normalizeText(value)` | `trim`, minúsculas y eliminación de diacríticos para búsqueda |
| `isValidEmail(value)` | Validación básica de “@” y dominio |
| `validateClient(client, context)` | Campos obligatorios, catálogos y código único |
| `validateOpportunity(opportunity, context)` | Cliente existente, folio único, monto, fechas, responsable y etapa inicial |
| `canTransition(from, to)` | Transiciones válidas del ciclo de vida |
| `nextStatuses(status)` | Estados siguientes permitidos |
| `validateTicket(ticket)` | Cliente, producto, motivo, prioridad y estado |
| `searchClients(criterion, filters)` | Búsqueda normalizada por nombre/código y filtros AND |
| `searchOpportunities(criterion, filters)` | Búsqueda por asunto/folio con cliente asociado |

Además se implementan `getTargetDateStatus`, `validateStatusChange`, `validateAmount`, `validateOpportunityDates`, `isFolioUnique` y `canTransitionTicket`. Esta tabla no es exhaustiva.

### Indicadores

Las fórmulas exactas están en `data-model.md`, sección “Variables e indicadores descriptivos”. Se implementan como funciones puras en `src/crm-metrics.js` y se recalculan en cada render del panel; no se guardan en `localStorage`.

### Estrategia de pruebas

- **Unitarias**: `tests/unit/crm-rules.test.js`, `tests/unit/opportunity-rules.test.js`, `tests/unit/search.test.js`, `tests/unit/crm-metrics.test.js`, `tests/unit/lifecycle.test.js`, `tests/unit/ticket-rules.test.js`, `tests/unit/storage.test.js`, `tests/unit/module-config.test.js`, `tests/unit/security-render.test.js` (T060).
- **Integración**: `tests/integration/create-edit-delete-client.test.js`, `tests/integration/create-opportunity.test.js`, `tests/integration/opportunity-lifecycle.test.js`, `tests/integration/search-clients.test.js`, `tests/integration/dashboard.test.js`, `tests/integration/relabeling.test.js`, `tests/integration/tickets.test.js`, `tests/integration/storage-risks.test.js` (T061), `tests/integration/accessibility.test.js` (T062) y `tests/integration/critical-journey.test.js` (T070).
- **Rendimiento**: `tests/performance/search-performance.test.js` (T063).
- **Soporte**: `tests/setup.js` para limpiar `localStorage` entre pruebas (T004).
- **Regla test-first**: cada regla de negocio debe tener su prueba antes o junto con la implementación; no se considera terminada una historia sin pruebas que pasen.
- **Evidencia**: registrar en `plan.md` o en el README la fecha, el comando ejecutado y el resultado real. No declarar pruebas no ejecutadas.

### Uso de IA

El curso permite desarrollar la parte técnica con IA. Registrar en el README o en `plan.md` qué se generó con IA, qué se revisó manualmente y qué se verificó con pruebas. No se deben inventar resultados, participantes ni validación empresarial.

## Definición de terminado de la línea base

- [ ] La especificación, `plan.md`, `data-model.md`, el contrato y el MER describen las mismas entidades, campos y estados.
- [ ] Las historias P1 tienen criterios de aceptación verificables y pruebas asociadas.
- [ ] Las validaciones de cliente, oportunidad, folio, fechas, ciclo de vida y tickets se comparten entre interfaz y almacenamiento.
- [ ] El panel (P2) muestra los seis indicadores con las fórmulas acordadas.
- [ ] La terminología CRM se aplica en todas las vistas y existe fallback genérico.
- [ ] La versión integrada se ejecuta con `npm test` y `npm run build` y los resultados quedan registrados.
- [ ] Los tickets P2 están especificados y modelados, aunque se implementen en la segunda iteración.

### Historia de Usuario 8 — Recuperar una operación de almacenamiento interrumpida (Prioridad: P1)

Como **ejecutivo comercial**, quiero recuperar la información cuando una operación de guardado se interrumpe, para evitar que clientes, oportunidades y tickets queden incompletos o pierdan su relación.

**Por qué esta prioridad**: Una falla puede afectar varios registros relacionados. Antes de informar éxito, el sistema debe disponer de una versión completa y recuperable.

**Prueba independiente**: Registrar una empresa ficticia con una oportunidad y un ticket. Simular fallos durante el guardado, la eliminación y la recuperación. Reiniciar la aplicación y comprobar que no se acepta una combinación parcial de versiones.

**Dependencias**: Gestión de clientes, oportunidades y tickets; persistencia local. La comprobación de integridad se complementa con la Historia de Usuario 9.

#### Requisitos funcionales

- **FR-08-01**: El sistema DEBE conservar una versión completa recuperable antes de sustituir información previamente guardada.
- **FR-08-02**: El sistema DEBE tratar las operaciones que afectan registros relacionados como una unidad: se confirma el conjunto completo o se conserva la versión anterior.
- **FR-08-03**: El sistema DEBE detectar operaciones interrumpidas al iniciar y completar su recuperación antes de habilitar nuevas escrituras.
- **FR-08-04**: El sistema DEBE bloquear nuevas escrituras si no puede verificar una versión íntegra, informando el problema sin mostrar éxito falso.
- **FR-08-05**: El sistema DEBE confirmar un guardado únicamente después de comprobar que la versión completa quedó persistida.
- **FR-08-06**: El sistema DEBE informar y solicitar confirmación antes de una migración, conservando una versión recuperable y evitando conversiones silenciosas.

#### Escenarios de aceptación

1. **CA-08-01** — **Dado** un conjunto guardado, **cuando** se interrumpe una actualización, **entonces** se conserva una versión completa recuperable y no se confirma el cambio como terminado.

2. **CA-08-02** — **Dado** un cliente con oportunidades y tickets, **cuando** falla su eliminación en cascada, **entonces** la recuperación conserva el conjunto anterior completo o la eliminación completa confirmada, sin aceptar una eliminación parcial.

3. **CA-08-03** — **Dada** una operación interrumpida, **cuando** se inicia la aplicación, **entonces** se comprueba si existe una recuperación pendiente antes de permitir modificaciones.

4. **CA-08-04** — **Dada** una recuperación que no puede completarse, **cuando** se intenta modificar información, **entonces** se bloquea la escritura y se informa el problema sin asegurar una conservación que no pudo verificarse.

5. **CA-08-05** — **Dado** un guardado confirmado, **cuando** se recarga la aplicación, **entonces** permanecen todos los cambios confirmados y sus relaciones.

6. **CA-08-06** — **Dado** un formato anterior que necesita conversión, **cuando** se solicita migrarlo, **entonces** se explica el cambio, se pide confirmación y se conserva una versión recuperable.

7. **CA-08-07** — **Dada** una migración propuesta, **cuando** el usuario cancela, **entonces** se conserva el formato original y no se habilitan operaciones incompatibles con esa versión.

8. **CA-08-08** — **Dado** que no existe espacio suficiente para preparar una versión recuperable, **cuando** se intenta guardar, **entonces** se rechaza la operación antes de reemplazar la versión vigente y se conserva el formulario.

#### Notas técnicas

- Centralizar la escritura y recuperación en `src/storage.js`; los componentes no escriben directamente en `localStorage`.
- Documentar en `contracts/entity-storage.md` el protocolo utilizado para preparar, confirmar y recuperar una versión.
- No considerar varias escrituras separadas como una transacción garantizada sin un mecanismo de recuperación.
- Validar el conjunto antes de confirmarlo, reutilizando la comprobación de integridad de la Historia de Usuario 9.
- Distinguir una migración del formato persistido de una recuperación del mismo formato.
- Si se incorporan claves o versiones nuevas, actualizar modelo, contrato y documentación de migración. Este cambio corresponde a persistencia, no al rediseño visual.
- La recuperación protege frente a interrupciones de la aplicación; no sustituye un respaldo externo ni recupera datos borrados por el usuario desde el navegador.
- Probar fallos en cada etapa, incluidos fallos durante la propia recuperación y reinicios entre escrituras.

**Trazabilidad**: FR-08-01 y FR-08-02 → CA-08-01, CA-08-02 y CA-08-08; FR-08-03 y FR-08-04 → CA-08-03 y CA-08-04; FR-08-05 → CA-08-05; FR-08-06 → CA-08-06 y CA-08-07.

---

### Historia de Usuario 9 — Verificar la integridad de la cartera almacenada (Prioridad: P1)

Como **usuario del CRM**, quiero comprobar la integridad de clientes, oportunidades y tickets antes de utilizarlos o guardar cambios, para trabajar con información coherente y evitar registros incompatibles o sin relación.

**Por qué esta prioridad**: La integridad debe protegerse tanto en formularios como en guardados completos y datos provenientes de versiones anteriores.

**Prueba independiente**: Preparar datos sintéticos con referencias huérfanas, identificadores repetidos, códigos duplicados y valores inválidos. Comprobar que se detectan sin eliminar ni corregir automáticamente los originales.

**Dependencias**: Modelo de clientes, oportunidades y tickets; reglas de dominio existentes. Complementa la recuperación de la Historia de Usuario 8.

#### Requisitos funcionales

- **FR-09-01**: El sistema DEBE verificar la estructura, versión, campos obligatorios y tipos de los registros antes de habilitar su modificación.
- **FR-09-02**: El sistema DEBE comprobar la unicidad de los identificadores y códigos según las reglas del modelo, incluida la pareja serie y folio de las oportunidades.
- **FR-09-03**: El sistema DEBE comprobar que cada oportunidad y ticket esté vinculado a un cliente existente.
- **FR-09-04**: El sistema DEBE aplicar las mismas reglas de dominio en formularios, operaciones individuales y guardados completos.
- **FR-09-05**: El sistema DEBE validar los cambios de estado comparándolos con la versión anterior, rechazando transiciones no permitidas.
- **FR-09-06**: El sistema DEBE rechazar un conjunto inválido sin persistirlo parcialmente, indicando el registro o campo afectado.
- **FR-09-07**: El sistema DEBE conservar campos históricos desconocidos sin reinterpretarlos y requerir una migración explícita cuando exista incompatibilidad.

#### Escenarios de aceptación

1. **CA-09-01** — **Dados** registros almacenados, **cuando** se inicia la aplicación, **entonces** se verifican su estructura, campos obligatorios y relaciones antes de habilitar modificaciones.

2. **CA-09-02** — **Dada** una oportunidad o un ticket cuyo cliente no existe, **cuando** se verifica el conjunto, **entonces** se identifica la referencia inválida y no se asigna otro cliente automáticamente.

3. **CA-09-03** — **Dados** identificadores repetidos o códigos duplicados después de normalizarlos, **cuando** se intenta guardar, **entonces** se rechaza la operación sin alterar la versión anterior.

4. **CA-09-04** — **Dada** una oportunidad con monto, fechas o etapa incompatibles, **cuando** se guarda por cualquier mecanismo disponible, **entonces** se aplican las mismas reglas del formulario.

5. **CA-09-05** — **Dado** un cambio de etapa, **cuando** se valida, **entonces** se compara con el estado anterior y se rechazan saltos y reaperturas no permitidos.

6. **CA-09-06** — **Dada** una inconsistencia en un guardado completo, **cuando** se confirma la operación, **entonces** no se guarda únicamente una parte ni se muestra éxito.

7. **CA-09-07** — **Dados** campos históricos desconocidos, **cuando** se revisan o actualizan los registros, **entonces** se conservan sin reinterpretarlos y se informa cualquier incompatibilidad que requiera migración.

8. **CA-09-08** — **Dadas** dos oportunidades con la misma pareja de serie y folio, **cuando** se valida el conjunto, **entonces** se rechaza el duplicado y se identifican los registros afectados.

9. **CA-09-09** — **Dado** un conjunto válido con oportunidades cerradas, **cuando** se carga para consulta, **entonces** sus estados se conservan sin exigir reconstruir transiciones históricas que el sistema no registra.

10. **CA-09-10** — **Dada** una eliminación válida de cliente con sus registros relacionados, **cuando** se verifica el conjunto resultante, **entonces** no quedan oportunidades ni tickets huérfanos.

#### Notas técnicas

- Mantener las reglas de negocio en `src/crm-rules.js` y utilizarlas desde `src/storage.js` y los formularios.
- Incorporar una validación del conjunto completo antes de confirmar cualquier escritura.
- Diferenciar la validación de un estado almacenado de la validación de una transición: cargar una oportunidad “Ganada” válida no equivale a crearla directamente en esa etapa.
- Comparar las actualizaciones con los registros anteriores para proteger identificadores inmutables y estados finales.
- No inferir ni inventar un historial de transiciones.
- Los errores deben identificar registros mediante referencias comprensibles, como código de cliente o serie y folio.
- Los mecanismos de preparación de datos de prueba no deben habilitar excepciones de validación en producción.
- Añadir pruebas unitarias de integridad y pruebas de integración que comparen el almacenamiento antes y después de un rechazo.

**Trazabilidad**: FR-09-01 → CA-09-01 y CA-09-09; FR-09-02 → CA-09-03 y CA-09-08; FR-09-03 → CA-09-02 y CA-09-10; FR-09-04 → CA-09-04; FR-09-05 → CA-09-05; FR-09-06 → CA-09-06; FR-09-07 → CA-09-07.

---

### Historia de Usuario 10 — Proteger el trabajo en el alta rápida de clientes (Prioridad: P1)

Como **ejecutivo comercial**, quiero conservar la información que completo cuando registro un cliente desde una oportunidad, para continuar el proceso sin perder datos ni guardar sobre información desactualizada.

**Por qué esta prioridad**: El alta rápida conecta clientes y oportunidades y necesita las mismas protecciones de guardado y descarte que los formularios principales.

**Prueba independiente**: Completar parcialmente una oportunidad, abrir el alta rápida y modificar ambos formularios. Probar guardar, cancelar, cerrar con teclado y recibir un cambio relevante desde otra pestaña.

**Dependencias**: Registro de clientes y oportunidades; alta rápida y ventanas superpuestas del rediseño de interfaz.

#### Requisitos funcionales

- **FR-10-01**: El sistema debe conservar los datos de la oportunidad mientras se abre, utiliza o cancela el alta rápida.
- **FR-10-02**: El sistema debe solicitar confirmación antes de descartar cambios del alta rápida, independientemente del mecanismo de cierre.
- **FR-10-03**: El sistema debe seleccionar en la oportunidad al cliente creado correctamente, sin borrar los demás campos.
- **FR-10-04**: El sistema debe distinguir el cliente ya guardado de la oportunidad todavía pendiente, aclarando que cancelar esta última no elimina al cliente.
- **FR-10-05**: El sistema debe bloquear el guardado del alta rápida cuando existan cambios relevantes de otra pestaña que vuelvan obsoleto el formulario.
- **FR-10-06**: El sistema debe mantener el foco dentro de la ventana superior y devolverlo al control correspondiente al cerrarla.
- **FR-10-07**: El sistema debe conservar lo escrito ante errores de validación o persistencia y evitar confirmaciones de éxito falsas.
- **FR-10-08**: El sistema debe ignorar cambios de almacenamiento ajenos al CRM al determinar si el formulario está obsoleto.

#### Escenarios de aceptación

1. **CA-10-01** — **Dada** una oportunidad con información ingresada, **cuando** se abre el alta rápida, **entonces** se conservan sus campos.

2. **CA-10-02** — **Dada** un alta rápida modificada, **cuando** se intenta cerrar con Cancelar, Escape o clic fuera, **entonces** se ofrecen “Descartar” y “Seguir editando”.

3. **CA-10-03** — **Dada** esa confirmación, **cuando** se selecciona “Seguir editando”, **entonces** se conserva todo lo introducido.

4. **CA-10-04** — **Dada** esa confirmación, **cuando** se selecciona “Descartar”, **entonces** se cierra únicamente el alta rápida, no se crea el cliente y la oportunidad conserva sus datos.

5. **CA-10-05** — **Dado** un cliente válido guardado al vuelo, **cuando** finaliza el guardado, **entonces** queda seleccionado en la oportunidad sin borrar lo escrito.

6. **CA-10-06** — **Dado** un cliente creado al vuelo, **cuando** posteriormente se cancela la oportunidad, **entonces** el cliente permanece guardado y se aclara ese resultado.

7. **CA-10-07** — **Dado** un cambio relevante del CRM desde otra pestaña, **cuando** se intenta guardar en el alta rápida, **entonces** se bloquea la operación, se conserva lo escrito y se informa que debe recargarse la aplicación. Antes de recargar se permite revisar y copiar los datos pendientes.

8. **CA-10-08** — **Dados** formularios superpuestos, **cuando** se utiliza el teclado, **entonces** solo el elemento superior recibe el foco y, al cerrarlo, este vuelve al control que lo abrió.

9. **CA-10-09** — **Dado** un cambio de almacenamiento ajeno al CRM, **cuando** se recibe el aviso del navegador, **entonces** no se bloquea innecesariamente el formulario.

10. **CA-10-10** — **Dado** un cliente con campos inválidos o código duplicado, **cuando** se intenta guardar desde el alta rápida, **entonces** se muestran los errores, no se crea el registro y se conservan ambos formularios.

11. **CA-10-11** — **Dado** un error de almacenamiento durante el alta rápida, **cuando** falla el guardado, **entonces** no se cierra el formulario ni se selecciona un cliente inexistente en la oportunidad.

12. **CA-10-12** — **Dado** un alta rápida sin cambios, **cuando** se cierra, **entonces** se vuelve a la oportunidad sin solicitar un descarte innecesario.

#### Notas técnicas

- Reutilizar `validateClient` y las operaciones de `src/storage.js`; no duplicar reglas en `src/components/quick-create-client.js`.
- Compartir la protección ante datos obsoletos con los formularios principales de `src/app.js`.
- Considerar relevantes las claves utilizadas por el CRM y el borrado completo del almacenamiento; ignorar claves de otras funcionalidades.
- Registrar cambios reales en el alta rápida para decidir si corresponde mostrar la confirmación de descarte.
- Utilizar el controlador de `src/components/ui-overlay.js` para foco, cierre y superposición.
- Conservar el formulario de oportunidad en memoria mientras se utiliza el alta rápida. Esta historia no promete restaurar borradores después de recargar.
- El cliente y la oportunidad son guardados independientes: un cliente confirmado permanece aunque luego se cancele la oportunidad.
- Ampliar las pruebas de alta rápida con cancelación, errores, cambio de pestaña, foco y conservación de campos.

**Trazabilidad**: FR-10-01 → CA-10-01 y CA-10-04; FR-10-02 → CA-10-02, CA-10-03 y CA-10-12; FR-10-03 → CA-10-05; FR-10-04 → CA-10-06; FR-10-05 → CA-10-07; FR-10-06 → CA-10-08; FR-10-07 → CA-10-10 y CA-10-11; FR-10-08 → CA-10-09.

---

### Historia de Usuario 11 — Registrar la solución del ticket y distinguir el equipo atendido (Prioridad: P2)

Como **técnico de soporte**, quiero identificar el equipo atendido y registrar la solución aplicada al resolver un ticket, para consultar qué problema presentó y qué atención recibió.

**Por qué esta prioridad**: Marcar un ticket como resuelto no explica qué se hizo. Distinguir equipos del mismo producto completa el seguimiento de posventa sin exigir un módulo de inventario.

**Prueba independiente**: Crear dos tickets de una empresa ficticia para equipos del mismo producto con referencias distintas. Resolverlos con soluciones diferentes y comprobar que los datos permanecen después de recargar.

**Dependencias**: Registro y consulta de tickets. Los cambios de esquema utilizan la migración explícita y la protección de datos de las Historias de Usuario 8 y 9.

#### Requisitos funcionales

- **FR-11-01**: El sistema DEBE permitir una referencia opcional del equipo, como número de serie o código interno, sin exigir un catálogo de inventario.
- **FR-11-02**: El sistema DEBE mostrar “Equipo no individualizado” cuando no exista referencia.
- **FR-11-03**: El sistema DEBE exigir un resumen de solución no vacío al pasar un ticket de “En proceso” a “Resuelto”.
- **FR-11-04**: El sistema DEBE guardar la solución, el estado final y la fecha y hora de resolución como una sola operación.
- **FR-11-05**: El sistema DEBE mostrar y conservar la referencia del equipo, la solución y la fecha de resolución después de navegar o recargar.
- **FR-11-06**: El sistema DEBE conservar el estado final, la solución y la fecha de resolución al editar otros campos permitidos, sin permitir reapertura.
- **FR-11-07**: El sistema DEBE conservar los tickets históricos mediante una migración explícita, identificando los datos de resolución ausentes sin inventarlos.
- **FR-11-08**: El sistema DEBE presentar los textos ingresados como contenido seguro, sin ejecutar HTML ni scripts.

#### Escenarios de aceptación

1. **CA-11-01** — **Dado** un ticket asociado a cliente y producto, **cuando** se conoce la referencia individual del equipo, **entonces** puede registrarse su número de serie o código interno.

2. **CA-11-02** — **Dado** que no se conoce esa referencia, **cuando** se completan los demás campos obligatorios, **entonces** se permite guardar y el detalle muestra “Equipo no individualizado”.

3. **CA-11-03** — **Dado** un ticket “En proceso”, **cuando** se solicita resolverlo, **entonces** se exige un resumen de la solución o atención realizada.

4. **CA-11-04** — **Dado** un resumen vacío o compuesto solo por espacios, **cuando** se confirma la resolución, **entonces** se impide el cambio y se conserva lo escrito.

5. **CA-11-05** — **Dado** un resumen válido, **cuando** se confirma la resolución, **entonces** se guarda la solución, se genera la fecha y hora de resolución y el estado cambia a “Resuelto”.

6. **CA-11-06** — **Dado** un ticket resuelto, **cuando** se consulta, **entonces** se muestran cliente, producto, referencia disponible, problema, solución y fecha de resolución.

7. **CA-11-07** — **Dados** equipos del mismo producto con referencias distintas, **cuando** se consultan sus tickets, **entonces** se distingue cuál corresponde a cada equipo.

8. **CA-11-08** — **Dado** un ticket resuelto guardado, **cuando** se recarga, **entonces** permanecen su estado, referencia, solución y fecha de resolución.

9. **CA-11-09** — **Dado** un ticket histórico resuelto sin esos datos, **cuando** se migra explícitamente, **entonces** se conserva identificado como histórico, sin inventar solución ni fecha.

10. **CA-11-10** — **Dado** un ticket resuelto, **cuando** se editan otros campos permitidos, **entonces** se conservan el estado final, la solución y la fecha de resolución; no se permite reabrirlo.

11. **CA-11-11** — **Dado** un error durante el guardado de la resolución, **cuando** la operación no puede completarse, **entonces** no se confirma el ticket como resuelto y se conserva el resumen escrito para volver a intentarlo.

12. **CA-11-12** — **Dado** un resumen que contiene etiquetas HTML o código, **cuando** se guarda y consulta, **entonces** se muestra como texto sin ejecutarse.

#### Actualización del modelo de datos

Se incorporan los siguientes campos a Ticket:

| Campo | Tipo | Regla |
|---|---|---|
| `equipmentReference` | Texto opcional | Referencia del equipo, recortada. No es una clave única global ni sustituye a `productId`. |
| `resolutionSummary` | Texto | Obligatorio al resolver un ticket nuevo; no puede contener únicamente espacios. |
| `resolvedAt` | Fecha y hora ISO 8601 | Generada por el sistema al resolver; se conserva en ediciones posteriores. |
| `legacyResolutionIncomplete` | Booleano | Generado únicamente por la migración para identificar tickets históricos resueltos sin solución o fecha verificable. No editable por el usuario. |

Los tickets nuevos se crean en “En proceso”, sin `resolvedAt`. La ausencia de datos de resolución solo se admite en tickets históricos identificados por la migración. Los campos existentes de cliente, producto, motivo, descripción, prioridad y estado conservan su significado.

#### Notas técnicas

- Ampliar las reglas de tickets en `src/crm-rules.js` y sus operaciones en `src/storage.js`.
- Actualizar formulario, listado o detalle en `src/components/ticket-form.js` y `src/components/ticket-list.js`.
- La acción “Resolver” debe solicitar el resumen antes de confirmar el cambio.
- Generar `resolvedAt` desde el sistema, no como un campo ingresado manualmente.
- Guardar estado, resumen y fecha mediante el mismo mecanismo protegido de persistencia.
- Actualizar `data-model.md`, el contrato, el MER y la documentación de migración.
- Mantener Producto como referencia externa; no crear tablas de inventario, ventas o garantías.
- Añadir pruebas de resolución válida, resumen vacío, persistencia, errores de escritura, datos históricos y renderizado seguro.

**Trazabilidad**: FR-11-01 → CA-11-01 y CA-11-07; FR-11-02 → CA-11-02; FR-11-03 → CA-11-03 y CA-11-04; FR-11-04 → CA-11-05 y CA-11-11; FR-11-05 → CA-11-06 y CA-11-08; FR-11-06 → CA-11-10; FR-11-07 → CA-11-09; FR-11-08 → CA-11-12.

---

## Actualización frontend-only del CRM (iteración 4)

**Estado**: Implementado; validación manual pendiente (T142)  
**Creada**: 2026-11-23  
**Actualizada**: 2026-11-23 (poda a alcance esencial)  
**Entrada**: Agregar al CRM actual, sin backend, solo las capacidades que un ejecutivo comercial usa a diario: contactos múltiples, seguimiento de actividades, historial por cliente, Kanban editable y recuperación de borrados.  
**Referencias**: [`data-model.md`](data-model.md) para el modelo vigente.

> **Nota de alcance**: esta actualización no reemplaza la línea base. Las historias US-01 a US-11 y sus requisitos siguen vigentes. Esta iteración agrega solo US-12 a US-16. Las demás historias propuestas quedan fuera de esta iteración y no se documentan como pendientes.

### Decisiones de alcance de la actualización

- **Solo frontend**: sin backend, servidores, APIs externas ni integraciones. Los datos viven en el almacenamiento local del navegador.
- **Aditiva**: no se reemplazan las colecciones actuales de clientes, oportunidades y tickets ni su estructura. Los contactos, las actividades y la papelera se guardan en una capa CRM separada.
- **Una sola organización y un solo workspace**. No hay multi-tenant ni aislamiento por organización.
- **Moneda única CLP**. No se incorporan tipos de cambio ni multimoneda.
- **Sin administración de datos**: no hay importación, exportación, respaldo ni restauración de respaldos, detección de duplicados ni fusión de registros. La restauración desde la papelera de US-16 no es restauración de respaldos y sí está en alcance.
- **Sin bitácora ni historial de etapas**: el timeline se arma con actividades y tickets, no con eventos de sistema.
- **Sin perfil local**: los responsables siguen saliendo del catálogo estático de `ModuleConfig`.
- **Papelera de mejor esfuerzo**: conserva los últimos 50 clientes eliminados junto con sus relaciones y no sustituye un respaldo.

### Fuera de alcance de la actualización

- Autenticación, autorización por roles, permisos reales y multi-tenant.
- Importación CSV, exportación CSV/JSON, respaldo, restauración de respaldos y reportes descargables.
- Detección de duplicados, fusión de registros y revisión de huérfanos.
- Bitácora de cambios e historial de etapas. El aviso de pestaña obsoleta **sí** aplica: es requisito de US-10 (FR-10-05, CA-10-07) y de FR-032, y se implementa en T093/T097.
- Perfil local simulado y cualquier forma de identidad de usuario.
- Nuevos tipos de campo personalizado y editor de campos.
- Paginación visible: el rendimiento se mantiene como requisito no funcional (NFR-002).
- Envío real de correos o mensajes: una actividad de tipo correo solo registra que se hizo.
- Multimoneda, integraciones, adjuntos y sincronización en tiempo real.
- Migraciones o cambios destructivos en las colecciones actuales.

### Resumen de historias

| Historia | Tema | Prioridad | Dependencias principales |
|---|---|---|---|
| US-12 | Contactos múltiples por cliente | P1 | US-01 |
| US-13 | Actividades y tareas | P1 | US-01, US-12 |
| US-14 | Timeline por cliente y oportunidad | P1 | US-13, US-03 |
| US-15 | Kanban editable | P1 | US-05 |
| US-16 | Papelera de clientes con cascada | P2 | US-01, US-12, US-13 |

> La numeración se compactó para no dejar huecos. Equivalencia con la propuesta anterior: US-12 → US-12, US-13 → US-15, US-14 → US-16, US-15 → US-17 y US-16 → US-25. Las demás historias propuestas se descartaron.

> Los responsables de US-12 a US-16 se completan con la misma convención de la tabla “Organización por integrante”: `[asignar]` o `[transversal]` según corresponda.

### Historia de Usuario 12 — Contactos múltiples por cliente (Prioridad: P1)

**Como** ejecutivo comercial, **quiero** registrar varios contactos por cliente y marcar uno como principal, **para** no depender de un único interlocutor y poder asociar oportunidades y actividades a la persona correcta.

**Por qué esta prioridad**: hoy un cliente solo tiene un contacto principal. Sin contactos múltiples, el CRM no refleja cómo se compra en una empresa.

**Prueba independiente**: crear un cliente con dos contactos, marcar el segundo como principal, buscar por el correo del primero y verificar que ambos aparecen en la ficha y pueden asociarse a una oportunidad.

**Escenarios de aceptación**:

1. **CA-12-01** — **Dado** un cliente existente, **cuando** agrego un contacto con nombre, cargo, correo y teléfono, **entonces** el contacto aparece en la ficha del cliente y queda disponible para oportunidades y actividades.
2. **CA-12-02** — **Dado** un cliente con varios contactos, **cuando** marco uno como principal, **entonces** el anterior deja de serlo y queda exactamente un contacto principal.
3. **CA-12-03** — **Dado** un cliente heredado con `contactName`, **cuando** abro su ficha por primera vez, **entonces** ese valor se convierte en el contacto principal sin duplicarlo y sin pérdida de información.
4. **CA-12-04** — **Dado** un contacto asociado a actividades u oportunidades, **cuando** intento eliminarlo, **entonces** el sistema me advierte y me permite reasignar o confirmar la eliminación.
5. **CA-12-05** — **Dado** un término de búsqueda que coincide con el nombre, correo o teléfono de un contacto, **cuando** busco, **entonces** aparece el cliente asociado.

**Dependencias**: US-01. **Casos límite**: cliente sin contactos, eliminación del contacto principal, correo repetido, cliente eliminado con contactos asociados.

---

### Historia de Usuario 13 — Actividades y tareas (Prioridad: P1)

**Como** ejecutivo comercial, **quiero** registrar llamadas, correos, reuniones, notas y tareas con vencimiento y responsable, **para** no perder seguimientos y saber qué hacer después.

**Por qué esta prioridad**: el CRM actual solo tiene una fecha de próximo contacto. No hay historial de interacciones ni tareas accionables.

**Prueba independiente**: crear una tarea con vencimiento para un cliente, completarla y verificar que desaparece de pendientes y aparece en el timeline.

**Escenarios de aceptación**:

1. **CA-13-01** — **Dado** un cliente, **cuando** creo una actividad de tipo llamada, correo, reunión o nota, **entonces** puedo indicar asunto, notas, fecha, responsable y vínculo opcional a contacto u oportunidad.
2. **CA-13-02** — **Dado** una actividad de tipo tarea, **cuando** la guardo sin fecha de vencimiento, **entonces** el sistema la rechaza.
3. **CA-13-03** — **Dado** una actividad pendiente, **cuando** la marco como completada, **entonces** se registra la fecha de cierre y deja de contar como pendiente.
4. **CA-13-04** — **Dado** una actividad con vencimiento anterior a hoy y sin completar, **cuando** abro el panel o la ficha, **entonces** se muestra como vencida.
5. **CA-13-05** — **Dado** un cliente con actividades, **cuando** elimino el cliente, **entonces** sus actividades se conservan en la papelera junto con el cliente (US-16).

**Nota**: una actividad de tipo correo no envía correos ni mensajes; solo deja registro de que la comunicación ocurrió.

**Dependencias**: US-01, US-12. **Casos límite**: actividad sin cliente, tarea sin vencimiento, actividad vinculada a una oportunidad eliminada, cambio de responsable, fechas en zona horaria local.

---

### Historia de Usuario 14 — Timeline por cliente y oportunidad (Prioridad: P1)

**Como** ejecutivo comercial, **quiero** ver en orden cronológico las actividades y los tickets de un cliente u oportunidad, **para** entender el contexto antes de contactarlo.

**Por qué esta prioridad**: la información está dispersa entre fichas, tickets y formularios. Un timeline reduce el tiempo de preparación de una llamada.

**Prueba independiente**: abrir un cliente con dos actividades y un ticket, verificar el orden descendente, filtrar por tipo y comprobar que el detalle de cada evento es legible.

**Escenarios de aceptación**:

1. **CA-14-01** — **Dado** un cliente con actividades y tickets, **cuando** abro su timeline, **entonces** veo ambos tipos ordenados del más reciente al más antiguo.
2. **CA-14-02** — **Dado** una oportunidad con actividades, **cuando** abro su timeline, **entonces** veo solo las actividades asociadas, sin eventos de sistema ni cambios de etapa.
3. **CA-14-03** — **Dado** un timeline con muchos eventos, **cuando** aplico un filtro por tipo o fecha, **entonces** solo se muestran los eventos que cumplen el filtro.
4. **CA-14-04** — **Dado** un evento del timeline, **cuando** lo selecciono, **entonces** veo tipo, fecha, responsable y resumen, sin opción de editarlo desde el timeline.
5. **CA-14-05** — **Dado** un cliente sin actividad, **cuando** abro el timeline, **entonces** veo un estado vacío con una acción para registrar la primera actividad.

**Dependencias**: US-13, US-03. **Casos límite**: historial extenso, evento sin responsable, registro eliminado, fechas inválidas, tickets cerrados.

---

### Historia de Usuario 15 — Kanban editable con transiciones validadas (Prioridad: P1)

**Como** ejecutivo comercial, **quiero** mover oportunidades entre etapas arrastrándolas o usando el teclado, **para** actualizar el pipeline sin abrir el formulario completo.

**Por qué esta prioridad**: el Kanban actual es solo lectura. Mover etapas es la operación más frecuente de un CRM.

**Prueba independiente**: arrastrar una oportunidad de “Nueva” a “Contactada”, verificar la actualización; intentar un salto inválido y comprobar que la tarjeta vuelve a su columna.

**Escenarios de aceptación**:

1. **CA-15-01** — **Dado** el tablero Kanban, **cuando** arrastro una oportunidad a una etapa permitida, **entonces** la etapa se actualiza y los totales de ambas columnas se recalculan.
2. **CA-15-02** — **Dado** una oportunidad en “Nueva”, **cuando** intento moverla directamente a “Ganada”, **entonces** el sistema rechaza la transición y la tarjeta vuelve a su lugar.
3. **CA-15-03** — **Dado** una oportunidad que muevo a “Perdida”, **cuando** suelto la tarjeta, **entonces** se abre la solicitud del `lossReason` de texto libre y, si cancelo, no se modifica nada.
4. **CA-15-04** — **Dado** un usuario que no puede arrastrar, **cuando** usa el menú de mover etapa, **entonces** puede completar la misma operación con teclado.

**Dependencias**: US-05. **Casos límite**: transición inválida, motivo de pérdida cancelado, oportunidad ya cerrada, columnas vacías, muchos registros por columna.

---

### Historia de Usuario 16 — Papelera de clientes con cascada (Prioridad: P2)

**Como** usuario, **quiero** que los clientes eliminados vayan a una papelera y puedan restaurarse con sus relaciones, **para** recuperarme de borrados accidentales sin tocar la estructura actual.

**Por qué esta prioridad**: hoy el borrado de un cliente elimina en cascada sus oportunidades y tickets sin recuperación.

**Prueba independiente**: eliminar un cliente con una oportunidad, un ticket, un contacto y una actividad, verificar que el conjunto aparece en la papelera y restaurarlo completo.

**Escenarios de aceptación**:

1. **CA-16-01** — **Dado** un cliente, **cuando** lo elimino, **entonces** se guarda un elemento recuperable con el cliente, sus oportunidades, tickets, contactos y actividades.
2. **CA-16-02** — **Dado** un elemento en papelera, **cuando** lo restauro, **entonces** vuelve con todos sus datos y relaciones, y se detectan conflictos de identificadores.
3. **CA-16-03** — **Dado** un elemento en papelera, **cuando** lo purgo, **entonces** se pide confirmación y la eliminación es definitiva.
4. **CA-16-04** — **Dado** que la papelera ya conserva 50 clientes, **cuando** elimino uno más, **entonces** se descarta el más antiguo y se advierte que la papelera es local y limitada.
5. **CA-16-05** — **Dado** la papelera, **cuando** reviso su contenido, **entonces** puedo ver tipo, fecha de eliminación y cantidad de registros asociados.

**Dependencias**: US-01, US-12, US-13. **Casos límite**: restauración con ID ya existente, cliente restaurado sin una de sus oportunidades, purga del último elemento, papelera llena, cliente eliminado sin relaciones.

---

### Casos límite de la actualización

- Cliente heredado sin contactos, actividades ni timeline.
- Eliminación del contacto principal de un cliente con varios contactos.
- Tarea sin vencimiento.
- Actividad vinculada a una oportunidad eliminada.
- Registro restaurado cuyo identificador ya existe.
- Borrado de cliente con oportunidades, tickets, contactos y actividades.
- Almacenamiento del navegador lleno o no disponible.
- Fechas y vencimientos en zona horaria local.
- Kanban con transición inválida o motivo de pérdida cancelado.
- Papelera que alcanza el límite de 50 clientes.
- Historial extenso en el timeline.

### Entidades clave de la actualización

- **Contacto**: persona asociada a un cliente, con nombre, cargo, correo, teléfono y condición de principal. Un cliente puede tener varios contactos y exactamente uno principal cuando tenga al menos un contacto.
- **Actividad**: llamada, correo, reunión, nota o tarea vinculada a un cliente y, opcionalmente, a un contacto y una oportunidad. Incluye asunto, notas, vencimiento, responsable y estado.
- **Elemento de papelera**: conjunto recuperable formado por un cliente eliminado y sus oportunidades, tickets, contactos y actividades.

La oportunidad conserva sus campos actuales; `lossReason` sigue siendo texto libre. El campo `contactName` del cliente se conserva solo como dato heredado que se migra al primer contacto. El detalle de campos, tipos y relaciones debe incorporarse a `data-model.md` durante la planificación.

### Requisitos funcionales de la actualización

| ID | Requisito | Historia |
|---|---|---|
| FR-037 | El sistema DEBE permitir varios contactos por cliente y asociarlos a oportunidades y actividades. | US-12 |
| FR-038 | El sistema DEBE garantizar como máximo un contacto principal por cliente y exactamente uno cuando el cliente tenga al menos un contacto; al marcar uno como principal, el anterior deja de serlo. DEBE migrar `contactName` al primer contacto sin duplicarlo. | US-12 |
| FR-039 | El sistema DEBE permitir crear, editar, completar y eliminar actividades de tipo llamada, correo, reunión, nota y tarea, con responsable y vínculos opcionales. | US-13 |
| FR-040 | El sistema DEBE exigir vencimiento en las tareas y calcular actividades vencidas con la fecha local. | US-13 |
| FR-041 | El sistema DEBE mostrar en el panel las actividades para hoy y las vencidas. | US-13 |
| FR-042 | El sistema DEBE mostrar un timeline cronológico de actividades y tickets por cliente y oportunidad, con filtros por tipo y fecha. | US-14 |
| FR-043 | El sistema DEBE permitir mover oportunidades entre etapas válidas desde el Kanban y actualizar los totales. | US-15 |
| FR-044 | El sistema DEBE rechazar transiciones inválidas en el Kanban, solicitar el motivo de pérdida al pasar a Perdida y ofrecer una alternativa por teclado. | US-15 |
| FR-045 | El sistema DEBE conservar en papelera los últimos 50 clientes eliminados con sus relaciones, permitir restaurarlos y purgarlos con confirmación. | US-16 |

### Criterios de éxito de la actualización

| ID | Meta | Verificación |
|---|---|---|
| SC-011 | 100% de los contactos creados quedan vinculados a un cliente existente; ningún cliente tiene más de un contacto principal y todo cliente con al menos un contacto tiene exactamente uno | Pruebas de dominio e integración |
| SC-012 | 100% de las tareas sin vencimiento son rechazadas y 100% de las vencidas se muestran como tales | Pruebas de validación y panel |
| SC-013 | 0 transiciones inválidas aceptadas desde el Kanban y 100% de los motivos solicitados al pasar a Perdida | Pruebas de dominio e interfaz |
| SC-014 | Un ciclo eliminar-restaurar de un cliente preserva 100% de sus registros y relaciones | Prueba de integración |
| SC-015 | La búsqueda y el timeline responden en menos de 500 ms en al menos 19 de 20 mediciones con el volumen de prueba | Prueba de rendimiento |

### Relación con los requisitos vigentes

- **FR-027 y NFR-005** se mantienen sin cambios: la iteración no incorpora exportación.
- **FR-024** se mantiene como mínimo: los seis indicadores originales siguen existiendo y la iteración agrega una tarjeta de actividades para hoy y vencidas.
- **FR-022** se mantiene: `lossReason` sigue siendo obligatorio y de texto libre al pasar a Perdida; no se crea catálogo.
- La exclusión original de “registro estructurado de cada interacción” queda superada por US-13 y US-14 para esta iteración.
- Las colecciones actuales de clientes, oportunidades y tickets no se reemplazan. Los contactos, actividades y la papelera se guardan en una capa CRM adicional.
- `data-model.md`, los contratos y el MER deben actualizarse durante la planificación para reflejar Contacto, Actividad y Elemento de papelera.

### Supuestos y límites de la actualización

- Las colecciones actuales de clientes, oportunidades y tickets se conservan sin reemplazo.
- La actualización se apoya en una capa adicional de datos CRM, sin migraciones destructivas del modelo existente.
- La migración de `contactName` al primer contacto ocurre una sola vez y no borra información.
- El workspace es de una sola organización.
- Todos los montos se expresan en CLP.
- Las reglas de negocio se validan en la aplicación, no en una base de datos.
- Una actividad de tipo correo no envía correo ni mensajes.
- La papelera conserva los últimos 50 clientes eliminados y no sustituye un respaldo externo.
- Listados, búsqueda y timeline mantienen el presupuesto de rendimiento de NFR-002.

### Definición de terminado de la actualización

- [ ] US-12 a US-16 tienen criterios de aceptación verificables y pruebas asociadas.
- [ ] Las colecciones actuales siguen funcionando sin migraciones destructivas.
- [ ] La búsqueda, el panel y el timeline se recalculan correctamente después de cada mutación.
- [ ] Eliminar y restaurar un cliente conserva el 100% de sus registros y relaciones.
- [ ] `spec.md`, `plan.md`, `data-model.md`, las tareas y los contratos describen las mismas entidades y reglas.
- [ ] La suite existente sigue pasando y se agregan pruebas para contactos, actividades, timeline, Kanban y papelera.
- [ ] `npm test` y `npm run build` se ejecutan y sus resultados quedan registrados.



## Estado de la ampliación comercial (003)

La ampliación US-17 a US-22 está **implementada** en la iteración `003-crm-campanas` con esquema `v5`:

| Historia | Estado | Evidencia automatizada |
|---|---|---|
| US-17 — configurar y consultar campañas | Implementada | `campaign-catalog.test.js`, `campaign-rules.test.js` |
| US-18 — obtener un beneficio una sola vez | Implementada | `benefit-redemption.test.js`, `storage-v5.test.js` |
| US-19 — preparar el monto por partidas | Implementada | `opportunity-lines.test.js`, `opportunity-pricing.test.js`, `campaign-migration.test.js` |
| US-20 — aplicar y explicar descuentos | Implementada | `opportunity-pricing.test.js`, `opportunity-lines.test.js` |
| US-21 — reservar y consumir el beneficio | Implementada | `storage-v5.test.js`, `benefit-availability.test.js` |
| US-22 — conciliar la cartera y posventa | Implementada | `commercial-consistency.test.js` |

La validación manual en navegadores reales permanece pendiente y se registra como desviación en `specs/003-crm-campanas/` y en el `README.md` raíz.
