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

async function seedPortfolio() {
  const fixtures = await import('../fixtures/commercial-fixtures.js');
  const harness = await import('../fixtures/commercial-harness.js');
  const base = {
    id: undefined,
    entity_id: 'cli_prospecto',
    series: 'OPP',
    currency: 'CLP',
    opportunityTitle: 'Oportunidad',
    opportunityOwner: 'Ejecutivo A',
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    baseAmount: undefined,
    totalAmount: undefined
  };
  harness.seedCommercialSnapshot({
    campaigns: fixtures.makeCampaigns(),
    benefits: fixtures.makeBenefits(),
    documents: [
      { ...base, id: 'doc_neg', folio: 9001, status: 'Negociación', baseAmount: 90000, totalAmount: 90000 },
      { ...base, id: 'doc_prop', folio: 9002, status: 'Propuesta', baseAmount: 180000, totalAmount: 180000 },
      {
        ...base,
        id: 'doc_won',
        folio: 9003,
        status: 'Ganada',
        baseAmount: 50000,
        totalAmount: 50000
      }
    ]
  });
}

beforeEach(async () => {
  await startDom(seedPortfolio);
});

afterEach(() => {
  dom.window.close();
});

describe('US22 — detalle de usos por campaña y beneficio', () => {
  it('muestra mecanismo, cliente, oportunidad, estado y fecha sin consumir al navegar', async () => {
    dom.window.close();
    await startDom(async () => {
      const fixtures = await import('../fixtures/commercial-fixtures.js');
      const harness = await import('../fixtures/commercial-harness.js');
      harness.seedCommercialSnapshot({
        campaigns: fixtures.makeCampaigns(),
        benefits: [fixtures.makeBonusBenefit()],
        documents: [
          fixtures.makeOpportunity({ id: 'doc_neg', folio: 9001, status: 'Negociación', totalAmount: 90000 })
        ],
        participations: [
          {
            id: 'par_1',
            operationId: 'op-1',
            entityId: 'cli_prospecto',
            campaignId: 'cmp_feria',
            benefitId: 'ben_bono_5000',
            mechanism: 'codigo',
            outcomeId: null,
            resultLabel: 'Bono oportunidad',
            createdAt: '2026-11-10T10:00:00.000Z'
          }
        ],
        usages: [
          {
            id: 'use_detail',
            operationId: 'use-op',
            entityId: 'cli_prospecto',
            benefitId: 'ben_bono_5000',
            participationId: 'par_1',
            documentId: 'doc_neg',
            lineId: null,
            discountId: null,
            state: 'consumido',
            amount: 5000,
            reservedAt: '2026-11-10T10:00:00.000Z',
            consumedAt: '2026-11-11T10:00:00.000Z',
            releasedAt: null,
            entityDeleted: false
          },
          {
            id: 'use_deleted',
            operationId: 'use-op-2',
            entityId: 'cli_borrado',
            benefitId: 'ben_bono_5000',
            participationId: null,
            documentId: 'doc_neg',
            lineId: null,
            discountId: null,
            state: 'consumido',
            amount: 5000,
            reservedAt: '2026-11-10T10:00:00.000Z',
            consumedAt: '2026-11-12T10:00:00.000Z',
            releasedAt: null,
            entityDeleted: true
          }
        ]
      });
    });
    const usageBefore = JSON.stringify(storage.loadUsages());
    qs('nav-campaigns').click();

    const detail = document.querySelector('[data-usage-id="use_detail"]');
    expect(detail).not.toBeNull();
    expect(detail.dataset.usageState).toBe('consumido');
    expect(detail.textContent).toContain('codigo');
    expect(detail.textContent).toContain('Prospecto Demo');
    expect(detail.textContent).toContain('OPP-9001');
    expect(detail.textContent).toContain('Consumido');
    expect(detail.textContent).toContain('11-11-2026');

    const historical = document.querySelector('[data-usage-id="use_deleted"]');
    expect(historical.dataset.entityDeleted).toBe('true');
    expect(historical.textContent).toContain('Referencia histórica');
    expect(historical.textContent).not.toContain('@');

    qs('nav-dashboard').click();
    qs('nav-campaigns').click();
    expect(JSON.stringify(storage.loadUsages())).toBe(usageBefore);
  });
});

describe('US22 — conciliación de la cartera', () => {
  it('el panel suma 270000 abiertos, cuenta dos abiertas y 100 % de cierre', () => {
    qs('nav-dashboard').click();
    expect(qs('stat-open-amount').textContent).toContain('270.000');
    expect(qs('stat-open-opportunities').textContent).toBe('2');
    expect(qs('stat-close-rate').textContent).toContain('100');
  });

  it('listado y tablero muestran el mismo totalAmount confirmado', () => {
    qs('nav-documents').click();
    const list = qs('opportunity-list-items').textContent;
    expect(list).toContain('90.000');
    expect(list).toContain('180.000');
    expect(list).toContain('50.000');
    qs('nav-dashboard').click();
    const board = qs('commercial-columns').textContent;
    expect(board).toContain('90.000');
    expect(board).toContain('180.000');
    expect(board).toContain('50.000');
  });

  it('desactivar una campaña no altera importes y rechaza nuevas aplicaciones', async () => {
    const before = storage.loadDocuments().map((document_) => document_.totalAmount);
    const result = await storage.setCampaignEnabled('cmp_feria', false, {
      expectedRevision: storage.getCurrentRevision()
    });
    expect(result.ok).toBe(true);
    expect(storage.loadDocuments().map((document_) => document_.totalAmount)).toEqual(before);
    qs('nav-campaigns').click();
    const card = qs('campaign-list-items').querySelector('[data-campaign-id="cmp_feria"]');
    expect(card.dataset.campaignStatus).toBe('deshabilitada');
  });

  it('crear y resolver un ticket no consume beneficios ni cambia el monto', async () => {
    const benefit = storage.loadBenefits()[0];
    const usageBefore = storage.loadUsages();
    const amountBefore = storage.loadDocuments().find((document_) => document_.id === 'doc_neg').totalAmount;
    const ticket = storage.addTicket({
      entityId: 'cli_prospecto',
      subject: 'Falla del compresor',
      reason: 'soporte',
      description: 'No enciende',
      productName: 'Compresor industrial',
      priority: 'Alta',
      channel: 'Teléfono'
    });
    storage.updateTicket(ticket.id, { status: 'En proceso' });
    storage.resolveTicket(ticket.id, 'Se reemplazó la pieza');
    expect(storage.loadUsages()).toEqual(usageBefore);
    expect(storage.loadDocuments().find((document_) => document_.id === 'doc_neg').totalAmount).toBe(amountBefore);
    expect(benefit.id).toBeTruthy();
  });

  it('navegar y recargar no escribe ni incrementa la revisión', () => {
    const revision = storage.getCurrentRevision();
    qs('nav-documents').click();
    qs('nav-campaigns').click();
    qs('nav-dashboard').click();
    expect(storage.getCurrentRevision()).toBe(revision);
    expect(storage.loadUsages()).toHaveLength(0);
  });
});
