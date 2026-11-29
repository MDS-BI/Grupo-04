import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

let dom;

function qs(id) {
  return document.getElementById(id);
}

function openDemoDialogWithShortcut() {
  document.dispatchEvent(
    new dom.window.KeyboardEvent('keydown', {
      key: 'd',
      altKey: true,
      shiftKey: true,
      bubbles: true
    })
  );
}

function submitKey(value) {
  const input = qs('demo-seed-dialog-input');
  input.value = value;
  qs('demo-seed-dialog').querySelector('[data-dialog-confirm]').click();
}

beforeEach(() => {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
  w.scrollTo = vi.fn();
  w.localStorage.clear();
});

afterEach(() => {
  dom.window.close();
});

describe('acceso oculto a los datos de demostración', () => {
  it('arranca vacío y no siembra sin clave', async () => {
    vi.resetModules();
    const { boot } = await import('../../src/app.js');
    await boot();

    expect(qs('stat-clients').textContent).toBe('0');
    expect(qs('stat-open-tickets').textContent).toBe('0');
  });

  it('rechaza una clave incorrecta y no modifica los datos', async () => {
    vi.resetModules();
    const { boot } = await import('../../src/app.js');
    await boot();

    openDemoDialogWithShortcut();
    expect(qs('demo-seed-dialog')).not.toBeNull();

    submitKey('clave-incorrecta');

    expect(qs('demo-seed-dialog-error').textContent).toBe('Clave incorrecta');
    expect(qs('stat-clients').textContent).toBe('0');
    expect(localStorage.getItem('erp_base_module:entities')).toBeNull();
  });

  it('carga la muestra sintética con la clave correcta y la deja visible en el panel', async () => {
    vi.resetModules();
    const { boot } = await import('../../src/app.js');
    await boot();

    openDemoDialogWithShortcut();
    submitKey('admin123');

    expect(qs('demo-seed-dialog')).toBeNull();
    expect(qs('demo-message').textContent).toBe('Datos de demostración cargados.');
    expect(qs('stat-clients').textContent).toBe('3');
    expect(qs('stat-open-opportunities').textContent).toBe('1');
    expect(qs('stat-open-tickets').textContent).toBe('3');
    expect(qs('stat-overdue-tickets').textContent).toBe('1');
    expect(qs('stat-avg-resolution').textContent).toBe('80.0 h');
    expect(qs('stat-sla-compliance').textContent).toBe('66.7%');
    expect(qs('stat-avg-satisfaction').textContent).toBe('4.0 / 5');
  });

  it('también abre el diálogo desde la versión del pie de la barra lateral', async () => {
    vi.resetModules();
    const { boot } = await import('../../src/app.js');
    await boot();

    qs('demo-access').click();

    expect(qs('demo-seed-dialog')).not.toBeNull();
    expect(qs('demo-seed-dialog-input').type).toBe('password');
  });
});
