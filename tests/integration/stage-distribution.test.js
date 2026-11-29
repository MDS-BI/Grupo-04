import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles.css'), 'utf8');

/** Declaraciones de todas las reglas cuyo selector incluye `selector`. */
function cssRule(selector) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = [];
  const pattern = /([^{}]+)\{([^}]*)\}/g;
  let match = pattern.exec(source);
  while (match) {
    const selectors = match[1].split(',').map((item) => item.trim());
    if (selectors.includes(selector)) blocks.push(match[2]);
    match = pattern.exec(source);
  }
  return blocks.join('\n');
}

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

it('sizes each bar proportionally to the amount over the maximum inside its track', async () => {
  await renderDashboardWith([
    { totalAmount: 8500000, status: 'Negociación' },
    { totalAmount: 3200000, status: 'Nueva' },
    { totalAmount: 12400000, status: 'Ganada' }
  ]);

  const rows = stageRows();
  const labels = rows.map((row) => row.querySelector('.stage-row__label').textContent);
  const bars = rows.map((row) => row.querySelector('.stage-bar'));

  bars.forEach((bar, index) => {
    expect(bar).not.toBeNull();
    expect(bar.getAttribute('aria-hidden')).toBe('true');
    expect(bar.parentElement.classList.contains('stage-bar-track')).toBe(true);
    expect(bar.parentElement.parentElement).toBe(rows[index]);
  });

  const widthOf = (status) => parseFloat(bars[labels.indexOf(status)].style.width);
  expect(widthOf('Ganada')).toBe(100);
  expect(Math.abs(widthOf('Negociación') - (8500000 / 12400000) * 100)).toBeLessThanOrEqual(2);
  expect(Math.abs(widthOf('Nueva') - (3200000 / 12400000) * 100)).toBeLessThanOrEqual(2);
  expect(widthOf('Perdida')).toBe(0);
});

it('marks each bar with its lifecycle result', async () => {
  await renderDashboardWith([
    { totalAmount: 100000, status: 'Nueva' },
    { totalAmount: 200000, status: 'Ganada' },
    { totalAmount: 50000, status: 'Perdida' }
  ]);

  const resultByStatus = new Map(
    stageRows().map((row) => [
      row.querySelector('.stage-row__label').textContent,
      row.querySelector('.stage-bar').dataset.result
    ])
  );
  expect(resultByStatus.get('Nueva')).toBe('open');
  expect(resultByStatus.get('Negociación')).toBe('open');
  expect(resultByStatus.get('Ganada')).toBe('won');
  expect(resultByStatus.get('Perdida')).toBe('lost');
});

it('keeps every bar at 0 % when the maximum amount is zero and keeps the empty state', async () => {
  await renderDashboardWith([
    { totalAmount: 0, status: 'Nueva' },
    { totalAmount: 0, status: 'Ganada' }
  ]);

  expect(distribution().dataset.mode).toBe('rows');
  const bars = stageRows().map((row) => row.querySelector('.stage-bar'));
  expect(bars).toHaveLength(6);
  bars.forEach((bar) => expect(bar.style.width).toBe('0%'));
  expect(distribution().textContent).not.toContain('NaN');
  expect(distribution().textContent).not.toContain('Infinity');

  dom.window.close();
  dom = new JSDOM(fs.readFileSync('index.html', 'utf8'), { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  window.scrollTo = vi.fn();
  globalThis.confirm = vi.fn(() => true);
  vi.resetModules();
  await bootApp();
  document.getElementById('nav-dashboard').click();
  expect(distribution().dataset.mode).toBe('empty');
  expect(distribution().textContent).toContain('Sin oportunidades abiertas');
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

it('declares the track, the result colours and the critical KPI rail in CSS', () => {
  expect(cssRule('.stage-bar-track')).toMatch(/width:\s*100%/);
  expect(cssRule(".stage-bar[data-result='open']")).toMatch(/background:\s*var\(--chart-open\)/);
  expect(cssRule(".stage-bar[data-result='won']")).toMatch(/background:\s*var\(--chart-won\)/);
  expect(cssRule(".stage-bar[data-result='lost']")).toMatch(/background:\s*var\(--chart-lost\)/);
  expect(cssRule(".kpi[data-critical='true']")).toMatch(
    /border-left:\s*var\(--stage-rail\) solid var\(--kpi-alert-border\)/
  );
  expect(cssRule(".kpi[data-critical='true'] .kpi__value")).toMatch(/color:\s*var\(--kpi-alert-text\)/);
  expect(cssRule('.kpi:not([data-critical]) .kpi__value:not(.kpi__value--missing)')).toMatch(/color:\s*var\(--text\)/);
});
