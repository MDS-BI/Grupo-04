import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
let dom;
let storage;

function qs(id) {
  return document.getElementById(id);
}

async function startDom({ seedV4 = true } = {}) {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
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
  vi.resetModules();
  const { boot } = await import('../../src/app.js');
  await boot();
  storage = await import('../../src/storage.js');
}

beforeEach(async () => {
  await startDom();
});

afterEach(() => {
  dom.window.close();
});

function bannerAction() {
  return qs('migration-banner').querySelector('button');
}

function confirmButton() {
  return document.querySelector('[data-dialog-confirm]');
}

function cancelButton() {
  return document.querySelector('[data-dialog-cancel]');
}

describe('US19 — aviso de migración v4 → v5', () => {
  it('muestra el alcance y el respaldo crmBackup:v4', () => {
    const banner = qs('migration-banner');
    expect(banner.hidden).toBe(false);
    expect(banner.textContent).toContain('formato v4');
    expect(banner.textContent).toContain('crmBackup:v4');
    expect(bannerAction().textContent).toBe('Revisar y migrar');
  });

  it('cancelar no escribe ni incrementa la revisión', () => {
    bannerAction().click();
    expect(document.querySelector('#migration-v5-confirm')).not.toBeNull();
    cancelButton().click();
    expect(localStorage.getItem('erp_base_module:crmSnapshot:v5')).toBeNull();
    expect(storage.getCurrentRevision()).toBe(0);
  });

  it('confirmar migra y refleja alreadyMigrated en una segunda ejecución', async () => {
    bannerAction().click();
    confirmButton().click();
    await vi.waitFor(() => expect(storage.readCommercialSnapshot().source).toBe('v5'));
    const raw = JSON.parse(localStorage.getItem('erp_base_module:crmSnapshot:v5'));
    expect(raw.revision).toBe(1);
    expect(raw.lines).toHaveLength(1);
    expect(raw.lines[0].description).toBe('Monto histórico de la oportunidad');
    expect(localStorage.getItem('erp_base_module:crmBackup:v4')).toBeTruthy();

    const second = await storage.applyMigrationV5();
    expect(second.ok).toBe(true);
    expect(second.alreadyMigrated).toBe(true);
    expect(storage.loadLines()).toHaveLength(1);
  });

  it('un fallo de cuota conserva los datos v4 con mensaje explícito', async () => {
    bannerAction().click();
    const real = globalThis.localStorage;
    globalThis.localStorage = new Proxy(real, {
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
    confirmButton().click();
    await vi.waitFor(() => expect(qs('storage-warning').textContent).toMatch(/espacio|No se pudo guardar/i));
    globalThis.localStorage = real;
    expect(localStorage.getItem('erp_base_module:crmSnapshot:v5')).toBeNull();
    expect(localStorage.getItem('erp_base_module:documents')).toContain('doc_hist');
  });
});
