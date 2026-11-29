import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { normalizeConfig } from '../../src/module-config.js';
import { addEntity, addDocument } from '../../src/storage.js';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

const CRM_CONFIG = {
  moduleName: 'CRM - Clientes y Oportunidades',
  labels: { entity: 'Cliente', entities: 'Clientes', document: 'Oportunidad', documents: 'Oportunidades' }
};

let dom;

function qs(id) {
  return document.getElementById(id);
}

function snapshot() {
  return Object.keys(localStorage)
    .sort()
    .map((key) => [key, localStorage.getItem(key)]);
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
  vi.resetModules();
});

afterEach(() => {
  dom.window.close();
});

describe('SC-UX-006 — paridad de localStorage', () => {
  it('navegar, ordenar, filtrar y consultar el panel no cambia claves ni schemaVersion', async () => {
    const { initApp } = await import('../../src/app.js');
    await initApp(normalizeConfig(CRM_CONFIG));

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
      folio: 3001,
      opportunityTitle: 'Compresor industrial',
      opportunityOwner: 'Ejecutivo A',
      totalAmount: 8500000,
      currency: 'CLP',
      startDate: '2026-11-02',
      endDate: '2026-11-30',
      status: 'Nueva'
    });

    const keysBefore = Object.keys(localStorage).sort();
    const before = snapshot();

    qs('nav-entities').click();
    qs('client-list-items').querySelector('th button[data-sort="name"]').click();

    qs('nav-documents').click();
    qs('opportunity-list-items').querySelector('th button[data-sort="folio"]').click();

    const input = qs('global-search-input');
    input.value = 'CLI';
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    qs('toggle-filters').click();
    const category = qs('search-filter-category');
    if (category && category.options.length > 1) {
      category.value = category.options[1].value;
      category.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    }
    qs('clear-filters').click();

    qs('nav-dashboard').click();

    expect(Object.keys(localStorage).sort()).toEqual(keysBefore);
    expect(snapshot()).toEqual(before);
    expect(JSON.parse(localStorage.getItem('erp_base_module:schemaVersion')).schemaVersion).toBe(4);
  });
});
