# Investigación técnica: campañas y condiciones comerciales del CRM

**Feature**: `003-crm-campanas` | **Fecha**: 2026-11-29 | **Plan**: [plan.md](plan.md) | **Especificación**: [spec.md](spec.md)

Este documento resuelve las incógnitas del contexto técnico y fija las decisiones que condicionan el diseño. Cada decisión indica qué se eligió, por qué y qué alternativas se descartaron.

## 1. Persistencia atómica del estado comercial

**Decisión**: introducir el esquema `v5` con una **instantánea única** en `erp_base_module:crmSnapshot:v5`:

```json
{
  "schemaVersion": 5,
  "revision": 12,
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
  "discounts": []
}
```

- La escritura de una operación es **un solo `localStorage.setItem`** sobre esa clave. `revision` se incrementa en cada confirmación.
- Las claves `v4` (`entities`, `documents`, `tickets`, `crmContacts`, `crmActivities`, `crmTrash`) se conservan **sin borrar** y se leen solo cuando no existe una instantánea `v5` válida.
- La app lee preferentemente `v5`. El piloto fuerza `commercialMigration: 'auto'` desde `src/main.js`: migra v4 con respaldo e inicializa v5 vacío al arrancar, sin banner bloqueante. El modo `prompt` mantiene confirmación para otros despliegues.
- El respaldo de la migración es `erp_base_module:crmBackup:v4`.

**Razón**: CA-21-01 exige que oportunidad, partidas, condiciones y reservas se confirmen **juntas**. Con seis u once claves sucesivas, una interrupción deja un estado parcial aunque exista el marcador de recuperación. Una clave única reduce el punto de confirmación a una operación del navegador y hace que el estado sea completo antes o después, nunca intermedio.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Mantener seis claves y agregar cinco más | Aumenta la ventana de escritura parcial; la recuperación depende de un marcador separado y no cubre la lectura concurrente |
| IndexedDB con transacciones | Agrega complejidad, migración y pruebas nuevas sin necesidad para una demo local; el presupuesto no lo exige |
| Escribir primero un diario de operaciones (write-ahead log) | Duplica el modelo y obliga a compactar; la instantánea única ya garantiza atomicidad |
| Guardar todo en una sola clave desde el inicio, sin compatibilidad | Rompe las pruebas y los datos existentes; obliga a migrar sin red de seguridad |

## 2. Coordinación entre pestañas y revisión

**Decisión**: serializar las mutaciones comerciales con Web Locks:

```text
navigator.locks.request('erp_base_module:crm', async () => {
  1. releer snapshot y revision
  2. comparar expectedRevision del formulario
  3. recalcular cupos y reglas con los datos actuales
  4. escribir una sola vez si todo es válido
})
```

- Si `expectedRevision !== snapshot.revision`, la operación se rechaza con `STALE_REVISION`; el formulario conserva el borrador y muestra «Los datos cambiaron en otra pestaña; recarga para continuar».
- Si `navigator.locks` no existe, la app permite **consulta y vista previa** pero bloquea reservas, canjes, participaciones y guardados comerciales, con un aviso que explica abrir la demo en Chrome o Firefox actuales.
- El adaptador de bloqueo se inyecta en las pruebas para simular dos escritores y una revisión obsoleta sin depender de jsdom.

**Razón**: CA-21-04 exige que, con un solo uso disponible y dos pestañas, como máximo una oportunidad lo reciba. La revisión sola detecta el conflicto, pero no impide que ambas lean el mismo saldo; el bloqueo cierra la ventana entre lectura y escritura.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Solo evento `storage` | Es notificación posterior; llega después de que ambas pestañas ya decidieron |
| Solo `revision` sin bloqueo | Dos pestañas pueden leer la misma revisión y escribir sucesivamente; la segunda gana sin haber recalculado el cupo |
| `BroadcastChannel` con liderazgo | Más código y casos de fallo; Web Locks es la API estándar para exclusión mutua entre pestañas |
| Bloquear con `localStorage` y temporizadores | Propenso a bloqueos huérfanos y no es atómico |

## 3. Migración `v4 → v5`

**Decisión**: migración versionada, respaldada, idempotente y reversible. El modo de ejecución es configurable:

1. Detectar si existe una instantánea `v5` válida. Si existe, no transformar.
2. Leer las seis colecciones `v4` y validarlas con `validateIntegrity`.
3. Guardar `erp_base_module:crmBackup:v4` con las colecciones originales y la versión.
4. Transformar en memoria:
   - Copiar entidades, documentos, tickets, contactos, actividades y papelera.
   - Crear `campaigns`, `benefits`, `participations`, `usages`, `lines` y `discounts` vacías.
   - Para cada documento sin partidas, crear una partida `Monto histórico de la oportunidad`, `quantity = 1`, `unitPrice = totalAmount` (válido también si es `0`).
   - `baseAmount = totalAmount` y `totalAmount` sin cambios; no se atribuyen descuentos.
5. Validar la instantánea nueva completa.
6. Escribir `crmSnapshot:v5` y `schemaVersion = 5` en una sola operación lógica.
7. Conservar las claves `v4` y el respaldo para rollback.

**Razón**: la versión y el origen migrado quedan identificables, se conserva respaldo recuperable y CA-19-04 exige una partida histórica sin inventar producto ni descuentos. La idempotencia evita duplicarla si se repite la migración; el modo `auto` se limita al piloto y sigue mostrando errores de escritura.

**Despliegue vigente**: el piloto arranca en modo automático. Un almacenamiento limpio se inicializa en v5 y no muestra el banner de confirmación; un origen v4 se transforma y respalda automáticamente. El error sí se presenta y ofrece reintento si falla la escritura. `prompt` conserva el comportamiento de confirmación para otras configuraciones.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Migrar en silencio al leer | Se descartó para el flujo `prompt`; el piloto posterior usa `auto` de forma explícita desde su configuración de arranque |
| Crear una partida por cada campo base (`quantity`, `subtotal`) | Inventa datos y rompe el importe histórico |
| Borrar las claves `v4` al confirmar | Elimina el rollback y complica la recuperación |
| Repartir el total entre partidas ficticias | Distorsiona la explicación comercial y el desglose |

## 4. Modelo de partidas y descuentos

**Decisión**: guardar `lines` y `discounts` como colecciones de la instantánea, no incrustadas en `Document`:

| Colección | Clave foránea | Campos esenciales |
|---|---|---|
| `lines` | `documentId` | `id`, `description`, `productId`, `quantity`, `unitPrice`, `position` |
| `discounts` | `documentId`, `lineId` opcional | `id`, `source`, `campaignId`, `benefitId`, `outcomeId`, `scope`, `type`, `value`, `baseAmount`, `amount`, `order`, `conditionsSnapshot` |

- `Document.baseAmount` se deriva de las partidas y se persiste como valor de lectura para evitar recalcular en listados.
- `Document.totalAmount` sigue siendo el importe canónico y el único que leen panel, tablero y listado.
- Los descuentos congelan `campaignVersion`, `benefitVersion`, mecanismo, elegibilidad, compatibilidad y límites. Editar el catálogo no revaloriza acuerdos previos.

**Razón**: el desglose debe reutilizarse en la ficha y explicar cada paso. Una colección permite ordenar, auditar y borrar en cascada sin reescribir el esquema de `Document` ni los campos base.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Incrustar partidas en `Document` | Cambia la forma del registro base y complica la migración y las pruebas existentes |
| Guardar solo el total y reconstruir el desglose | No cumple CA-20-05 ni CA-22-02 |
| Usar los campos `quantity`/`subtotal`/`discount` de la base | Tienen otro significado y `discount` no distingue origen ni alcance |

## 5. Evaluador único de condiciones

**Decisión**: `evaluarCondiciones(input)` en `src/campaign-rules.js` es la única fuente para vigencia, elegibilidad, compatibilidad y cupos. Entrada:

```js
{
  today,                 // YYYY-MM-DD local
  entity,                // cliente actual
  document,              // oportunidad o null
  lines,                 // partidas del borrador
  selection,             // beneficios seleccionados y descuentos manuales
  campaigns, benefits,   // catálogo vigente
  usages, participations,// estado confirmado
  discountBeingEdited    // uso propio que se sustituye, si aplica
}
```

Salida:

```js
{
  valid: true,
  candidates: [{ benefitId, eligible, availability, conflicts, reason }],
  errors: [{ code, field, message }],
  conflicts: [{ benefitIds, code, message }],
  availability: { [benefitId]: { total, reserved, consumed, available, participationsUsed, participationsRemaining } }
}
```

Reglas fijadas:

- Vigencia por fecha local inclusiva; una campaña deshabilitada no admite nuevas obtenciones ni aplicaciones.
- Un código normalizado identifica un único beneficio en todo el catálogo, incluidas campañas deshabilitadas.
- Beneficios de la misma campaña son compatibles. Entre campañas distintas se exige compatibilidad **bilateral**.
- Un descuento manual exige `allowsManualDiscount` en todas las campañas aplicadas.
- Los cupos cuentan `reservado + consumido`; `liberado` no cuenta. El límite por cliente filtra por `entityId`.
- La participación de una dinámica cuenta para su límite aunque el resultado sea «sin beneficio».
- Al editar una reserva existente, el evaluador descuenta del saldo ocupado la reserva propia que se reemplaza y evalúa la selección completa una sola vez.

**Razón**: la vista previa y la confirmación deben dar el mismo resultado. Duplicar reglas en componentes o en almacenamiento produce divergencias y bugs de cupo.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Validar en cada componente | Duplica reglas y dificulta las pruebas |
| Validar solo al guardar | La vista previa mostraría beneficios inválidos y el usuario perdería el borrador |
| Consultar `localStorage` dentro del evaluador | Lo vuelve impuro, difícil de probar y propenso a carreras |

## 6. Cálculo único de la oferta

**Decisión**: `calcularOferta(input)` en `src/opportunity-pricing.js` calcula base, descuentos y total con esta secuencia:

1. `baseAmount = Σ(quantity × unitPrice)` de las partidas válidas.
2. Aplicar descuentos de alcance `partida`, ordenados por `priority` ascendente y desempate por `benefitId`/`id` estable.
3. Aplicar descuentos de alcance `oportunidad` con el mismo criterio.
4. Porcentaje: `roundHalfUp(balance × value / 100)` en cada paso, con el saldo del alcance como base.
5. Fijo: se descuenta una vez por partida elegible o una vez por oportunidad; se rechaza si supera el saldo o si el saldo es cero.
6. `totalAmount = baseAmount − Σ(amount)`, entero ≥ 0.
7. Devolver el detalle por paso con `baseBefore`, `amount`, `baseAfter`, origen y condiciones congeladas.

**Razón**: CA-20-02 y la prueba independiente exigen un orden determinista y redondeo sucesivo: dos 10 % sobre $105 producen $11 y $9, no $10,50 cada uno. Un solo cálculo evita que la vista previa y el guardado difieran en un peso.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Calcular porcentajes sobre la base original | El resultado no coincide con la prueba de redondeo sucesivo |
| Redondear solo al final | Introduciría fracciones y un total distinto al mostrado por paso |
| Usar `Number` con decimales | CLP exige enteros exactos; se valida y redondea en cada paso |
| Ordenar por fecha de aplicación | CA-20-02 fija prioridad y desempate por ID |

## 7. Cupos, reservas y consumo

**Decisión**: separar **participación** (obtención) de **uso** (reserva o consumo):

| Registro | Cuándo se crea | Efecto en cupo |
|---|---|---|
| Participación por código | El código es válido y el cliente elegible | No descuenta por sí sola; habilita una obtención |
| Participación por dinámica | Se confirma la participación | Cuenta para el límite de participaciones por cliente, incluso si el resultado es «sin beneficio» |
| Uso `reservado` | Se guarda una oportunidad abierta con el beneficio aplicado | Descuenta cupo |
| Uso `consumido` | La oportunidad pasa a `Ganada` o `Perdida` | Sigue descontando; no se libera al borrar |
| Uso `liberado` | Se retira el beneficio y se guarda, o se elimina la oportunidad abierta | Deja de descontar |

- Una reserva activa por aplicación (`documentId` + `lineId` + `benefitId`).
- Liberar una reserva no borra la participación realizada; la participación sigue contada para la dinámica.
- Cerrar una oportunidad consume **todas** sus reservas en la misma escritura. Un cierre rechazado las conserva.
- Repetir la misma `operationId` devuelve el registro ya confirmado y no crea otro uso.

**Razón**: CA-21-01 a CA-21-03 distinguen cupo, participación y consumo. Mezclarlos impediría liberar una reserva sin perder el historial o consumir dos veces al recargar.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Un solo registro «uso» con estado | No distingue la participación de la dinámica del cupo consumido |
| Contar solo consumos | Permite prometer el mismo cupo en dos oportunidades abiertas |
| Borrar usos al liberar | Pierde el historial y la idempotencia |
| Consumir al aplicar en una oportunidad abierta | Contradice CA-21-01, que exige reserva hasta el cierre |

## 8. Idempotencia y confirmación visible

**Decisión**: cada acción genera una `operationId` al abrir el formulario y la conserva durante reintentos. El almacenamiento guarda la última operación confirmada por tipo y devuelve el registro existente si recibe la misma clave.

- Ningún premio, éxito o saldo nuevo se muestra antes de que la escritura se confirme.
- Un error de cuota, corrupción o revisión obsoleta deja el formulario con los valores y un mensaje de error.
- Tras una recarga, la participación o el uso confirmado se lee del almacenamiento y se muestra el mismo resultado.

**Razón**: CA-18-03, CA-18-04 y CA-21-04 exigen que repetir, recargar o interrumpir no duplique el efecto.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Comparar por contenido del formulario | Dos envíos legítimos iguales se confundirían |
| Generar el ID al confirmar | Un reintento después de un corte generaría otro ID |
| Mostrar el resultado antes de escribir | Viola la regla de no anunciar éxito sin confirmación |

## 9. Sorteo de la dinámica

**Decisión**: `resolverDinamica(benefit, random)` recibe un número en `[0, 1)` y recorre los pesos acumulados. El resultado se persiste con la participación. La fuente por defecto usa `crypto.getRandomValues`; las pruebas inyectan valores fijos.

- Pesos enteros o decimales positivos que suman exactamente 100 %.
- Se admite un resultado explícito «sin beneficio».
- `random = 0` elige el primer resultado; `random` cercano a 1 elige el último; los límites de intervalo se prueban uno por uno.
- No se usan atributos personales ni el monto de la cartera para ajustar probabilidades.

**Razón**: la prueba independiente de US-18 prohíbe usar una muestra aleatoria como criterio de aprobación. La inyección hace la prueba determinista y auditable.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| `Math.random()` dentro del componente | No se puede reproducir el caso de prueba |
| Sortear al mostrar el resultado | La recarga podría devolver otro premio |
| Ajustar probabilidades por cliente | Viola la regla de trato uniforme de la dinámica |

## 10. Integración con la interfaz existente

**Decisión**: agregar `campaigns` como vista de primer nivel y montar los componentes de oportunidad dentro del formulario actual:

- `VIEW_IDS.campaigns = 'view-campaigns'`; `availableViews()` incluye `campaigns`; la navegación usa `#nav-campaigns`.
- `document-form.js` monta `#opportunity-lines` y `#opportunity-offer` solo cuando `isCrmProfile(getConfig())` es verdadero. El formulario genérico conserva su comportamiento.
- La ficha reutiliza `renderOfferBreakdown(container, offer)` en modo lectura.
- Los nuevos componentes reciben datos y callbacks desde `app.js`; no leen `localStorage` directamente.
- Se reutilizan las tarjetas, grillas, mensajes, modales y estados vacíos de `002`/`005`. Las clases nuevas son específicas (`campaign-*`, `offer-*`, `line-*`) y no redefinen tokens globales.

**Razón**: mantiene la coherencia visual y evita que la extensión comercial se convierta en una aplicación paralela. También respeta el límite de archivos de [tasks.md](tasks.md): la Persona 3 es la única que toca los archivos comunes.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Una página independiente de campañas | Rompe la navegación y duplica el shell |
| Leer almacenamiento dentro de los componentes | Dificulta las pruebas y la coordinación de revisiones |
| Reemplazar el formulario de oportunidad | Rompe regresiones de `001` y el formulario genérico |
| Incrustar estilos en línea | Viola la centralización de tokens de `002`/`005` |

## 11. Rendimiento

**Decisión**: mantener índices efímeros por render:

- `Map` de códigos normalizados → beneficio.
- `Map` de campaña → beneficios.
- Agregados de usos por beneficio y por cliente calculados una vez por evaluación.
- El evaluador recorre partidas × beneficios elegibles, no todo el catálogo por partida.
- El cálculo de la oferta es O(descuentos × partidas) en el peor caso y se ejecuta solo al previsualizar o guardar.
- Listados, panel y tablero siguen leyendo `totalAmount`; no recalculan descuentos.

Presupuesto: 300 beneficios y 100 partidas deben evaluarse en < 16 ms en el equipo de demo. La prueba de rendimiento existente (`500` clientes, `1000` oportunidades) se conserva como no regresión.

**Razón**: la constitución exige presupuestos explícitos y evitar trabajo O(n²). El catálogo es pequeño, pero la evaluación se repite por interacción y no debe bloquear el render.

**Alternativas descartadas**:

| Alternativa | Por qué se descarta |
|---|---|
| Recalcular todos los descuentos en cada render de listado | Costo innecesario y riesgo de divergencia |
| Índices persistidos en `localStorage` | Se desincronizan con el catálogo y agregan escrituras |
| Web Worker | Añade complejidad para un catálogo que cabe en memoria |

## 12. Pruebas, entornos y límites conocidos

**Decisión**:

- **Unitarias**: reglas, cálculo, migración y sorteo con entradas explícitas, sin DOM salvo cuando la función lo requiera.
- **Integración**: jsdom con `localStorage`, componentes reales y adaptador de bloqueo simulado.
- **Concurrencia real**: recorrido manual de dos pestañas en Chrome y Firefox, registrado en [quickstart.md](quickstart.md).
- **Fechas**: se inyecta `today`; no se depende del reloj de la máquina.
- **Aleatoriedad**: se inyecta `random`; no se aprueba por muestra.
- **Formato**: se reutiliza `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })` o el formateador vigente del proyecto.

Límites: jsdom no implementa Web Locks ni una carrera real de pestañas; por eso la verificación automática cubre revisión y bloqueo simulado, y la carrera real queda como validación manual documentada. Esto se registra como desviación en [plan.md](plan.md).

## 13. Compatibilidad con las iteraciones `001`, `002`, `004` y `005`

**Decisión**:

- `001` conserva entidades, oportunidades, tickets, contactos, actividades, papelera, recuperación y todas sus pruebas. `003` extiende, no reemplaza.
- `002` y `005` conservan la supremacía visual. `003` usa sus tokens y patrones; no redefine `--accent`, `--on-accent`, tipografías ni anchos de vista.
- `004` no se toca. Un ticket puede crearse y resolverse sin venta ganada; no consume beneficios ni cambia el monto de oportunidades.
- Si `005` se implementa después de `003`, sus ajustes de shell y panel aplican sobre las vistas nuevas sin cambios de lógica.
- El README y la especificación de dominio se actualizan al final, cuando la implementación esté verificada.

**Razón**: el repositorio es incremental y las cuatro iteraciones comparten archivos comunes. Fijar la propiedad y el orden evita conflictos y regresiones.

## 14. Decisiones menores confirmadas

| Tema | Decisión |
|---|---|
| Unicidad de código de campaña | Global, normalizada, incluidas campañas deshabilitadas; no se reutiliza al eliminar (no se elimina, se deshabilita) |
| Unicidad de código de canje | Global entre beneficios con mecanismo `codigo`; un código no puede pertenecer a dos beneficios |
| Prioridad | Número entero ≥ 0; menor número se aplica primero; empate por ID estable ascendente |
| Redondeo | Peso entero; medio peso hacia arriba en cada paso |
| Porcentaje | Entero de 1 a 100; no se admiten decimales |
| Fijo | Entero positivo en CLP; se rechaza si supera el saldo o si el saldo es cero |
| Precio cero | Válido en una partida; el descuento sobre saldo cero se rechaza |
| Fechas | `YYYY-MM-DD` local, ambas inclusivas; se valida la existencia del día |
| Moneda | CLP fija; no se agrega selector |
| Producto | Referencia externa opcional; no se valida contra catálogo ni crea inventario |
| Cliente | Cualquier tipo (`Prospecto`, `Activo`, `Inactivo`) si la elegibilidad del beneficio lo permite; ganar no cambia el tipo |
| Oportunidad cerrada | No se editan partidas, precios, descuentos ni total; se conservan las demás ediciones permitidas por [FR-023](../001-crm-module/spec.md) |
| Baja de cliente | Se liberan reservas abiertas; se preservan consumos con `entityId` interno y sin datos de contacto; las participaciones se conservan anonimizadas con ese identificador |
| Papelera | Si US-16 está activa, restaurar no duplica consumos y las reservas liberadas exigen nueva validación de cupo |
| Perfil genérico | No ve campañas ni partidas; conserva el formulario y el almacenamiento base |
