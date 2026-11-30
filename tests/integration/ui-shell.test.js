import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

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
let storage;

function qs(id) {
  return document.getElementById(id);
}

function pressEscape() {
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}

function typeSearch(value) {
  const input = qs('global-search-input');
  input.value = value;
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
}

function activeNavigation() {
  return [...document.querySelectorAll('[aria-current="page"]')];
}

function drawer() {
  return document.querySelector('#overlay-root [role="dialog"][data-variant="drawer"]');
}

async function startDom() {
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
  const { boot } = await import('../../src/app.js');
  await boot();
  storage = await import('../../src/storage.js');
}

function seed() {
  const client = storage.addEntity({
    name: 'Empresa Demo 1',
    code: 'CLI-DEMO-003',
    category: 'Prospecto',
    accountOwner: 'Ejecutivo A',
    acquisitionSource: 'Referido'
  });
  storage.addEntity({
    name: 'Empresa Demo 2',
    code: 'CLI-DEMO-004',
    category: 'Activo',
    accountOwner: 'Ejecutivo B',
    acquisitionSource: 'Sitio web'
  });
  storage.addDocument({
    entityId: client.entity_id,
    series: 'OPP',
    folio: 3001,
    startDate: '2026-11-02',
    endDate: '2026-11-30',
    totalAmount: 8500000,
    currency: 'CLP',
    status: 'Nueva',
    opportunityTitle: 'Adquisición de compresor industrial',
    opportunityOwner: 'Ejecutivo A'
  });
}

beforeEach(async () => {
  await startDom();
  seed();
});

afterEach(() => {
  dom.window.close();
});

describe('US-UX-01 — navegación y búsqueda global', () => {
  it('navega a #view-search al escribir en #global-search-input sin clic adicional', () => {
    expect(qs('view-dashboard').hidden).toBe(false);

    typeSearch('CLI-DEMO-003');

    expect(qs('view-search').hidden).toBe(false);
    expect(qs('view-dashboard').hidden).toBe(true);
    expect(qs('global-search-input').value).toBe('CLI-DEMO-003');
    expect(qs('search-results-list').textContent).toContain('Empresa Demo 1');
    expect(qs('search-hint').hidden).toBe(true);
  });

  it('conserva el criterio al navegar a otra vista y volver a la búsqueda', () => {
    typeSearch('demo');
    expect(qs('view-search').hidden).toBe(false);

    qs('nav-dashboard').click();
    expect(qs('view-dashboard').hidden).toBe(false);
    expect(qs('global-search-input').value).toBe('demo');

    qs('action-find').click();
    expect(qs('view-search').hidden).toBe(false);
    expect(qs('search-results-list').textContent).toContain('Empresa Demo 1');
  });

  it('sin criterio permanece en la vista con la pista, sin listar y sin borrar filtros', () => {
    typeSearch('cli');
    qs('search-filter-category').value = 'Prospecto';
    qs('search-filter-category').dispatchEvent(new dom.window.Event('change', { bubbles: true }));

    typeSearch('');

    expect(qs('view-search').hidden).toBe(false);
    expect(qs('search-hint').hidden).toBe(false);
    expect(qs('search-hint').textContent).toContain('Escribe para buscar');
    expect(qs('search-empty').hidden).toBe(true);
    expect(qs('search-results-list').children.length).toBe(0);
    expect(qs('search-opportunities-list').children.length).toBe(0);
    expect(qs('search-filter-category').value).toBe('Prospecto');
  });

  it('no existe #nav-search y la barra lateral contiene Panel, Clientes y Oportunidades', () => {
    expect(qs('nav-search')).toBeNull();
    expect(qs('nav-search-label')).toBeNull();

    const input = qs('global-search-input');
    expect(input.getAttribute('type')).toBe('search');
    expect(input.getAttribute('aria-label')).toMatch(/clientes/i);
    expect(input.getAttribute('aria-label')).toMatch(/oportunidades/i);

    expect(qs('nav-dashboard-label').textContent).toBe('Panel');
    expect(qs('nav-entities-label').textContent).toBe('Clientes');
    expect(qs('nav-documents-label').textContent).toBe('Oportunidades');
    expect(document.querySelector('aside.sidebar').textContent).not.toMatch(/\bBuscar\b/);
  });

  it('expone submenús con aria-expanded y aria-controls sin cambiar de vista', () => {
    const section = qs('nav-section-entities');
    const submenuId = section.getAttribute('aria-controls');
    const submenu = document.getElementById(submenuId);

    expect(section.tagName).toBe('BUTTON');
    expect(section.classList.contains('nav-section')).toBe(true);
    expect(submenu).not.toBeNull();
    expect(submenu.tagName).toBe('UL');
    expect(section.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.hidden).toBe(true);

    section.click();

    expect(section.getAttribute('aria-expanded')).toBe('true');
    expect(submenu.hidden).toBe(false);
    expect(qs('view-dashboard').hidden).toBe(false);

    section.click();

    expect(section.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.hidden).toBe(true);
    expect(qs('view-dashboard').hidden).toBe(false);
  });

  it('genera entradas con data-mode list|new y abre el drawer desde “Nuevo”', () => {
    const subitems = [...document.querySelectorAll('.nav-subitem[data-module][data-mode]')];
    expect(subitems.map((item) => `${item.dataset.module}:${item.dataset.mode}`)).toEqual([
      'entities:list',
      'entities:new',
      'documents:list',
      'documents:new'
    ]);
    expect(subitems.map((item) => item.textContent)).toEqual(['Listado', 'Nuevo', 'Listado', 'Nuevo']);
    expect(document.querySelector('aside.sidebar').textContent).not.toContain('Reportes');

    qs('nav-documents-new').click();

    expect(qs('view-documents').hidden).toBe(false);
    const panel = drawer();
    expect(panel).not.toBeNull();
    expect(panel.querySelector('#document-form')).not.toBeNull();
    expect(qs('document-id').value).toBe('');
    expect(document.activeElement).toBe(qs('document-entity'));

    pressEscape();

    expect(drawer()).toBeNull();
    expect(qs('document-form').closest('.card').parentElement).toBe(qs('view-documents'));
  });

  it('marca exactamente un elemento con aria-current="page" según vista y modo', () => {
    expect(activeNavigation().length).toBe(1);
    expect(activeNavigation()[0].id).toBe('nav-dashboard');

    qs('nav-entities').click();
    expect(qs('view-entities').hidden).toBe(false);
    expect(activeNavigation().length).toBe(1);
    expect(activeNavigation()[0].id).toBe('nav-entities');

    qs('nav-entities-new').click();
    expect(activeNavigation().length).toBe(1);
    expect(activeNavigation()[0].dataset.mode).toBe('new');

    pressEscape();

    expect(activeNavigation().length).toBe(1);
    expect(activeNavigation()[0].id).toBe('nav-entities');

    typeSearch('demo');

    expect(activeNavigation().length).toBe(1);
    expect(activeNavigation()[0].id).toBe('global-search-input');
  });

  it('abre “Nuevo cliente” desde #topbar-primary-action con formulario vacío y foco', () => {
    qs('topbar-primary-action').click();

    expect(qs('view-entities').hidden).toBe(false);
    const panel = drawer();
    expect(panel).not.toBeNull();
    expect(panel.querySelector('#entity-form')).not.toBeNull();
    expect(qs('entity-id').value).toBe('');
    expect(qs('name').value).toBe('');
    expect(document.activeElement).toBe(qs('name'));
  });

  it('pide confirmación con confirm-discard al navegar con cambios sin guardar', () => {
    qs('nav-entities-new').click();
    qs('name').value = 'Borrador sin guardar';
    qs('name').dispatchEvent(new dom.window.Event('input', { bubbles: true }));

    qs('nav-dashboard').click();

    const confirmDialog = qs('confirm-discard');
    expect(confirmDialog).not.toBeNull();
    expect(confirmDialog.getAttribute('role')).toBe('dialog');
    expect(confirmDialog.dataset.variant).toBe('modal');
    expect(confirmDialog.textContent).toContain('Descartar cambios');
    expect(confirmDialog.querySelector('[data-cancel-discard]').textContent).toBe('Seguir editando');
    expect(confirmDialog.querySelector('[data-confirm-discard]').textContent).toBe('Descartar');

    confirmDialog.querySelector('[data-cancel-discard]').click();

    expect(qs('confirm-discard')).toBeNull();
    expect(qs('name').value).toBe('Borrador sin guardar');
    expect(drawer()).not.toBeNull();
    expect(qs('view-entities').hidden).toBe(false);

    qs('nav-dashboard').click();
    qs('confirm-discard').querySelector('[data-confirm-discard]').click();

    expect(qs('confirm-discard')).toBeNull();
    expect(qs('view-dashboard').hidden).toBe(false);
    expect(drawer()).toBeNull();
    expect(globalThis.confirm).not.toHaveBeenCalled();
  });
});

describe('US-UI-01 — contraste, buscador, menú y contenedores (005)', () => {
  it('mantiene texto blanco con peso 600 en la acción primaria y en el ítem activo', () => {
    const onAccent = [...css.matchAll(/--on-accent:\s*(#[0-9a-fA-F]{3,6})/g)].map((match) => match[1].toLowerCase());
    expect(onAccent.length).toBeGreaterThanOrEqual(2);
    onAccent.forEach((value) => expect(value).toBe('#ffffff'));

    const primary = cssRule('.btn-primary');
    expect(primary).toMatch(/color:\s*var\(--on-accent\)/);
    expect(primary).toMatch(/font-weight:\s*var\(--weight-semibold\)/);

    const active = cssRule('.nav-module.active');
    expect(active).toMatch(/background:\s*var\(--accent\)/);
    expect(active).toMatch(/color:\s*var\(--on-accent\)/);
    expect(active).toMatch(/font-weight:\s*(600|var\(--weight-semibold\))/);

    expect(cssRule('.btn-primary:hover')).toMatch(/background:\s*var\(--accent-dark\)/);
    expect(cssRule('.nav-module.active:hover')).toMatch(/background:\s*var\(--accent-dark\)/);
    expect(cssRule('.nav-module.active:focus-visible')).toMatch(/background:\s*var\(--accent-dark\)/);
    expect(cssRule('.btn:disabled')).toMatch(/opacity/);
  });

  it('homogeneiza el menú lateral en 14 px, peso 500 y formato oración', () => {
    const module = cssRule('.nav-module');
    expect(module).toMatch(/font-size:\s*var\(--text-sm\)/);
    expect(module).toMatch(/font-weight:\s*(500|var\(--weight-medium\))/);
    expect(module).toMatch(/text-transform:\s*none/);
    expect(module).toMatch(/letter-spacing:\s*normal/);

    const label = cssRule('.nav-section .nav-label');
    expect(label).toMatch(/font-size:\s*var\(--text-sm\)/);
    expect(label).toMatch(/font-weight:\s*(500|var\(--weight-medium\))/);
    expect(label).toMatch(/text-transform:\s*none/);
    expect(label).toMatch(/letter-spacing:\s*normal/);
    expect(label).not.toMatch(/text-transform:\s*uppercase/);
  });

  it('integra el buscador en la cabecera oscura con texto claro y placeholder atenuado', () => {
    expect(css).toMatch(/--field-on-dark:\s*#111827/i);
    expect(css).toMatch(/--field-on-dark-border:\s*#334155/i);
    expect(css).toMatch(/--field-on-dark-text:\s*#f8fafc/i);
    expect(css).toMatch(/--field-on-dark-muted:\s*#94a3b8/i);

    const search = cssRule('.global-search');
    expect(search).toMatch(/background:\s*var\(--field-on-dark\)/);
    expect(search).toMatch(/border:\s*1px solid var\(--field-on-dark-border\)/);
    expect(search).toMatch(/height:\s*var\(--control-md\)/);

    const input = cssRule('#global-search-input');
    expect(input).toMatch(/background:\s*var\(--field-on-dark\)/);
    expect(input).toMatch(/color:\s*var\(--field-on-dark-text\)/);
    expect(input).toMatch(/height:\s*100%/);

    expect(cssRule('#global-search-input::placeholder')).toMatch(/color:\s*var\(--field-on-dark-muted\)/);
    expect(cssRule('.topbar :focus-visible')).toMatch(/outline:\s*2px solid var\(--focus-on-dark\)/);
  });

  it('normaliza contenedores: 1200 px estándar, ancho completo en Tickets y sin 720 px', () => {
    expect(css).toMatch(/--view-max:\s*1200px/);
    const card = cssRule('.card');
    expect(card).not.toMatch(/max-width:\s*720px/);

    const standard = cssRule('.view--standard');
    expect(standard).toMatch(/width:\s*100%/);
    expect(standard).toMatch(/max-width:\s*var\(--view-max\)/);
    expect(standard).toMatch(/margin-inline:\s*auto/);

    const full = cssRule('.view--full');
    expect(full).toMatch(/width:\s*100%/);
    expect(full).toMatch(/max-width:\s*none/);

    expect(qs('view-entities').classList.contains('view--standard')).toBe(true);
    expect(qs('view-activities').classList.contains('view--standard')).toBe(true);
    expect(qs('view-tickets').classList.contains('view--full')).toBe(true);
    expect(qs('view-tickets').classList.contains('view--standard')).toBe(false);
  });
});

describe('US-UI-06 — selector de tema (005)', () => {
  it('expone el selector accesible junto a la acción principal y aplica el tema antes del primer pintado', () => {
    const selector = qs('theme-selector');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(selector.closest('.topbar-actions')).not.toBeNull();
    expect(selector.parentElement.querySelector('#topbar-primary-action')).not.toBeNull();
    expect(selector.getAttribute('role')).toBe('group');
    expect(selector.getAttribute('aria-label')).toBe('Tema de la interfaz');

    const options = [...selector.querySelectorAll('[data-theme-option]')];
    expect(options.map((option) => option.dataset.themeOption)).toEqual(['light', 'dark']);
    expect(options.map((option) => option.textContent.trim())).toEqual(['Claro', 'Oscuro']);
    expect(options.every((option) => option.hasAttribute('aria-label'))).toBe(true);
    expect(cssRule('.theme-selector')).toMatch(/height:\s*var\(--control-md\)/);
    expect(cssRule('.theme-selector')).toMatch(/border:\s*1px solid var\(--chrome-border\)/);
    expect(cssRule(".theme-selector__option[aria-pressed='true']")).toMatch(/background:\s*var\(--accent\)/);
    expect(cssRule(".theme-selector__option[aria-pressed='true']")).toMatch(/color:\s*var\(--on-accent\)/);
    expect(cssRule('.theme-selector__option:focus-visible')).toMatch(/outline:/);
    expect(css).toMatch(/@media \(max-width: 640px\)[\s\S]*?\.theme-selector__option span/);

    const startupScript = document.querySelector('head script');
    expect(startupScript).not.toBeNull();
    expect(startupScript.textContent).toContain("localStorage.getItem('crm:theme')");
    expect(document.head.contains(startupScript)).toBe(true);
    expect(document.body.contains(startupScript)).toBe(false);
  });
});
