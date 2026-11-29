import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { sortRows } from '../../src/components/data-table.js';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

const CLIENTS = 500;
const OPPORTUNITIES = 1000;

let dom;

function qs(id) {
  return document.getElementById(id);
}

function buildClients() {
  return Array.from({ length: CLIENTS }, (_, index) => ({
    id: `ent_${index}`,
    entity_id: `cli_${index}`,
    name: `Cliente Industrial ${String(index).padStart(3, '0')}`,
    code: `CLI-${String(index).padStart(4, '0')}`,
    category: index % 3 === 0 ? 'Prospecto' : 'Activo',
    accountOwner: index % 2 === 0 ? 'Ejecutivo A' : 'Ejecutivo B',
    acquisitionSource: 'Referido',
    targetDate: '2026-11-20',
    createdAt: '2026-11-03T12:00:00.000Z',
    updatedAt: '2026-11-03T12:00:00.000Z'
  }));
}

function buildDocuments() {
  return Array.from({ length: OPPORTUNITIES }, (_, index) => ({
    id: `doc_${index}`,
    entity_id: `cli_${index % CLIENTS}`,
    series: 'OPP',
    folio: 4000 + index,
    opportunityTitle: `Oportunidad comercial ${String(index).padStart(4, '0')}`,
    startDate: '2026-11-02',
    endDate: '2026-11-30',
    totalAmount: 1000 + index,
    currency: 'CLP',
    status: index % 4 === 0 ? 'Ganada' : 'Nueva',
    opportunityOwner: index % 2 === 0 ? 'Ejecutivo A' : 'Ejecutivo B',
    createdAt: '2026-11-03T12:00:00.000Z',
    updatedAt: '2026-11-03T12:00:00.000Z'
  }));
}

beforeEach(async () => {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
  globalThis.alert = vi.fn();
  globalThis.confirm = vi.fn(() => true);
  w.scrollTo = vi.fn();
  w.localStorage.clear();
  w.localStorage.setItem('erp_base_module:entities', JSON.stringify(buildClients()));
  w.localStorage.setItem('erp_base_module:documents', JSON.stringify(buildDocuments()));
  w.localStorage.setItem('erp_base_module:schemaVersion', JSON.stringify({ schemaVersion: 1 }));
  vi.resetModules();
  const { boot } = await import('../../src/app.js');
  await boot();
});

afterEach(() => {
  dom.window.close();
});

function runSearch(query) {
  const start = performance.now();
  const input = qs('global-search-input');
  input.value = query;
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  return performance.now() - start;
}

function expectedOpenSummary() {
  const documents = JSON.parse(localStorage.getItem('erp_base_module:documents'));
  const open = documents.filter((doc) => ['Nueva', 'Contactada', 'Propuesta', 'NegociaciÃ³n'].includes(doc.status));
  return {
    clients: JSON.parse(localStorage.getItem('erp_base_module:entities')).length,
    open: open.length,
    amount: open.reduce((total, doc) => total + Number(doc.totalAmount), 0)
  };
}

describe('T063 â€” rendimiento de bÃºsqueda con 500 clientes y 1000 oportunidades', () => {
  it('renders 20 searches correctly and keeps 19 of 20 under 500 ms', () => {
    const measurements = [];
    const queries = [];
    for (let index = 0; index < 10; index += 1) {
      queries.push({ value: `CLI-${String(index * 37).padStart(4, '0')}`, type: 'client' });
      queries.push({ value: String(4000 + index * 41), type: 'opportunity' });
    }

    for (const query of queries) {
      const elapsed = runSearch(query.value);
      measurements.push(elapsed);

      if (query.type === 'client') {
        const items = [...qs('search-results-list').querySelectorAll('.client-summary')];
        expect(items.length).toBe(1);
        expect(items[0].textContent).toContain(`CLI-${query.value.replace('CLI-', '')}`);
      } else {
        const items = [...qs('search-opportunities-list').querySelectorAll('.opportunity-result')];
        expect(items.length).toBe(1);
        expect(items[0].textContent).toContain(query.value);
      }
    }

    const underBudget = measurements.filter((value) => value < 500).length;
    expect(measurements.length).toBe(20);
    expect(underBudget).toBeGreaterThanOrEqual(19);
    console.info(
      `[T063] bÃºsquedas: ${underBudget}/20 bajo 500 ms; mÃ¡s lenta ${Math.max(...measurements).toFixed(1)} ms`
    );
  });

  it('recalculates the panel 20 times with correct indicators and 19 of 20 under 500 ms', () => {
    const expected = expectedOpenSummary();
    const measurements = [];

    for (let index = 0; index < 20; index += 1) {
      const start = performance.now();
      qs('nav-dashboard').click();
      measurements.push(performance.now() - start);

      expect(qs('stat-clients').textContent).toBe(String(expected.clients));
      expect(qs('stat-open-opportunities').textContent).toBe(String(expected.open));
      expect(qs('stat-open-amount').textContent).toBe(
        new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(
          expected.amount
        )
      );
      expect(qs('stat-close-rate').textContent).toMatch(/%|Sin datos/);
    }

    const underBudget = measurements.filter((value) => value < 500).length;
    expect(measurements.length).toBe(20);
    expect(underBudget).toBeGreaterThanOrEqual(19);
    console.info(
      `[T063] panel: ${underBudget}/20 recÃ¡lculos bajo 500 ms; mÃ¡s lento ${Math.max(...measurements).toFixed(1)} ms`
    );
  });
});

const clientSortColumns = [
  { key: 'name', label: 'Cliente', sortable: true },
  { key: 'accountOwner', label: 'Responsable', sortable: true },
  { key: 'targetDate', label: 'PrÃ³ximo contacto', sortable: true, numeric: true }
];

const opportunitySortColumns = [
  { key: 'folio', label: 'Folio', sortable: true, numeric: true },
  { key: 'opportunityTitle', label: 'Asunto', sortable: true },
  { key: 'totalAmount', label: 'Monto', sortable: true, numeric: true }
];

function storageSnapshot() {
  const data = {};
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    data[key] = localStorage.getItem(key);
  }
  return data;
}

describe('T030 â€” rendimiento de ordenamiento con 500 clientes y 1000 oportunidades', () => {
  it('sorts 20 times with 19 of 20 under 500 ms and without touching localStorage', () => {
    const clients = buildClients();
    const documents = buildDocuments();
    const before = storageSnapshot();
    const measurements = [];

    const targets = [
      { rows: clients, columns: clientSortColumns, keys: ['name', 'accountOwner', 'targetDate'] },
      { rows: documents, columns: opportunitySortColumns, keys: ['folio', 'opportunityTitle', 'totalAmount'] }
    ];

    for (let index = 0; index < 20; index += 1) {
      const target = targets[index % targets.length];
      const key = target.keys[index % target.keys.length];
      const direction = index % 2 === 0 ? 'asc' : 'desc';
      const start = performance.now();
      const sorted = sortRows(target.rows, target.columns, key, direction);
      measurements.push(performance.now() - start);
      expect(sorted.length).toBe(target.rows.length);
    }

    expect(storageSnapshot()).toEqual(before);
    const underBudget = measurements.filter((value) => value < 500).length;
    expect(measurements.length).toBe(20);
    expect(underBudget).toBeGreaterThanOrEqual(19);
    console.info(
      `[T030] ordenamientos: ${underBudget}/20 bajo 500 ms; mÃ¡s lento ${Math.max(...measurements).toFixed(1)} ms`
    );
  });
});

describe('T140 — rendimiento de la ampliación', () => {
  function seedContacts(count) {
    const contacts = Array.from({ length: count }, (_, index) => ({
      id: `con_${index}`,
      entity_id: `cli_${index}`,
      name: `Contacto ${index}`,
      role: 'Compras',
      email: `contacto${index}@example.com`,
      phone: `+56 9 ${String(10000000 + index).slice(-8)}`,
      isPrimary: true,
      createdAt: '2026-11-03T12:00:00.000Z',
      updatedAt: '2026-11-03T12:00:00.000Z'
    }));
    localStorage.setItem('erp_base_module:crmContacts', JSON.stringify(contacts));
    return contacts;
  }

  it('busca por contacto en 20 mediciones, 19 bajo 500 ms', () => {
    seedContacts(500);
    const measurements = [];
    for (let index = 0; index < 20; index += 1) {
      const target = (index * 23) % 500;
      const start = performance.now();
      const input = qs('global-search-input');
      input.value = `contacto${target}@example.com`;
      input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      measurements.push(performance.now() - start);
      expect(qs('search-results-list').textContent).toContain(`Cliente Industrial ${String(target).padStart(3, '0')}`);
    }
    const underBudget = measurements.filter((value) => value < 500).length;
    expect(underBudget).toBeGreaterThanOrEqual(19);
    console.info(`[T140] búsqueda por contacto: ${underBudget}/20 bajo 500 ms`);
  });

  it('recalcula el panel con 200 actividades en 20 mediciones, 19 bajo 500 ms', () => {
    const iso = (offset) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    };
    const activities = Array.from({ length: 200 }, (_, index) => ({
      id: `act_${index}`,
      entity_id: `cli_${index % 500}`,
      type: 'tarea',
      subject: `Tarea ${index}`,
      dueDate: index % 2 === 0 ? iso(-1) : iso(0),
      owner: 'Ejecutivo A',
      status: 'pendiente',
      createdAt: '2026-11-03T12:00:00.000Z',
      updatedAt: '2026-11-03T12:00:00.000Z'
    }));
    localStorage.setItem('erp_base_module:crmActivities', JSON.stringify(activities));
    const measurements = [];
    for (let index = 0; index < 20; index += 1) {
      const start = performance.now();
      qs('nav-dashboard').click();
      measurements.push(performance.now() - start);
      expect(qs('stat-activities-overdue').textContent).toBe('100');
    }
    const underBudget = measurements.filter((value) => value < 500).length;
    expect(underBudget).toBeGreaterThanOrEqual(19);
    console.info(`[T140] panel con actividades: ${underBudget}/20 bajo 500 ms`);
  });

  it('construye un timeline de 400 eventos en 20 mediciones, 19 bajo 500 ms', async () => {
    const { buildTimeline } = await import('../../src/crm-timeline.js');
    const activityList = Array.from({ length: 300 }, (_, index) => ({
      id: `act_${index}`,
      entity_id: 'cli_1',
      type: 'llamada',
      subject: `Llamada ${index}`,
      dueDate: `2026-11-${String((index % 28) + 1).padStart(2, '0')}`,
      owner: 'Ejecutivo A',
      status: 'pendiente'
    }));
    const ticketList = Array.from({ length: 100 }, (_, index) => ({
      id: `tkt_${index}`,
      entity_id: 'cli_1',
      reason: 'soporte',
      description: 'Falla',
      status: 'En proceso',
      createdAt: `2026-11-${String((index % 28) + 1).padStart(2, '0')}T10:00:00.000Z`
    }));
    const measurements = [];
    for (let index = 0; index < 20; index += 1) {
      const start = performance.now();
      const events = buildTimeline({ activities: activityList, tickets: ticketList, entityId: 'cli_1' });
      measurements.push(performance.now() - start);
      expect(events.length).toBe(400);
    }
    const underBudget = measurements.filter((value) => value < 500).length;
    expect(underBudget).toBeGreaterThanOrEqual(19);
    console.info(`[T140] timeline: ${underBudget}/20 bajo 500 ms`);
  });
});

describe('T033 — rendimiento de la bandeja con 1000 tickets', () => {
  it('abre, filtra y ordena 20 veces con 19 mediciones bajo 500 ms', async () => {
    const clients = buildClients();
    const tickets = Array.from({ length: 1000 }, (_, index) => ({
      id: `tkt_${index}`,
      folio: `TKT-2026-${String(index + 1).padStart(4, '0')}`,
      entity_id: `cli_${index % CLIENTS}`,
      contactId: null,
      requesterName: null,
      requesterEmail: null,
      requesterPhone: null,
      subject: `Ticket de soporte ${String(index).padStart(4, '0')}`,
      description: 'Falla reportada por el cliente',
      productId: null,
      productName: 'Compresor industrial',
      equipmentReference: null,
      warrantyEndsAt: null,
      documentId: null,
      reason: 'soporte',
      channel: 'Teléfono',
      priority: ['Alta', 'Media', 'Baja'][index % 3],
      status: ['Nuevo', 'En proceso', 'En espera', 'Resuelto', 'Cerrado'][index % 5],
      assignee: ['Técnico A', 'Técnico B', 'Técnico C', null][index % 4],
      team: null,
      slaDueAt: null,
      firstResponseAt: null,
      resolutionSummary: index % 5 >= 3 ? 'Solución aplicada' : null,
      resolvedAt: index % 5 >= 3 ? '2026-11-10T10:00:00.000Z' : null,
      closedAt: index % 5 === 4 ? '2026-11-11T10:00:00.000Z' : null,
      satisfactionScore: index % 5 >= 3 ? (index % 5) + 2 : null,
      satisfactionComment: null,
      history: [{ id: `tkt_${index}:1`, at: '2026-11-01T10:00:00.000Z', type: 'creacion', actor: 'Sistema' }],
      legacyResolutionIncomplete: undefined,
      createdAt: `2026-11-${String((index % 28) + 1).padStart(2, '0')}T10:00:00.000Z`,
      updatedAt: '2026-11-01T10:00:00.000Z'
    }));

    dom.window.close();
    dom = new JSDOM(html, { url: 'http://localhost/' });
    const w = dom.window;
    globalThis.window = w;
    globalThis.document = w.document;
    globalThis.localStorage = w.localStorage;
    globalThis.alert = vi.fn();
    globalThis.confirm = vi.fn(() => true);
    w.scrollTo = vi.fn();
    w.localStorage.clear();
    w.localStorage.setItem('erp_base_module:entities', JSON.stringify(clients));
    w.localStorage.setItem('erp_base_module:tickets', JSON.stringify(tickets));
    w.localStorage.setItem('erp_base_module:schemaVersion', JSON.stringify({ schemaVersion: 4 }));
    vi.resetModules();
    const { boot } = await import('../../src/app.js');
    await boot();

    const snapshotBefore = storageSnapshot();
    const measurements = [];
    for (let index = 0; index < 20; index += 1) {
      const start = performance.now();
      if (index % 3 === 0) {
        qs('nav-tickets').click();
      } else if (index % 3 === 1) {
        qs('ticket-filter-priority').value = index % 2 === 0 ? 'Alta' : 'Baja';
        qs('ticket-filter-priority').dispatchEvent(new w.Event('change', { bubbles: true }));
      } else {
        qs('ticket-sort').value = index % 2 === 0 ? 'sla' : 'recent';
        qs('ticket-sort').dispatchEvent(new w.Event('change', { bubbles: true }));
      }
      measurements.push(performance.now() - start);
      expect(qs('tickets-table').querySelectorAll('tbody tr[data-ticket-id]').length).toBeGreaterThan(0);
    }
    const underBudget = measurements.filter((value) => value < 500).length;
    expect(measurements.length).toBe(20);
    expect(underBudget).toBeGreaterThanOrEqual(19);
    expect(storageSnapshot()).toEqual(snapshotBefore);
    console.info(
      `[T033] bandeja 1000 tickets: ${underBudget}/20 bajo 500 ms; más lenta ${Math.max(...measurements).toFixed(1)} ms`
    );
  });
});
