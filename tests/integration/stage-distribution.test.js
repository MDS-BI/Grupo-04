import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'node:fs';

let dom;

beforeEach(() => {
  vi.resetModules();
  dom = new JSDOM(fs.readFileSync('index.html', 'utf8'), { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  window.scrollTo = vi.fn();
  globalThis.confirm = vi.fn(() => true);
});

afterEach(() => dom.window.close());

const STATUSES = ['Nueva', 'Contactada', 'Propuesta', 'Negociación', 'Ganada', 'Perdida'];

async function bootApp() {
  const { boot } = await import('../../src/app.js');
  await boot();
}

function seedEntities(documents) {
  const entities = [
    {
      id: 'ent_1',
      entity_id: 'cli_001',
      name: 'Empresa Demo',
      code: 'CLI-DEMO-001',
      category: 'Activo',
      accountOwner: 'Ejecutivo A',
      acquisitionSource: 'Referido'
    }
  ];
  const base = {
    entity_id: 'cli_001',
    series: 'OPP',
    opportunityOwner: 'Ejecutivo A',
    currency: 'CLP',
    startDate: '2026-11-02',
    endDate: '2026-11-30'
  };
  const rows = documents.map((document, index) => ({
    ...base,
    id: `doc_${index + 1}`,
    folio: 2001 + index,
    opportunityTitle: `Oportunidad ${index + 1}`,
    ...document
  }));
  localStorage.setItem('erp_base_module:entities', JSON.stringify(entities));
  localStorage.setItem('erp_base_module:documents', JSON.stringify(rows));
  localStorage.setItem('erp_base_module:schemaVersion', JSON.stringify({ schemaVersion: 4 }));
  return rows;
}

async function renderDashboardWith(documents) {
  await bootApp();
  const rows = seedEntities(documents);
  document.getElementById('nav-dashboard').click();
  return rows;
}

function stageRows() {
  return [...document.querySelectorAll('#stage-distribution .stage-row')];
}

function distribution() {
  return document.getElementById('stage-distribution');
}

it('renders one row per lifecycle status, including zeros, in lifecycle order', async () => {
  await renderDashboardWith([
    { totalAmount: 100000, status: 'Nueva' },
    { totalAmount: 250000, status: 'Nueva' },
    { totalAmount: 50000, status: 'Ganada' }
  ]);

  expect(distribution().hidden).toBe(false);
  expect(distribution().dataset.mode).toBe('rows');
  const rows = stageRows();
  expect(rows).toHaveLength(6);
  expect(rows.map((row) => row.querySelector('.stage-row__label').textContent)).toEqual(STATUSES);
  expect(rows.map((row) => row.querySelector('.stage-row__count').textContent)).toEqual(['2', '0', '0', '0', '1', '0']);
  expect(rows[0].querySelector('.stage-row__amount').textContent).toContain('350.000');
  expect(rows[4].querySelector('.stage-row__amount').textContent).toContain('50.000');
});

it('shows the informative empty state when there are no open opportunities', async () => {
  await renderDashboardWith([]);

  expect(distribution().hidden).toBe(false);
  expect(distribution().dataset.mode).toBe('empty');
  expect(stageRows()).toHaveLength(0);
  expect(distribution().textContent).toContain('Sin oportunidades abiertas');
  expect(distribution().textContent).not.toContain('NaN');
  const icon = distribution().querySelector('svg');
  expect(icon).not.toBeNull();
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(distribution().querySelector('button')).toBeNull();
  expect(distribution().querySelector('.empty-state__cta')).toBeNull();
});

it('treats closed-only pipelines as empty', async () => {
  await renderDashboardWith([{ totalAmount: 50000, status: 'Ganada' }]);
  expect(distribution().dataset.mode).toBe('empty');
  expect(distribution().textContent).toContain('Sin oportunidades abiertas');
});

it('sizes each bar proportionally to the count over the total', async () => {
  await renderDashboardWith([
    { totalAmount: 100000, status: 'Nueva' },
    { totalAmount: 250000, status: 'Nueva' },
    { totalAmount: 50000, status: 'Ganada' }
  ]);

  const bars = stageRows().map((row) => row.querySelector('.stage-bar'));
  bars.forEach((bar) => expect(bar.getAttribute('aria-hidden')).toBe('true'));
  expect(parseFloat(bars[0].style.width)).toBeGreaterThan(60);
  expect(parseFloat(bars[0].style.width)).toBeLessThan(70);
  expect(bars[1].style.width).toBe('0%');
  expect(parseFloat(bars[4].style.width)).toBeGreaterThan(30);
  expect(parseFloat(bars[4].style.width)).toBeLessThan(40);
});

it('matches the commercial board figures in the same render', async () => {
  await renderDashboardWith([
    { totalAmount: 100000, status: 'Nueva' },
    { totalAmount: 250000, status: 'Nueva' },
    { totalAmount: 75000, status: 'Contactada' },
    { totalAmount: 50000, status: 'Ganada' }
  ]);

  const rows = stageRows();
  const columns = [...document.querySelectorAll('#commercial-columns .commercial-column')];
  expect(columns).toHaveLength(rows.length);
  rows.forEach((row, index) => {
    const status = row.querySelector('.stage-row__label').textContent;
    const count = row.querySelector('.stage-row__count').textContent;
    const amount = row.querySelector('.stage-row__amount').textContent;
    expect(columns[index].querySelector('h3').textContent).toBe(`${status} · ${count}`);
    expect(columns[index].querySelector('p').textContent).toBe(amount);
  });
});

it('recalculates after an opportunity changes stage', async () => {
  const rows = await renderDashboardWith([
    { totalAmount: 100000, status: 'Nueva' },
    { totalAmount: 250000, status: 'Nueva' },
    { totalAmount: 50000, status: 'Ganada' }
  ]);

  const storage = await import('../../src/storage.js');
  storage.updateDocument(rows[0].id, { status: 'Contactada' });
  document.getElementById('nav-dashboard').click();

  expect(stageRows().map((row) => row.querySelector('.stage-row__count').textContent)).toEqual([
    '1',
    '1',
    '0',
    '0',
    '1',
    '0'
  ]);
});

it('stays hidden while the dashboard has no records at all', async () => {
  await bootApp();
  document.getElementById('nav-dashboard').click();
  expect(distribution().hidden).toBe(true);
  expect(document.getElementById('dashboard-empty-state').hidden).toBe(false);
});
