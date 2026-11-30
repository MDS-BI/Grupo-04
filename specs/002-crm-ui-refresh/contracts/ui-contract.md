# Contrato de interfaz consumido por las pruebas

**Feature**: transversal (`001` a `005`) · **Fecha**: 2026-11-30 · **Ámbito**: ids y selectores del DOM que las pruebas automatizadas consultan y que no estaban documentados en los contratos de cada feature.

## Regla

Los ids y selectores de este inventario son contrato observable: si se renombra o se elimina uno, la prueba indicada falla. Cualquier cambio exige actualizar el código, la prueba y este documento en la misma tarea. Los ids creados por la propia prueba (fixtures como `field-a`, `trigger` o `test-confirm`) no son contrato del producto y no se listan.

Las rutas y los ids del shell están en [`ui-shell.md`](ui-shell.md); el almacenamiento y la API de módulos, en [`../../001-crm-module/contracts/module-api.md`](../../001-crm-module/contracts/module-api.md).

## 1. Ids por archivo de prueba

| Prueba | Ids que consume |
|---|---|
| `accessibility.test.js` | `#activity-due-date`, `#activity-entity`, `#activity-subject`, `#board-announcement`, `#cf-opportunityTitle`, `#document-no-clients-action`, `#error-activity-due-date`, `#loss-reason-dialog`, `#loss-reason-dialog-input`, `#nav-documents-new`, `#nav-entities-new`, `#ticket-status-dialog`, `#ticket-status-dialog-error`, `#trash-list-items` |
| `activities.test.js` | `#activity-entity`, `#activity-list-items`, `#activity-subject`, `#entity-detail-body`, `#error-activity-due-date` |
| `add-document.test.js` | `#docPaymentTerms`, `#error-discount`, `#error-document-entity`, `#error-endDate`, `#error-folio` |
| `client-drawer.test.js` | `#client-list-empty`, `#client-list-items`, `#entity-id`, `#entity-message`, `#error-code`, `#error-name`, `#nav-entities-new` |
| `commercial-board.test.js` | `#document-id` |
| `commercial-consistency.test.js` | `#opportunity-list-items`, `#stat-close-rate`, `#stat-open-opportunities` |
| `contacts.test.js` | `#contact-message`, `#contact-primary`, `#contact-reassign-dialog`, `#contact-reassign-dialog-select`, `#entity-detail-body` |
| `create-edit-delete-client.test.js` | `#cf-accountOwner`, `#cf-acquisitionSource`, `#client-list-create`, `#client-list-empty`, `#client-list-items`, `#entity-id`, `#entity-message`, `#error-category`, `#error-code`, `#error-email`, `#error-name` |
| `create-entity.test.js` | `#error-code`, `#error-email`, `#error-name` |
| `create-opportunity.test.js` | `#cf-opportunityOwner`, `#cf-opportunityTitle`, `#document-cancel-edit`, `#document-contact`, `#document-fixed`, `#document-id`, `#document-no-clients-action`, `#entity-id`, `#error-document-entity`, `#error-endDate`, `#error-totalAmount`, `#opportunity-list-items`, `#search-opportunities-list` |
| `critical-journey.test.js` | `#cf-accountOwner`, `#cf-acquisitionSource`, `#cf-opportunityOwner`, `#cf-opportunityTitle`, `#entity-detail-body`, `#opportunity-list-items`, `#search-opportunities-list` |
| `custom-fields.test.js` | `#cf-ingresosAnuales`, `#cf-metodoEnvio`, `#cf-region`, `#error-cf-ingresosAnuales` |
| `dashboard.test.js` | `#action-find-title`, `#action-new-document-title`, `#action-new-entity-title`, `#action-open-entities-title`, `#document-id`, `#entity-id`, `#stat-clients`, `#stat-clients-label`, `#stat-close-rate`, `#stat-documents`, `#stat-documents-label`, `#stat-entities`, `#stat-entities-label`, `#stat-open-opportunities`, `#stat-open-opportunities-label`, `#stat-today-contacts` |
| `dashboard-empty-state.test.js` | `#document-id`, `#documents-drawer`, `#entities-drawer`, `#entity-id` |
| `dashboard-tickets.test.js` | `#stat-clients`, `#stat-open-tickets` |
| `demo-boot.test.js` | `#demo-seed-dialog`, `#demo-seed-dialog-error`, `#demo-seed-dialog-input`, `#stat-clients`, `#stat-open-opportunities`, `#stat-open-tickets` |
| `edit-delete-entity.test.js` | `#entity-id` |
| `kanban.test.js` | `#board-announcement`, `#loss-reason-dialog`, `#loss-reason-dialog-input` |
| `manage-document.test.js` | `#document-id`, `#document-submit-button` |
| `manage-tabs.test.js` | `#document-id` |
| `migration-auto.test.js` | `#migration-banner` |
| `migration-ui.test.js` | `#migration-banner`, `#migration-v5-confirm` |
| `opportunity-lifecycle.test.js` | `#cf-lossReason`, `#cf-opportunityTitle`, `#document-id`, `#document-submit-button`, `#error-cf-lossReason`, `#opportunity-list-items` |
| `opportunity-lines.test.js` | `#cf-opportunityOwner`, `#cf-opportunityTitle`, `#error-line-description`, `#error-line-quantity`, `#opportunity-list-items` |
| `panel-refresh.test.js` | `#action-find-title`, `#action-new-document-title`, `#action-new-entity-title`, `#action-open-entities-title` |
| `quick-create-client.test.js` | `#cf-opportunityOwner`, `#cf-opportunityTitle`, `#document-no-clients-action`, `#error-qc-code`, `#error-qc-name`, `#nav-documents-new`, `#opportunity-list-items`, `#qc-name`, `#quick-create-message` |
| `relabeling.test.js` | `#action-new-document-title`, `#action-new-entity-title`, `#cf-accountOwner`, `#cf-acquisitionSource`, `#client-list-create`, `#client-list-empty-text`, `#client-list-heading`, `#config-errors`, `#document-entity-label`, `#document-fixed`, `#document-form-heading`, `#documents-view-heading`, `#edit-document-heading`, `#edit-entity-heading`, `#entities-view-heading`, `#entity-detail-heading`, `#entity-form-heading`, `#entity-message`, `#logo-mark`, `#nav-dashboard-label`, `#nav-documents-label`, `#nav-entities-label`, `#nav-search-label`, `#nav-section-documents`, `#opportunity-detail-heading`, `#opportunity-list-empty`, `#search-empty`, `#search-heading`, `#search-hint`, `#search-view-heading`, `#stat-clients-label`, `#stat-open-opportunities-label` |
| `responsive-nav.test.js` | `#nav-section-entities`, `#nav-submenu-entities` |
| `search-clients.test.js` | `#document-id`, `#entity-detail-body`, `#search-empty`, `#search-hint`, `#search-opportunities`, `#search-opportunities-list` |
| `search-entities.test.js` | `#search-empty`, `#search-hint` |
| `search-filters-chips.test.js` | `#search-empty`, `#search-filter-chips` |
| `search-performance.test.js` | `#search-opportunities-list`, `#stat-clients`, `#stat-close-rate`, `#stat-open-opportunities` |
| `security-render.test.js` | `#activity-list-items`, `#cf-accountOwner`, `#cf-acquisitionSource`, `#client-list-items`, `#entity-detail-body`, `#opportunity-list-items`, `#search-opportunities-list`, `#ticket-list-items`, `#trash-list-items` |
| `storage-parity.test.js` | `#client-list-items`, `#opportunity-list-items` |
| `storage-risks.test.js` | `#cf-accountOwner`, `#cf-acquisitionSource`, `#client-list-empty`, `#entity-message` |
| `table-empty-state.test.js` | `#client-list-create`, `#client-list-empty`, `#client-list-items`, `#document-id`, `#entity-id`, `#opportunity-list-empty`, `#opportunity-list-empty-state`, `#opportunity-list-items`, `#search-empty`, `#search-hint` |
| `table-sorting.test.js` | `#client-actions-bar`, `#client-list-items`, `#document-actions-bar`, `#entity-id`, `#opportunity-list-items` |
| `ticket-lifecycle-ui.test.js` | `#ticket-close-confirm`, `#ticket-delete-confirm`, `#ticket-description`, `#ticket-entity`, `#ticket-priority`, `#ticket-product-name`, `#ticket-reason`, `#ticket-status-note-wrapper` |
| `ticket-migration-v4.test.js` | `#migration-banner`, `#migration-confirm`, `#migration-restore-confirm` |
| `ticket-resolution.test.js` | `#entity-detail-body`, `#ticket-entity`, `#ticket-list-items`, `#ticket-priority`, `#ticket-reason`, `#ticket-resolve-dialog`, `#ticket-resolve-dialog-error` |
| `tickets.test.js` | `#entity-detail-body`, `#error-ticket-entity`, `#error-ticket-priority`, `#error-ticket-product`, `#ticket-description`, `#ticket-entity`, `#ticket-list-empty`, `#ticket-list-items`, `#ticket-message`, `#ticket-priority`, `#ticket-product-name`, `#ticket-reason`, `#ticket-section`, `#ticket-status-display` |
| `ticket-satisfaction.test.js` | `#entity-detail-body`, `#ticket-satisfaction-dialog-error` |
| `timeline.test.js` | `#activity-document`, `#activity-entity`, `#detail-timeline`, `#opportunity-timeline`, `#search-opportunities-list` |
| `trash.test.js` | `#trash-empty`, `#trash-list-items`, `#trash-message` |
| `ui-shell.test.js` | `#document-id`, `#entity-id`, `#nav-dashboard-label`, `#nav-documents-label`, `#nav-documents-new`, `#nav-entities-label`, `#nav-entities-new`, `#nav-search-label`, `#nav-section-entities`, `#search-empty`, `#search-hint`, `#search-opportunities-list` |
| `workspace-shell.test.js` | `#logo-mark`, `#nav-dashboard-label`, `#nav-documents-label`, `#nav-entities-label`, `#nav-search-label`, `#nav-section-documents`, `#nav-section-entities`, `#nav-submenu-documents`, `#nav-submenu-entities` |

**Total**: 281 referencias en 46 archivos de prueba (136 ids únicos).

## 2. Clases y atributos por archivo de prueba

| Prueba | Selectores que consume |
|---|---|
| `accessibility.test.js` | `[data-dialog-confirm]`, `[data-purge-trash]`, `[data-restore-trash]` |
| `activities.test.js` | `[data-new-activity]`, `[data-open-entity]` |
| `benefit-availability.test.js` | `.benefit-availability__available`, `[data-entity-deleted="true"]` |
| `campaign-catalog.test.js` | `.campaign-status` |
| `client-drawer.test.js` | `[data-delete-entity]` |
| `commercial-consistency.test.js` | `[data-usage-id="use_deleted"]`, `[data-usage-id="use_detail"]` |
| `contacts.test.js` | `.contact-item`, `.detail-grid`, `[data-delete-contact]`, `[data-dialog-cancel]`, `[data-dialog-confirm]`, `[data-edit-contact]`, `[data-new-contact]`, `[data-open-entity]` |
| `create-opportunity.test.js` | `[data-open-document]` |
| `critical-journey.test.js` | `.opportunity-result`, `[data-open-document]`, `[data-open-entity]` |
| `custom-fields.test.js` | `.entity-item` |
| `data-table.test.js` | `[data-delete-entity]` |
| `demo-boot.test.js` | `[data-dialog-confirm]` |
| `kanban.test.js` | `.error`, `[data-dialog-cancel]`, `[data-dialog-confirm]` |
| `migration-ui.test.js` | `[data-dialog-cancel]`, `[data-dialog-confirm]` |
| `quick-create-client.test.js` | `[data-quick-create-cancel]` |
| `search-clients.test.js` | `.opportunity-result`, `[data-open-document]`, `[data-open-entity]` |
| `search-entities.test.js` | `.entity-item` |
| `search-performance.test.js` | `.opportunity-result` |
| `security-render.test.js` | `[data-open-document]`, `[data-open-entity]`, `[data-open-ticket]` |
| `stage-distribution.test.js` | `.empty-state__cta`, `.stage-row__amount`, `.stage-row__count`, `.stage-row__label` |
| `table-empty-state.test.js` | `.empty-state__cta` |
| `table-sorting.test.js` | `[data-delete-entity]` |
| `ticket-lifecycle-ui.test.js` | `[data-dialog-cancel]`, `[data-dialog-confirm]` |
| `ticket-migration-v4.test.js` | `[data-dialog-cancel]`, `[data-dialog-confirm]` |
| `ticket-resolution.test.js` | `[data-dialog-confirm]`, `[data-edit-ticket]`, `[data-new-ticket]`, `[data-open-entity]`, `[data-resolve-ticket]` |
| `tickets.test.js` | `.detail-grid`, `[data-dialog-confirm]`, `[data-edit-ticket]`, `[data-new-ticket]`, `[data-open-entity]`, `[data-open-ticket]`, `[data-resolve-ticket]` |
| `ticket-satisfaction.test.js` | `[data-open-entity]` |
| `tickets-inbox.test.js` | `[data-reason="no-matches"]`, `[data-reason="no-records"]` |
| `timeline.test.js` | `.timeline-detail`, `.timeline-entry`, `.timeline-item`, `[data-open-document]`, `[data-open-entity]` |
| `trash.test.js` | `[data-purge-trash]`, `[data-restore-trash]` |
| `ui-overlay.test.js` | `[data-dialog-confirm]` |

**Total**: 73 referencias en 31 archivos de prueba (35 selectores únicos).

## 3. Criterio de aceptación

- Cada id o selector de este inventario existe en `index.html` o en el render de su componente.
- Ningún id listado se renombra sin actualizar la prueba que lo consume.
- Un id nuevo que una prueba necesite se agrega aquí en la misma tarea.
