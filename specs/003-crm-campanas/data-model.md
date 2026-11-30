# Modelo para implementar campañas y descuentos

Estado implementado (esquema v5). Este modelo extiende el [modelo vigente del CRM](../001-crm-module/data-model.md) y su [contrato de almacenamiento](../001-crm-module/contracts/entity-storage.md). Usar IDs estables. Un cambio de nombre, descripción o código visible no debe romper las relaciones.

| Registro | Identidad y campos esenciales | Reglas |
|---|---|---|
| Campaña | ID, código normalizado único, nombre, descripción, inicio, fin, habilitada, versión y marcas de tiempo | Vigencia calculada con fechas locales inclusivas. Desactivar conserva el historial. |
| Beneficio | ID, campaña, mecanismo, código de canje opcional, alcance, tipo/valor, elegibilidad, prioridad, compatibilidades y límites | Una campaña tiene uno o más. La dinámica define resultados, sus probabilidades y cupo de participación; el origen de la obtención queda registrado. Compatibilidad bilateral explícita entre campañas y con manuales. |
| Oportunidad | ID actual, `entity_id`, etapa, `baseAmount`, `totalAmount` | Conservar campos del CRM y CLP. Guardar total derivado como importe canónico usado por panel, listado y tablero; validarlo con el cálculo compartido antes de confirmar. |
| Partida | ID, oportunidad, descripción, producto externo opcional, cantidad y precio base CLP | Una o más por oportunidad en el esquema nuevo. Una referencia a producto no crea inventario. |
| Descuento aplicado | ID, oportunidad, partida opcional, origen, IDs de campaña/beneficio si aplica, motivo manual, fecha, orden, base afectada y monto descontado | Congelar tipo, valor, alcance, mecanismo, versión y condiciones de elegibilidad y combinación. Guardar y mostrar el desglose. Una edición del catálogo no revaloriza acuerdos anteriores. |
| Participación u obtención | ID, ID de operación, cliente, campaña, mecanismo, beneficio/resultado opcional y fecha | El resultado sin premio cuenta como participación. Un código o dinámica puede generar una obtención disponible. Una aplicación directa no inventa participación. |
| Uso | ID, cliente, beneficio, obtención opcional, oportunidad, partida opcional, estado y fechas | Una reserva activa por aplicación. Contar por partida o por oportunidad según alcance. Una obtención puede respaldar los usos permitidos por sus límites. La liberación registra qué uso se retiró. |

```mermaid
erDiagram
    CLIENTE ||--o{ OPORTUNIDAD : negocia
    CLIENTE ||--o{ TICKET : reporta
    CAMPANA ||--|{ BENEFICIO : define
    OPORTUNIDAD ||--|{ PARTIDA : incluye
    OPORTUNIDAD ||--o{ DESCUENTO : recibe
    PARTIDA o|--o{ DESCUENTO : delimita
    BENEFICIO o|--o{ DESCUENTO : origina
    CLIENTE ||--o{ OBTENCION : registra
    CAMPANA ||--o{ OBTENCION : ofrece
    BENEFICIO o|--o{ OBTENCION : resulta
    BENEFICIO ||--o{ USO : controla
    OBTENCION o|--o{ USO : habilita
    DESCUENTO o|--o| USO : aplica
```

**Integración.** La Persona 1 mantiene el evaluador de condiciones y la Persona 2 mantiene el cálculo de importes. En la vista previa se invocan con el borrador. Al confirmar, la Persona 3 relee los datos vigentes dentro de la operación protegida, invoca esas mismas funciones y verifica la transición con las reglas existentes de `src/crm-rules.js`. Solo entonces guarda. Al editar una reserva existente, el evaluador descuenta del saldo ocupado la reserva propia que se está sustituyendo y evalúa la selección completa una sola vez. Consultar y previsualizar son operaciones de lectura. Participar escribe, incluso si el resultado es «sin beneficio».

**Persistencia.** En el esquema actual, `src/storage.js` escribe varias claves sucesivas y conserva copias en memoria para revertir errores. Para la nueva versión se propone una instantánea CRM versionada bajo una clave nueva, con un único punto de confirmación por operación. Todas las mutaciones del perfil CRM, incluidas las previas de clientes y tickets, deben usar la misma ruta. Serializar los escritores de pestañas del mismo origen con Web Locks; dentro del bloqueo releer la revisión, comprobar límites e idempotencia y confirmar con una sola escritura. Un formulario con revisión obsoleta conserva el borrador. Si el entorno carece de coordinación segura, ofrecer lectura y explicar cómo abrir la demo en un navegador compatible antes de reservar. Verificar que solo haya una versión de la app escribiendo durante la migración. [Estándar Web Storage](https://html.spec.whatwg.org/multipage/webstorage.html) · [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)

**Migración.** Mostrar el alcance y solicitar confirmación según NFR-008. Leer el esquema previo, preservar sus claves mientras se valida el nuevo conjunto y publicar la versión nueva como una sola operación. La presencia de una instantánea nueva válida determina qué versión lee la app. Ante cuota insuficiente, corrupción o cancelación, conservar el original y explicar el resultado. Recuperar datos previamente corruptos requiere decisión explícita. La migración conserva campos históricos, tickets y oportunidades cerradas. Los importes válidos se trasladan a una partida de respaldo sin descuentos. Detectar la versión ya migrada antes de transformar. Aplicar solo al perfil CRM.

**Privacidad y bajas.** Desvincular datos de contacto del historial tras una eliminación. Para respetar cupos globales y evitar dobles consumos conservar los IDs internos, el beneficio, alcance, fecha, cantidad de usos y estado terminal. Si se restaura el mismo ID de cliente, recuperar su historial de límites. Crear un cliente con otro ID cuenta como otra identidad local; el prototipo no verifica personas entre cuentas, perfiles o dispositivos.

**Decisiones para validar en implementación.** Ante un empate de prioridad se ordena por ID estable. Los porcentajes se redondean al peso, con mitad hacia arriba, en cada paso. Rechazar operaciones con importes fuera del rango exacto. Para sorteos, inyectar en las pruebas la fuente del resultado y cubrir límites de intervalo y la opción sin beneficio. Ningún sorteo usa atributos personales o el monto de la cartera para ajustar probabilidades.

## Modelo de implementación (`schemaVersion = 5`)

Esta sección concreta el modelo propuesto para el código. Las entidades de `001` (`Entity`, `Document`, `Ticket`, `Contact`, `Activity`, `TrashEntry`) conservan sus campos y reglas. Se agregan seis colecciones y dos campos derivados en `Document`. La instantánea completa se guarda en una sola clave; ver [contracts/storage-v5.md](contracts/storage-v5.md).

### Entidad: Campaña (`campaigns`)

| Campo | Tipo | Regla |
|---|---|---|
| `id` | string | `cmp_` + identificador único e inmutable |
| `code` | string | Obligatorio; normalizado con `trim`, espacios colapsados y mayúsculas; único global, incluidas campañas deshabilitadas |
| `name` | string | Obligatorio, recortado, 1–120 caracteres, no vacío |
| `description` | string | Opcional, ≤ 500 caracteres, texto seguro |
| `startsAt` | string | Fecha local real `YYYY-MM-DD`; obligatoria |
| `endsAt` | string | Fecha local real `YYYY-MM-DD`; obligatoria y ≥ `startsAt` |
| `enabled` | boolean | `true` al crear; desactivar no borra ni reescribe el historial |
| `compatibleCampaignIds` | string[] | IDs de campañas compatibles; la relación debe ser recíproca; sin auto-referencia; sin IDs inexistentes |
| `allowsManualDiscount` | boolean | Permite combinar sus beneficios con un descuento manual; por defecto `false` |
| `version` | integer | ≥ 1; se incrementa en cada edición confirmada |
| `createdAt` / `updatedAt` | string | ISO 8601 generado por el sistema |

**Estado derivado** (no se persiste): `campaignStatus(campaign, today)` devuelve `deshabilitada` si `enabled === false`; si no, `futura` cuando `today < startsAt`, `vigente` cuando `startsAt ≤ today ≤ endsAt` y `finalizada` cuando `today > endsAt`. Solo `vigente` admite nuevas obtenciones y aplicaciones.

### Entidad: Beneficio (`benefits`)

| Campo | Tipo | Regla |
|---|---|---|
| `id` | string | `ben_` + identificador único e inmutable |
| `campaignId` | string | Obligatorio; referencia `campaigns.id` existente |
| `name` | string | Obligatorio, recortado, 1–120 caracteres |
| `mechanism` | string | `directo`, `codigo` o `dinamica` |
| `redemptionCode` | string \| null | Obligatorio y único global si `mechanism = codigo`; normalizado igual que el código de campaña; `null` en los demás mecanismos |
| `scope` | string | `partida` u `oportunidad` |
| `type` | string | `porcentaje` o `fijo` |
| `value` | integer | Entero 1–100 si `porcentaje`; entero > 0 en CLP si `fijo` |
| `priority` | integer | ≥ 0; menor número se aplica primero |
| `eligibility` | object | `{ productIds: string[], allowUnreferenced: boolean, clientCategories: string[] }` |
| `limits` | object | `{ total: integer \| null, perClient: integer \| null, maxParticipationsPerClient: integer \| null }`; `null` = sin límite. `maxParticipationsPerClient` es obligatorio (entero ≥ 1) si `mechanism = dinamica` y debe ser `null` en los demás mecanismos |
| `outcomes` | array | Solo en `dinamica`; ver abajo |
| `version` | integer | ≥ 1; se congela en cada descuento aplicado |
| `createdAt` / `updatedAt` | string | ISO 8601 |

**Elegibilidad**:

- `productIds` vacío: cualquier partida es elegible; la selección explícita del beneficio sigue siendo necesaria.
- `productIds` no vacío: solo son elegibles las partidas cuyo `productId` coincida exactamente. Una partida sin `productId` es elegible únicamente si `allowUnreferenced = true` y el usuario la selecciona de forma explícita. La similitud de la descripción nunca habilita el descuento.
- `clientCategories` vacío: cualquier tipo de cliente. Si tiene valores, debe ser un subconjunto de `Prospecto`, `Activo`, `Inactivo`.

**Resultados de dinámica** (`outcomes[]`):

| Campo | Tipo | Regla |
|---|---|---|
| `id` | string | `out_` + identificador único dentro del beneficio |
| `label` | string | Texto visible del resultado |
| `weight` | number | > 0; la suma de todos los resultados debe ser exactamente 100 |
| `prize` | boolean | `false` representa «sin beneficio» |
| `type` | string \| null | `porcentaje` o `fijo` cuando `prize = true` |
| `value` | integer \| null | 1–100 o entero > 0 según `type` |

Una dinámica debe tener al menos un resultado. Puede tener una o varias ramas sin premio. No se admiten pesos negativos, cero ni sumas distintas de 100. Toda dinámica declara `limits.maxParticipationsPerClient`; una participación cuenta para ese límite aunque su resultado sea «sin beneficio».

### Entidad: Partida (`lines`)

| Campo | Tipo | Regla |
|---|---|---|
| `id` | string | `lin_` + identificador único e inmutable |
| `documentId` | string | Obligatorio; referencia `documents.id` existente |
| `description` | string | Obligatorio, recortado, 1–200 caracteres |
| `productId` | string \| null | Referencia externa opcional; no se valida contra catálogo ni crea inventario |
| `quantity` | integer | > 0; sin decimales |
| `unitPrice` | integer | ≥ 0 en CLP; sin decimales; cero es válido |
| `position` | integer | ≥ 0; orden visible dentro de la oportunidad |
| `createdAt` / `updatedAt` | string | ISO 8601 |

`lineBase = quantity × unitPrice`, entero en CLP. Una oportunidad nueva en el perfil CRM debe tener al menos una partida para guardarse. `Document.baseAmount = Σ lineBase`.

### Entidad: Descuento aplicado (`discounts`)

| Campo | Tipo | Regla |
|---|---|---|
| `id` | string | `dsc_` + identificador único |
| `documentId` | string | Obligatorio; referencia `documents.id` |
| `lineId` | string \| null | Obligatorio si `scope = partida`; `null` si es general |
| `source` | string | `campana` o `manual` |
| `campaignId` | string \| null | Obligatorio si `source = campana` |
| `benefitId` | string \| null | Obligatorio si `source = campana` |
| `outcomeId` | string \| null | Obligatorio si el beneficio es `dinamica` |
| `manualReason` | string \| null | Obligatorio y no vacío si `source = manual`; ≤ 200 caracteres; separado de `lossReason` |
| `scope` | string | `partida` u `oportunidad` |
| `type` | string | `porcentaje` o `fijo` |
| `value` | integer | Copia congelada del valor aplicado |
| `baseAmount` | integer | Saldo del alcance antes de este paso; ≥ 0 |
| `amount` | integer | Monto descontado en CLP; ≥ 0; nunca supera `baseAmount` |
| `order` | integer | Orden de aplicación; ≥ 0 |
| `conditionsSnapshot` | object | Copia congelada de campaña, beneficio, mecanismo, elegibilidad, compatibilidad y límites |
| `createdAt` | string | ISO 8601 |

Editar el catálogo no cambia `type`, `value`, `baseAmount`, `amount` ni `conditionsSnapshot` de un descuento ya guardado. La reproducción del desglose usa la copia congelada.

### Entidad: Participación (`participations`)

| Campo | Tipo | Regla |
|---|---|---|
| `id` | string | `par_` + identificador único |
| `operationId` | string | Obligatorio y único; idempotencia de la acción del usuario |
| `entityId` | string | Cliente que participa; se conserva como ID interno aunque el cliente se elimine |
| `campaignId` | string | Campaña de la obtención |
| `benefitId` | string | Beneficio obtenido |
| `mechanism` | string | `codigo` o `dinamica` |
| `outcomeId` | string \| null | Resultado sorteado; `null` si el mecanismo es `codigo` |
| `resultLabel` | string | Texto del beneficio o «Sin beneficio» |
| `createdAt` | string | ISO 8601 generado al confirmar |

Las participaciones son un registro **inmutable**: no se editan ni se borran al liberar un uso. Una participación por código no descuenta cupo por sí sola; habilita una obtención. Una participación por dinámica cuenta para el límite de participaciones por cliente aunque el resultado sea «sin beneficio».

### Entidad: Uso (`usages`)

| Campo | Tipo | Regla |
|---|---|---|
| `id` | string | `use_` + identificador único |
| `operationId` | string | Obligatorio y único; idempotencia de la reserva |
| `entityId` | string | Cliente beneficiario; ID interno estable |
| `benefitId` | string | Beneficio aplicado |
| `participationId` | string \| null | Obligatorio para mecanismos `codigo` y `dinamica`; `null` en aplicación directa |
| `documentId` | string | Oportunidad donde se aplica |
| `lineId` | string \| null | Partida cuando el alcance es `partida` |
| `discountId` | string \| null | Descuento asociado dentro de la oportunidad |
| `state` | string | `reservado`, `consumido` o `liberado` |
| `amount` | integer | Monto descontado por esta aplicación; ≥ 0 |
| `reservedAt` | string | ISO 8601 |
| `consumedAt` | string \| null | ISO 8601 al cerrar la oportunidad |
| `releasedAt` | string \| null | ISO 8601 al liberar |
| `entityDeleted` | boolean | `true` cuando el cliente se eliminó y el consumo se preserva sin datos de contacto |

**Invariantes**:

- Como máximo un uso `reservado` por (`documentId`, `lineId`, `benefitId`).
- `reservado → consumido` solo al cerrar la oportunidad como `Ganada` o `Perdida`.
- `reservado → liberado` al retirar el beneficio y guardar, o al eliminar la oportunidad abierta.
- `consumido` y `liberado` son terminales. Un uso consumido no se repone al borrar la oportunidad cerrada.
- `consumidoAt` existe si y solo si `state = consumido`; `releasedAt` existe si y solo si `state = liberado`.
- Un cierre rechazado no cambia el estado de los usos.

### Cambios en Oportunidad (`Document`)

| Campo | Tipo | Regla |
|---|---|---|
| `baseAmount` | integer | Derivado de las partidas; ≥ 0; solo lectura en la interfaz |
| `totalAmount` | integer | Importe canónico confirmado; ≥ 0; lo leen ficha, listado, tablero y panel |
| `quantity`, `subtotal`, `discount`, `taxAmount` | number | Se conservan sin cambios; no se muestran ni se usan para recalcular en el perfil CRM |

- En una oportunidad `Ganada` o `Perdida` no se modifican partidas, precios, descuentos, `baseAmount` ni `totalAmount`. Se conservan las demás ediciones permitidas por [FR-023](../001-crm-module/spec.md).
- El formulario genérico (perfil no CRM) sigue usando `totalAmount` como campo editable y no ve partidas ni campañas.

### Fórmulas derivadas

| Cálculo | Fórmula |
|---|---|
| Base de la oportunidad | `baseAmount = Σ(quantity × unitPrice)` |
| Cupo usado (global) | Conteo de usos del beneficio con `state ∈ {reservado, consumido}`; `liberado` no cuenta |
| Cupo usado por cliente | Igual, filtrando `usages.entityId = entity_id` |
| Disponible | `limits.total === null ? "Sin límite" : max(0, limits.total − usados)` |
| Disponible por cliente | `limits.perClient === null ? "Sin límite" : max(0, limits.perClient − usadosDelCliente)` |
| Participaciones usadas | Conteo de `participations` del cliente para el beneficio (solo dinámicas) |
| Participaciones disponibles | `max(0, limits.maxParticipationsPerClient − participaciones usadas)`; solo `dinamica`; `null` no aplica |
| Total de la oferta | `totalAmount = baseAmount − Σ(descuentos.amount)` |
| Monto abierto del panel | `Σ totalAmount` de oportunidades en `Nueva`, `Contactada`, `Propuesta` o `Negociación` |
| Suma por etapa del tablero | `Σ totalAmount` agrupado por `status` |

Los cupos son **por beneficio**, no por campaña. Una campaña sin límite propio delega el control en cada beneficio. Consultar o recargar no modifica usos ni participaciones.

### Transiciones de estado del uso

| Estado actual | Siguiente permitido | Condición |
|---|---|---|
| `reservado` | `consumido` | Cierre confirmado como `Ganada` o `Perdida` |
| `reservado` | `liberado` | Retiro del beneficio con guardado, o eliminación de la oportunidad abierta |
| `consumido` | — | Terminal; borrar la oportunidad no lo repone |
| `liberado` | — | Terminal; una nueva aplicación crea otro uso |

### Forma de la instantánea `v5`

```json
{
  "schemaVersion": 5,
  "revision": 1,
  "committedAt": "2026-11-29T12:00:00.000Z",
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

Clave: `erp_base_module:crmSnapshot:v5`. Respaldo de migración: `erp_base_module:crmBackup:v4`. Las claves `v4` se conservan como respaldo de lectura y rollback; ver [contracts/storage-v5.md](contracts/storage-v5.md).

`lastOperations` guarda la ventana de idempotencia: `{ [operationId]: { type, at, result, revision } }`. `type` es la operación confirmada, `result` es el valor devuelto serializable (por ejemplo `{ usageIds }` o `{ participationId, outcomeId }`) y nunca contiene datos de contacto. La ventana es FIFO de 200 entradas y se poda al confirmar la operación 201. Las claves ausentes se normalizan a `{}` **solo al leer**, igual que las colecciones.

### Migración `v4 → v5`

| Paso | Acción |
|---|---|
| 1 | Si existe una instantánea `v5` válida, no transformar y devolver `alreadyMigrated` |
| 2 | Leer y validar las seis colecciones `v4` |
| 3 | Guardar `crmBackup:v4` con las colecciones originales y `schemaVersion: 4` |
| 4 | Copiar las seis colecciones sin cambios |
| 5 | Inicializar `campaigns`, `benefits`, `participations`, `usages`, `lines` y `discounts` vacías |
| 6 | Para cada documento sin partidas, crear `Monto histórico de la oportunidad`, `quantity = 1`, `unitPrice = totalAmount` (también si es `0`) |
| 7 | Fijar `baseAmount = totalAmount` y conservar `totalAmount`; no crear descuentos |
| 8 | Validar la instantánea completa y escribir `crmSnapshot:v5` con `revision = 1` |
| 9 | Actualizar `schemaVersion` a `5`; conservar las claves `v4` |

La migración es idempotente: repetirla detecta `v5` y no duplica partidas. Cancelar, quedarse sin cuota o detectar corrupción conserva el estado `v4` intacto y muestra la causa.

### Privacidad, cascada y papelera

| Operación | Efecto |
|---|---|
| Eliminar un cliente | Se liberan sus usos `reservado`; se conservan los `consumido` con `entityDeleted = true`; las participaciones se conservan anonimizadas con el `entityId` interno y sin nombre, correo ni teléfono, de modo que la participación realizada sigue contada para los cupos |
| Restaurar desde papelera | Se restaura el agregado del CRM; los usos consumidos no se duplican; las reservas liberadas exigen una nueva validación de cupo antes de volver a aplicarse |
| Purgar la papelera | Se elimina el agregado del CRM; el historial de consumos permanece anonimizado, ligado solo a `entityId` interno y al beneficio |
| Consultar un registro depurado | Se muestra «Referencia histórica» sin nombre, correo, teléfono ni otro dato de contacto |
| Crear un cliente con otro ID | Cuenta como otra identidad local; la demo no verifica personas entre cuentas, perfiles o dispositivos |
| Eliminar una oportunidad abierta | Se liberan sus reservas; la participación realizada sigue contada |
| Eliminar una oportunidad cerrada | No se repone ningún cupo consumido |

### Validaciones de integridad

| Situación | Resultado |
|---|---|
| Código de campaña duplicado tras normalizar | Rechazo; el registro anterior no cambia |
| Código de canje duplicado en el catálogo | Rechazo |
| Fecha final anterior al inicio o fecha inexistente | Rechazo con campo señalado |
| Campaña o beneficio inexistente en una partida o descuento | Rechazo de la operación completa |
| Partida sin descripción, cantidad ≤ 0 o precio < 0 | Rechazo con error de campo |
| Precio no entero o fuera del rango CLP | Rechazo |
| Partida o descuento en oportunidad cerrada | Rechazo de la modificación económica |
| Descuento fijo mayor al saldo o sobre saldo cero | Rechazo |
| Descuento con origen `campana` sin condiciones congeladas | Rechazo |
| Uso con participación de otro cliente o beneficio | Rechazo |
| Dos reservas activas para la misma aplicación | Rechazo de la segunda |
| Revisión obsoleta | Rechazo `STALE_REVISION`; el borrador se conserva |
| Escritura parcial o cuota agotada | Se conserva la instantánea anterior completa |
| Referencia huérfana tras una baja | Se muestra «Referencia histórica» y no se recrea el registro |

