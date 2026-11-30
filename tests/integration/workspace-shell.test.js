import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { normalizeConfig } from '../../src/module-config.js';
import { addEntity, addDocument, loadEntities, loadDocuments } from '../../src/storage.js';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles.css'), 'utf8');

let dom;

function qs(id) {
  return document.getElementById(id);
}

function typeSearch(value = '') {
  const input = qs('global-search-input');
  input.value = value;
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
}

const brandedConfig = {
  moduleName: 'Sales Suite',
  theme: { accentColor: '#0f62fe' }
};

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
});

afterEach(() => {
  dom.window.close();
});

async function bootWith(configOverride) {
  vi.resetModules();
  const { initApp } = await import('../../src/app.js');
  await initApp(normalizeConfig(configOverride));
}

describe('User Story 13 - branded ERP workspace shell', () => {
  it('shows a top bar with a derived SVG logo and a brand distinct from the view title', async () => {
    await bootWith(brandedConfig);
    expect(qs('logo-mark').querySelector('svg')).not.toBeNull();
    const brand = qs('brand-name').textContent.trim();
    expect(brand).not.toBe('');
    expect(brand).not.toBe(qs('dashboard-heading').textContent.trim());

    qs('nav-entities').click();
    expect(qs('logo-mark').querySelector('svg')).not.toBeNull();

    qs('nav-documents').click();
    typeSearch('');
    expect(qs('logo-mark').querySelector('svg')).not.toBeNull();
    expect(document.querySelector('.topbar .brand')).not.toBeNull();
  });

  it('derives the monogram letters from the module name', async () => {
    await bootWith(brandedConfig);
    const text = qs('logo-mark').querySelector('svg text').textContent;
    expect(text).toBe('SS');
  });

  it('offers sidebar module buttons using configured terminology', async () => {
    await bootWith(brandedConfig);
    expect(qs('nav-dashboard-label').textContent).toBe('Panel');
    expect(qs('nav-entities-label').textContent).toBe('Entidades');
    expect(qs('nav-documents-label').textContent).toBe('Documentos');
    expect(qs('nav-tickets-label').textContent).toBe('Tickets');
    expect(qs('nav-campaigns-label').textContent).toBe('Campañas');
    expect(qs('nav-search-label')).toBeNull();
    expect(document.querySelectorAll('.nav-module').length).toBe(5);
    expect([...document.querySelectorAll('.nav-section')].map((section) => section.dataset.module)).toEqual([
      'entities',
      'documents'
    ]);
    expect(document.querySelectorAll('.nav-subitem').length).toBe(4);
  });

  it('uses remapped terms on the sidebar for tailored modules', async () => {
    await bootWith({
      moduleName: 'Ventas',
      labels: { entity: 'Cliente', entities: 'Clientes', document: 'Pedido de Venta', documents: 'Pedidos de Venta' }
    });
    expect(qs('nav-entities-label').textContent).toBe('Clientes');
    expect(qs('nav-documents-label').textContent).toBe('Pedidos de Venta');
  });

  it('keeps every module button labeled for accessible icon-rail collapse', async () => {
    await bootWith(undefined);
    document.querySelectorAll('.nav-module, .nav-section').forEach((btn) => {
      expect(btn.querySelector('.nav-label')).not.toBeNull();
      expect(btn.querySelector('.nav-label').textContent.length).toBeGreaterThan(0);
    });
  });

  it('highlights the active module while navigating between all screens', async () => {
    await bootWith(undefined);
    const activeId = () => document.querySelector('[aria-current="page"]').id;

    expect(activeId()).toBe('nav-dashboard');

    qs('nav-entities').click();
    expect(activeId()).toBe('nav-entities');
    expect(qs('view-entities').hidden).toBe(false);

    qs('nav-documents').click();
    expect(activeId()).toBe('nav-documents');
    expect(qs('view-documents').hidden).toBe(false);

    typeSearch('');
    expect(activeId()).toBe('global-search-input');
    expect(qs('view-search').hidden).toBe(false);

    qs('nav-dashboard').click();
    expect(activeId()).toBe('nav-dashboard');
    expect(qs('view-dashboard').hidden).toBe(false);
  });

  it('keeps a single aria-current and expands only the active module group', async () => {
    await bootWith(undefined);
    const currents = () => [...document.querySelectorAll('[aria-current="page"]')];

    expect(currents()).toHaveLength(1);
    expect(currents()[0].id).toBe('nav-dashboard');

    qs('nav-entities').click();
    expect(currents()).toHaveLength(1);
    expect(currents()[0].id).toBe('nav-entities');
    expect(qs('nav-section-entities').getAttribute('aria-expanded')).toBe('true');
    expect(qs('nav-section-entities').classList.contains('active')).toBe(false);
    expect(qs('nav-section-entities').classList.contains('is-current')).toBe(false);
    expect(qs('nav-section-entities').hasAttribute('aria-current')).toBe(false);
    expect(qs('nav-submenu-entities').hidden).toBe(false);
    expect(qs('nav-section-documents').getAttribute('aria-expanded')).toBe('false');
    expect(qs('nav-submenu-documents').hidden).toBe(true);

    qs('nav-documents').click();
    expect(currents()).toHaveLength(1);
    expect(currents()[0].id).toBe('nav-documents');
    expect(qs('nav-section-documents').getAttribute('aria-expanded')).toBe('true');
    expect(qs('nav-section-documents').classList.contains('active')).toBe(false);
    expect(qs('nav-section-entities').getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps Papelera in the sidebar footer and uses 32px submenu rows', async () => {
    await bootWith(undefined);
    expect(qs('nav-trash').closest('.sidebar-footer')).not.toBeNull();
    expect(qs('nav-trash').closest('.side-nav')).not.toBeNull();
    expect(css).toMatch(/\.sidebar-footer\s*\{[^}]*border-top/);
    expect(css).toMatch(/\.nav-subitem\s*\{[^}]*min-height:\s*32px/);
    expect(css).toMatch(/\.nav-subitem\.active\s*\{[^}]*box-shadow:\s*inset 3px 0 0/);
  });

  it('preserves all stored data while navigating between modules', async () => {
    await bootWith(undefined);
    const entity = addEntity({ name: 'Acme', code: 'AC-001' });
    addDocument({ entityId: entity.entity_id, folio: 1001, startDate: '2026-08-01', endDate: '2026-08-05' });

    qs('nav-entities').click();
    qs('nav-documents').click();
    typeSearch('');
    qs('nav-dashboard').click();

    expect(loadEntities().length).toBe(1);
    expect(loadDocuments().length).toBe(1);
    expect(loadEntities()[0].name).toBe('Acme');
  });

  it('applies the configured accent color to the document root', async () => {
    await bootWith(brandedConfig);
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#0f62fe');
  });

  it('falls back to the default accent when the color is invalid', async () => {
    await bootWith({ moduleName: 'X', theme: { accentColor: 'not-a-color' } });
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#2563eb');
  });
});
