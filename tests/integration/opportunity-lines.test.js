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

async function seedCommercial() {
  const fixtures = await import('../fixtures/commercial-fixtures.js');
  const harness = await import('../fixtures/commercial-harness.js');
  harness.seedCommercialSnapshot({
    campaigns: fixtures.makeCampaigns(),
    benefits: [
      fixtures.makeTeamBenefit({
        scope: 'oportunidad',
        eligibility: { productIds: [], allowUnreferenced: true, clientCategories: [] },
        limits: { total: null, perClient: null, maxParticipationsPerClient: null }
      })
    ]
  });
}

function fillOpportunity({ folio = '9001', entityId = 'cli_prospecto' } = {}) {
  qs('document-entity').value = entityId;
  qs('document-entity').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  qs('cf-opportunityTitle').value = 'Compresores para planta';
  qs('cf-opportunityOwner').value = 'Ejecutivo A';
  qs('folio').value = folio;
  qs('startDate').value = '2026-11-01';
  qs('endDate').value = '2026-12-31';
}

function addLine({ description, quantity, unitPrice, productId = '' }) {
  qs('line-description').value = description;
  qs('line-quantity').value = String(quantity);
  qs('line-unit-price').value = String(unitPrice);
  qs('line-product-id').value = productId;
  qs('line-add').click();
}

beforeEach(async () => {
  await startDom(seedCommercial);
  qs('nav-documents').click();
});

afterEach(() => {
  dom.window.close();
});

describe('US19 — partidas de la oportunidad', () => {
  it('registra dos partidas y calcula la base 120000', async () => {
    fillOpportunity();
    addLine({ description: 'Compresor industrial', quantity: 2, unitPrice: 50000 });
    addLine({ description: 'Servicio de instalación', quantity: 1, unitPrice: 20000 });
    expect(qs('line-list').querySelectorAll('[data-line-id]')).toHaveLength(2);
    expect(qs('offer-base-amount').textContent).toContain('120.000');
    expect(qs('offer-total-amount').textContent).toContain('120.000');

    submit('document-form');
    await vi.waitFor(() => expect(storage.loadDocuments()).toHaveLength(1));
    const document_ = storage.loadDocuments()[0];
    expect(document_.baseAmount).toBe(120000);
    expect(document_.totalAmount).toBe(120000);
    expect(storage.loadLines(document_.id)).toHaveLength(2);
    expect(qs('opportunity-message').textContent).toBe('Oportunidad guardada con sus partidas y beneficios.');
  });

  it('rechaza cantidad cero, decimal y descripción vacía junto al campo', () => {
    fillOpportunity();
    addLine({ description: 'Válida', quantity: 0, unitPrice: 100 });
    expect(qs('error-line-quantity').textContent).toMatch(/entero mayor que cero/i);
    expect(qs('line-list').querySelectorAll('[data-line-id]')).toHaveLength(0);

    addLine({ description: 'Válida', quantity: 1.5, unitPrice: 100 });
    expect(qs('error-line-quantity').textContent).toMatch(/entero mayor que cero/i);

    addLine({ description: '   ', quantity: 1, unitPrice: 100 });
    expect(qs('error-line-description').textContent).toMatch(/descripción/i);
  });

  it('no guarda una oportunidad nueva sin partidas', async () => {
    fillOpportunity();
    submit('document-form');
    await vi.waitFor(() => expect(qs('opportunity-message').textContent).toContain('Agrega al menos una partida'));
    expect(storage.loadDocuments()).toHaveLength(0);
  });

  it('conserva las partidas tras recargar', async () => {
    fillOpportunity();
    addLine({ description: 'Compresor', quantity: 1, unitPrice: 50000 });
    submit('document-form');
    await vi.waitFor(() => expect(storage.loadDocuments()).toHaveLength(1));
    const documentId = storage.loadDocuments()[0].id;

    qs('nav-documents').click();
    qs('document-entity').value = 'cli_prospecto';
    qs('edit-document').value = documentId;
    qs('opportunity-list-items').querySelector(`[data-edit-document="${documentId}"]`)?.click();
    expect(storage.loadLines(documentId)).toHaveLength(1);
  });
});

describe('US20 — selección de beneficios y desglose', () => {
  it('aplica un 10 % general y muestra el desglose, sin escribir en la vista previa', async () => {
    fillOpportunity();
    addLine({ description: 'Compresor', quantity: 2, unitPrice: 50000 });
    addLine({ description: 'Servicio', quantity: 1, unitPrice: 20000 });

    const item = qs('offer-benefit-list').querySelector('[data-benefit-id="ben_equipos_10"]');
    expect(item).not.toBeNull();
    expect(item.dataset.eligible).toBe('true');
    expect(qs('offer-breakdown').textContent).toContain('Sin descuentos aplicados');
    const checkbox = item.querySelector('input[name="offer-benefit"]');
    checkbox.checked = true;
    checkbox.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

    qs('offer-apply').click();
    await vi.waitFor(() => expect(qs('offer-total-amount').textContent).toContain('108.000'));
    expect(qs('offer-breakdown').textContent).toContain('Campaña');
    expect(storage.loadDocuments()).toHaveLength(0);

    submit('document-form');
    await vi.waitFor(() => expect(storage.loadDocuments()).toHaveLength(1));
    const document_ = storage.loadDocuments()[0];
    expect(document_.totalAmount).toBe(108000);
    expect(storage.loadDiscounts(document_.id)).toHaveLength(1);
    expect(storage.loadUsages()[0].state).toBe('reservado');
  });

  it('muestra «No hay beneficios elegibles» cuando la campaña está desactivada', async () => {
    dom.window.close();
    await startDom(async () => {
      const fixtures = await import('../fixtures/commercial-fixtures.js');
      const harness = await import('../fixtures/commercial-harness.js');
      harness.seedCommercialSnapshot({
        campaigns: fixtures.makeCampaigns().map((campaign) => ({ ...campaign, enabled: false })),
        benefits: [fixtures.makeTeamBenefit()]
      });
    });
    qs('nav-documents').click();
    fillOpportunity();
    addLine({ description: 'Compresor', quantity: 1, unitPrice: 50000 });
    const item = qs('offer-benefit-list').querySelector('[data-benefit-id="ben_equipos_10"]');
    expect(item.dataset.eligible).toBe('false');
    expect(item.getAttribute('aria-disabled')).toBe('true');
    expect(item.textContent).toMatch(/no está vigente|no elegible/i);
  });
});
