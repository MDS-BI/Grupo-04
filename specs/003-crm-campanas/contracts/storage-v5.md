# Contrato de almacenamiento `v5`

**Feature**: `003-crm-campanas` | **Alcance**: `src/storage.js`, `src/storage-recovery.js` | **Modelo**: [../data-model.md](../data-model.md) | **Extiende**: [../../001-crm-module/contracts/entity-storage.md](../../001-crm-module/contracts/entity-storage.md)

## 1. Clave y forma

| Elemento | Valor |
|---|---|
| Clave autoritativa | `erp_base_module:crmSnapshot:v5` |
| Versión | `schemaVersion: 5` |
| Respaldo de migración | `erp_base_module:crmBackup:v4` |
| Marcador de esquema | `erp_base_module:schemaVersion` = `{ "schemaVersion": 5 }` |
| Claves `v4` conservadas | `entities`, `documents`, `tickets`, `crmContacts`, `crmActivities`, `crmTrash` |
| Clave de recuperación existente | `erp_base_module:crmRecovery` (se conserva y se adapta) |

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

Reglas:

- Todas las colecciones son arreglos. Un valor ausente se normaliza a `[]` **solo durante la lectura**; una instantánea inválida no se corrige en silencio.
- `revision` es un entero ≥ 0 que se incrementa exactamente una vez por operación confirmada.
- `committedAt` es ISO 8601 generado por el sistema.
- `lastOperations` es un objeto `{ [operationId]: { type, at, result, revision } }` con un máximo de 200 entradas, podado FIFO en cada confirmación. No forma parte de las doce colecciones y no se expone a la interfaz.
- La instantánea no contiene datos derivados de UI, filtros ni ordenamientos.

## 2. Lectura

```js
readCommercialSnapshot(): { source: 'v5'|'v4'|'empty', snapshot, revision, schemaVersion }
```

| Situación | Comportamiento |
|---|---|
| Existe `crmSnapshot:v5` válida | Se usa; `source = 'v5'` |
| No existe `v5` y hay claves `v4` | Se leen y validan las seis colecciones; `source = 'v4'`. En el piloto la migración automática crea respaldo y v5 al arrancar, sin banner bloqueante. En modo `prompt`, la app ofrece migrar y bloquea escrituras comerciales hasta confirmación |
| No existe ninguna | La lectura devuelve `source = 'empty'`. En el piloto, el arranque automático inicializa una instantánea v5 vacía sin banner; fuera de ese modo, se inicializa al guardar o migrar |
| `v5` corrupta | Error `STORAGE_CORRUPT`; no se cae a `v4` automáticamente y no se modifica nada |
| `schemaVersion > 5` | Error de incompatibilidad; no se modifica nada |

`loadSnapshot()` conserva su firma para el código existente y devuelve las colecciones de la instantánea vigente. Los lectores de `loadEntities`, `loadDocuments`, `loadTickets`, `loadContacts`, `loadActivities` y `loadTrash` no cambian su contrato.

## 3. Escritura y atomicidad

```js
commitOperation(mutator, { expectedRevision, operationId, lock }): {
  ok: boolean,
  revision?: number,
  result?: unknown,
  error?: { code: string, message: string }
}
```

Protocolo:

1. Adquirir el bloqueo `erp_base_module:crm` (ver §5).
2. Leer la instantánea vigente y su `revision`.
3. Si `expectedRevision` no es `null` y no coincide, rechazar con `STALE_REVISION`. No escribir.
4. Ejecutar `mutator(snapshot)` sobre una **copia profunda**. El mutador devuelve `{ snapshot, result }` o lanza un error de dominio.
5. Validar la instantánea completa con `validateIntegrity` y con las reglas de `003`.
6. Incrementar `revision` en 1 y fijar `committedAt`.
7. `localStorage.setItem('erp_base_module:crmSnapshot:v5', JSON.stringify(next))` — **una sola escritura**.
8. Actualizar `schemaVersion` a 5. Si esta escritura falla después de la instantánea, la instantánea ya es autoritativa y la app la reconoce por su `schemaVersion` interno.
9. Liberar el bloqueo y devolver `{ ok: true, revision, result }`.

Si el paso 7 falla por cuota o almacenamiento no disponible:

- No se modifica la instantánea anterior.
- Se devuelve `STORAGE_QUOTA` con el mensaje existente de «datos anteriores conservados».
- El formulario mantiene el borrador.

**Prohibido**: escribir colecciones en claves separadas como parte de una operación comercial. Las claves `v4` solo se escriben en la migración inicial o en un rollback explícito.

## 4. Operaciones comerciales

Todas reciben `expectedRevision` y `operationId`, y devuelven el resultado tipado. Ninguna anuncia éxito antes de que `commitOperation` confirme.

| Operación | Entrada | Efecto atómico |
|---|---|---|
| `saveCampaign(payload, options)` | Campaña y beneficios | Crea o actualiza campaña, beneficios y compatibilidades recíprocas; incrementa `version` |
| `setCampaignEnabled(id, enabled, options)` | ID y booleano | Cambia `enabled`; no borra historial |
| `redeemBenefitCode({ entityId, code, operationId }, options)` | Cliente y código | Valida vigencia, elegibilidad y límites; crea participación y devuelve el beneficio disponible |
| `participateDynamic({ entityId, benefitId, operationId, random }, options)` | Cliente, beneficio y fuente inyectada | Crea participación y resultado en una sola escritura; cuenta una participación |
| `saveOpportunityCommercial({ document, lines, selection, operationId }, options)` | Oportunidad, partidas, selección y descuentos | Única escritura comercial de una oportunidad: valida con `validateDocument` y `calcularOferta`, deriva `baseAmount`/`totalAmount`, escribe documento, partidas, descuentos y usos `reservado` juntos. La reserva de cupos es un paso interno, no una API pública |
| `releaseBenefit({ usageId, operationId }, options)` | Uso | Pasa a `liberado`; conserva la participación |
| `closeOpportunity({ documentId, to, lossReason, operationId }, options)` | Cierre | Valida transición con `crm-rules.js`; pasa todos los usos `reservado` a `consumido` o conserva todo si el cierre se rechaza |
| `deleteOpportunityCommercial(id, options)` | Oportunidad abierta | Libera reservas y elimina partidas/descuentos en la misma operación |
| `applyMigrationV5(options)` (con `requestMigrationV5()` y `cancelMigrationV5()`) | — | Ver §6; devuelve `alreadyMigrated` y `backupKey` |

### 4.1 Idempotencia

- `operationId` se genera al abrir el formulario y se reutiliza en reintentos.
- La instantánea guarda `lastOperations: { [operationId]: { type, at, result, revision } }`, una ventana FIFO de 200 entradas podada al confirmar. `result` es la respuesta confirmada del contrato §4; `OPERATION_DUPLICATE` solo aplica cuando el mismo `operationId` llega con otro `type`.
- Si llega un `operationId` ya confirmado, se devuelve `{ ok: true, duplicate: true, result }` **sin** volver a escribir ni volver a sortear.
- Si la operación falló antes de confirmar, el mismo `operationId` puede reintentarse.

### 4.2 Reserva del último cupo

Dentro del bloqueo se recalcula el saldo con los datos vigentes. Si el saldo es 0, se rechaza con `BENEFIT_LIMIT_REACHED` aunque la vista previa lo mostrara disponible. Dos pestañas con el mismo último cupo producen como máximo una reserva confirmada.

## 5. Bloqueo entre pestañas

```js
withCommercialLock(callback, { lockAdapter })
```

- Implementación por defecto: `navigator.locks.request('erp_base_module:crm', { mode: 'exclusive' }, callback)`.
- `lockAdapter` permite inyectar un bloqueo falso en pruebas.
- Si `navigator.locks` no está disponible:
  - Lectura, búsqueda, ficha, listado, panel y tablero funcionan.
  - Vista previa y cálculo funcionan.
  - `saveCampaign`, `setCampaignEnabled`, `redeemBenefitCode`, `participateDynamic`, `saveOpportunityCommercial`, `releaseBenefit`, `closeOpportunity`, `deleteOpportunityCommercial` y `applyMigrationV5` devuelven `LOCK_UNAVAILABLE` y la UI muestra cómo abrir la demo en Chrome/Firefox actuales.
- El bloqueo no se mantiene durante la interacción del usuario; solo durante la lectura-validación-escritura.

## 6. Migración `v4 → v5`

```js
requestMigrationV5(): MigrationPlan
applyMigrationV5(options): { ok, revision, alreadyMigrated?, backupKey }
cancelMigrationV5(): { applied: false, keptVersion: 4 }
```

| Paso | Acción | Fallo |
|---|---|---|
| 1 | Detectar `v5` válida | Devuelve `alreadyMigrated: true`; no transforma |
| 2 | Leer y validar `v4` | Conserva todo; error visible |
| 3 | Escribir `crmBackup:v4` | Aborta sin tocar datos |
| 4 | Construir la instantánea nueva en memoria | Aborta sin tocar datos |
| 5 | Validar la instantánea completa | Aborta sin tocar datos |
| 6 | Escribir `crmSnapshot:v5` | Conserva `v4` y el respaldo |
| 7 | Actualizar `schemaVersion` | La instantánea ya es válida y autoritativa |

- La transformación crea una partida histórica por oportunidad sin partidas (`Monto histórico de la oportunidad`, cantidad 1, precio = `totalAmount`, incluso 0) y no crea descuentos.
- Repetir la migración no duplica la partida.
- Cancelar deja `v4` intacto.
- El piloto usa `commercialMigration: 'auto'` en `src/main.js`: tanto la migración desde v4 como la inicialización de almacenamiento vacío ocurren al arrancar sin el banner de confirmación. Si una escritura automática falla, se informa el error y se presenta la opción de reintento.

`restoreMigrationBackup()` se conserva para el respaldo de tickets y se amplía para restaurar `v4` si el usuario lo solicita explícitamente.

## 7. Recuperación

Se conserva el protocolo de `US-08`:

- Antes de reemplazar la instantánea se guarda una copia recuperable en `crmRecovery` (marcador `pending`).
- Al arrancar, `detectPendingRecovery()` informa si hubo una operación interrumpida.
- Restaurar escribe la instantánea anterior completa y marca el marcador como recuperado.
- Un marcador corrupto bloquea escrituras y muestra el mensaje existente.
- La instantánea única reduce la recuperación a una escritura, pero no elimina el marcador: sigue siendo la red de seguridad ante fallos del navegador.

## 8. Integridad y errores

| Código | Cuándo | Efecto |
|---|---|---|
| `STALE_REVISION` | La revisión del formulario no coincide | No escribe; conserva borrador |
| `OPERATION_DUPLICATE` | Se usa un `operationId` con otro tipo de operación | No escribe |
| `STORAGE_QUOTA` | Cuota agotada | No escribe; datos previos intactos |
| `STORAGE_CORRUPT` | JSON inválido o instantánea incoherente | No escribe; no repara en silencio |
| `LOCK_UNAVAILABLE` | Sin Web Locks | Bloquea mutaciones comerciales |
| `SCHEMA_INCOMPATIBLE` | `schemaVersion > 5` | No lee ni escribe |
| `REFERENCE_MISSING` | Campaña, beneficio, cliente, oportunidad o partida inexistente | Rechaza la operación completa |
| `CLOSED_OPPORTUNITY` | Intento de editar economía en Ganada/Perdida | Rechaza y conserva el estado |

Los errores se propagan como `Error` con `code` y `message`, o como objeto `{ ok: false, error }` según la operación. Los componentes muestran `message` y usan `code` para decidir el foco del campo.

`validateIntegrity` valida además `lastOperations`: claves no vacías, `type` conocido, `revision` ≤ `snapshot.revision`, `result` serializable y como máximo 200 entradas. Una entrada inválida produce `STORAGE_CORRUPT` y no se repara en silencio.

## 9. Privacidad y cascada

| Acción | Escritura |
|---|---|
| Eliminar cliente | Mueve el agregado a `trash`; libera usos `reservado`; conserva usos `consumido` con `entityDeleted = true`; elimina datos de contacto de participaciones y conserva `entityId` |
| Restaurar cliente | Restaura el agregado; no duplica usos ni participaciones; las reservas liberadas no se reactivan solas |
| Purgar cliente | Elimina el agregado; mantiene el historial anonimizado de consumos ligado a `entityId` interno |
| Eliminar oportunidad abierta | Libera sus usos reservados y elimina sus partidas y descuentos |
| Eliminar oportunidad cerrada | No repone usos consumidos |
| Consultar un registro depurado | Devuelve solo IDs internos, beneficio, alcance, fecha, cantidad y estado |

## 10. Compatibilidad con las claves `v4`

- Las claves `v4` no se eliminan durante esta iteración.
- Las pruebas y perfiles que contienen `v4` siguen siendo legibles cuando aún no existe `v5`.
- En el modo `prompt`, una operación comercial sobre datos `v4` exige migrar primero; en el piloto el arranque automático resuelve esa migración antes de habilitar el flujo comercial. No se escribe una instantánea `v5` parcial.
- El rollback explícito restaura `v4` y deja `v5` como respaldo; se documenta en el README.
