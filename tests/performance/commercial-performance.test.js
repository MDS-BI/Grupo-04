import { describe, it, expect } from 'vitest';
import { evaluarCondiciones } from '../../src/campaign-rules.js';
import { calcularOferta } from '../../src/opportunity-pricing.js';
import { makeCampaign, makeClientProspecto } from '../fixtures/commercial-fixtures.js';

const TODAY = '2026-11-15';

function buildCatalog() {
  const campaigns = [
    makeCampaign({ id: 'cmp_1', code: 'C1', compatibleCampaignIds: ['cmp_2', 'cmp_3'] }),
    makeCampaign({ id: 'cmp_2', code: 'C2', compatibleCampaignIds: ['cmp_1', 'cmp_3'] }),
    makeCampaign({ id: 'cmp_3', code: 'C3', compatibleCampaignIds: ['cmp_1', 'cmp_2'] })
  ];
  const benefits = Array.from({ length: 300 }, (_, index) => ({
    id: `ben_${index}`,
    campaignId: campaigns[index % 3].id,
    name: `Beneficio ${index}`,
    mechanism: 'directo',
    redemptionCode: null,
    scope: 'partida',
    type: index % 2 === 0 ? 'porcentaje' : 'fijo',
    value: index % 2 === 0 ? 5 : 1000,
    priority: index,
    eligibility: { productIds: [], allowUnreferenced: true, clientCategories: [] },
    limits: { total: 1000, perClient: null, maxParticipationsPerClient: null },
    outcomes: []
  }));
  const lines = Array.from({ length: 100 }, (_, index) => ({
    id: `lin_${index}`,
    description: `Partida ${index}`,
    productId: `PRD-${index % 10}`,
    quantity: 2,
    unitPrice: 50000
  }));
  return { campaigns, benefits, lines, entity: makeClientProspecto() };
}

function minDuration(runs, fn) {
  let min = Infinity;
  for (let index = 0; index < runs; index += 1) {
    const start = performance.now();
    fn();
    min = Math.min(min, performance.now() - start);
  }
  return min;
}

describe('Rendimiento comercial — 300 beneficios y 100 partidas', () => {
  it('evalúa condiciones y calcula la oferta en menos de 16 ms por ejecución', () => {
    const { campaigns, benefits, lines, entity } = buildCatalog();
    const evaluation = evaluarCondiciones({
      today: TODAY,
      entity,
      lines,
      selection: { discounts: [] },
      campaigns,
      benefits,
      usages: [],
      participations: []
    });
    expect(evaluation.candidates).toHaveLength(300);

    const discounts = benefits.slice(0, 30).map((benefit, index) => ({
      id: `dsc_${index}`,
      benefitId: benefit.id,
      source: 'campana',
      scope: 'partida',
      lineId: lines[index].id,
      type: benefit.type,
      value: benefit.value,
      priority: benefit.priority
    }));
    const offer = calcularOferta({ lines, discounts, benefits, campaigns, entity, today: TODAY });
    expect(offer.valid).toBe(true);
    expect(offer.totalAmount).toBeLessThanOrEqual(offer.baseAmount);

    const evaluationMs = minDuration(5, () =>
      evaluarCondiciones({
        today: TODAY,
        entity,
        lines,
        selection: { discounts: [] },
        campaigns,
        benefits,
        usages: [],
        participations: []
      })
    );
    const pricingMs = minDuration(5, () =>
      calcularOferta({ lines, discounts, benefits, campaigns, entity, today: TODAY })
    );

    expect(evaluationMs).toBeLessThan(16);
    expect(pricingMs).toBeLessThan(16);
  });
});
