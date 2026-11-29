import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { loadEntities } from '../../src/storage.js';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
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

function qs(id) {
  return document.getElementById(id);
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
  vi.resetModules();
  const { initApp } = await import('../../src/app.js');
  const { normalizeConfig } = await import('../../src/module-config.js');
  await initApp(normalizeConfig(undefined));
});

afterEach(() => {
  dom.window.close();
});

describe('User Story 1 - create and organize entities', () => {
  it('creates a new entity that appears in storage and the edit selector', () => {
    qs('nav-entities').click();
    expect(qs('view-entities').hidden).toBe(false);
    qs('name').value = 'Acme';
    qs('code').value = 'AC-001';
    qs('entity-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    const all = loadEntities();
    expect(all.length).toBe(1);
    expect(all[0].name).toBe('Acme');
    expect(all[0].code).toBe('AC-001');
    expect(all[0].entity_id).toBeDefined();
    const select = qs('edit-entity');
    expect([...select.options].map((o) => o.textContent)).toContain('Acme — AC-001');
  });

  it('persists ERP identity and commercial fields entered through the form', () => {
    qs('nav-entities').click();
    qs('name').value = 'Acme';
    qs('code').value = 'AC-001';
    qs('taxId').value = 'RFC800101AB1';
    qs('email').value = 'ventas@acme.mx';
    qs('phone').value = '555-1234';
    qs('address').value = 'Av. Reforma 100';
    qs('creditLimit').value = '50000';
    qs('paymentTerms').value = 'neto 30';
    qs('entity-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    const saved = loadEntities()[0];
    expect(saved.taxId).toBe('RFC800101AB1');
    expect(saved.email).toBe('ventas@acme.mx');
    expect(saved.phone).toBe('555-1234');
    expect(saved.address).toBe('Av. Reforma 100');
    expect(saved.creditLimit).toBe(50000);
    expect(saved.paymentTerms).toBe('neto 30');
  });

  it('rejects a malformed email with an explanation', () => {
    qs('nav-entities').click();
    qs('name').value = 'Acme';
    qs('code').value = 'AC-001';
    qs('email').value = 'no-es-correo';
    qs('entity-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(loadEntities().length).toBe(0);
    expect(qs('error-email').textContent).toContain('correo electrónico');
  });

  it('prevents saving when required information is blank and explains what is needed', () => {
    qs('nav-entities').click();
    qs('name').value = '';
    qs('code').value = '';
    qs('entity-form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(loadEntities().length).toBe(0);
    expect(qs('error-name').textContent).toContain('obligatorio');
    expect(qs('error-code').textContent).toContain('obligatorio');
  });
});

describe('US-UI-05 — formulario de clientes en dos columnas (005)', () => {
  it('agrupa los siete campos en .form-grid con Descripción a todo el ancho', () => {
    qs('nav-entities').click();

    const grid = qs('entity-form').querySelector('.form-grid');
    expect(grid).not.toBeNull();
    const fields = [...grid.children].filter((child) => child.querySelector('input, select, textarea'));
    expect(fields.map((field) => field.querySelector('input, select, textarea').id)).toEqual([
      'name',
      'code',
      'category',
      'targetDate',
      'email',
      'phone',
      'description'
    ]);
    expect(fields.at(-1).classList.contains('form-grid__full')).toBe(true);
    expect(qs('entity-base-commercial').closest('.form-grid')).toBeNull();
    expect(qs('entity-custom-fields').closest('.form-grid')).toBeNull();
  });

  it('marca los obligatorios con .required-mark decorativo y conserva aria-required', () => {
    qs('nav-entities').click();

    for (const id of ['name', 'code', 'category']) {
      const label = document.querySelector(`label[for="${id}"]`);
      const mark = label.querySelector('.required-mark');
      expect(mark).not.toBeNull();
      expect(mark.textContent).toBe('*');
      expect(mark.getAttribute('aria-hidden')).toBe('true');
      expect(qs(id).getAttribute('aria-required')).toBe('true');
    }
  });

  it('la primera opción de Tipo es descriptiva y conserva el valor vacío en el perfil CRM', async () => {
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
    vi.resetModules();
    const { initApp } = await import('../../src/app.js');
    const { normalizeConfig, userConfig } = await import('../../src/module-config.js');
    await initApp(normalizeConfig(userConfig));
    qs('nav-entities').click();

    const select = qs('category');
    expect(select.tagName).toBe('SELECT');
    expect(select.options[0].textContent).toBe('Seleccionar tipo…');
    expect(select.options[0].value).toBe('');
    expect(select.getAttribute('aria-required')).toBe('true');
  });

  it('declara la grilla de dos columnas, el ancho completo y el asterisco en CSS', () => {
    expect(cssRule('.form-grid')).toMatch(/display:\s*grid/);
    expect(cssRule('.form-grid')).toMatch(/grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(cssRule('.form-grid')).toMatch(/gap:\s*var\(--space-4\)/);
    expect(cssRule('.form-grid__full')).toMatch(/grid-column:\s*1 \/ -1/);
    expect(cssRule('.required-mark')).toMatch(/color:\s*var\(--required-mark\)/);
    expect(css).toMatch(/--required-mark:\s*#f87171/i);
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*\.form-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/
    );
  });
});
