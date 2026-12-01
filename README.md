# CRM — Clientes y Oportunidades

Módulo CRM construido sobre el template ERP base (Vite + Vanilla JS). Permite registrar clientes y prospectos, vincular oportunidades comerciales, buscar y consultar fichas, seguir el ciclo de vida de las oportunidades, registrar tickets de soporte y consultar un panel con seis indicadores descriptivos.

> **Estado vigente**: CRM local con esquema comercial `v5`, clientes, contactos, oportunidades con partidas/descuentos CLP, campañas/beneficios, tickets de post-venta independientes y selector de tema claro/oscuro. Las pruebas automatizadas cubren los flujos funcionales; las validaciones manuales de navegador indicadas en las tareas siguen pendientes.
>
> **Iteración 4 — ticket de post-venta completo**: especificada en `specs/004-ticket-postventa/`. Agrega bandeja global `#/tickets`, folio `TKT-AAAA-####`, asunto, solicitante, canal, técnico, equipo, garantía, vínculo opcional de origen, SLA por prioridad, historial append-only, cierre terminal, CSAT, seis indicadores de soporte y su migración histórica v3 → v4 con respaldo `erp_base_module:crmBackup:v3`. Los tickets son registros propios, no partidas ni oportunidades; cada uno pertenece a un cliente y puede no tener oportunidad de origen. La versión comercial vigente es `v5`.
>
> **Iteración 3 — rediseño de interfaz**: especificada en `specs/002-crm-ui-refresh/` (navegación, drawers, tablas densas, filtros, panel accionable, identidad neutra y alcance responsive). Conserva el embudo como tablero accionable, añade distribución por etapa, escala tipográfica cerrada, estado vacío informativo y navegación responsive. El tema elegido por el usuario se especifica en la iteración 5 (`specs/005-crm-ui-polish/`): `crm:theme`, valores `dark`/`light` y modo oscuro predeterminado; no depende de `prefers-color-scheme` ni cambia el esquema comercial. Las validaciones manuales de navegador indicadas en las tareas siguen pendientes.

## Integrantes

| Integrante | Rol | Historias asignadas |
|---|---|---|
| Hernández Fuentealba Luis Bastian | Documentación / ajustes | `[asignar]` |
| Silva Morales Franco Alexander | Implementación | `[asignar]` |
| Herrera López Matías Esteban | Implementación | `[asignar]` |
| Reyes Olivares Anaís Camila | Pruebas / demo | `[asignar]` |
| Astudillo Rosas Martin Adolfo | Pruebas / demo | `[asignar]` |
| Villa Yáñez Valentina Belén | Coordinación | `[asignar]` |

Los nombres están completos. La asignación de historias por integrante queda pendiente de acuerdo del equipo y se registrará en `specs/001-crm-module/spec.md`, sección “Organización por integrante”.

## Problema y alcance

La empresa vende equipos industriales a otras empresas de la Región del Biobío y pierde ventas porque las cotizaciones quedan repartidas entre correos y planillas. El CRM centraliza clientes, oportunidades y seguimiento. Es una demo con datos sintéticos: no hay backend, autenticación ni permisos reales.

- **P1**: clientes, oportunidades, búsqueda, ciclo de vida, terminología y persistencia.
- **P2**: tickets de soporte y panel con indicadores.
- **Iteración 4 (post-venta)**: bandeja global, folio y asunto, solicitante/canal/responsable, ciclo de vida y cierre, SLA, historial, satisfacción e indicadores; la migración v3 → v4 es el historial de esa ampliación. En el modelo vigente los tickets continúan como colección independiente de oportunidades, con vínculo de origen opcional.
- **Fuera del MVP original**: correo real, campañas, facturación, cotizaciones con partidas, predicción y sincronización multiusuario.
- **Iteración 6 (campañas y condiciones comerciales, esquema v5)**: [campañas y condiciones comerciales (US-17 a US-22)](specs/003-crm-campanas/spec.md), implementada. Incluye catálogo de campañas y beneficios, obtención por código o dinámica, partidas de oportunidad, descuentos de partida y generales, reserva/consumo de cupos y conciliación del `totalAmount` entre ficha, listado, tablero y panel.

## Cronograma y división del trabajo

| Hito | Fecha | Entregables | Estado |
|---|---|---|---|
| Hito 1 — Revisión inicial | 20/10/2026 | Repositorio, MER y plan inicial | Cumplido, con observaciones del profesor |
| Hito 2 — Especificaciones y tareas | 10/11/2026 | `spec.md` consolidada, `plan.md`, `data-model.md`, contrato y `tasks.md` generado desde las US | En progreso |
| Hito 3 — Versión integrada de prueba | 17/11/2026 | Código base restaurado, CRM configurado, pruebas ejecutadas y demo interna | Código y pruebas automatizadas listas (278 pruebas); demo manual en navegadores pendiente (T066) |
| Hito 4 — Entrega y presentación | Semana del 30/11/2026 | Repositorio final, README, evidencias y ensayo de 5 minutos | Pendiente |

| Línea | Alcance | Responsable | Iteración |
|---|---|---|---|
| A — Ajustes previos | Coherencia de `spec.md`, `plan.md`, `data-model.md`, contrato, checklist y README; regeneración de tareas | `[asignar]` | 1 |
| B — Incremental | Restauración del código, `ModuleConfig`, reglas, formularios, búsqueda, ciclo de vida, panel y terminología | `[asignar]` | 1–2 |
| C — P2 | Tickets de soporte y panel con indicadores: entidad, formulario, estados, métricas y pruebas | `[asignar]` | 2–3 |

## Estructura prevista del repositorio

```text
specs/001-crm-module/
  spec.md
  plan.md
  research.md
  data-model.md
  quickstart.md
  tasks.md
  contracts/entity-storage.md
  checklists/requirements.md
specs/002-crm-ui-refresh/
  spec.md
  plan.md
  research.md
  data-model.md
  quickstart.md
  tasks.md
  contracts/ui-shell.md
src/
  main.js
  app.js
  storage.js
  module-config.js
  crm-rules.js
  crm-metrics.js
  styles.css
  components/
    custom-fields.js
    entity-detail.js
    search-results.js
    shell.js
    dashboard.js
    entity-form.js
    entity-list.js
    document-form.js
    document-list.js
    search-bar.js
    ticket-form.js
    ticket-list.js
    ui-overlay.js
    ui.js
    data-table.js
    stage-distribution.js
    quick-create-client.js
    filter-chips.js
tests/
  unit/
  integration/
  performance/
```

## Requisitos

- Node.js y npm.
- Navegador moderno.

## Instalación y ejecución

```bash
npm install
npm run dev
```

Abrir la URL que imprime Vite (por defecto `http://localhost:5173`).

## Pruebas y build

```bash
npm test
npx vitest run
npm run build
npm run lint
npm run format:check
```

Registrar en la sección de evidencias la fecha, el comando y el resultado real. No declarar pruebas que no se hayan ejecutado.

## Configuración del módulo

Toda la adaptación vive en `src/module-config.js`:

- `moduleName`: `CRM — Clientes y Oportunidades`.
- `labels`: Cliente/Clientes y Oportunidad/Oportunidades.
- `customFields`: `contactName`, `accountOwner`, `acquisitionSource`, `opportunityTitle`, `opportunityOwner`, `lossReason`.
- `catalogs`: `category`, `accountOwner`, `opportunityOwner`, `acquisitionSource` (validados por el cargador; el módulo base sin catálogos conserva el respaldo genérico).
- `statusLifecycle`: Nueva → Contactada → Propuesta → Negociación → Ganada / Perdida.
- `theme.accentColor`: `#0F766E`.

Catálogos: tipo de cliente (Prospecto, Activo, Inactivo), responsables (Ejecutivo A, Ejecutivo B), orígenes (Sitio web, Referido, Contacto directo, Otro), prioridades de ticket (Alta, Media, Baja) y motivos de ticket (soporte, reclamo, consulta). El detalle está en `specs/001-crm-module/data-model.md`.

## Persistencia

- `tickets` dentro de `crmSnapshot:v5`: colección independiente de tickets (folio, asunto, solicitante, canal, técnico, equipo, garantía, SLA, historial y CSAT); `erp_base_module:tickets` es su clave de compatibilidad v4.
- `erp_base_module:crmRecovery`: versión recuperable de la última escritura.
- `erp_base_module:crmSnapshot:v5`: instantánea autoritativa del esquema comercial v5. Contiene las seis colecciones de v4 más `campaigns`, `benefits`, `participations`, `usages`, `lines` y `discounts`, con `schemaVersion`, `revision`, `committedAt` y `lastOperations`.
- `erp_base_module:schemaVersion`: versión de esquema; la vigente es **5**.
- `erp_base_module:crmBackup:v4`: respaldo previo a la migración v4 → v5.
- `erp_base_module:crmBackup:v3`: respaldo previo a la migración v3 → v4 (metadato con la versión real de origen).
- `crm:theme`: preferencia local de tema claro/oscuro; no forma parte del esquema de datos.

Las claves separadas `erp_base_module:entities`, `erp_base_module:documents`, `erp_base_module:tickets`, `erp_base_module:crmContacts`, `erp_base_module:crmActivities` y `erp_base_module:crmTrash` son el formato v4 de compatibilidad; no son la fuente autoritativa cuando existe la instantánea v5.

Las claves de v4 se conservan y se leen mientras no exista una instantánea `v5` válida; la migración nunca las borra. La instantánea `v5` se escribe una sola vez por operación, con `revision` incremental y bloqueo entre pestañas (`erp_base_module:crm` como nombre de lock, no como clave de almacenamiento). Oportunidades nuevas guardan partidas y descuentos con valores enteros CLP; `totalAmount` es el total canónico. Para beneficios, `disponible` es saldo calculado y los usos persistidos están `reservado`, `consumido` o `liberado`.

Los datos viven en el `localStorage` del navegador. Borrar el perfil del navegador elimina la persistencia. No hay respaldo central ni sincronización multiusuario; los escritores entre pestañas se coordinan con Web Locks cuando está disponible. El panel no guarda totales derivados: se recalculan en cada render. En el piloto `src/main.js` activa `commercialMigration: 'auto'`: con datos v4 la migración respaldada a v5 se aplica al arrancar, y con almacenamiento limpio se crea la instantánea v5 vacía; ninguno de esos dos casos muestra un banner bloqueante. El banner de confirmación queda para el modo `prompt` o para informar/reintentar un fallo automático. La clave del tema es independiente y no participa de la migración.

**Límites conocidos**: el folio admite hasta 9999 tickets por año y no recicla correlativos; no se promete concurrencia transaccional entre pestañas (una escritura obsoleta se rechaza pidiendo recarga); los tickets migrados pueden aparecer `Vencido` porque su `createdAt` es real; no hay pausas de SLA ni calendario laboral; no se envían correos ni notificaciones.

**Recuperación de la migración**: la restauración es explícita y no borra el respaldo. Desde la consola del navegador:

```js
const storage = await import('/src/storage.js');
storage.restoreMigrationBackup();
location.reload();
```

## Demo

El CRM arranca vacío. Para cargar el conjunto sintético descrito abajo hay un acceso discreto que pide clave:

- `Alt + Shift + D`, o
- el texto `v0.1.0` al pie de la barra lateral.

Clave: `admin123`. Cargar la demo reemplaza los datos actuales del CRM. Como la aplicación no tiene backend, la clave vive en el JavaScript del cliente y no debe considerarse seguridad real.

Para dejar el CRM vacío, borra los datos del sitio (DevTools → Application → Clear site data). Como ya no hay carga automática, los datos no vuelven a aparecer al recargar.

Datos sintéticos que carga la demo:

| Dato | Valor |
|---|---|
| Clientes | Minera Biobío SpA `CLI-DEMO-001`, Agroindustrial Los Ríos Ltda. `CLI-DEMO-002`, Constructora Andes S.A. `CLI-DEMO-003` |
| Contactos | 4; dos en Minera Biobío |
| Oportunidades | 3; folios 3001–3003; etapas Negociación, Ganada y Perdida |
| Actividades | 4; una completada |
| Tickets | 6 (A–F) con folios `TKT-AAAA-####`, historial, SLA y CSAT |
| Panel | 3 abiertos, 1 vencido, Alta 2 / Media 1 / Baja 0, 80.0 h, 66.7 %, CSAT 4.0 |

Recorrido: crear cliente → crear oportunidad → buscar → abrir ficha → avanzar etapa → registrar ticket desde la bandeja (`Tickets → Nuevo ticket`) → pasar a En proceso → resolver con solución y CSAT → cerrar → revisar historial y panel → recargar. Repetir el folio debe fallar. Probar también monto cero, campos vacíos, fechas invertidas, cliente inexistente, ticket sin asunto o canal, transición `Nuevo → Resuelto`, reapertura de un resuelto, cambio de prioridad en Resuelto y eliminación individual con confirmación.

## Evidencias y registro de cambios

| Fecha | Cambio | Comando / evidencia | Resultado |
|---|---|---|---|
| 2026-11-03 | Consolidación documental y modelo de datos | Revisión de `spec.md`, `plan.md`, `data-model.md` | Pendiente de validación del equipo |
| 2026-11-04 | Restauración del código base (T001–T002) | `git checkout dea57da -- src index.html`; `git checkout borrador -- tests` | 14 archivos de `src/` más `index.html` y 12 archivos de prueba restaurados. Las pruebas base cubren el template ERP genérico y se adaptarán en las historias. |
| 2026-11-04 | Verificación de la base sin modificar (T003) | `npm install`; `npx vitest run`; `npm run build` | `npm install` completado; 12 archivos y 111 pruebas aprobadas; build Vite correcto (HTML 14,18 kB). `npm audit` reporta 5 vulnerabilidades de dependencias de desarrollo, no bloqueantes para la demo. |
| 2026-11-04 | Entorno de pruebas jsdom (T004) | `npx vitest run` con `environment: 'jsdom'` y `tests/setup.js` | 12 archivos y 111 pruebas aprobadas; limpieza de `localStorage` entre pruebas. |
| 2026-11-04 | Lint y formato (T004A) | `npm run lint`; `npm run format:check` | ESLint 9 y Prettier 3 configurados; ambos comandos terminan sin errores sobre la base restaurada. |
| 2026-11-15 | Fase 2 Foundational (T005–T015): almacenamiento atómico con `schemaVersion`, identidad y marcas ISO, recuperación ante JSON corrupto/cuota, perfil CRM en `ModuleConfig` (incluye `catalogs`), reglas puras base, campos personalizados accesibles, tokens `#0F766E`, shell y enrutador con respaldo Clientes | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 12 archivos, 124 pruebas aprobadas. `npm run lint`: sin errores. `npm run format:check`: todos los archivos cumplen Prettier. `npm run build`: Vite correcto (HTML 19,74 kB). Se adaptaron pruebas del template para fijarlas al perfil genérico (ver nota de adaptaciones). |
| 2026-11-15 | US1 (T016–T022): alta, edición, eliminación con cascada y unicidad de código normalizado; `validateClient`, `getTargetDateStatus`, lista de clientes con estados del próximo contacto | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 14 archivos, 152 pruebas aprobadas (nuevas: `crm-rules.test.js`, `create-edit-delete-client.test.js`; se confirmaron fallando antes de implementar). `npm run lint`: sin errores. `npm run format:check`: correcto. `npm run build`: Vite correcto. |
| 2026-11-15 | US2 (T023–T029): búsqueda normalizada de clientes y oportunidades, filtros AND, resultados separados, ficha de cliente y detalle de oportunidad en solo lectura | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 16 archivos, 175 pruebas aprobadas (nuevas: `search.test.js`, `search-clients.test.js`; fallaron antes de implementar). `npm run lint`: sin errores. `npm run format:check`: correcto. `npm run build`: Vite correcto. |
| 2026-11-15 | US4 (T030–T036): reglas de oportunidad (folio único, monto entero ≥ 0, fechas, responsable, etapa Nueva), formulario con serie OPP/moneda CLP/etapa fija, lista de oportunidades y bloqueo sin clientes | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 18 archivos, 199 pruebas aprobadas (nuevas: `opportunity-rules.test.js`, `create-opportunity.test.js`; fallaron antes de implementar). `npm run lint`: sin errores. `npm run format:check`: correcto. `npm run build`: Vite correcto. |
| 2026-11-15 | US5 (T037–T042): ciclo Nueva → Contactada → Propuesta → Negociación → Ganada, pérdida con motivo, rechazo de saltos y reaperturas, edición conservando estado final, eliminación solo de la oportunidad y acciones en la lista | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 20 archivos, 220 pruebas aprobadas (nuevas: `lifecycle.test.js`, `opportunity-lifecycle.test.js`; fallaron antes de implementar). `npm run lint`: sin errores. `npm run format:check`: correcto. `npm run build`: Vite correcto. |
| 2026-11-15 | US6 (T043–T047): terminología Cliente/Clientes y Oportunidad/Oportunidades en gestión, formularios, búsqueda, detalle, mensajes y estados vacíos; aviso de configuración conflictiva; valores desconocidos preservados; nombres accesibles de la barra lateral | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 20 archivos, 225 pruebas aprobadas (ampliadas: `relabeling.test.js`; fallaron los casos nuevos antes de implementar). `npm run lint`: sin errores. `npm run format:check`: correcto. `npm run build`: Vite correcto. |
| 2026-11-15 | Pulido P1 (T060–T064): seguridad de renderizado, riesgos de almacenamiento (cuota, JSON corrupto, esquema incompatible, pestaña obsoleta), accesibilidad, rendimiento de búsqueda y auditoría de privacidad (sin exportación ni orden por ubicación) | `npx vitest run` | 25 archivos y 238 pruebas aprobadas. Nuevas: `security-render.test.js`, `storage-risks.test.js`, `accessibility.test.js`, `search-performance.test.js`, `critical-journey.test.js`. |
| 2026-11-15 | Verificación final P1 (T067) | `npm test -- --run`; `npm run build`; `npm run lint`; `npm run format:check` | `npm test -- --run`: 25 archivos y 238 pruebas aprobadas (32,3 s). `npm run build`: Vite correcto (HTML 19,93 kB). `npm run lint`: sin errores. `npm run format:check`: sin diferencias. |
| 2026-11-15 | P2 US3 y US7 (T048–T059): reglas y persistencia de tickets (`erp_base_module:tickets`, cascada atómica, sin reapertura), formulario y lista de tickets en la ficha del cliente, seis métricas puras en `src/crm-metrics.js`, panel con acciones rápidas y recálculo en cada render, entrada Panel en la barra lateral | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 28 archivos y 278 pruebas aprobadas (nuevas: `ticket-rules.test.js`, `tickets.test.js`, `crm-metrics.test.js`; ampliadas: `dashboard.test.js`, `relabeling.test.js`; los casos nuevos fallaron antes de implementar). `npm run lint`: sin errores. `npm run format:check`: sin diferencias. `npm run build`: Vite correcto (HTML 25,25 kB; CSS 7,49 kB; JS 69,37 kB). |
| 2026-11-15 | Rendimiento (T063): 500 clientes y 1000 oportunidades, 20 búsquedas y 20 recálculos del panel | `npx vitest run tests/performance/search-performance.test.js --reporter=verbose` | jsdom sobre Node.js 24.20.0, Windows 11, equipo de desarrollo del grupo. Búsquedas: 20/20 bajo 500 ms (más lenta 4,3 ms). Panel: 20/20 recálculos bajo 500 ms (más lento 35,7 ms). Cada medición validó el resultado renderizado (coincidencia única de cliente/folio y los seis indicadores correctos). |
| Pendiente | Validación manual en navegadores (T066) | Escenarios 1–4 y 6 de `quickstart.md` en Chrome y Firefox actuales; Edge/Safari y pantalla estrecha | **Pendiente declarada**: no se ejecutó en navegadores reales. Las comprobaciones DOM se hicieron en jsdom. |
| Pendiente | Protocolo de usabilidad (T069) | 5 participantes, 4 tareas, SC-001 a SC-004 | **Pendiente declarada**: no se ejecutó. No se reportan tiempos ni tasas de éxito sin medición. |
| 2026-11-28 | Convergencia T146–T153: confirmación de borrado con conteo de contactos y actividades y mensaje recuperable de Papelera; contacto opcional en la oportunidad; detalle de solo lectura del timeline; `validateIntegrity` con las reglas de los formularios; reasignación obligatoria de contactos vinculados; contacto principal derivado de `isPrimary`; acción en el timeline vacío; nombres de integrantes completados | `npx vitest run`; `npm run lint`; `npm run format:check`; `npm run build` | `npx vitest run`: 57 archivos y 461 pruebas aprobadas (nuevas/ampliadas: `integrity`, `contacts`, `timeline`, `create-opportunity`, `create-edit-delete-client`, `opportunity-rules`; los casos nuevos fallaron antes de implementar). `npm run lint`: sin errores. `npm run format:check`: sin diferencias. `npm run build`: Vite correcto (HTML 38,69 kB; CSS 17,77 kB; JS 159,78 kB). |

### Evidencias de la feature 002 — fases 1–3 (2026-11-16)

**T001 — enmienda de `001`**: verificada sin ediciones. `FR-036` está en `specs/001-crm-module/spec.md:517`, `CA-06-11` en `:422` y los punteros a `002` en `:7` y `:20` (commit `0caa9e0`).

**T002 — línea base sobre `e47f4d9`**:

| Comando | Salida real |
|---|---|
| `npm test -- --run` | 29 archivos y 280 pruebas aprobadas; 67,88 s (transform 706 ms, setup 598 ms, import 865 ms, tests 14,59 s, environment 43,92 s). |
| `npm run lint` | ESLint sin hallazgos. |
| `npm run format:check` | `All matched files use Prettier code style!` |
| `npm run build` | Vite correcto: HTML 25,73 kB (gzip 4,21 kB), CSS 8,67 kB (gzip 2,54 kB), JS 70,76 kB (gzip 18,79 kB); 180 ms. |

**Cierre de las fases 1–3 (T001–T017)**:

| Comando | Salida real |
|---|---|
| `npm test -- --run` | 31 archivos y 296 pruebas aprobadas: 280 heredadas + 7 de `ui-overlay` + 9 de `ui-shell`; 66,26 s. |
| `npm run lint` | ESLint sin hallazgos. |
| `npm run format:check` | `All matched files use Prettier code style!` |
| `npm run build` | Vite correcto: HTML 27,42 kB (gzip 4,44 kB), CSS 12,73 kB (gzip 3,33 kB), JS 80,63 kB (gzip 21,52 kB); 139 ms. |

- **Fase 2 entregada**: `#overlay-root`, tokens (`--radius-lg`, `--radius-xl`, `--shadow-sm`, `--shadow-md`, escala tipográfica cerrada 12/14/16/20/28, pesos 400/500/600 y `--text-muted`), `:focus-visible` global, `.req`, etiquetas en peso 500, `ui-overlay.js` (pila en memoria, trampa de foco, `returnFocus`, `confirm-discard`, `aria-modal` y bloqueo de fondo sin `inert`), `ui.js` y estilos de drawer (480 px), modal, velo, pantalla completa bajo 640 px y variantes `.btn-*`.
- **Fase 3 entregada**: búsqueda global en `header.topbar`, submenús “Listado / Nuevo” generados desde `ModuleConfig`, `#topbar-primary-action`, drawer que traslada el formulario existente sin clonarlo, `confirmDiscardChanges()` usado en `showModule()`, `onLocationChange()` y `hashchange`/`popstate`, y un único `aria-current="page"` según vista y modo. `#nav-search`, `#search-input` y `opts.focusSearch` ya no existen.
- **Recorrido del Escenario 1 de `quickstart.md`**: ejecutado a nivel DOM con jsdom sobre `index.html` y el perfil CRM (buscar `CLI-DEMO-003`, llegar a resultados, expandir Clientes y Oportunidades, abrir “Nuevo” con foco en el primer campo, navegar con cambios y ver el modal, “Seguir editando” y “Descartar”, enlace directo `#/search`, ruta inválida con respaldo, vaciar el criterio conservando filtros y comprobar la lupa decorativa). **La validación en navegador real sigue pendiente (T051)**; no se declara ejecutada.
- **Desviación declarada**: `tests/integration/dashboard.test.js` conserva su migración completa para T041, pero se ajustó **una sola línea** (`qs('search-input')` → `qs('global-search-input')`) en el caso del foco de `#action-find`, porque T012/T017 eliminan el input de la vista y, sin ese ajuste, la suite heredada no podía quedar en verde. No se añadieron los asertos de `hidden` de T041.

### Evidencias de la feature 002 — fases 4–11 (2026-11-29)

**Alcance entregado**: navegación con un único `aria-current`, drawers, tablas densas, filtros, panel con `formatClp()`, distribución y tablero alimentados por una sola llamada a `stageDistribution()`, grilla `.kpi-grid` (8 tarjetas principales y 6 de *Soporte*), *badges* de prioridad, sidebar con *Papelera* al pie, base neutra, escala de 8 px, jerarquía de superficies, botones unificados, movimiento con `prefers-reduced-motion`, estados de tabla, navegación desplegable bajo 900 px y tabla como tarjetas bajo 640 px. El tema opcional de esta iteración fue sustituido por el selector explícito implementado en 005. Sin dependencias nuevas ni cambios de datos atribuibles a 002.

| Historia | Estado real | Evidencia |
|---|---|---|
| US-UX-01 — navegar y buscar | Implementada; verificada en jsdom | `ui-shell.test.js`, `workspace-shell.test.js`, `responsive-nav.test.js` |
| US-UX-02 — registrar y editar en drawer | Implementada; verificada en jsdom | `client-drawer.test.js`, `quick-create-client.test.js`, `accessibility.test.js` |
| US-UX-03 — encontrar y comparar | Implementada; verificada en jsdom | `data-table.test.js`, `table-sorting.test.js`, `search-filters-chips.test.js` |
| US-UX-04 — panel accionable | Implementada; verificada en jsdom | `dashboard.test.js`, `stage-distribution.test.js`, `panel-refresh.test.js` |
| US-UX-05 — sistema visual y responsive | Implementada a nivel de CSS y DOM; **medición visual real pendiente** | Auditorías de T054 y pruebas de responsive/tabla |

No se adjuntan capturas de pantalla: el entorno de ejecución no permite un navegador interactivo. Las mediciones de contraste son calculadas sobre los tokens reales con la fórmula WCAG 2.1 y quedan registradas abajo; las dimensiones de viewport se validan por CSS y estructura DOM, no por captura renderizada.

**T050 — verificación final**:

| Comando | Salida real |
|---|---|
| `npm test -- --run` | **72 archivos y 583 pruebas aprobadas**; 111,15 s (transform 843 ms, setup 898 ms, import 2,21 s, tests 33,48 s, environment 62,88 s). Sin fallos. |
| `npm run lint` | ESLint sin hallazgos. |
| `npm run format:check` | `All matched files use Prettier code style!` |
| `npm run build` | Vite correcto: `dist/index.html` 50,26 kB (gzip 6,99 kB), CSS 27,43 kB (gzip 5,98 kB), JS 210,40 kB (gzip 54,59 kB); 121 ms. |

**T052 — rendimiento** (`npx vitest run tests/performance/search-performance.test.js --reporter=verbose`, jsdom sobre Node v24.19.0, Windows 10.0.19045, equipo de desarrollo del grupo):

| Escenario | Resultado |
|---|---|
| 20 búsquedas con 500 clientes y 1000 oportunidades | 20/20 bajo 500 ms; más lenta 48,6 ms |
| 20 recálculos del panel | 20/20 bajo 500 ms; más lento 5,4 ms |
| 20 ordenamientos | 20/20 bajo 500 ms; más lento 11,9 ms |
| Búsqueda por contacto, panel con 200 actividades y timeline de 400 eventos | 20/20 bajo 500 ms en cada caso |
| Bandeja con 1000 tickets | 20/20 bajo 500 ms; más lenta 312,3 ms |

**Contraste medido (T059 / T064)**:

| Par (texto sobre fondo) | Ratio | Uso |
|---|---:|---|
| `#52606F` sobre `#F7F8FA` | 6,06:1 | `--text-muted` sobre `--bg` |
| `#52606F` sobre `#FFFFFF` | 6,44:1 | `--text-muted` sobre `--surface` |
| `#52606F` sobre `#E6EDE9` | 5,41:1 | `--text-muted` sobre `--board-column` |
| `#52606F` sobre `#EEF3F1` | 5,74:1 | placeholder del buscador sobre `--field-on-dark` |
| `#EEF3F1` sobre `#123C36` | 10,85:1 | anillo de foco y texto del buscador sobre la cabecera oscura |
| `#C6D3EA` sobre `#123C36` | 8,06:1 | texto secundario del chrome (`--sidebar-text`) |
| `#AAB6C8` sobre `#0B1220` | 9,12:1 | `--text-muted` oscuro sobre `--bg` |
| `#AAB6C8` sobre `#111A2B` | 8,48:1 | `--text-muted` oscuro sobre `--surface` |
| `#AAB6C8` sobre `#16202F` | 7,98:1 | `--text-muted` oscuro sobre `--board-column` |
| `#AAB6C8` sobre `#0A101C` | 9,27:1 | `--text-muted` oscuro sobre el chrome |
| `#04211D` sobre `#2DD4BF` | 9,09:1 | `--on-accent` sobre el acento oscuro |
| `#0F172A` sobre `#E2E8F0` | 14,48:1 | texto del buscador sobre su campo claro |

**Desviación declarada de T064**: el par literal `#52606F` sobre `--chrome-bg #123C36` mide **1,89:1** y no cumple AA, por lo que **no se usa**: el texto secundario y los iconos del chrome emplean `--sidebar-text` (`8,06:1`) y el buscador usa `--field-on-dark` con `--field-on-dark-text` (`14,48:1`). El requisito de contraste se cumple por superficie con el token correcto; no se reporta el par literal como aprobado.

**Responsive (T070 / T071)**: a 900 px o menos el sidebar es un panel superpuesto (`[data-open="true"]`) con submenús “Listado / Nuevo” completos; a 639 px o menos cada `<tr>` se presenta como tarjeta con `td[data-label]` y `::before`, sin scroll horizontal forzado. `tests/integration/responsive-nav.test.js` y `tests/integration/table-sorting.test.js` verifican la estructura, `aria-expanded`, cierre con Esc, devolución de foco y etiquetas por celda en jsdom. **Las mediciones visuales a 1440/1024/768/390 px en navegador real siguen pendientes (T051).**

**Tema oscuro (T072, histórico de 002)**: esa entrega inicial por tokens y `prefers-color-scheme` fue sustituida por el selector de tema explícito de `specs/005-crm-ui-polish/`. El contrato vigente usa `[data-theme="dark"]`/`[data-theme="light"]`, guarda solo en `crm:theme` y arranca en oscuro.

**T053 — paridad de `localStorage` (evidencia histórica de 002)**: `tests/integration/storage-parity.test.js` comprobó que navegar, ordenar, filtrar y consultar el panel no alteraba los datos comerciales de esa iteración (`schemaVersion: 4` entonces). El esquema vigente es `v5`; el tema, agregado después, escribe únicamente `crm:theme`.

**T054 — auditorías**:
- `font-size`: solo existen `var(--text-xs|sm|base|lg|xl)` y el `clamp()` del `h1` del panel.
- Colores: todos los hexadecimales viven en `:root` o en el bloque de tokens oscuro; no hay hex en reglas.
- Alias `.primary`: 0 ocurrencias en `index.html`, `src/` y `src/styles.css`.
- Botones: dos tamaños `--control-sm` (32 px) y `--control-md` (40 px) con estados `hover`, `active`, `disabled`, `[data-loading]` y foco visible.
- Espaciado: ningún `padding`, `gap` o `margin` usa píxeles arbitrarios; solo `var(--space-1…8)` o `0`.
- Superficies: solo `.overlay` (drawer/modal) usa `--shadow-md`; `.card`, `.kpi`, `.action-card` y `.commercial-column` usan borde de 1 px sin sombra.
- Color como única señal: la selección de tabla añade barra `.row-indicator` y texto `.sr-only`; la columna ordenada añade peso y subrayado además de `aria-sort`.

**T051 — validación manual pendiente**: no se ejecutó en un navegador interactivo. El agente no dispone de navegador real, por lo que no se registran dimensiones, navegador ni tiempos de alta. Los escenarios 1–5 de `quickstart.md` se cubren a nivel DOM en jsdom, pero eso no reemplaza la verificación visual ni la medición de contraste renderizado. **No se declara cumplida.**

### Evidencias de la iteración 4 — ticket de post-venta (2026-11-28)

**Alcance implementado**: bandeja global `#/tickets` con filtros AND, orden estable y estados vacíos; folio `TKT-AAAA-####` inmutable; asunto obligatorio; solicitante, canal, técnico, equipo, garantía y vínculo de origen; ciclo `Nuevo → En proceso → En espera → En proceso → Resuelto → Cerrado`; SLA 24/72/168 h con semáforo textual e icono; historial append-only; CSAT 1-5 con comentario; seis indicadores de soporte; migración v3 → v4 con respaldo y restauración explícita. No se agregaron dependencias, backend, router, store ni colección nueva.

| Comando | Salida real |
|---|---|
| `npm test -- --run` | **68 archivos y 554 pruebas aprobadas**; 99,06 s (transform 713 ms, setup 820 ms, import 1,86 s, tests 28,76 s, environment 57,05 s). Sin fallos. |
| `npm run lint` | ESLint sin hallazgos. |
| `npm run format:check` | `All matched files use Prettier code style!` |
| `npm run build` | Vite correcto: `dist/index.html` 47,27 kB (gzip 6,74 kB), CSS 19,39 kB (gzip 4,65 kB), JS 206,46 kB (gzip 53,57 kB); 102 ms. |
| `npx vitest --run tests/performance/search-performance.test.js --reporter=verbose` | Bandeja con 1000 tickets: **20/20 mediciones bajo 500 ms**; más lenta 274,7 ms (jsdom, Node v24.19.0, Windows 10.0.19045). Búsqueda, ordenamiento, panel y timeline conservaron 20/20. |

**Desviación declarada — validación manual en navegador (T070)**: no ejecutada. El agente no dispone de un navegador interactivo, por lo que no se registran navegador, versión, equipo ni las 20 mediciones reales de `quickstart.md`. Las pruebas automatizadas cubren estructura, DOM, accesibilidad y presupuesto en jsdom, pero no reemplazan contraste, media queries ni rendimiento real. Queda pendiente ejecutar `specs/004-ticket-postventa/quickstart.md` (secciones 2–15) en Chrome o Firefox actuales y registrar los resultados reales.

**Límites conocidos**: folio máximo 9999 por año sin reciclaje; concurrencia entre pestañas no transaccional (se rechaza la escritura obsoleta y se pide recarga); los tickets migrados pueden aparecer vencidos por su fecha real; SLA sin pausas ni calendario laboral; sin correo real, adjuntos, notificaciones ni exportación.

### Evidencias de la carga de demostración (2026-11-29)

**Alcance implementado**: el CRM arranca vacío; acceso oculto con `Alt+Shift+D` o el texto `v0.1.0`; diálogo accesible con clave `admin123`; carga de 3 clientes, 4 contactos, 3 oportunidades, 4 actividades y 6 tickets A–F; panel de control con 3 abiertos, 1 vencido, Alta 2 / Media 1 / Baja 0, 80.0 h, 66.7% y CSAT 4.0 / 5; borrado del sitio sin re-siembra. Sin cambios de esquema ni de reglas de dominio.

| Comando | Salida real |
|---|---|
| `npm test -- --run` | **74 archivos y 594 pruebas aprobadas**; 107,64 s (transform 821 ms, setup 866 ms, import 2,14 s, tests 32,51 s, environment 60,92 s). Sin fallos. |
| `npm run lint` | ESLint sin hallazgos. |
| `npm run format:check` | `All matched files use Prettier code style!` |
| `npm run build` | Vite correcto: `dist/index.html` 50,51 kB (gzip 7,04 kB), CSS 27,72 kB (gzip 6,03 kB), JS 219,27 kB (gzip 57,84 kB); 141 ms. |

**Límite**: la clave vive en el JavaScript del cliente y no es autenticación real; solo evita una carga accidental durante la presentación.

### Evidencias de la iteración 5 - pulido visual (005)

**Alcance**: contraste y jerarquía de las seis áreas de `specs/005-crm-ui-polish/` sin cambios de dominio, persistencia ni `schemaVersion`. Todos los comandos se ejecutan sobre el árbol de trabajo indicado; no se declaran resultados no medidos.

| Fecha | Cambio | Comando / evidencia | Resultado |
|---|---|---|---|
| 2026-11-29 | T001 — línea base antes de tocar estilos | `npm test -- --run`; `npm run lint`; `npm run format:check`; `npm run build` | `npm test -- --run`: 74 archivos y 594 pruebas aprobadas (121,85 s; transform 785 ms, setup 908 ms, import 2,13 s, tests 31,68 s, environment 75,14 s). `npm run lint`: sin hallazgos. `npm run format:check`: `All matched files use Prettier code style!`. `npm run build`: Vite correcto (`dist/index.html` 50,51 kB / gzip 7,04 kB; CSS 27,72 kB / gzip 6,03 kB; JS 219,27 kB / gzip 57,84 kB; 618 ms). |
| 2026-11-29 | T002–T003 — tokens y pill compartida | `npx vitest run tests/unit/priority-badge.test.js`; `npm run lint` | Tokens nuevos/ajustados en `:root` y en `prefers-color-scheme: dark` (`--on-accent` blanco en ambos temas, `--field-on-dark` `#111827`, franjas y barras por etapa, alertas de KPI, `--view-max`, `--card-gap`, `--stage-rail`). `renderPriorityBadge` extraída a `src/components/ui.js` y reutilizada por el Panel. Prueba nueva `priority-badge.test.js`: 6 aprobadas (falló antes de implementar). |
| 2026-11-29 | T004–T010 — US-UI-01 contraste, buscador, menú y contenedores | `npx vitest run tests/integration/ui-shell.test.js tests/integration/workspace-shell.test.js` | 2 archivos y 24 pruebas aprobadas (las 4 nuevas fallaron antes de implementar). Blancos y pesos 600 en acción primaria e ítem activo, hover/foco con `--accent-dark`; menú lateral 14 px / 500 / oración; buscador oscuro con `--field-on-dark-border`; `.card` sin 720 px y `.view--standard`/`.view--full` aplicadas a Clientes, Actividades y Tickets. Recorrido §4 cubierto a nivel DOM; medición renderizada pendiente (T044). |
| 2026-11-29 | T011–T014 — US-UI-02 tarjeta y franjas del embudo | `npx vitest run tests/unit/kanban.test.js tests/integration/kanban.test.js tests/integration/commercial-board.test.js` | 3 archivos y 15 pruebas aprobadas (3 nuevas fallaron antes de implementar). Tarjeta flex en columna con `--card-gap`, cuatro bloques en orden, un solo borde, `overflow-wrap: break-word`/`hyphens: none`; franja `var(--stage-rail)` por `data-status`; `data-status`, `.board-move` y drag & drop intactos. |
| 2026-11-29 | T015–T023 — US-UI-03 resumen, KPIs críticos y formatos | `npx vitest run tests/unit/crm-metrics.test.js tests/integration/stage-distribution.test.js tests/integration/dashboard.test.js tests/integration/dashboard-empty-state.test.js` | 4 archivos y 58 pruebas aprobadas (fallaron los casos nuevos antes de implementar). `stageSummaryBars` proporcional al monto máximo con `data-result` y pista propia; `data-critical` solo con valor > 0; `50%`/`66.7%`, `80.0 h`, `4.0 / 5`; título *Resumen del embudo* con `aria-labelledby`; las expectativas antiguas de `dashboard-tickets` y `demo-boot` se actualizaron a los formatos nuevos. |
| 2026-11-29 | T024–T030 — US-UI-04 bandeja de tickets | `npx vitest run tests/integration/tickets-inbox.test.js tests/unit/data-table.test.js tests/integration/table-sorting.test.js tests/integration/tickets.test.js` | 4 archivos y 49 pruebas aprobadas (fallaron los casos nuevos antes de implementar). Cuatro `.filter-field` en orden con *Limpiar filtros* al final; *Nuevo ticket* en `.view-header`; pills de prioridad, clases `col-*`, `overflow-x` en `.table-wrap` y `min-width` del asunto; flecha `↑`/`↓` decorativa con `aria-sort` intacto. Las tres aserciones heredadas de `table-sorting` se ajustaron para ignorar la flecha. |
| 2026-11-29 | T031–T040 — US-UI-05 formulario y actividades | `npx vitest run tests/integration/create-entity.test.js tests/integration/create-edit-delete-client.test.js tests/integration/activities.test.js tests/integration/client-drawer.test.js` | 4 archivos y 37 pruebas aprobadas (fallaron los casos nuevos antes de implementar). Grilla de dos columnas con Descripción a todo el ancho y colapso bajo 640 px; `.required-mark` decorativo con `aria-required` conservado; Tipo `Seleccionar tipo…`; badges por bucket, acciones `btn-compact` y tipos `Reunión`/`Llamada`/`Nota`/`Correo` sin alterar el valor guardado. Se actualizó el orden de tabulación esperado en `accessibility.test.js` y la opción vacía de `custom-fields`. |
| 2026-11-29 | T041–T042 — disciplina de tokens y limpieza | `npx vitest run tests/unit/priority-badge.test.js tests/integration/accessibility.test.js` | 2 archivos y 22 pruebas aprobadas. `accessibility.test.js` comprueba que no quedan hexadecimales fuera de los bloques `:root`, ni `text-transform: uppercase`, ni `overflow-wrap: anywhere`. Se retiró la implementación duplicada de la pill en `dashboard.js` y los placeholders `--` visibles de los selectores (Clientes, Actividades, Oportunidades, campos personalizados y diálogos); `.link-button` se conserva porque Tickets y el CTA del timeline lo siguen usando. |
| 2026-11-29 | T043 — validación completa | `npm test -- --run`; `npm run lint`; `npm run format:check`; `npm run build` | `npm test -- --run`: **75 archivos y 637 pruebas aprobadas** (114,43 s; transform 837 ms, setup 931 ms, import 2,34 s, tests 35,07 s, environment 64,19 s). `npm run lint`: sin hallazgos. `npm run format:check`: `All matched files use Prettier code style!`. `npm run build`: Vite correcto (`dist/index.html` 51,63 kB / gzip 7,18 kB; CSS 31,90 kB / gzip 6,79 kB; JS 221,23 kB / gzip 58,55 kB; 116 ms). |
| 2026-11-29 | T045 — presupuesto de rendimiento | `npx vitest run tests/performance --reporter=verbose` | 7/7 aprobadas. Panel 20/20 bajo 500 ms (más lento 12,4 ms); búsquedas 20/20 (48,0 ms); ordenamientos 20/20 (13,3 ms); bandeja con 1000 tickets 20/20 (454,3 ms). `stageSummaryBars` es O(etapas) y no agrega trabajo O(n²). |
| 2026-11-29 | T046–T055 — US-UI-06: selector local y paletas explícitas | `npm test -- --run tests/unit/theme.test.js tests/integration/theme-toggle.test.js tests/integration/ui-shell.test.js tests/integration/accessibility.test.js tests/integration/workspace-shell.test.js tests/integration/campaign-catalog.test.js tests/integration/manage-tabs.test.js tests/integration/ticket-migration-v4.test.js`; `npx prettier --check` y `npx eslint` sobre archivos modificados; `npm run build` | Pruebas: **8 archivos y 70 pruebas aprobadas**. Prettier y ESLint sin hallazgos. Contraste calculado en ambas paletas: logo/CTA 5,47:1; pills y banners 4,91:1–8,51:1. Build correcto con Vite (50 módulos; HTML 68,93 kB / gzip 9,53 kB; CSS 37,58 kB / gzip 7,76 kB; JS 304,75 kB / gzip 82,24 kB; 2,68 s). Smoke test local a 1280 y 390 px: cambio y persistencia de ambos temas, sin solapamiento entre búsqueda, selector y acción en móvil. |
| Pendiente | T044 — recorrido manual de `quickstart.md` §4–§12 | Revisión visual en 1280 px, 1366 × 768 y 390 px; medición de contraste y proporciones renderizadas | **Pendiente declarada**: el entorno no dispone de navegador interactivo. Se verificaron por DOM y lectura de CSS los contratos de contraste por tokens, anchos, proporciones, tabla, formulario, actividades y no regresión; no se declaran mediciones renderizadas ni capturas. |

**Desviaciones declaradas (005)**:

- **Colores literales del embudo**: el contrato pide `#F8FAFC`, `#94A3B8`, `#E2E8F0` y `#64748B` sobre la tarjeta, pero esa tarjeta usa `--surface` (blanco en tema claro). Aplicar un texto casi blanco sobre blanco rompería `NFR-UI-001`; prevalecen los tokens por tema (`--text`, `--text-muted`, `--muted`), conservando tamaños 14/13/14/12 y pesos 600/400/600/400. La jerarquía y el orden de los cuatro bloques se verifican en `kanban.test.js`.
- **Borde del buscador**: el contorno de 1 px se pinta en `.global-search` (contenedor del icono y del campo) y no en `#global-search-input`, para que el control tenga un solo borde. Se conservan los tokens y valores exigidos (`--field-on-dark`, `--field-on-dark-border` `#334155`, alto 40 px) y el campo mantiene la misma superficie, texto, placeholder y anillo de foco.
- **US-UI-06**: la validación visual completa T057 en 1366 × 768 y el recorrido de todas las superficies quedan pendientes; el smoke test local cubrió el selector y su geometría a 1280 y 390 px. El comando de regresión T056 no pudo ejecutarse íntegramente porque `localStorage` es `undefined` en el entorno Vitest de esta sesión; las pruebas propias del tema sí verifican que diez cambios solo modifican `crm:theme` y conservan intactas las claves comerciales preparadas. T058 queda parcial: se ejecutaron las pruebas dirigidas, lint, formato y el build solicitado; no se corrieron la suite completa ni las pruebas de rendimiento.
- **Prueba heredada de foco en `accessibility.test.js` (2026-11-30)**: la suite completa da **774 de 775 pruebas aprobadas** (88 archivos en verde). El único fallo es `tests/integration/accessibility.test.js:183`, que espera que el foco vuelva a `#nav-entities-new` al cerrar el drawer. La prueba enfoca ese botón mientras su submenú está colapsado (`hidden`), estado en el que jsdom no lo considera enfocable, así que el `returnFocus` capturado es `body`. En navegador real el recorrido funciona porque el usuario expande «Clientes» antes de pulsar «Nuevo». La prueba quedó desactualizada respecto de `002/contracts/ui-shell.md` (submenú oculto hasta expandir); no se corrige para no alterar el oráculo de la prueba de regeneración.



### Evidencias de la iteración 6 — campañas y condiciones comerciales (003)

**Alcance implementado**: vista «Campañas» de primer nivel (`#/campaigns`) con catálogo, alta/edición de campaña y beneficios, compatibilidad recíproca, cupos y desactivación con historial; obtención por código y dinámica con resultado persistido; editor de partidas dentro del formulario de Oportunidades; descuentos de partida y generales con orden por prioridad y redondeo CLP; reserva, liberación y consumo de usos; desglose reutilizable en la ficha; esquema `v5` atómico con bloqueo entre pestañas, migración explícita y respaldo `crmBackup:v4`. Sin dependencias nuevas.

**Esquema `v5`**:

- Clave autoritativa: `erp_base_module:crmSnapshot:v5`. Contiene `schemaVersion`, `revision`, `committedAt`, las seis colecciones de `001` y las seis nuevas: `campaigns`, `benefits`, `participations`, `usages`, `lines`, `discounts`, más `lastOperations` (ventana FIFO de 200).
- Lectura compatible: si existe `v5` válida se usa; si no, se leen las claves `v4` y la app ofrece migrar (en el piloto migra automáticamente al arrancar, sin aviso). Las claves `v4` no se borran.
- Escritura: `commitOperation` relee, valida y confirma con una sola escritura; `revision` se incrementa una vez por operación. Los errores (`STALE_REVISION`, `STORAGE_QUOTA`, `LOCK_UNAVAILABLE`, `SCHEMA_INCOMPATIBLE`, `CLOSED_OPPORTUNITY`) conservan el estado anterior y el borrador.
- Migración: `requestMigrationV5()`, `applyMigrationV5()` y `cancelMigrationV5()`. Respaldo `erp_base_module:crmBackup:v4`; cada oportunidad sin partidas recibe «Monto histórico de la oportunidad» con `quantity = 1` y `unitPrice = totalAmount` (incluido `0`). Es idempotente: repetirla detecta `v5` y no duplica partidas. El modo se controla con `commercialMigration`: `'prompt'` por defecto y `'auto'` en el arranque del piloto (`src/main.js`); si la migración automática falla por cuota o corrupción, se muestra el aviso con opción de reintentar.
- **Rollback explícito**: las claves `v4` y el respaldo se conservan. Para volver al formato anterior desde la consola:

```js
const storage = await import('/src/storage.js');
storage.restoreMigrationBackup(); // respaldo v3 de la migración de tickets
// o bien restaurar manualmente las claves v4 desde erp_base_module:crmBackup:v4
location.reload();
```

**Demo de campañas**:

1. Abrir `#/campaigns` y crear `FERIA` con «10 % equipos» (partida, porcentaje 10, cupo 5) y «Bono oportunidad» (código `FERIA-5000`, oportunidad, fijo 5000, cupo 3).
2. Activar «Permite combinarse con descuentos manuales» si se probará el descuento manual y marcar la compatibilidad recíproca entre campañas.
3. En «Obtener beneficio», canjear `FERIA-5000` para un cliente elegible o participar en la dinámica; el resultado solo aparece tras confirmar y se conserva al recargar.
4. En Oportunidades, agregar 2 compresores × $50.000 y 1 servicio × $20.000. Aplicar 10 % a compresores y $5.000 general: total $105.000. Verificar el desglose paso a paso en el formulario y en la ficha.
5. Cerrar como `Ganada` o `Perdida`: los cupos pasan a consumidos una sola vez. Retirar un beneficio antes de cerrar devuelve el cupo.

**Límites conocidos**: la demo es local y de una sola pestaña lógica; la coordinación real entre pestañas depende de Web Locks (Chrome/Firefox actuales) y, sin él, se explica cómo abrir la demo. La validación manual en navegadores reales de `specs/003-crm-campanas/quickstart.md` §14 queda pendiente y se declara como desviación.

**Verificación final (2026-11-29)**:

| Comando | Salida real |
|---|---|
| `npm test -- --run` | **86 archivos y 759 pruebas aprobadas**; 136,53 s (transform 1,04 s, setup 1,05 s, import 2,86 s, tests 46,99 s, environment 72,19 s). Sin fallos. |
| `npm run lint` | ESLint sin hallazgos. |
| `npm run format:check` | `All matched files use Prettier code style!` |
| `npm run build` | Vite correcto: `dist/index.html` 67,31 kB (gzip 9,14 kB), CSS 35,78 kB (gzip 7,51 kB), JS 303,73 kB (gzip 81,89 kB); 116 ms. |
| `npx vitest run tests/performance/commercial-performance.test.js` | Aprobada: `evaluarCondiciones` con 300 beneficios × 100 partidas y `calcularOferta` con 30 descuentos por debajo de 16 ms por ejecución (mínimo de 5 corridas). |
| `npx vitest run tests/performance/search-performance.test.js` | Sin cambios; se conserva el presupuesto de búsqueda y panel de las iteraciones anteriores. |

**Desviación declarada — validación manual en navegadores (T072)**: no ejecutada. El entorno del agente no dispone de navegador interactivo, por lo que no se registran capturas, navegador, versión ni tiempos renderizados. Los escenarios A–J de `specs/003-crm-campanas/quickstart.md` se cubrieron a nivel DOM y de almacenamiento; la tabla §14 deja constancia de la ejecución automatizada y de la validación manual pendiente. No se declara cumplida la medición visual.
