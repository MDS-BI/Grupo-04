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

function submitForm(id) {
  qs(id).dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
}

function fillCampaign({ code = 'NUEVA', name = 'Campaña Nueva', startsAt = '2026-11-01', endsAt = '2026-12-31' } = {}) {
  qs('campaign-code').value = code;
  qs('campaign-name').value = name;
  qs('campaign-starts-at').value = startsAt;
  qs('campaign-ends-at').value = endsAt;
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

beforeEach(async () => {
  await startDom();
});

afterEach(() => {
  dom.window.close();
});

describe('US17 — catálogo de campañas', () => {
  it('abre la vista Campañas desde la navegación y muestra el estado vacío', () => {
    qs('nav-campaigns').click();
    expect(qs('view-campaigns').hidden).toBe(false);
    expect(qs('campaigns-heading').textContent).toBe('Campañas');
    expect(qs('campaign-empty').hidden).toBe(false);
    expect(qs('campaign-empty').textContent).toContain('No hay campañas registradas');
    expect(qs('campaign-empty').textContent).toContain('Crear campaña');
  });

  it('muestra las campañas sembradas con estado, vigencia y saldo resumido', async () => {
    dom.window.close();
    await startDom(async () => {
      const fixtures = await import('../fixtures/commercial-fixtures.js');
      const harness = await import('../fixtures/commercial-harness.js');
      harness.seedCommercialSnapshot({
        campaigns: fixtures.makeCampaigns(),
        benefits: [fixtures.makeTeamBenefit()]
      });
    });
    qs('nav-campaigns').click();
    const card = qs('campaign-list-items').querySelector('[data-campaign-id="cmp_feria"]');
    expect(card).not.toBeNull();
    expect(card.dataset.campaignStatus).toBe('vigente');
    expect(card.querySelector('.campaign-code').textContent).toBe('FERIA');
    expect(card.querySelector('.campaign-name').textContent).toBe('Feria de equipos');
    expect(card.querySelector('.campaign-dates').textContent).toContain('01-11-2026');
    expect(card.querySelector('.campaign-status').textContent).toBe('Vigente');
    const availability = card.querySelector('.campaign-availability');
    expect(availability.dataset.available).toBe('5');
  });

  it('crea una campaña con un beneficio y la persiste', async () => {
    qs('nav-campaigns').click();
    fillCampaign({ code: 'feria' });
    qs('benefit-name').value = '10 % equipos';
    qs('benefit-value').value = '10';
    qs('benefit-type').value = 'porcentaje';
    qs('benefit-scope').value = 'oportunidad';
    qs('benefit-limit-total').value = '5';
    qs('benefit-submit').click();
    submitForm('campaign-form');

    await vi.waitFor(() => expect(qs('campaign-message').textContent).toContain('Campaña guardada correctamente.'));
    const campaigns = storage.loadCampaigns();
    expect(campaigns).toHaveLength(1);
    expect(campaigns[0].code).toBe('FERIA');
    expect(storage.loadBenefits()).toHaveLength(1);
    const card = qs('campaign-list-items').querySelector('[data-campaign-id]');
    expect(card).not.toBeNull();
  });

  it('rechaza un código duplicado normalizado y conserva el registro anterior', async () => {
    qs('nav-campaigns').click();
    fillCampaign({ code: 'FERIA' });
    submitForm('campaign-form');
    await vi.waitFor(() => expect(storage.loadCampaigns()).toHaveLength(1));
    const before = storage.loadCampaigns()[0];

    fillCampaign({ code: ' feria ', name: 'Duplicada' });
    submitForm('campaign-form');

    await vi.waitFor(() =>
      expect(qs('error-campaign-code').textContent).toContain('Ya existe una campaña con ese código.')
    );
    expect(storage.loadCampaigns()).toHaveLength(1);
    expect(storage.loadCampaigns()[0]).toEqual(before);
  });

  it('rechaza una fecha final anterior al inicio sin escribir', async () => {
    qs('nav-campaigns').click();
    fillCampaign({ code: 'FERIA', startsAt: '2026-12-31', endsAt: '2026-11-01' });
    submitForm('campaign-form');
    await vi.waitFor(() =>
      expect(qs('error-campaign-endsAt').textContent).toContain('La fecha final debe ser igual o posterior al inicio.')
    );
    expect(storage.loadCampaigns()).toHaveLength(0);
  });

  it('edita una campaña conservando el ID y los beneficios', async () => {
    qs('nav-campaigns').click();
    fillCampaign({ code: 'FERIA' });
    qs('benefit-name').value = 'Bono';
    qs('benefit-value').value = '5000';
    qs('benefit-type').value = 'fijo';
    qs('benefit-submit').click();
    submitForm('campaign-form');
    await vi.waitFor(() => expect(storage.loadCampaigns()).toHaveLength(1));
    const campaign = storage.loadCampaigns()[0];
    const benefitId = storage.loadBenefits()[0].id;

    qs('campaign-list-items').querySelector('[data-action="edit-campaign"]').click();
    qs('campaign-name').value = 'Feria actualizada';
    submitForm('campaign-form');

    await vi.waitFor(() => expect(storage.loadCampaigns()[0].name).toBe('Feria actualizada'));
    expect(storage.loadCampaigns()[0].id).toBe(campaign.id);
    expect(storage.loadBenefits()[0].id).toBe(benefitId);
    expect(storage.loadCampaigns()[0].version).toBe(2);
  });

  it('deshabilita una campaña conservando su historial', async () => {
    qs('nav-campaigns').click();
    fillCampaign({ code: 'FERIA' });
    submitForm('campaign-form');
    await vi.waitFor(() => expect(storage.loadCampaigns()).toHaveLength(1));

    qs('campaign-list-items').querySelector('[data-action="toggle-campaign"]').click();
    await vi.waitFor(() => expect(storage.loadCampaigns()[0].enabled).toBe(false));
    expect(storage.loadCampaigns()[0].code).toBe('FERIA');
    const card = qs('campaign-list-items').querySelector('[data-campaign-id]');
    await vi.waitFor(() => expect(card.dataset.campaignStatus).toBe('deshabilitada'));
    expect(card.querySelector('.campaign-status').textContent).toBe('Deshabilitada');
  });
});
