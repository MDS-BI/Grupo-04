import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { normalizeConfig } from '../../src/module-config.js';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles.css'), 'utf8');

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
  await initApp(normalizeConfig(undefined));
});

afterEach(() => {
  dom.window.close();
});

describe('US5 - navegación desplegable bajo 900 px', () => {
  it('expone un botón que abre el sidebar como capa y bloquea el fondo', () => {
    const toggle = qs('nav-toggle');
    const sidebar = qs('app-sidebar');
    expect(toggle).not.toBeNull();
    expect(toggle.getAttribute('aria-controls')).toBe('app-sidebar');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar.dataset.open).toBe('false');

    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar.dataset.open).toBe('true');
    expect(document.body.classList.contains('nav-open')).toBe(true);
  });

  it('conserva los submenús completos y cierra con Esc devolviendo el foco', () => {
    const toggle = qs('nav-toggle');
    toggle.click();
    qs('nav-section-entities').click();

    expect(qs('nav-section-entities').getAttribute('aria-expanded')).toBe('true');
    const submenu = qs('nav-submenu-entities');
    expect(submenu.hidden).toBe(false);
    expect([...submenu.querySelectorAll('.nav-subitem')].map((button) => button.textContent)).toEqual([
      'Listado',
      'Nuevo'
    ]);

    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(qs('app-sidebar').dataset.open).toBe('false');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.body.classList.contains('nav-open')).toBe(false);
    expect(document.activeElement).toBe(toggle);
  });

  it('cierra al hacer clic fuera del panel y devuelve el foco', () => {
    const toggle = qs('nav-toggle');
    toggle.click();
    document.body.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    expect(qs('app-sidebar').dataset.open).toBe('false');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('elimina el rail de iconos y declara el panel desplegable en el CSS', () => {
    expect(css).toMatch(/@media \(max-width: 900px\)/);
    expect(css).toMatch(/\.sidebar\[data-open='true'\]/);
    expect(css).toMatch(/\.nav-toggle\s*\{[^}]*display:\s*none/);
    expect(css).not.toMatch(/--sidebar-w:\s*60px/);
    expect(css).not.toMatch(/\.nav-module \.nav-label\s*\{[^}]*display:\s*none/);
  });
});
