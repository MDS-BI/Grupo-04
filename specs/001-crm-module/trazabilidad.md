# Trazabilidad de `001-crm-module`

**Generado**: 2026-11-30 · **Fuente**: documentos de la feature, `tasks.md` y `tests/`.

## Método

- **Historia → prueba**: la prueba cita el id `US-…` en su código.
- **Criterio → prueba**: la tarea de `tasks.md` nombra el archivo de prueba y el criterio `CA-…` en la misma línea.
- **Requisito → prueba**: se deriva de las historias que el requisito menciona en su texto.

## Cifras

| Nivel | Total | Con vínculo | Sin vínculo |
|---|---|---|---|
| Historias (US) | 31 | 7 | 24 |
| Criterios (CA) | 150 | 44 | 106 |
| Requisitos (FR) | 50 | 29 | 21 |

## Historias con prueba

| Historia | Pruebas |
|---|---|
| `US-25` | `tickets-inbox.test.js` |
| `US-26` | `ticket-folio.test.js` |
| `US-28` | `ticket-lifecycle.test.js`, `ticket-lifecycle-ui.test.js` |
| `US-30` | `ticket-history.test.js` |
| `US-31` | `dashboard-tickets.test.js`, `ticket-metrics.test.js` |
| `US-32` | `ticket-metrics.test.js`, `ticket-satisfaction.test.js` |
| `US-UX-01` | `ui-shell.test.js` |

## Criterios con prueba

| Criterio | Pruebas |
|---|---|
| `CA-01-12` | `create-edit-delete-client.test.js` |
| `CA-08-01` | `storage-recovery.test.js` |
| `CA-08-02` | `storage-recovery.test.js` |
| `CA-08-03` | `storage-recovery.test.js` |
| `CA-08-04` | `storage-recovery.test.js` |
| `CA-08-05` | `storage-recovery.test.js` |
| `CA-08-06` | `storage-migration.test.js` |
| `CA-08-07` | `storage-migration.test.js` |
| `CA-08-08` | `storage-recovery.test.js` |
| `CA-09-01` | `integrity.test.js` |
| `CA-09-02` | `integrity.test.js` |
| `CA-09-04` | `integrity.test.js` |
| `CA-09-06` | `integrity.test.js` |
| `CA-09-08` | `integrity.test.js` |
| `CA-09-10` | `integrity.test.js` |
| `CA-10-01` | `quick-create-client.test.js` |
| `CA-10-09` | `quick-create-state.test.js` |
| `CA-10-11` | `quick-create-client.test.js` |
| `CA-10-12` | `quick-create-state.test.js` |
| `CA-11-01` | `ticket-resolution.test.js` |
| `CA-11-02` | `ticket-resolution.test.js` |
| `CA-11-03` | `ticket-resolution.test.js` |
| `CA-11-05` | `ticket-resolution.test.js` |
| `CA-11-06` | `ticket-resolution.test.js` |
| `CA-11-09` | `ticket-resolution.test.js` |
| `CA-11-10` | `ticket-resolution.test.js` |
| `CA-11-11` | `ticket-resolution.test.js` |
| `CA-11-12` | `ticket-resolution.test.js` |
| `CA-12-01` | `contact-rules.test.js` |
| `CA-12-03` | `contact-rules.test.js` |
| `CA-12-04` | `contacts.test.js` |
| `CA-13-01` | `activity-rules.test.js` |
| `CA-13-04` | `activity-rules.test.js` |
| `CA-13-05` | `activities.test.js` |
| `CA-14-01` | `timeline.test.js` |
| `CA-14-03` | `timeline.test.js` |
| `CA-14-04` | `timeline.test.js` |
| `CA-14-05` | `timeline.test.js` |
| `CA-15-01` | `kanban.test.js` |
| `CA-15-03` | `kanban.test.js` |
| `CA-15-04` | `kanban.test.js` |
| `CA-16-01` | `trash.test.js` |
| `CA-16-02` | `trash.test.js` |
| `CA-16-05` | `trash.test.js` |

## Requisitos con vínculo derivado

| Requisito | Historias | Pruebas derivadas |
|---|---|---|
| `FR-035` | `US-02` | — |
| `FR-001` | `US-01` | — |
| `FR-024` | `US-07` | — |
| `FR-030` | `US-06` | — |
| `FR-007` | `US-01`, `US-16` | — |
| `FR-008` | `US-02`, `US-08` | — |
| `FR-013` | `US-01`, `US-02` | — |
| `FR-014` | `US-04`, `US-07` | — |
| `FR-019` | `US-04` | — |
| `FR-020` | `US-05` | — |
| `FR-023` | `US-04`, `US-05`, `US-17`, `US-19`, `US-20`, `US-21`, `US-22` | — |
| `FR-029` | `US-06` | — |
| `FR-036` | `US-06` | — |
| `FR-025` | `US-03`, `US-25`, `US-27` | `tickets-inbox.test.js` |
| `FR-026` | `US-03`, `US-11`, `US-25`, `US-30` | `ticket-history.test.js`, `tickets-inbox.test.js` |
| `FR-032` | `US-01`, `US-10` | — |
| `FR-031` | `US-01` | — |
| `FR-012` | `US-02` | — |
| `FR-016` | `US-04`, `US-17`, `US-19`, `US-20`, `US-21`, `US-22` | — |
| `FR-10` | `US-10` | — |
| `FR-037` | `US-12` | — |
| `FR-038` | `US-12` | — |
| `FR-039` | `US-13` | — |
| `FR-040` | `US-13` | — |
| `FR-041` | `US-13` | — |
| `FR-042` | `US-14` | — |
| `FR-043` | `US-15` | — |
| `FR-044` | `US-15` | — |
| `FR-045` | `US-16` | — |

## Requisitos sin vínculo declarado

`FR-027`, `FR-009`, `FR-034`, `FR-002`, `FR-017`, `FR-015`, `FR-021`, `FR-004`, `FR-006`, `FR-028`, `FR-003`, `FR-005`, `FR-010`, `FR-011`, `FR-018`, `FR-022`, `FR-033`, `FR-08`, `FR-09`, `FR-11`, `FR-071`

> Ninguna prueba cita un `FR-…` de forma directa. La trazabilidad disponible es por historia o por criterio; los requisitos sin vínculo requieren revisión manual de `quickstart.md`.
