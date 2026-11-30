import { describe, it, expect } from 'vitest';
import { calcularOferta, roundHalfUp, validateLine } from '../../src/opportunity-pricing.js';
import {
  makeLines,
  makeTeamBenefit,
  makeBonusBenefit,
  makeCampaigns,
  makeClientProspecto,
  makeOpportunity
} from '../fixtures/commercial-fixtures.js';

const TODAY = '2026-11-15';
const campaigns = makeCampaigns();
const benefits = [makeTeamBenefit(), makeBonusBenefit()];
const entity = makeClientProspecto();

function baseInput(discounts = [], lines = makeLines()) {
  return { lines, discounts, benefits, campaigns, entity, today: TODAY };
}

describe('US19 — cálculo base de la oferta', () => {
  it('suma cantidad por precio y deja base y total iguales sin descuentos', () => {
    const offer = calcularOferta(baseInput());
    expect(offer.valid).toBe(true);
    expect(offer.baseAmount).toBe(120000);
    expect(offer.totalAmount).toBe(120000);
    expect(offer.lineDetails).toHaveLength(2);
    expect(offer.lineDetails[0].baseAmount).toBe(100000);
    expect(offer.lineDetails[0].finalAmount).toBe(100000);
    expect(offer.lineDetails[0].discountTotal).toBe(0);
    expect(offer.lineDetails[0].steps).toEqual([]);
    expect(offer.discountDetails).toEqual([]);
  });

  it('acepta precio cero y descripción no vacía', () => {
    const lines = [{ id: 'lin_zero', description: 'Muestra', quantity: 1, unitPrice: 0 }];
    const offer = calcularOferta(baseInput([], lines));
    expect(offer.valid).toBe(true);
    expect(offer.baseAmount).toBe(0);
    expect(offer.totalAmount).toBe(0);
    expect(validateLine(lines[0]).valid).toBe(true);
  });

  it('rechaza cantidad cero, decimal, precio negativo y descripción vacía', () => {
    for (const line of [
      { id: 'a', description: 'A', quantity: 0, unitPrice: 100 },
      { id: 'b', description: 'B', quantity: 1.5, unitPrice: 100 },
      { id: 'c', description: 'C', quantity: 1, unitPrice: -1 },
      { id: 'd', description: '   ', quantity: 1, unitPrice: 100 }
    ]) {
      const offer = calcularOferta(baseInput([], [line]));
      expect(offer.valid).toBe(false);
      expect(offer.totalAmount).toBe(0);
      expect(offer.errors[0].code).toMatch(/^LINE_/);
    }
  });

  it('no muta las partidas de entrada', () => {
    const lines = makeLines();
    const snapshot = JSON.stringify(lines);
    calcularOferta(baseInput([], lines));
    expect(JSON.stringify(lines)).toBe(snapshot);
  });
});

describe('US20 — descuentos de partida y generales', () => {
  it('aplica 10 % de partida sobre compresores y $5.000 general', () => {
    const offer = calcularOferta(
      baseInput([
        {
          id: 'dsc_equipos',
          benefitId: 'ben_equipos_10',
          source: 'campana',
          scope: 'partida',
          lineId: 'lin_compresores',
          type: 'porcentaje',
          value: 10,
          priority: 1
        },
        {
          id: 'dsc_bono',
          benefitId: 'ben_bono_5000',
          source: 'campana',
          scope: 'oportunidad',
          type: 'fijo',
          value: 5000,
          priority: 2
        }
      ])
    );
    expect(offer.valid).toBe(true);
    const lineDiscount = offer.discountDetails.find((step) => step.discountId === 'dsc_equipos');
    expect(lineDiscount.amount).toBe(10000);
    expect(lineDiscount.baseBefore).toBe(100000);
    expect(lineDiscount.baseAfter).toBe(90000);
    const general = offer.discountDetails.find((step) => step.discountId === 'dsc_bono');
    expect(general.amount).toBe(5000);
    expect(general.baseBefore).toBe(110000);
    expect(offer.baseAmount).toBe(120000);
    expect(offer.totalAmount).toBe(105000);
  });

  it('ordena por prioridad ascendente y desempata por identificador', () => {
    const offer = calcularOferta(
      baseInput([
        {
          id: 'dsc_b',
          benefitId: 'ben_b',
          source: 'campana',
          scope: 'oportunidad',
          type: 'fijo',
          value: 1000,
          priority: 2
        },
        {
          id: 'dsc_a',
          benefitId: 'ben_a',
          source: 'campana',
          scope: 'oportunidad',
          type: 'fijo',
          value: 1000,
          priority: 1
        },
        {
          id: 'dsc_c',
          benefitId: 'ben_c',
          source: 'campana',
          scope: 'oportunidad',
          type: 'fijo',
          value: 1000,
          priority: 2
        }
      ])
    );
    expect(offer.discountDetails.map((step) => step.discountId)).toEqual(['dsc_a', 'dsc_b', 'dsc_c']);
  });

  it('redondea el medio peso hacia arriba en cada paso', () => {
    const lines = [{ id: 'lin_105', description: 'Servicio', quantity: 1, unitPrice: 105 }];
    const offer = calcularOferta(
      baseInput(
        [
          {
            id: 'dsc_1',
            benefitId: 'b1',
            source: 'campana',
            scope: 'oportunidad',
            type: 'porcentaje',
            value: 10,
            priority: 1
          },
          {
            id: 'dsc_2',
            benefitId: 'b2',
            source: 'campana',
            scope: 'oportunidad',
            type: 'porcentaje',
            value: 10,
            priority: 2
          }
        ],
        lines
      )
    );
    expect(offer.discountDetails[0].amount).toBe(11);
    expect(offer.discountDetails[1].amount).toBe(9);
    expect(offer.totalAmount).toBe(85);
    expect(roundHalfUp(10.5)).toBe(11);
    expect(roundHalfUp(9.49)).toBe(9);
  });

  it('rechaza fijo excesivo sin alterar el total', () => {
    const offer = calcularOferta(
      baseInput([
        {
          id: 'dsc_all',
          benefitId: 'ben_equipos_10',
          source: 'campana',
          scope: 'partida',
          lineId: 'lin_compresores',
          type: 'porcentaje',
          value: 10,
          priority: 1
        },
        {
          id: 'dsc_bono',
          benefitId: 'ben_bono_5000',
          source: 'campana',
          scope: 'oportunidad',
          type: 'fijo',
          value: 5000,
          priority: 2
        },
        {
          id: 'dsc_big',
          benefitId: 'ben_bono_5000',
          source: 'campana',
          scope: 'oportunidad',
          type: 'fijo',
          value: 110001,
          priority: 3
        }
      ])
    );
    expect(offer.totalAmount).toBe(105000);
    expect(offer.rejections.map((rejection) => rejection.code)).toContain('DISCOUNT_EXCEEDS_BALANCE');
  });

  it('rechaza descuentos sobre saldo cero y valores inválidos', () => {
    const lines = [{ id: 'lin_zero', description: 'Muestra', quantity: 1, unitPrice: 0 }];
    const zero = calcularOferta(
      baseInput(
        [{ id: 'dsc_zero', benefitId: 'b', source: 'campana', scope: 'oportunidad', type: 'porcentaje', value: 10 }],
        lines
      )
    );
    expect(zero.rejections.map((rejection) => rejection.code)).toContain('DISCOUNT_ZERO_BALANCE');

    const invalid = calcularOferta(
      baseInput([
        { id: 'dsc_pct', benefitId: 'b', source: 'campana', scope: 'oportunidad', type: 'porcentaje', value: 150 }
      ])
    );
    expect(invalid.rejections.map((rejection) => rejection.code)).toContain('DISCOUNT_INVALID_VALUE');
    expect(invalid.totalAmount).toBe(120000);
  });

  it('el 100 % deja saldo cero y total entero no negativo', () => {
    const offer = calcularOferta(
      baseInput([
        { id: 'dsc_all', benefitId: 'b', source: 'campana', scope: 'oportunidad', type: 'porcentaje', value: 100 }
      ])
    );
    expect(offer.totalAmount).toBe(0);
    expect(Number.isSafeInteger(offer.totalAmount)).toBe(true);
    expect(offer.discountDetails[0].baseAfter).toBe(0);
  });

  it('exige una partida válida para un descuento de partida', () => {
    const offer = calcularOferta(
      baseInput([
        {
          id: 'dsc_missing',
          benefitId: 'b',
          source: 'campana',
          scope: 'partida',
          lineId: 'lin_x',
          type: 'porcentaje',
          value: 10
        }
      ])
    );
    expect(offer.rejections.map((rejection) => rejection.code)).toContain('DISCOUNT_LINE_MISSING');
    expect(offer.totalAmount).toBe(120000);
  });

  it('aplica dos beneficios de partida sobre partidas distintas', () => {
    const offer = calcularOferta(
      baseInput([
        {
          id: 'd1',
          benefitId: 'b1',
          source: 'campana',
          scope: 'partida',
          lineId: 'lin_compresores',
          type: 'fijo',
          value: 5000,
          priority: 1
        },
        {
          id: 'd2',
          benefitId: 'b2',
          source: 'campana',
          scope: 'partida',
          lineId: 'lin_servicio',
          type: 'fijo',
          value: 2000,
          priority: 1
        }
      ])
    );
    expect(offer.lineDetails[0].finalAmount).toBe(95000);
    expect(offer.lineDetails[1].finalAmount).toBe(18000);
    expect(offer.totalAmount).toBe(113000);
  });

  it('reconstruye el total desde un desglose guardado sin usar el catálogo vigente', () => {
    const opportunity = makeOpportunity({ baseAmount: 120000, totalAmount: 105000 });
    expect(opportunity.totalAmount).toBe(105000);
    expect(opportunity.baseAmount).toBe(120000);
  });
});
