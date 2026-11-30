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

async function startDom(seed) {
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

const baseUsage = {
  operationId: 'op',
  entityId: 'cli_prospecto',
  benefitId: 'ben_equipos_10',
  participationId: null,
  documentId: null,
  lineId: null,
  discountId: null,
  amount: 1000,
  reservedAt: '2026-11-10T10:00:00.000Z',
  consumedAt: null,
  releasedAt: null,
  entityDeleted: false
};

async function seedAvailability(overrides = {}) {
  const fixtures = await import('../fixtures/commercial-fixtures.js');
  const harness = await import('../fixtures/commercial-harness.js');
  harness.seedCommercialSnapshot({
    campaigns: fixtures.makeCampaigns(),
    benefits: [
      fixtures.makeTeamBenefit({ limits: { total: 3, perClient: null, maxParticipationsPerClient: null } }),
      fixtures.makeBonusBenefit({ limits: { total: null, perClient: null, maxParticipationsPerClient: null } })
    ],
    usages: [
      { ...baseUsage, id: 'use_r', state: 'reservado' },
      { ...baseUsage, id: 'use_c', state: 'consumido', consumedAt: '2026-11-11T10:00:00.000Z' },
      { ...baseUsage, id: 'use_l', state: 'liberado', releasedAt: '2026-11-12T10:00:00.000Z' }
    ],
    ...overrides
  });
}

beforeEach(async () => {
  await startDom(seedAvailability);
});

afterEach(() => {
  dom.window.close();
});

describe('US21 — disponibilidad de beneficios', () => {
  it('renderiza reservado, consumido y liberado con texto y color', () => {
    qs('nav-campaigns').click();
    const item = qs('benefit-availability').querySelector('[data-benefit-id="ben_equipos_10"]');
    expect(item).not.toBeNull();
    expect(item.querySelector('[data-usage-state="reservado"]').textContent).toContain('Reservado: 1');
    expect(item.querySelector('[data-usage-state="consumido"]').textContent).toContain('Consumido: 1');
    expect(item.querySelector('#benefit-availability')).toBeNull();
    expect(item.textContent).toContain('Disponible: 1');
  });

  it('muestra «Sin límite» como texto y no inventa un número', () => {
    qs('nav-campaigns').click();
    const item = qs('benefit-availability').querySelector('[data-benefit-id="ben_bono_5000"]');
    expect(item.textContent).toContain('Sin límite');
    const available = item.querySelector('.benefit-availability__available');
    expect(available.dataset.available).toBe('');
  });

  it('usa «Referencia histórica» sin datos de contacto cuando el cliente se eliminó', async () => {
    dom.window.close();
    await startDom(async () => {
      await seedAvailability({
        usages: [
          {
            ...baseUsage,
            id: 'use_deleted',
            entityId: 'cli_borrado',
            state: 'consumido',
            entityDeleted: true,
            consumedAt: '2026-11-11T10:00:00.000Z'
          }
        ]
      });
    });
    qs('nav-campaigns').click();
    const historical = qs('benefit-availability').querySelector('[data-entity-deleted="true"]');
    expect(historical).not.toBeNull();
    expect(historical.textContent).toContain('Referencia histórica');
  });

  it('navegar y recargar no altera los saldos', async () => {
    qs('nav-campaigns').click();
    const before = JSON.stringify(storage.loadUsages());
    qs('nav-dashboard').click();
    qs('nav-campaigns').click();
    expect(JSON.stringify(storage.loadUsages())).toBe(before);
    expect(storage.loadUsages()).toHaveLength(3);
  });
});
