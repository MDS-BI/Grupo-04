import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
let dom;
let storage;
let realLocalStorage;

function qs(id) {
  return document.getElementById(id);
}

async function startDom({ seedV4 = true, breakSnapshotWrite = false } = {}) {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
  realLocalStorage = w.localStorage;
  globalThis.alert = vi.fn();
  globalThis.confirm = vi.fn(() => true);
  globalThis.__CRM_DEGRADED_LOCK__ = true;
  w.scrollTo = vi.fn();
  if (seedV4) {
    const fixtures = await import('../fixtures/commercial-fixtures.js');
    w.localStorage.setItem('erp_base_module:entities', JSON.stringify([fixtures.makeClientProspecto()]));
    w.localStorage.setItem(
      'erp_base_module:documents',
      JSON.stringify([fixtures.makeOpportunity({ id: 'doc_hist', folio: 8101, totalAmount: 120000 })])
    );
    w.localStorage.setItem('erp_base_module:schemaVersion', JSON.stringify({ schemaVersion: 4 }));
  }
  if (breakSnapshotWrite) {
    globalThis.localStorage = new Proxy(w.localStorage, {
      get(target, prop) {
        if (prop === 'setItem') {
          return (key, value) => {
            if (String(key).includes('crmSnapshot:v5')) throw new Error('QuotaExceededError');
            target.setItem(key, value);
          };
        }
        const value = target[prop];
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  }
  vi.resetModules();
  const { boot } = await import('../../src/app.js');
  const { userConfig } = await import('../../src/module-config.js');
  await boot({ ...userConfig, commercialMigration: 'auto' });
  storage = await import('../../src/storage.js');
}

beforeEach(() => {
  dom = null;
  storage = null;
  realLocalStorage = null;
});

afterEach(() => {
  if (dom) dom.window.close();
  if (realLocalStorage) globalThis.localStorage = realLocalStorage;
  delete globalThis.__CRM_DEGRADED_LOCK__;
});

describe('Modo piloto — migración comercial automática', () => {
  it('migra datos v4 al arrancar sin aviso y conserva el respaldo', async () => {
    await startDom();
    await vi.waitFor(() => expect(storage.readCommercialSnapshot().source).toBe('v5'));

    const banner = qs('migration-banner');
    expect(banner.hidden).toBe(true);
    expect(banner.textContent).toBe('');

    const raw = JSON.parse(localStorage.getItem('erp_base_module:crmSnapshot:v5'));
    expect(raw.revision).toBe(1);
    expect(raw.lines).toHaveLength(1);
    expect(raw.lines[0].description).toBe('Monto histórico de la oportunidad');
    expect(raw.lines[0].unitPrice).toBe(120000);
    expect(localStorage.getItem('erp_base_module:crmBackup:v4')).toBeTruthy();
  });

  it('inicializa v5 en un almacenamiento vacío sin mostrar el aviso', async () => {
    await startDom({ seedV4: false });
    await vi.waitFor(() => expect(storage.readCommercialSnapshot().source).toBe('v5'));

    expect(qs('migration-banner').hidden).toBe(true);
    expect(localStorage.getItem('erp_base_module:crmSnapshot:v5')).toBeTruthy();
  });

  it('si la migración falla conserva v4 y muestra el aviso para reintentar', async () => {
    await startDom({ breakSnapshotWrite: true });

    await vi.waitFor(() => expect(qs('storage-warning').textContent).toMatch(/espacio|No se pudo guardar/i));
    expect(localStorage.getItem('erp_base_module:crmSnapshot:v5')).toBeNull();
    expect(localStorage.getItem('erp_base_module:documents')).toContain('doc_hist');

    const banner = qs('migration-banner');
    expect(banner.hidden).toBe(false);
    expect(banner.querySelector('button').textContent).toBe('Revisar y migrar');
  });
});
