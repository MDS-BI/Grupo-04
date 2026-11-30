# Trazabilidad de `005-crm-ui-polish`

**Generado**: 2026-11-30 · **Fuente**: documentos de la feature, `tasks.md` y `tests/`.

## Método

- **Historia → prueba**: la prueba cita el id `US-…` en su código.
- **Criterio → prueba**: la tarea de `tasks.md` nombra el archivo de prueba y el criterio `CA-…` en la misma línea.
- **Requisito → prueba**: se deriva de las historias que el requisito menciona en su texto.

## Cifras

| Nivel | Total | Con vínculo | Sin vínculo |
|---|---|---|---|
| Historias (US) | 6 | 6 | 0 |
| Criterios (CA) | 0 | 0 | 0 |
| Requisitos (FR) | 36 | 7 | 29 |

## Historias con prueba

| Historia | Pruebas |
|---|---|
| `US-UI-01` | `ui-shell.test.js` |
| `US-UI-02` | `kanban.test.js` |
| `US-UI-03` | `dashboard.test.js` |
| `US-UI-04` | `tickets-inbox.test.js` |
| `US-UI-05` | `activities.test.js`, `create-entity.test.js` |
| `US-UI-06` | `ui-shell.test.js` |

## Criterios con prueba

Ninguna tarea vincula un criterio con una prueba.

## Requisitos con vínculo derivado

| Requisito | Historias | Pruebas derivadas |
|---|---|---|
| `FR-UI-001` | `US-UI-01` | `ui-shell.test.js` |
| `FR-UI-007` | `US-UI-02` | `kanban.test.js` |
| `FR-UI-029` | `US-UI-06` | `ui-shell.test.js` |
| `FR-UI-012` | `US-UI-03` | `dashboard.test.js` |
| `FR-UI-017` | `US-UI-04` | `tickets-inbox.test.js` |
| `FR-UI-022` | `US-UI-05` | `activities.test.js`, `create-entity.test.js` |
| `FR-UI-025` | `US-UI-05` | `activities.test.js`, `create-entity.test.js` |

## Requisitos sin vínculo declarado

`FR-UI-002`, `FR-UI-003`, `FR-UI-010`, `FR-UI-014`, `FR-UI-015`, `FR-UI-005`, `FR-UI-033`, `FR-UI-008`, `FR-UI-013`, `FR-UX-024`, `FR-UI-004`, `FR-UI-006`, `FR-UI-011`, `FR-UI-009`, `FR-UI-016`, `FR-UI-021`, `FR-UI-018`, `FR-UI-019`, `FR-UI-020`, `FR-UI-024`, `FR-UI-023`, `FR-UI-028`, `FR-UI-026`, `FR-UI-027`, `FR-UI-035`, `FR-UI-030`, `FR-UI-031`, `FR-UI-032`, `FR-UI-034`

> Ninguna prueba cita un `FR-…` de forma directa. La trazabilidad disponible es por historia o por criterio; los requisitos sin vínculo requieren revisión manual de `quickstart.md`.
