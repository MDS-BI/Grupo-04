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

function submit(id) {
  qs(id).dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
}

async function startDom(seed = null) {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
  globalThis.alert = vi.fn();
  globalThis.confirm = vi.fn(() => true);
  globalThis.__CRM_DEGRADED_LOCK__ = true;
  w.scrollTo = vi.fn();
  if (seed) await seed();
  vi.resetModules();
  const { boot } = await import('../../src/app.js');
  await boot();
  storage = await import('../../src/storage.js');
}

async function seedCatalog(extra = {}) {
  const fixtures = await import('../fixtures/commercial-fixtures.js');
  const harness = await import('../fixtures/commercial-harness.js');
  harness.seedCommercialSnapshot({
    campaigns: fixtures.makeCampaigns(),
    benefits: fixtures.makeBenefits(),
    ...extra
  });
}

beforeEach(async () => {
  await startDom(seedCatalog);
});

afterEach(() => {
  dom.window.close();
});

describe('US18 — obtener un beneficio una sola vez', () => {
  it('canjea un código válido y muestra el resultado solo al confirmar', async () => {
    qs('nav-campaigns').click();
    qs('redeem-entity').value = 'cli_prospecto';
    qs('redeem-mechanism').value = 'codigo';
    qs('redeem-mechanism').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    qs('redeem-code').value = 'FERIA-5000';
    expect(qs('redeem-result').textContent).toBe('');
    submit('redeem-form');

    await vi.waitFor(() => expect(storage.loadParticipations()).toHaveLength(1));
    const participation = storage.loadParticipations()[0];
    expect(participation.entityId).toBe('cli_prospecto');
    expect(participation.benefitId).toBe('ben_bono_5000');
    expect(participation.mechanism).toBe('codigo');
    expect(qs('redeem-result').textContent).toBe('Bono oportunidad');
    expect(qs('redeem-message').textContent).toBe('');
  });

  it('rechaza un código inexistente y conserva cliente y código sin alterar el monto', async () => {
    const fixtures = await import('../fixtures/commercial-fixtures.js');
    qs('nav-campaigns').click();
    qs('redeem-entity').value = 'cli_prospecto';
    qs('redeem-code').value = 'NO-EXISTE';
    submit('redeem-form');

    await vi.waitFor(() =>
      expect(qs('redeem-message').textContent).toContain('El código no existe o no está vigente.')
    );
    expect(storage.loadParticipations()).toHaveLength(0);
    expect(qs('redeem-code').value).toBe('NO-EXISTE');
    expect(qs('redeem-entity').value).toBe('cli_prospecto');
    expect(qs('redeem-result').textContent).toBe('');
    expect(fixtures.FERIA_CAMPAIGN_ID).toBeTruthy();
  });

  it('participa en una dinámica y persiste el resultado sin volver a sortear', async () => {
    qs('nav-campaigns').click();
    qs('redeem-entity').value = 'cli_prospecto';
    qs('redeem-mechanism').value = 'dinamica';
    qs('redeem-mechanism').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    qs('redeem-benefit').value = 'ben_dinamica';
    submit('redeem-form');

    await vi.waitFor(() => expect(storage.loadParticipations()).toHaveLength(1));
    const participation = storage.loadParticipations()[0];
    expect(participation.mechanism).toBe('dinamica');
    expect(participation.outcomeId).toBeTruthy();
    expect(qs('redeem-result').textContent).toBe(participation.resultLabel);

    qs('nav-dashboard').click();
    qs('nav-campaigns').click();
    expect(qs('redeem-result').textContent).toBe(participation.resultLabel);
    expect(storage.loadParticipations()).toHaveLength(1);
  });

  it('muestra «Sin beneficio» para una participación sin premio confirmada', async () => {
    dom.window.close();
    await startDom(async () => {
      await seedCatalog({
        participations: [
          {
            id: 'par_none',
            operationId: 'op-none',
            entityId: 'cli_prospecto',
            campaignId: 'cmp_feria',
            benefitId: 'ben_dinamica',
            mechanism: 'dinamica',
            outcomeId: 'out_none',
            resultLabel: 'Sin beneficio',
            createdAt: '2026-11-20T10:00:00.000Z'
          }
        ]
      });
    });
    qs('nav-campaigns').click();
    expect(qs('redeem-result').dataset.result).toBe('no-prize');
    expect(qs('redeem-result').textContent).toContain('Sin beneficio');
  });

  it('no anuncia éxito cuando el guardado falla y conserva el borrador', async () => {
    qs('nav-campaigns').click();
    qs('redeem-entity').value = 'cli_prospecto';
    qs('redeem-code').value = 'FERIA-5000';
    const real = globalThis.localStorage;
    let calls = 0;
    globalThis.localStorage = new Proxy(real, {
      get(target, prop) {
        if (prop === 'setItem') {
          return (key, value) => {
            if (String(key).includes('crmSnapshot:v5')) {
              calls += 1;
              if (calls > 0) throw new Error('QuotaExceededError');
            }
            target.setItem(key, value);
          };
        }
        const value = target[prop];
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
    submit('redeem-form');
    await vi.waitFor(() => expect(qs('redeem-message').textContent).toMatch(/No se pudo guardar|cuota|espacio/i));
    globalThis.localStorage = real;
    expect(storage.loadParticipations()).toHaveLength(0);
    expect(qs('redeem-result').textContent).toBe('');
    expect(qs('redeem-code').value).toBe('FERIA-5000');
  });
});
