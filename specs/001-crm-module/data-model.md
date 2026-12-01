# Modelo de datos: módulo CRM

**Fecha**: 2026-11-03 · **Actualizado**: 2026-11-30 · **Especificación**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

## Decisión de adaptación

Se mantienen dos colecciones base: `Entity` representa **Cliente** y `Document` representa **Oportunidad**. Los nombres internos existentes permanecen estables. `ModuleConfig` es configuración estática; responsables, tipos, orígenes y prioridades son catálogos en esa configuración, sin una tercera tabla.

Los contactos se modelan en una colección propia: un cliente puede tener varios contactos y como máximo uno marcado `isPrimary`. El campo `contactName` del cliente queda como dato heredado y se migra una sola vez al primer contacto. Las actividades y la papelera también son colecciones independientes del dominio. Los tickets de post-venta son registros propios, separados de oportunidades y partidas; cada ticket pertenece a un cliente mediante `entity_id` y su vínculo a una oportunidad de origen es opcional. En el esquema vigente estas colecciones forman parte de la instantánea CRM `v5`; las claves separadas corresponden al formato histórico v4.

## Entidad: Cliente (`Entity`)

| Campo | Tipo | Significado CRM | Restricción |
|---|---|---|---|
| `id` | string | Identificador interno | Generado, único, inmutable |
| `entity_id` | string | Identificador público para vinculación | Generado, único, inmutable; no es `code` ni RUT |
| `name` | string | Nombre o razón social | Obligatorio, recortado, no vacío |
| `code` | string | Código de cliente | Obligatorio; único tras `trim` y mayúsculas |
| `taxId` | string | Identificación fiscal | Base opcional; no requerida en demo |
| `email` | string | Correo del contacto principal | Opcional; formato válido si existe |
| `phone` | string | Teléfono del contacto principal | Opcional, recortado |
| `address` | string | Dirección | Base opcional; no se solicita en el formulario CRM |
| `category` | string | Tipo de cliente | Obligatorio CRM: Prospecto, Activo, Inactivo |
| `description` | string | Contexto de la relación comercial | Opcional; texto seguro |
| `targetDate` | string | Próximo contacto | Opcional, fecha real `YYYY-MM-DD` |
| `creditLimit` | number | Límite de crédito | Base opcional ≥ 0; no se usa para priorización CRM |
| `paymentTerms` | string | Condiciones de pago | Base opcional, fuera del formulario CRM |
| `contactName` | string | Nombre del contacto principal | Personalizado, opcional |
| `accountOwner` | string | Ejecutivo responsable | Personalizado, obligatorio, catálogo |
| `acquisitionSource` | string | Origen de captación | Personalizado, obligatorio, catálogo |
| `createdAt` | string | Creación | ISO 8601, generado |
| `updatedAt` | string | Última modificación | ISO 8601, actualizado al guardar |

Se omiten del formulario CRM los campos comerciales base no necesarios, pero no se borran de registros existentes ni se reutilizan con otro significado. Si el template no permite ocultarlos desde configuración, se ajusta la presentación sin cambiar el esquema.

## Entidad: Oportunidad (`Document`)

| Campo | Tipo | Significado CRM | Restricción |
|---|---|---|---|
| `id` | string | Identificador interno | Generado, único, inmutable |
| `entity_id` | string | Cliente propietario | Obligatorio; referencia `Entity.entity_id` existente |
| `contactId` | string \| null | Contacto del cliente que participa en la negociación | Opcional; si existe, referencia `crmContacts.id` del mismo cliente |
| `series` | string | Serie interna | CRM fija `OPP` al crear; no tiene validez tributaria |
| `folio` | number | Número interno de oportunidad | Obligatorio, entero > 0; pareja `series/folio` única global |
| `startDate` | string | Fecha de apertura | Obligatoria, fecha real `YYYY-MM-DD` |
| `endDate` | string | Fecha estimada de cierre | Obligatoria; ≥ `startDate`; puede quedar vencida |
| `quantity` | number | Cantidad base | Opcional, entero > 0; fuera del formulario CRM |
| `subtotal` | number | Importe base antes de impuestos | Opcional ≥ 0; fuera del formulario CRM |
| `discount` | number | Descuento base | Opcional ≥ 0 y ≤ `subtotal` si se informa; no usado en CRM |
| `taxAmount` | number | Impuesto base | Opcional ≥ 0; no usado en CRM |
| `totalAmount` | number | Monto comercial estimado | Obligatorio CRM, finito, entero ≥ 0, CLP |
| `currency` | string | Moneda | CRM fija `CLP` |
| `paymentTerms` | string | Condiciones comerciales base | Opcional; fuera del formulario CRM |
| `notes` | string | Contexto y resultado del último contacto | Opcional; no es historial auditable |
| `status` | string | Etapa comercial | Obligatorio; `Nueva` al crear; ciclo definido abajo |
| `opportunityTitle` | string | Asunto o necesidad comercial | Personalizado, obligatorio, no vacío |
| `opportunityOwner` | string | Responsable de esta negociación | Personalizado, obligatorio, catálogo |
| `lossReason` | string | Motivo de pérdida | Personalizado; obligatorio únicamente en `Perdida` |
| `createdAt` | string | Creación | ISO 8601, generado |
| `updatedAt` | string | Última modificación | ISO 8601, actualizado al guardar |

El monto estimado no es ingreso contable ni venta facturada. Los campos económicos opcionales de la base no se rellenan con valores ficticios ni se usan para recalcularlo. La oportunidad puede pertenecer a cualquier tipo de cliente; ganarla no cambia automáticamente `category`. El ejecutivo actualiza el tipo del cliente explícitamente.

## Entidad: Ticket (`P2`)

| Campo | Tipo | Significado | Restricción |
|---|---|---|---|
| `id` | string | Identificador interno | Generado, único, inmutable |
| `entity_id` | string | Cliente asociado | Obligatorio; referencia `Entity.entity_id` existente |
| `productId` | string | Referencia externa al producto | Opcional; si se informa, se acepta como cadena no vacía. No se valida contra un catálogo externo porque el módulo Producto está fuera del alcance |
| `productName` | string | Nombre de respaldo del producto | Obligatorio en la demo cuando no hay `productId` |
| `reason` | string | Motivo | Obligatorio: `soporte`, `reclamo` o `consulta` |
| `description` | string | Descripción de la falla o solicitud | Obligatorio, no vacío, texto seguro |
| `priority` | string | Prioridad | Obligatorio: `Alta`, `Media` o `Baja` |
| `status` | string | Estado | `En proceso` al crear; `Resuelto` final |
| `equipmentReference` | string | Referencia del equipo atendido | Opcional, recortado; no es clave única global ni sustituye a `productId` |
| `resolutionSummary` | string | Resumen de la solución aplicada | Obligatorio al resolver un ticket nuevo; no puede contener solo espacios |
| `resolvedAt` | string | Fecha y hora de resolución | ISO 8601, generado por el sistema al resolver; se conserva en ediciones posteriores |
| `legacyResolutionIncomplete` | boolean | Marca de ticket histórico sin datos verificables de resolución | Solo lo asigna la migración explícita; no editable por el usuario |
| `createdAt` | string | Creación | ISO 8601, generado |
| `updatedAt` | string | Última modificación | ISO 8601, actualizado al guardar |

El ticket no elimina ni modifica al cliente. La referencia a producto es externa: en la demo se guarda `productName` y, cuando exista, `productId`. No se crea el módulo Producto aquí. Los tickets nuevos se crean en `En proceso` sin `resolvedAt`; la ausencia de datos de resolución solo se admite en tickets históricos identificados por la migración mediante `legacyResolutionIncomplete`. Al resolver se guardan `resolutionSummary`, `status = Resuelto` y `resolvedAt` como una sola operación; si no se conoce la referencia del equipo se muestra “Equipo no individualizado”.

> **Actualización (iteración 004, esquema v4)**: esta tabla describe el ticket P2 de `001`. La ampliación vigente está en [004-ticket-postventa/data-model.md](../004-ticket-postventa/data-model.md): agrega folio, asunto, solicitante, canal, técnico, equipo, garantía, vínculo de origen, SLA derivado e historial embebido; cambia el estado inicial a `Nuevo` y amplía el ciclo a `Nuevo → En proceso → En espera → En proceso → Resuelto → Cerrado`. Los campos existentes se conservan.

### Ampliación v4 del ticket (iteración 004)

| Campo | Tipo | Regla |
|---|---|---|
| `folio` | string | `TKT-AAAA-####`, único global, inmutable, asignado por almacenamiento. |
| `subject` | string | Obligatorio, recortado, 1–120 caracteres; separado de la descripción. |
| `contactId` | string \| null | Contacto del mismo cliente; se conserva si el contacto se elimina. |
| `requesterName`, `requesterEmail`, `requesterPhone` | string \| null | Respaldo del solicitante; correo válido si existe. |
| `channel` | string | Catálogo `channel`; obligatorio en altas nuevas, opcional en datos migrados. |
| `assignee`, `team` | string \| null | Catálogos `assignee` y `team`; opcionales y reasignables solo en tickets abiertos. |
| `warrantyEndsAt` | string \| null | Fecha real `YYYY-MM-DD`; no calcula cobertura. |
| `documentId` | string \| null | Oportunidad del mismo cliente; se conserva si se elimina y se muestra “Venta de origen no disponible”. |
| `slaDueAt` | string | Derivado de `createdAt` y `priority` (24/72/168 h); informativo, se recalcula en cada lectura. |
| `firstResponseAt` | string \| null | Se genera al abandonar `Nuevo`; no se inventa en la migración. |
| `closedAt` | string \| null | Lo asigna el cierre; `Cerrado` es terminal. |
| `satisfactionScore` | integer \| null | 1–5, una sola vez, al resolver o mientras está `Resuelto`. |
| `satisfactionComment` | string \| null | Hasta 500 caracteres recortados. |
| `history` | array | Historial embebido append-only: `creacion`, `estado`, `prioridad`, `asignacion`, `equipo`, `resolucion`, `cierre`, `satisfaccion`, `migracion`. |
| `slaDueAt` / `history` / `firstResponseAt` | — | No se aceptan como entrada del usuario; los deriva el sistema. |

Catálogos v4: `channel` (`Teléfono`, `Correo`, `WhatsApp`, `Presencial`, `Portal`), `assignee` (`Técnico A`, `Técnico B`, `Técnico C`) y `team` (`Soporte técnico`, `Terreno`, `Repuestos`). Se conservan `priority` y `reason`. La migración `v3 → v4` respalda la instantánea en `erp_base_module:crmBackup:v3`, asigna folios deterministas por año local, copia el asunto desde la descripción y no inventa solución, técnico, canal, cierre ni satisfacción.

## Entidad: Contacto (`crmContacts`)

| Campo | Tipo | Significado | Restricción |
|---|---|---|---|
| `id` | string | Identificador interno | Generado, único, inmutable |
| `entity_id` | string | Cliente al que pertenece | Obligatorio; referencia `Entity.entity_id` existente |
| `name` | string | Nombre del contacto | Obligatorio, recortado, no vacío |
| `role` | string | Cargo o función | Opcional, recortado |
| `email` | string | Correo del contacto | Opcional; formato válido si existe; no es clave única |
| `phone` | string | Teléfono | Opcional, recortado |
| `isPrimary` | boolean | Contacto principal | Como máximo un `true` por `entity_id` y exactamente uno cuando el cliente tenga al menos un contacto |
| `createdAt` | string | Creación | ISO 8601, generado |
| `updatedAt` | string | Última modificación | ISO 8601, actualizado al guardar |

Marcar un contacto como principal quita la marca al anterior en la misma operación. Un cliente puede no tener contactos. El campo heredado `contactName` del cliente se migra al primer contacto una sola vez y de forma idempotente, sin duplicarlo ni borrar información. Un contacto con actividades u oportunidades asociadas no se elimina sin advertencia y reasignación o confirmación explícita. La búsqueda de clientes incluye nombre, correo y teléfono de sus contactos.

## Entidad: Actividad (`crmActivities`)

| Campo | Tipo | Significado | Restricción |
|---|---|---|---|
| `id` | string | Identificador interno | Generado, único, inmutable |
| `entity_id` | string | Cliente asociado | Obligatorio; referencia `Entity.entity_id` existente |
| `type` | string | Tipo de actividad | `llamada`, `correo`, `reunion`, `nota` o `tarea` |
| `subject` | string | Asunto | Obligatorio, recortado, no vacío |
| `notes` | string | Detalle o resultado | Opcional; texto seguro, sin historial auditable |
| `dueDate` | string | Vencimiento | Fecha real `YYYY-MM-DD`; obligatoria solo en `tarea` |
| `owner` | string | Responsable | Obligatorio; valor del catálogo `accountOwner`/`opportunityOwner` |
| `contactId` | string \| null | Contacto vinculado | Opcional; si existe, referencia `crmContacts.id` del mismo cliente |
| `documentId` | string \| null | Oportunidad vinculada | Opcional; si existe, referencia `Document.id` del mismo cliente |
| `status` | string | Estado | `pendiente` al crear; `completada` es final |
| `completedAt` | string \| null | Fecha de cierre | ISO 8601, generado al completar; nulo mientras esté pendiente |
| `createdAt` | string | Creación | ISO 8601, generado |
| `updatedAt` | string | Última modificación | ISO 8601, actualizado al guardar |

Una actividad de tipo `correo` solo deja registro de que la comunicación ocurrió: no envía correos ni mensajes. Completar una actividad registra `completedAt`, la saca de pendientes y la mantiene visible en el timeline. Las fechas y vencimientos se comparan con el día local, sin convertir a UTC. Una actividad vinculada a una oportunidad eliminada conserva el registro con `documentId = null` y un aviso, sin crear referencias huérfanas.

## Entidad: Elemento de papelera (`crmTrash`)

| Campo | Tipo | Significado | Restricción |
|---|---|---|---|
| `id` | string | Identificador del elemento | Generado, único |
| `deletedAt` | string | Fecha y hora de eliminación | ISO 8601, generado; ordena la papelera FIFO |
| `entity` | object | Copia completa del cliente eliminado | Obligatorio |
| `documents` | array | Oportunidades del cliente | Copia completa |
| `tickets` | array | Tickets del cliente (P2) | Copia completa |
| `contacts` | array | Contactos del cliente | Copia completa |
| `activities` | array | Actividades del cliente | Copia completa |

La papelera conserva como máximo 50 elementos; al superar el límite se descarta el más antiguo por `deletedAt` y se advierte que es local y limitada. Restaurar devuelve el agregado completo y detecta conflictos de identificadores antes de escribir. Purgar exige confirmación explícita y es definitivo. La papelera no sustituye un respaldo externo.

## Catálogos y campos personalizados

| Catálogo | Valores |
|---|---|
| `category` | Prospecto, Activo, Inactivo |
| `accountOwner` / `opportunityOwner` | Ejecutivo A, Ejecutivo B |
| `acquisitionSource` | Sitio web, Referido, Contacto directo, Otro |
| `priority` (tickets P2) | Alta, Media, Baja |
| `reason` (tickets P2) | soporte, reclamo, consulta |

La interfaz usa `select` para los catálogos y valida los valores en almacenamiento. No se guardan nombres reales en datos de ejemplo.

Los valores personalizados se almacenan junto a los campos base, con claves propias. Ninguna clave personalizada puede colisionar con campos base. `lossReason` requiere validación condicional de dominio; `required: true` no sería correcto porque impediría crear oportunidades abiertas.

## `ModuleConfig`

| Campo | Valor o decisión |
|---|---|
| `moduleName` | CRM — Clientes y Oportunidades |
| `labels` | entity: Cliente; entities: Clientes; document: Oportunidad; documents: Oportunidades |
| `customFields` | `contactName` (entity/text/opcional), `accountOwner` (entity/select/obligatorio), `acquisitionSource` (entity/select/obligatorio), `opportunityTitle` (document/text/obligatorio), `opportunityOwner` (document/select/obligatorio), `lossReason` (document/text/opcional en esquema; condicionado por estado) |
| `statusLifecycle` | Estados y transiciones de la tabla siguiente |
| `theme.accentColor` | `#0F766E` |

Se conserva el contrato base de `customFields`: `target`, `key`, `label`, `type`, `required` y `options` cuando corresponda. Los campos base `category`, `targetDate` y `totalAmount` se adaptan mediante etiquetas y reglas CRM; no se redeclaran como `customFields`. El cargador del template ya valida tipos, colisiones, opciones, estados y color; se conserva ese comportamiento y se añaden solo los puntos que falten.

## Ciclo de vida de oportunidades

| Estado actual | Siguientes estados permitidos |
|---|---|
| Nueva | Contactada, Perdida |
| Contactada | Propuesta, Perdida |
| Propuesta | Negociación, Perdida |
| Negociación | Ganada, Perdida |
| Ganada | Ninguno |
| Perdida | Ninguno |

Se permite guardar otros cambios conservando el estado actual. Se rechazan saltos no declarados. Entrar en `Perdida` exige `lossReason` no vacío. No se permite elegir un estado final al crear ni reabrir oportunidades cerradas. Un registro malformado no se corrige silenciosamente.

## Relaciones e integridad

- Un Cliente tiene cero o muchas Oportunidades; cada Oportunidad pertenece a exactamente un Cliente.
- Un Cliente tiene cero o muchos Tickets; cada Ticket pertenece a exactamente un Cliente.
- Un Cliente tiene cero o muchos Contactos y cero o muchas Actividades; cada Contacto y cada Actividad pertenece a exactamente un Cliente.
- Un Cliente con al menos un Contacto tiene exactamente un contacto principal; sin Contactos, ninguno.
- Una Actividad puede vincularse opcionalmente a un Contacto y a una Oportunidad del mismo Cliente.
- Una Oportunidad puede vincularse opcionalmente a un Contacto del mismo Cliente (`Document.contactId`); si el contacto se elimina, debe reasignarse a otro contacto del mismo cliente o quedar sin vínculo.
- La clave de relación es `Document.entity_id → Entity.entity_id`, `Ticket.entity_id → Entity.entity_id`, `Contacto.entity_id → Entity.entity_id` y `Actividad.entity_id → Entity.entity_id`. La aplicación impone la integridad porque `localStorage` no tiene claves foráneas.
- Eliminar un cliente, después de confirmar el alcance, mueve el agregado completo (cliente, oportunidades, tickets, contactos y actividades) a la papelera en una sola operación atómica; desde allí puede restaurarse o purgarse con confirmación (US-16).
- Eliminar una oportunidad, un ticket, un contacto o una actividad no elimina al cliente.
- Editar nombre o código de un cliente no modifica `entity_id`.
- `folio` se introduce manualmente en el MVP; validar unicidad de `series/folio` al crear y editar, excluyendo el registro actual.
- Los códigos se comparan con `trim` y mayúsculas; conservar una representación normalizada para evitar duplicados.
- El correo no es una clave única: dos clientes pueden compartir un contacto.

## Persistencia, claves y esquema vigente

La fuente autoritativa actual es `erp_base_module:crmSnapshot:v5`, una instantánea con `schemaVersion: 5`, revisión y doce colecciones: `entities`, `documents`, `tickets`, `contacts`, `activities`, `trash`, `campaigns`, `benefits`, `participations`, `usages`, `lines` y `discounts`. Las claves de colección separadas (`entities`, `documents`, `tickets`, `crmContacts`, `crmActivities`, `crmTrash`) son el formato v4 conservado durante y después de la migración; la clave `erp_base_module:schemaVersion` también indica 5. El contrato completo está en [003-crm-campanas/contracts/storage-v5.md](../003-crm-campanas/contracts/storage-v5.md).

La evolución histórica es v2 → v3 → v4 → v5. La migración comercial v4 → v5 crea una partida histórica para oportunidades que aún no tengan partidas, preserva las colecciones de v4 y guarda `erp_base_module:crmBackup:v4`. El piloto arranca con `commercialMigration: 'auto'`: migra datos v4 con respaldo y crea una instantánea vacía v5 para un almacenamiento limpio, sin banner bloqueante. El modo `prompt` sigue disponible para despliegues que requieran confirmación.

Forma resumida de la instantánea vigente (se omiten campos de negocio para abreviar):

```json
{
  "schemaVersion": 5,
  "revision": 0,
  "committedAt": null,
  "entities": [],
  "documents": [],
  "tickets": [],
  "contacts": [],
  "activities": [],
  "trash": [],
  "campaigns": [],
  "benefits": [],
  "participations": [],
  "usages": [],
  "lines": [],
  "discounts": [],
  "lastOperations": {}
}
```

Reglas de persistencia:

- El ticket es una colección propia y no depende de crear una oportunidad; `documentId` solo es un vínculo de origen opcional.
- Una oportunidad comercial nueva tiene una o más partidas en CLP. `baseAmount` es la suma de cantidad × precio unitario; `totalAmount` es el total canónico después de descuentos.
- `disponible` es un saldo derivado para beneficios, no un estado persistido de uso. Los usos persistidos tienen estado `reservado`, `consumido` o `liberado`; disponible se calcula descontando reservas y consumos del límite.
- Validar una instantánea completa en memoria antes de escribir.
- Las operaciones se confirman atómicamente sobre la instantánea `v5`; la lectura de claves separadas se mantiene para compatibilidad con v4.
- En el piloto la migración automática no muestra un banner bloqueante al iniciar con el almacenamiento limpio o con datos v4; errores de migración se informan.
- Ante JSON corrupto o cuota agotada, conservar la información previa y mostrar un error.

## Fechas y errores

Las fechas son de calendario local `YYYY-MM-DD`; las marcas de tiempo usan ISO 8601. Se valida la existencia del día en el mes. Para comparaciones de vencimiento se usa una cadena construida con año, mes y día locales, sin convertir la fecha a UTC.

| Situación | Comportamiento |
|---|---|
| Cuota agotada | Mensaje de error, datos previos intactos, formulario conservado |
| JSON corrupto | Mensaje recuperable, sin reinicio automático |
| Pestaña obsoleta | Aviso y bloqueo del guardado hasta recargar |
| Referencia huérfana | Rechazo y solicitud de seleccionar un cliente válido |
| Estado final | No se reabre; editar otros campos conservando estado |
| Configuración inválida | Aviso y respaldo genérico, sin sobrescribir datos |

## Variables e indicadores descriptivos

| Indicador | Regla exacta |
|---|---|
| Clientes registrados | Conteo de todos los clientes, incluidos prospectos e inactivos |
| Oportunidades abiertas | Conteo con `status` en Nueva, Contactada, Propuesta o Negociación |
| Monto abierto | Suma de `totalAmount` de oportunidades abiertas; CLP, sin ponderaciones |
| Seguimientos vencidos | Clientes `category ≠ Inactivo` y `targetDate` no vacío anterior a hoy local; un cliente cuenta una vez |
| Contactos para hoy | Clientes `category ≠ Inactivo` con `targetDate` igual a hoy local |
| Tasa de cierre | `Ganadas / (Ganadas + Perdidas) × 100`; mostrar “Sin datos” si el denominador es cero |

Los indicadores abarcan todos los registros actuales, sin ventana temporal. No son cifras de ventas de un período. El método es conteo, suma y proporción, sin estimación predictiva. Guardar la próxima fecha por cliente evita contar dos veces un seguimiento por múltiples oportunidades; no sustituye una agenda de actividades.

### Indicadores de actividades (iteración 4)

| Indicador | Regla exacta |
|---|---|
| Actividades para hoy | Actividades con `dueDate` igual a hoy local y `status = pendiente`; cada actividad cuenta una vez |
| Actividades vencidas | Actividades con `dueDate` anterior a hoy local y `status = pendiente`; cada actividad cuenta una vez |

Los seis indicadores de FR-024 se mantienen sin cambios; la tarjeta de actividades es adicional y no los reemplaza. Ambas cifras se recalculan en cada render y no se persisten.

### Fixture de control para SC-007

Se usa el mismo conjunto en `tests/integration/dashboard.test.js` (T056) y en la comprobación manual del panel. Las fechas se calculan respecto de `todayLocal` para que la prueba no dependa del día en que se ejecute.

| Registro | Datos |
|---|---|
| Cliente 1 | `category = Activo`, `targetDate = ayer` (vencido) |
| Cliente 2 | `category = Activo`, `targetDate = hoy` |
| Cliente 3 | `category = Inactivo`, `targetDate = ayer` (no cuenta) |
| Oportunidad A | Abierta (Negociación), `totalAmount = 100000` |
| Oportunidad B | Abierta (Propuesta), `totalAmount = 200000` |
| Oportunidad C | Ganada, `totalAmount = 50000` |
| Oportunidad D | Perdida, `totalAmount = 75000` |

Resultado esperado: clientes registrados = 3; oportunidades abiertas = 2; monto abierto = 300000 CLP; seguimientos vencidos = 1; contactos para hoy = 1; tasa de cierre = 50% (1 Ganada sobre 2 cerradas). Si el panel devuelve otro valor, SC-007 no se cumple.

## Modelo entidad-relación

```mermaid
erDiagram
    CLIENTE ||--o{ OPORTUNIDAD : tiene
    CLIENTE ||--o{ TICKET : reporta
    CLIENTE ||--o{ CONTACTO : tiene
    CLIENTE ||--o{ ACTIVIDAD : registra
    OPORTUNIDAD ||--o{ ACTIVIDAD : contexto
    CONTACTO ||--o{ ACTIVIDAD : participa
    CLIENTE ||--o| PAPELERA : eliminado
    CLIENTE {
        string id PK
        string entity_id UK
        string code UK
        string name
        string category
        string accountOwner
        string acquisitionSource
        date targetDate
    }
    OPORTUNIDAD {
        string id PK
        string entity_id FK
        string contactId FK
        string series
        int folio
        string opportunityTitle
        string status
        int totalAmount
        date startDate
        date endDate
    }
    TICKET {
        string id PK
        string entity_id FK
        string productId
        string productName
        string reason
        string priority
        string status
        string equipmentReference
        string resolutionSummary
        date resolvedAt
    }
    CONTACTO {
        string id PK
        string entity_id FK
        string name
        string role
        string email
        string phone
        boolean isPrimary
    }
    ACTIVIDAD {
        string id PK
        string entity_id FK
        string type
        string subject
        date dueDate
        string owner
        string contactId FK
        string documentId FK
        string status
    }
    PAPELERA {
        string id PK
        string deletedAt
        string entity_id
    }
```

El diagrama resume las claves y variables centrales; las tablas anteriores contienen el esquema completo. `series + folio` es una restricción única compuesta. Este diagrama Mermaid es el MER oficial de la feature; su imagen SVG está disponible en [assets/crm-mer.svg](assets/crm-mer.svg).

## Evolución futura

Agregar la tabla `Usuario` cuando exista backend, con autenticación, autorización y auditoría; migrar las referencias con identificadores estables. Contacto y Actividad ya existen en la capa local de la iteración 4 y se migrarán a tablas propias al sustituir `localStorage` por una API. Incorporar API para compartir clientes con Ventas, evitando duplicar maestros. La interconexión actual es un contrato de datos propuesto, no una integración implementada. Incorporar históricos y métricas por período antes de comparar rendimiento; evaluar sesgos por calidad de registros y origen de captación.

## Trazabilidad con otros documentos

| Documento | Qué aporta |
|---|---|
| `spec.md` | Historias, criterios de aceptación, FR, NFR y SC |
| `plan.md` | Arquitectura, estrategia técnica y validación |
| `research.md` | Decisiones técnicas, justificación y alternativas |
| `quickstart.md` | Escenarios ejecutables de validación de punta a punta |
| `contracts/entity-storage.md` | Contrato de almacenamiento y perfil CRM |
| `README.md` | Integrantes, ejecución, pruebas y evidencias |


## Ampliación comercial `v5` (003)

```mermaid
erDiagram
    CLIENTE ||--o{ OPORTUNIDAD : negocia
    CAMPANA ||--|{ BENEFICIO : define
    OPORTUNIDAD ||--|{ PARTIDA : incluye
    OPORTUNIDAD ||--o{ DESCUENTO : recibe
    PARTIDA o|--o{ DESCUENTO : delimita
    BENEFICIO o|--o{ DESCUENTO : origina
    CLIENTE ||--o{ PARTICIPACION : registra
    CAMPANA ||--o{ PARTICIPACION : ofrece
    BENEFICIO ||--o{ PARTICIPACION : resulta
    BENEFICIO ||--o{ USO : controla
    PARTICIPACION o|--o{ USO : habilita
    DESCUENTO o|--o| USO : aplica
```

Se agregan las colecciones `campaigns`, `benefits`, `participations`, `usages`, `lines` y `discounts` dentro de la instantánea `erp_base_module:crmSnapshot:v5`. `Document` incorpora `baseAmount` derivado y conserva `totalAmount` como importe canónico. El detalle completo vive en [../003-crm-campanas/data-model.md](../003-crm-campanas/data-model.md).
