# Guía de validación: campañas y condiciones comerciales

**Feature**: `003-crm-campanas` | **Plan**: [plan.md](plan.md) | **Modelo**: [data-model.md](data-model.md) | **Contratos**: [contracts/domain-api.md](contracts/domain-api.md) · [contracts/storage-v5.md](contracts/storage-v5.md) · [contracts/ui-integration.md](contracts/ui-integration.md)

Esta guía comprueba de punta a punta las historias US-17 a US-22 y las doce comprobaciones de entrega de [tasks.md](tasks.md). No sustituye las pruebas automatizadas: las complementa con un recorrido observable en navegador.

## 1. Requisitos previos

- Node.js y npm compatibles con Vite 8.
- Chrome y Firefox actuales (Web Locks disponible).
- Repositorio en la rama `main`.
- Datos ficticios; no usar nombres, correos ni teléfonos reales.

## 2. Preparación

```bash
npm ci
npm test -- --run
npm run lint
npm run format:check
npm run build
npm run dev
```

Abre la URL que imprime Vite (por defecto `http://localhost:5173`). Antes de empezar, confirma que el panel y las vistas existentes cargan sin errores en la consola.

**Estado limpio**: usa un perfil de navegador nuevo o borra las claves `erp_base_module:*` desde DevTools → Application → Local Storage.

## 3. Escenario A — Configurar una campaña (US-17)

1. Abre **Campañas** desde la navegación lateral.
2. Crea la campaña ficticia `FERIA`:
   - Nombre: `Feria de equipos`.
   - Vigencia: desde ayer hasta dentro de 30 días.
   - Habilitada.
   - Compatibilidad con descuentos manuales: activa.
3. Agrega dos beneficios:
   - `10 % equipos`: mecanismo directo, alcance partida, tipo porcentaje, valor 10, prioridad 1, cupo total 5.
   - `Bono oportunidad`: mecanismo código, código `FERIA-5000`, alcance oportunidad, tipo fijo, valor 5000, prioridad 2, cupo total 3.
4. Autoriza la combinación en ambos sentidos y guarda.

**Esperado**

- Se genera un ID estable y la fila muestra estado «Vigente», ambos beneficios y el saldo.
- Recargar conserva la campaña y los beneficios.
- Editar el nombre no cambia los IDs.
- Guardar un código `feria ` (con espacio y minúsculas) muestra «Ya existe una campaña con ese código».
- Una fecha final anterior al inicio muestra el error junto al campo y conserva los valores.
- Desactivar la campaña la marca «Deshabilitada» y conserva su historial.

**Criterios cubiertos**: CA-17-01 a CA-17-05.

## 4. Escenario B — Obtener un beneficio (US-18)

### 4.1 Código

1. En **Campañas → Obtener beneficio**, elige un cliente ficticio elegible.
2. Ingresa `FERIA-5000` y confirma.

**Esperado**

- Se registra la obtención con cliente, beneficio, mecanismo y fecha.
- El beneficio queda disponible para aplicar.
- El monto de la oportunidad del cliente no cambia.
- Recargar no crea una segunda obtención.
- Un código inexistente, vencido, de un cliente no elegible o sin cupo muestra la causa y no cambia el monto.

### 4.2 Dinámica

1. Crea una campaña con un beneficio de dinámica de **un solo resultado** con peso 100 % (por ejemplo, «10 % en equipos») y límite de una participación por cliente.
2. Participa con un cliente ficticio.

**Esperado**

- El resultado se muestra solo después de guardar.
- Recargar devuelve el mismo resultado y no vuelve a sortear.
- Una segunda participación del mismo cliente se rechaza por límite.
- Una dinámica con una rama «sin beneficio» se puede probar en `tests/integration/benefit-redemption.test.js` con la fuente inyectada; en la demo manual usa la rama de premio para que el recorrido sea determinista.

**Criterios cubiertos**: CA-18-01 a CA-18-04.

## 5. Escenario C — Partidas y descuentos (US-19 y US-20)

1. Crea una oportunidad para un cliente ficticio.
2. Agrega partidas:
   - 2 compresores × $50.000.
   - 1 servicio × $20.000.

**Esperado**

- La base es `$120.000` y el total inicial coincide.
- Cambiar la cantidad del compresor a 1 produce una base de `$70.000`.
- Cantidad `0`, precio negativo, decimal, descripción vacía o guardar sin partidas muestra el error junto al campo y conserva los valores.
- Un precio `0` es válido.

3. Aplica el beneficio `10 % equipos` solo a la partida de compresores.
4. Aplica el bono fijo de `$5.000` al total.

**Esperado**

- El desglose muestra `$10.000` y `$5.000` de descuento.
- El total final es `$105.000`.
- Un fijo de `$110.001` se rechaza por superar el saldo.
- Dos descuentos sucesivos de 10 % sobre `$105` producen `$11` y `$9`; el final es `$85`.
- La vista previa, el guardado y la recarga muestran los mismos montos.
- Editar o vencer la campaña no altera el desglose guardado.
- En una oportunidad `Ganada` o `Perdida` no se pueden modificar partidas, precios ni descuentos.

**Criterios cubiertos**: CA-19-01 a CA-19-04, CA-20-01 a CA-20-06.

## 6. Escenario D — Reservar, liberar y consumir (US-21)

1. Da al beneficio `10 % equipos` un cupo total de **1**.
2. Abre dos oportunidades del mismo cliente y aplica el beneficio en ambas.

**Esperado**

- Solo una reserva se confirma; la segunda muestra «No quedan cupos disponibles».
- El saldo del beneficio muestra `reservado = 1`, `consumido = 0`, `disponible = 0`.
3. Retira el beneficio de la primera oportunidad y guarda.

**Esperado**

- La reserva pasa a `liberado` y el cupo vuelve a estar disponible.
- La obtención por código o dinámica vuelve a estar disponible según vigencia y límites.
- La participación realizada sigue contada en el historial.

4. Aplica el beneficio en la segunda oportunidad y ciérrala como **Perdida** con motivo.

**Esperado**

- Todas las reservas de la oportunidad pasan a `consumido` en la misma operación.
- El cupo sigue consumido.
- Recargar, repetir el cierre o borrar la oportunidad cerrada no repone el cupo.
- Un cierre rechazado (por ejemplo, sin motivo de pérdida) conserva las reservas.

**Criterios cubiertos**: CA-21-01 a CA-21-03.

## 7. Escenario E — Concurrencia e interrupción (CA-21-04)

1. Deja un único cupo disponible.
2. Abre la misma oportunidad en dos pestañas del mismo perfil.
3. Intenta aplicar y guardar el beneficio en ambas.

**Esperado**

- Como máximo una pestaña confirma la reserva.
- La otra muestra «Los datos cambiaron en otra pestaña. Recarga para continuar.» y conserva el borrador.
- Recargar muestra el estado confirmado completo.
- Repetir el guardado con el mismo `operationId` no duplica el uso.

**Nota**: la carrera real se valida aquí porque jsdom no implementa Web Locks. La prueba automática usa el adaptador de bloqueo simulado en `tests/integration/storage-v5.test.js`.

## 8. Escenario F — Conciliar las cuatro vistas (US-22)

Crea tres oportunidades con estos montos finales:

| Oportunidad | Etapa | `totalAmount` |
|---|---|---|
| A | Negociación | `$90.000` |
| B | Propuesta | `$180.000` |
| C | Ganada | `$50.000` |

**Esperado**

- Ficha, listado y tablero muestran el mismo total para cada oportunidad.
- La ficha explica base, descuentos y total.
- El panel muestra `$270.000` abiertos y `2` oportunidades abiertas.
- Si C es la única cerrada, la tasa de cierre es `100 %`.
- Recargar conserva los importes.
- Desactivar la campaña y recargar no altera los importes guardados.
- Una nueva aplicación del beneficio desactivado se rechaza.

**Criterios cubiertos**: CA-22-01 a CA-22-03.

## 9. Escenario G — Independencia de posventa (CA-22-04)

1. Con un cliente que tiene beneficios registrados, crea un ticket sin una venta ganada.
2. Resuélvelo con el flujo de posventa disponible.

**Esperado**

- El ticket se crea y se resuelve.
- No se consume ningún beneficio.
- No cambia el tipo de cliente, las etapas ni el monto de las oportunidades.
- El ticket conserva su vínculo con el cliente.

## 10. Escenario H — Baja de cliente y papelera (CA-21-05)

1. Elimina un cliente que tiene tickets, oportunidades, una reserva abierta y un consumo confirmado.
2. Confirma la operación leyendo el alcance informado.

**Esperado**

- Se aplica la cascada del CRM.
- Las reservas abiertas se liberan.
- El consumo se preserva con un identificador interno y sin datos de contacto.
- La vista de registros depurados muestra «Referencia histórica».
- Si la papelera US-16 está activa, restaurar no duplica consumos y las reservas liberadas exigen una nueva validación de cupo.

## 11. Escenario I — Migración `v4 → v5`

**Automático**

```bash
npm test -- --run tests/unit/campaign-migration.test.js tests/integration/storage-v5.test.js
```

Cubre importes positivo y cero, oportunidades abiertas y cerradas, datos desconocidos, tickets existentes, cancelación, repetición y fallo por cuota.

**Manual**

1. Usa un perfil con datos `v4` creado antes de actualizar la app (o el fixture que entrega la Persona 3).
2. Abre la app y revisa el aviso de migración.
3. Cancela: los datos `v4` siguen intactos y la app no escribe.
4. Confirma: se crea la instantánea `v5` y el respaldo `crmBackup:v4`.
5. Abre una oportunidad antigua: debe tener una sola partida «Monto histórico de la oportunidad», cantidad 1 y precio igual al monto anterior, incluso si vale cero.
6. Repite la migración: no se duplica la partida.

**Modo piloto.** Con `commercialMigration: 'auto'` el paso 2 es automático: al abrir la app con datos `v4` o con el almacenamiento vacío no aparece el aviso. En su lugar, verifica que existan `erp_base_module:crmSnapshot:v5` y `erp_base_module:crmBackup:v4`. El recorrido manual con aviso se conserva usando `commercialMigration: 'prompt'`.

**Esperado**

- Ningún importe cambia.
- Tickets, clientes, contactos y actividades se conservan.
- Ante cuota insuficiente o corrupción, el estado anterior queda intacto y se explica la causa.

## 12. Escenario J — Regresión y calidad

```bash
npm test -- --run
npm run lint
npm run format:check
npm run build
```

**Esperado**

- La suite completa pasa, incluida `tests/performance/search-performance.test.js`.
- No hay errores de lint ni de formato.
- El build de producción termina correctamente.
- Navegar, ordenar, filtrar y consultar el panel no altera claves ni `schemaVersion` (`tests/integration/storage-parity.test.js`).
- El formulario genérico (perfil no CRM) conserva su comportamiento.
- Crear, editar y eliminar clientes, oportunidades, contactos y tickets sigue funcionando.

## 13. Tabla de aceptación rápida

| Comprobación de [tasks.md](tasks.md) | Escenario | Evidencia mínima |
|---|---|---|
| 1. Campaña con varios beneficios | A | Captura o registro con dos beneficios |
| 2. Elegibilidad, mecanismos y compatibilidad | A, B | Rechazos y combinación autorizada |
| 3. Oportunidad con varias partidas | C | Base `$120.000` |
| 4. Descuento por partida y general | C | `$105.000` final |
| 5. Rechazo de códigos, combinaciones y valores | A, B, C | Mensajes de error |
| 6. Resultado promocional estable tras recarga | B | Mismo resultado tras recargar |
| 7. Reservar, liberar y consumir una sola vez | D | Estados `reservado`, `liberado`, `consumido` |
| 8. Conciliar las cuatro vistas | F | `$270.000`, 2 abiertas, 100 % |
| 9. Conservar condiciones al editar campañas | A, C | Desglose sin cambios |
| 10. Migrar oportunidades sin alterar el importe | I | Partida histórica |
| 11. Recuperar sin guardar parcialmente | E, I | Estado anterior o nuevo |
| 12. Mantener la independencia de posventa | G | Ticket resuelto sin consumo |

## 14. Registro de evidencia

Completa una fila por recorrido. Guarda las capturas o el registro de consola junto a la entrega.

| Fecha | Navegador | Commit | Escenario | Resultado | Notas |
|---|---|---|---|---|---|
| 2026-11-29 | jsdom (Vitest 4) | árbol de trabajo | A–J (equivalentes DOM) | Aprobado | `campaign-catalog`, `benefit-redemption`, `benefit-availability`, `opportunity-lines`, `migration-ui`, `storage-v5`, `commercial-consistency` y `campaign-migration` cubren los escenarios a nivel DOM y de almacenamiento. |
| Pendiente | Chrome / Firefox actuales | — | A–J manuales | Pendiente declarada | El entorno del agente no dispone de navegador interactivo; no se registran capturas ni tiempos reales. Las comprobaciones automatizadas no reemplazan la verificación visual. |
| 2026-11-29 | jsdom (Vitest 4) | árbol de trabajo | J — regresión y calidad | Aprobado | `npm test -- --run`, `npm run lint`, `npm run format:check` y `npm run build` se ejecutan en la verificación final; resultados en el `README.md` raíz. |

**Criterio de cierre**: todos los escenarios de esta guía se ejecutan sin errores de consola, la suite completa pasa y el README registra comandos, fecha, commit y resultados.
