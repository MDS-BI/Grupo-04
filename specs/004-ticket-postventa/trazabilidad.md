# Trazabilidad de `004-ticket-postventa`

**Generado**: 2026-11-30 · **Fuente**: documentos de la feature, `tasks.md` y `tests/`.

## Método

- **Historia → prueba**: la prueba cita el id `US-…` en su código.
- **Criterio → prueba**: la tarea de `tasks.md` nombra el archivo de prueba y el criterio `CA-…` en la misma línea.
- **Requisito → prueba**: se deriva de las historias que el requisito menciona en su texto.

## Cifras

| Nivel | Total | Con vínculo | Sin vínculo |
|---|---|---|---|
| Historias (US) | 22 | 7 | 15 |
| Criterios (CA) | 78 | 34 | 44 |
| Requisitos (FR) | 48 | 21 | 27 |

## Historias con prueba

| Historia | Pruebas |
|---|---|
| `US-25` | `tickets-inbox.test.js` |
| `US-26` | `ticket-folio.test.js` |
| `US-28` | `ticket-lifecycle.test.js`, `ticket-lifecycle-ui.test.js` |
| `US-29` | `ticket-sla.test.js` |
| `US-30` | `ticket-history.test.js` |
| `US-31` | `dashboard-tickets.test.js`, `ticket-metrics.test.js` |
| `US-32` | `ticket-metrics.test.js`, `ticket-satisfaction.test.js` |

## Criterios con prueba

| Criterio | Pruebas |
|---|---|
| `CA-25-01` | `tickets-inbox.test.js` |
| `CA-25-03` | `security-render.test.js`, `tickets.test.js`, `tickets-inbox.test.js` |
| `CA-25-04` | `security-render.test.js`, `tickets.test.js`, `tickets-inbox.test.js` |
| `CA-25-08` | `tickets-inbox.test.js` |
| `CA-26-01` | `ticket-folio.test.js`, `ticket-migration-v4.test.js` |
| `CA-26-02` | `ticket-folio.test.js` |
| `CA-26-03` | `security-render.test.js`, `tickets.test.js` |
| `CA-26-04` | `ticket-rules.test.js` |
| `CA-26-05` | `ticket-rules.test.js` |
| `CA-26-07` | `security-render.test.js`, `ticket-folio.test.js`, `tickets.test.js` |
| `CA-27-01` | `security-render.test.js`, `ticket-rules.test.js`, `tickets.test.js`, `tickets-inbox.test.js` |
| `CA-27-09` | `security-render.test.js`, `ticket-rules.test.js`, `tickets.test.js`, `tickets-inbox.test.js` |
| `CA-28-01` | `ticket-lifecycle.test.js`, `ticket-lifecycle-ui.test.js` |
| `CA-28-08` | `ticket-lifecycle.test.js` |
| `CA-28-11` | `ticket-lifecycle-ui.test.js` |
| `CA-29-01` | `ticket-sla.test.js` |
| `CA-29-02` | `ticket-lifecycle-ui.test.js`, `tickets-inbox.test.js` |
| `CA-29-07` | `ticket-lifecycle-ui.test.js`, `tickets-inbox.test.js`, `ticket-sla.test.js` |
| `CA-29-08` | `search-performance.test.js` |
| `CA-30-01` | `security-render.test.js`, `ticket-history.test.js`, `ticket-lifecycle-ui.test.js` |
| `CA-30-06` | `security-render.test.js`, `ticket-lifecycle-ui.test.js` |
| `CA-30-07` | `ticket-history.test.js` |
| `CA-30-08` | `security-render.test.js`, `ticket-lifecycle-ui.test.js` |
| `CA-31-01` | `dashboard-tickets.test.js` |
| `CA-31-02` | `ticket-metrics.test.js` |
| `CA-31-07` | `ticket-metrics.test.js` |
| `CA-31-08` | `dashboard-tickets.test.js` |
| `CA-31-09` | `dashboard-tickets.test.js` |
| `CA-32-01` | `security-render.test.js`, `ticket-satisfaction.test.js` |
| `CA-32-03` | `ticket-satisfaction.test.js` |
| `CA-32-04` | `ticket-satisfaction.test.js` |
| `CA-32-07` | `ticket-metrics.test.js` |
| `CA-32-08` | `security-render.test.js`, `ticket-satisfaction.test.js` |
| `CA-33-10` | `demo-boot.test.js`, `demo-seed.test.js` |

## Requisitos con vínculo derivado

| Requisito | Historias | Pruebas derivadas |
|---|---|---|
| `FR-075` | `US-29` | `ticket-sla.test.js` |
| `FR-056` | `US-28` | `ticket-lifecycle.test.js`, `ticket-lifecycle-ui.test.js` |
| `FR-046` | `US-25` | `tickets-inbox.test.js` |
| `FR-050` | `US-25` | `tickets-inbox.test.js` |
| `FR-051` | `US-26` | `ticket-folio.test.js` |
| `FR-052` | `US-26` | `ticket-folio.test.js` |
| `FR-053` | `US-27` | — |
| `FR-055` | `US-27` | — |
| `FR-069` | `US-27` | — |
| `FR-070` | `US-27` | — |
| `FR-061` | `US-28` | `ticket-lifecycle.test.js`, `ticket-lifecycle-ui.test.js` |
| `FR-063` | `US-28` | `ticket-lifecycle.test.js`, `ticket-lifecycle-ui.test.js` |
| `FR-068` | `US-28` | `ticket-lifecycle.test.js`, `ticket-lifecycle-ui.test.js` |
| `FR-062` | `US-29` | `ticket-sla.test.js` |
| `FR-064` | `US-30` | `ticket-history.test.js` |
| `FR-065` | `US-30` | `ticket-history.test.js` |
| `FR-066` | `US-31` | `dashboard-tickets.test.js`, `ticket-metrics.test.js` |
| `FR-067` | `US-32` | `ticket-metrics.test.js`, `ticket-satisfaction.test.js` |
| `FR-078` | `US-01`, `US-16`, `US-33` | — |
| `FR-084` | `US-01`, `US-16`, `US-33` | — |
| `FR-077` | `US-01`, `US-03`, `US-11`, `US-16` | — |

## Requisitos sin vínculo declarado

`FR-071`, `FR-013`, `FR-010`, `FR-074`, `FR-025`, `FR-026`, `FR-047`, `FR-048`, `FR-049`, `FR-054`, `FR-057`, `FR-058`, `FR-059`, `FR-060`, `FR-072`, `FR-073`, `FR-076`, `FR-079`, `FR-080`, `FR-081`, `FR-082`, `FR-083`, `FR-011`, `FR-012`, `FR-014`, `FR-015`, `FR-016`

> Ninguna prueba cita un `FR-…` de forma directa. La trazabilidad disponible es por historia o por criterio; los requisitos sin vínculo requieren revisión manual de `quickstart.md`.
