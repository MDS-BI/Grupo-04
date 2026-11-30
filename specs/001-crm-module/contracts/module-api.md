# Contrato de módulos, API y almacenamiento

**Feature**: `001-crm-module` (capa base del CRM) · **Fecha**: 2026-11-30 · **Ámbito**: rutas de módulos, exportaciones públicas que consumen `app.js` y las pruebas, y claves de `localStorage`.

## Objetivo

Fijar la forma que `src/` expone al resto de la aplicación y a las pruebas. Un agente que regenere el MVP puede cambiar los detalles internos, pero no estas rutas, exportaciones ni claves sin romper el contrato. Si un símbolo de este documento desaparece, la prueba indicada falla.

## 1. Estructura

| Ubicación | Contenido | Responsabilidad |
|---|---|---|
| `index.html` | documento único | shell, vistas y formularios estáticos; `#overlay-root` recibe los drawers |
| `src/app.js` | orquestación | router por hash, handlers, render por vista, estado de sesión en memoria |
| `src/main.js` | arranque | `boot({ ...userConfig, commercialMigration: 'auto' })`; no siembra datos de demostración |
| `src/storage.js` | persistencia | lectura/escritura atómica, migraciones, instantánea comercial v5 |
| `src/storage-recovery.js` | protocolo recuperable | claves, instantánea previa a la escritura, lock entre pestañas |
| `src/module-config.js` | configuración | perfil CRM, etiquetas, campos, catálogos y ciclo de vida |
| `src/crm-rules.js` | reglas de dominio | clientes, oportunidades, contactos, actividades, tickets, SLA |
| `src/crm-metrics.js` | indicadores | cálculo puro y formato CLP/fechas |
| `src/campaign-rules.js` | reglas comerciales | campañas, beneficios, elegibilidad y descuentos |
| `src/opportunity-pricing.js` | cálculo de oferta | partidas, redondeo CLP y totales |
| `src/crm-timeline.js` | historial | eventos combinados por cliente |
| `src/crm-trash.js` | papelera | alta, conflicto de restauración, purga y límite de 50 |
| `src/demo-seed.js` | datos sintéticos | carga con `admin123`, idempotente |
| `src/theme.js` | tema | `crm:theme`, `dark`/`light` |
| `src/components/` | 33 componentes | render sobre DOM existente; no persisten |
| `tests/` | 89 archivos | oráculo de contrato (34 unit, 53 integration, 2 performance) |

## 2. API pública consumida por las pruebas

Solo se listan los símbolos que alguna prueba importa desde `../../src/`. El resto de exportaciones son apoyo interno y pueden cambiar sin romper el contrato.

| Módulo | Símbolos |
|---|---|
| `storage.js` | `addActivity`, `addContact`, `addDocument`, `addEntity`, `addTicket`, `applyMigration`, `applyMigrationV5`, `assignTicket`, `BACKUP_V4_KEY`, `cancelMigration`, `cancelMigrationV5`, `changeTicketStatus`, `clearAll`, `closeOpportunity`, `closeTicket`, `commitOperation`, `deleteDocument`, `deleteDocumentsForEntity`, `deleteEntity`, `deleteOpportunityCommercial`, `deleteTicket`, `DOCUMENTS_KEY`, `ENTITIES_KEY`, `getStoredSchemaVersion`, `isWriteBlocked`, `loadBenefits`, `loadCampaigns`, `loadDiscounts`, `loadDocuments`, `loadEntities`, `loadLines`, `loadMigrationBackup`, `loadParticipations`, `loadSnapshot`, `loadTickets`, `loadUsages`, `MIGRATION_BACKUP_KEY`, `moveEntityToTrash`, `participateDynamic`, `purgeTrashEntry`, `readCommercialSnapshot`, `readSnapshotForBackup`, `recoverPendingOperation`, `redeemBenefitCode`, `registerSatisfaction`, `releaseBenefit`, `requestMigration`, `requestMigrationV5`, `resolveTicket`, `restoreFromTrash`, `restoreMigrationBackup`, `saveCampaign`, `saveOpportunityCommercial`, `SCHEMA_KEY`, `SCHEMA_VERSION`, `searchEntities`, `setCampaignEnabled`, `SNAPSHOT_KEY`, `TICKETS_KEY`, `updateDocument`, `updateEntity`, `updateTicket`, `validateDocument`, `validateEntity` |
| `crm-rules.js` | `ACTIVITY_TYPES`, `appendTicketHistory`, `assertImmutableIdentity`, `assertStatusTransition`, `canTransition`, `canTransitionTicket`, `compareCalendarDates`, `completeActivity`, `computeSlaDueAt`, `ensureSinglePrimary`, `formatTicketFolio`, `getSlaStatus`, `getTargetDateStatus`, `hasRealChanges`, `isActivityOverdue`, `isFolioUnique`, `isValidCalendarDate`, `isValidCatalogValue`, `isValidEmail`, `migrateLegacyContactName`, `nextStatuses`, `nextTicketFolio`, `nextTicketStatuses`, `normalizeCode`, `normalizeText`, `resolveTicket`, `searchClients`, `searchOpportunities`, `SLA_HOURS_BY_PRIORITY`, `TICKET_FOLIO_PATTERN`, `TICKET_STATUSES`, `TICKET_TRANSITIONS`, `todayLocal`, `validateActivity`, `validateAmount`, `validateClient`, `validateContact`, `validateIntegrity`, `validateOpportunity`, `validateOpportunityDates`, `validateSatisfaction`, `validateStatusChange`, `validateTicket` |
| `crm-metrics.js` | `averageResolutionHours`, `averageSatisfaction`, `closeRate`, `countClients`, `countOpenOpportunities`, `countOpenTickets`, `countOverdueTickets`, `formatCloseRate`, `formatClp`, `formatHours`, `formatOneDecimal`, `formatSatisfaction`, `overdueFollowUps`, `slaCompliance`, `stageDistribution`, `stageSummaryBars`, `sumOpenAmount`, `ticketPriorityDistribution`, `todayContacts` |
| `module-config.js` | `BASE_FIELDS`, `DEFAULT_CONFIG`, `FIELD_TYPES`, `getConfig`, `isCrmProfile`, `labelFor`, `loadModuleConfig`, `normalizeConfig`, `setActiveConfig`, `userConfig` |
| `storage-recovery.js` | `isCrmStorageKey`, `prepareSnapshot`, `RECOVERY_KEY`, `withCommercialLock` |
| `theme.js` | `applyTheme`, `DEFAULT_THEME`, `readTheme`, `resolveTheme`, `saveTheme`, `THEME_KEY`, `THEME_VALUES`, `toggleTheme` |
| `campaign-rules.js` | `benefitAvailability`, `campaignStatus`, `evaluarCondiciones`, `normalizeCampaignCode`, `resolverDinamica`, `validateBenefit`, `validateCampaign`, `validateDynamic` |
| `opportunity-pricing.js` | `calcularOferta`, `roundHalfUp`, `validateLine` |
| `crm-trash.js` | `countTrashRecords`, `createTrashEntry`, `detectRestoreConflicts`, `MAX_TRASH`, `purgeTrashEntry`, `restoreTrashEntry`, `trimTrash` |
| `crm-timeline.js` | `buildTimeline` |
| `demo-seed.js` | `isDemoKeyValid`, `seedDemo`, `seedDemoData`, `seedDemoIfEmpty` |
| `components/commercial-board.js` | `renderCommercialBoard` |
| `components/data-table.js` | `renderDataTable`, `sortRows` |
| `components/entity-detail.js` | `renderEntityDetail` |
| `components/quick-create-client.js` | `hasQuickCreateChanges` |
| `components/ui.js` | `renderPriorityBadge` |

## 3. Contrato de almacenamiento

### 3.1 Claves

| Clave | Contenido | Vigencia |
|---|---|---|
| `erp_base_module:entities` | clientes | v1+; origen de la instantánea v5 |
| `erp_base_module:documents` | oportunidades | v1+; origen de la instantánea v5 |
| `erp_base_module:tickets` | tickets; forma v4 desde la migración v3 → v4 | v1+ |
| `erp_base_module:crmContacts` | contactos | v2+ |
| `erp_base_module:crmActivities` | actividades | v2+ |
| `erp_base_module:crmTrash` | papelera de clientes | v2+ |
| `erp_base_module:crmRecovery` | instantánea recuperable de la operación en curso | todas |
| `erp_base_module:crmSnapshot:v5` | instantánea autoritativa del esquema comercial | vigente |
| `erp_base_module:schemaVersion` | `{ "schemaVersion": 5 }` | todas |
| `erp_base_module:crmBackup:v3` | respaldo previo a la migración v3 → v4 | conservado |
| `erp_base_module:crmBackup:v4` | respaldo previo a la migración v4 → v5 | conservado |
| `crm:theme` | `dark` o `light` | fuera del esquema de datos |

`erp_base_module:crm` es el nombre del lock de `Web Locks` para serializar escrituras entre pestañas; no es una clave de `localStorage`.

### 3.2 Versiones

| Versión | Aporte | Migración |
|---|---|---|
| v1 | entidades y documentos del template base | punto de partida |
| v2 | contactos, actividades y papelera sin reemplazar clientes, oportunidades ni tickets | `migrationSteps(1)` |
| v3 | marca `legacyResolutionIncomplete` en tickets resueltos históricos, sin inventar resumen ni fecha | `migrationSteps(2)` |
| v4 | ticket completo: folio determinista, asunto, canal, historial y SLA | respaldo `crmBackup:v3`; `applyMigration()` |
| v5 | campañas, beneficios, partidas, descuentos y usos en una instantánea única | respaldo `crmBackup:v4`; `applyMigrationV5()` |

`SCHEMA_VERSION = 5`. Una instantánea con `schemaVersion` mayor se rechaza sin modificar datos (`SCHEMA_INCOMPATIBLE`). Las claves de v4 no se borran durante la migración.

### 3.3 Invariantes

- Toda escritura relee, valida y confirma en **una sola** operación sobre `crmSnapshot:v5`, incrementando `revision`.
- Antes de escribir existe una instantánea recuperable en `crmRecovery`; si falta, la escritura se rechaza.
- Una revisión obsoleta se rechaza con `STALE_REVISION` y pide recargar; nunca se sobrescribe en silencio.
- Las escrituras se bloquean mientras hay una migración pendiente (`isWriteBlocked()`).
- `commercialMigration` es `'prompt'` por defecto; el piloto (`src/main.js`) arranca con `'auto'`, que aplica v4 → v5 sin aviso y conserva `crmBackup:v4`. Si la migración automática falla, se muestra el aviso con reintento.
- El panel y las listas no persisten totales derivados: se recalculan en cada render.
- Borrar datos de demostración es explícito (`clearAll()`); la app arranca vacía.

## 4. Pruebas que dependen de este contrato

| Prueba | Depende de |
|---|---|
| `tests/unit/storage.test.js` | claves, `commitOperation`, `revision` |
| `tests/unit/storage-migration.test.js` | cadena v3 → v4 y respaldo `crmBackup:v3` |
| `tests/unit/campaign-migration.test.js` | migración v4 → v5 y respaldo `crmBackup:v4` |
| `tests/integration/storage-v5.test.js` | instantánea, lock y rechazo de revisión obsoleta |
| `tests/integration/storage-parity.test.js` | claves intactas tras navegar, ordenar y filtrar |
| `tests/integration/storage-recovery.test.js` | `crmRecovery` y `recoverPendingOperation` |
| `tests/unit/module-config.test.js` | `DEFAULT_CONFIG`, `normalizeConfig`, `getConfig` |
| `tests/unit/crm-rules.test.js` | reglas de dominio y validaciones |
| `tests/unit/ticket-*.test.js` | SLA, folio, historial y resolución |
| `tests/performance/commercial-performance.test.js` | `commitOperation` bajo carga |

## 5. Criterios de aceptación

- Ningún módulo o símbolo listado cambia de ruta o de nombre sin actualizar la prueba correspondiente en la misma tarea.
- Ninguna clave nueva de `localStorage` se agrega sin documentarla aquí y en `README.md`.
- `SCHEMA_VERSION` y la clave autoritativa avanzan juntos; una migración siempre deja respaldo y conserva las claves anteriores.
- Un cambio de esquema sin migración explícita se considera regresión.
