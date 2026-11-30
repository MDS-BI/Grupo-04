# Trazabilidad de `002-crm-ui-refresh`

**Generado**: 2026-11-30 · **Fuente**: documentos de la feature, `tasks.md` y `tests/`.

## Método

- **Historia → prueba**: la prueba cita el id `US-…` en su código.
- **Criterio → prueba**: la tarea de `tasks.md` nombra el archivo de prueba y el criterio `CA-…` en la misma línea.
- **Requisito → prueba**: se deriva de las historias que el requisito menciona en su texto.

## Cifras

| Nivel | Total | Con vínculo | Sin vínculo |
|---|---|---|---|
| Historias (US) | 5 | 3 | 2 |
| Criterios (CA) | 4 | 0 | 4 |
| Requisitos (FR) | 42 | 15 | 27 |

## Historias con prueba

| Historia | Pruebas |
|---|---|
| `US-UX-01` | `ui-shell.test.js` |
| `US-UX-02` | `client-drawer.test.js`, `quick-create-client.test.js` |
| `US-UX-03` | `search-filters-chips.test.js`, `table-empty-state.test.js`, `table-sorting.test.js` |

## Criterios con prueba

Ninguna tarea vincula un criterio con una prueba.

## Requisitos con vínculo derivado

| Requisito | Historias | Pruebas derivadas |
|---|---|---|
| `FR-UX-027` | `US-UX-04` | — |
| `FR-UX-010` | `US-UX-04` | — |
| `FR-UX-021` | `US-UX-04` | — |
| `FR-UX-028` | `US-UX-05` | — |
| `FR-UX-020` | `US-UX-01` | `ui-shell.test.js` |
| `FR-UX-025` | `US-UX-01` | `ui-shell.test.js` |
| `FR-UX-026` | `US-UX-01` | `ui-shell.test.js` |
| `FR-UX-029` | `US-UX-03` | `search-filters-chips.test.js`, `table-empty-state.test.js`, `table-sorting.test.js` |
| `FR-UX-001` | `US-UX-01`, `US-UX-05` | `ui-shell.test.js` |
| `FR-UX-030` | `US-UX-05` | — |
| `FR-UX-002` | `US-UX-01` | `ui-shell.test.js` |
| `FR-UX-003` | `US-UX-02` | `client-drawer.test.js`, `quick-create-client.test.js` |
| `FR-UX-007` | `US-UX-03` | `search-filters-chips.test.js`, `table-empty-state.test.js`, `table-sorting.test.js` |
| `FR-UX-013` | `US-UX-02` | `client-drawer.test.js`, `quick-create-client.test.js` |
| `FR-UX-014` | `US-UX-05` | — |

## Requisitos sin vínculo declarado

`FR-UX-024`, `FR-UX-009`, `FR-UX-012`, `FR-030`, `FR-012`, `FR-024`, `FR-UX-022`, `FR-UX-023`, `FR-UX-015`, `FR-036`, `FR-UX-005`, `FR-UX-008`, `FR-UX-006`, `FR-019`, `FR-005`, `FR-002`, `FR-003`, `FR-UX-004`, `FR-008`, `FR-UX-011`, `FR-UX-018`, `FR-UX-016`, `FR-001`, `FR-035`, `FR-UX-017`, `FR-UX-019`, `FR-009`

> Ninguna prueba cita un `FR-…` de forma directa. La trazabilidad disponible es por historia o por criterio; los requisitos sin vínculo requieren revisión manual de `quickstart.md`.
