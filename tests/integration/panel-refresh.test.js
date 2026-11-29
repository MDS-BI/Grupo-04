import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { normalizeConfig } from '../../src/module-config.js';
import { addEntity, addDocument } from '../../src/storage.js';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

let dom;

function qs(id) {
  return document.getElementById(id);
}

beforeEach(() => {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
  globalThis.alert = vi.fn();
  globalThis.confirm = vi.fn(() => true);
  w.scrollTo = vi.fn();
  w.localStorage.clear();
});

afterEach(() => {
  dom.window.close();
});

async function bootWith(configOverride) {
  vi.resetModules();
  const { initApp } = await import('../../src/app.js');
  await initApp(normalizeConfig(configOverride));
}

const brandedConfig = {
  moduleName: 'CRM - Clientes y Oportunidades',
  labels: { entity: 'Cliente', entities: 'Clientes', document: 'Oportunidad', documents: 'Oportunidades' }
};

describe('US1 - cabecera y título de vista', () => {
  it('keeps #brand-name distinct from the view <h1> on every screen', async () => {
    await bootWith(brandedConfig);
    const heading = qs('dashboard-heading').textContent.trim();
    const brand = qs('brand-name').textContent.trim();
    expect(brand).not.toBe('');
    expect(brand).not.toBe(heading);
    expect(heading).toBe('CRM - Clientes y Oportunidades');

    qs('nav-entities').click();
    expect(qs('brand-name').textContent.trim()).not.toBe(
      document.querySelector('#view-entities h1').textContent.trim()
    );

    qs('nav-documents').click();
    expect(qs('brand-name').textContent.trim()).not.toBe(
      document.querySelector('#view-documents h1').textContent.trim()
    );
  });

  it('keeps the full module name in document.title', async () => {
    await bootWith(brandedConfig);
    expect(document.title).toBe('CRM - Clientes y Oportunidades');
  });
});

function seedOpenOpportunity(totalAmount = 1234567) {
  const client = addEntity({
    name: 'Empresa Demo',
    code: 'CLI-DEMO-001',
    category: 'Activo',
    accountOwner: 'Ejecutivo A',
    acquisitionSource: 'Referido'
  });
  addDocument({
    entityId: client.entity_id,
    series: 'OPP',
    folio: 1,
    opportunityTitle: 'Oportunidad demo',
    opportunityOwner: 'Ejecutivo A',
    totalAmount,
    currency: 'CLP',
    startDate: '2026-11-02',
    endDate: '2026-11-30',
    status: 'Nueva'
  });
}

describe('US4 - grilla de KPIs, montos CLP y badges', () => {
  it('uses .kpi-grid with eight main cards and six support cards', async () => {
    await bootWith(brandedConfig);
    seedOpenOpportunity();
    qs('nav-dashboard').click();

    const crmGrid = qs('crm-stat-grid');
    expect(crmGrid.classList.contains('kpi-grid')).toBe(true);
    expect(crmGrid.querySelectorAll('.kpi')).toHaveLength(8);

    const support = qs('support-stat-grid');
    const supportGrid = support.querySelector('.kpi-grid');
    expect(supportGrid).not.toBeNull();
    expect(supportGrid.querySelectorAll('.kpi')).toHaveLength(6);

    expect(document.querySelectorAll('#crm-stat-grid .stat-card, #support-stat-grid .stat-card')).toHaveLength(0);
    document.querySelectorAll('.kpi').forEach((kpi) => {
      expect(kpi.getAttribute('style')).toBeNull();
    });
  });

  it('formats the open amount in CLP with thousands separator', async () => {
    await bootWith(brandedConfig);
    seedOpenOpportunity(1234567);
    qs('nav-dashboard').click();
    expect(qs('stat-open-amount').textContent).toBe('$1.234.567');
  });

  it('marks missing KPI values with .kpi__value--missing and no tabular nums', async () => {
    await bootWith(brandedConfig);
    qs('nav-dashboard').click();

    for (const id of ['stat-close-rate', 'stat-avg-resolution', 'stat-sla-compliance', 'stat-avg-satisfaction']) {
      const value = qs(id);
      expect(value.textContent).toBe('Sin datos');
      expect(value.classList.contains('kpi__value--missing')).toBe(true);
      expect(value.style.fontVariantNumeric).toBe('');
    }
  });

  it('renders priorities as three labeled badges with counts', async () => {
    await bootWith(brandedConfig);
    qs('nav-dashboard').click();

    const badges = [...document.querySelectorAll('#stat-priority-distribution .priority-badge')];
    expect(badges.map((badge) => badge.dataset.priority)).toEqual(['Alta', 'Media', 'Baja']);
    expect(badges.map((badge) => badge.querySelector('.priority-badge__count').textContent)).toEqual(['0', '0', '0']);
    expect(badges[0].textContent).toContain('Alta');
  });
});

describe('US4 - acciones rápidas', () => {
  const ids = ['action-new-entity', 'action-new-document', 'action-open-entities', 'action-find'];

  it('renders four interactive action cards with icons and direct microcopy', async () => {
    await bootWith(brandedConfig);

    for (const id of ids) {
      const action = qs(id);
      expect(action.tagName).toBe('BUTTON');
      expect(action.getAttribute('type')).toBe('button');
      expect(action.classList.contains('action-card')).toBe(true);
      const icon = action.querySelector('svg');
      expect(icon).not.toBeNull();
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(action.textContent).not.toContain('Registrar un registro de');
    }

    expect(qs('action-new-entity-title').textContent).toBe('Crear cliente');
    expect(qs('action-new-document-title').textContent).toBe('Registrar oportunidad');
    expect(qs('action-open-entities-title').textContent).toBe('Abrir clientes');
    expect(qs('action-find-title').textContent).toBe('Buscar registros');
  });

  it('opens drawers and views without modifying localStorage', async () => {
    await bootWith(brandedConfig);
    const snapshot = () =>
      JSON.stringify(
        Object.keys(localStorage)
          .sort()
          .map((key) => [key, localStorage.getItem(key)])
      );
    const before = snapshot();

    qs('action-new-entity').click();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    qs('action-new-document').click();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    qs('action-open-entities').click();
    expect(qs('view-entities').hidden).toBe(false);

    qs('action-find').click();
    expect(qs('view-search').hidden).toBe(false);
    expect(snapshot()).toBe(before);
  });
});
