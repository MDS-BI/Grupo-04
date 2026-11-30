import { describe, it, expect } from 'vitest';
import {
  normalizeCampaignCode,
  campaignStatus,
  validateCampaign,
  validateBenefit,
  validateDynamic,
  benefitAvailability,
  evaluarCondiciones,
  resolverDinamica
} from '../../src/campaign-rules.js';
import {
  makeCampaign,
  makeBodegaCampaign,
  makeCampaigns,
  makeTeamBenefit,
  makeBonusBenefit,
  makeDynamicBenefit,
  makeBenefits,
  makeClientProspecto,
  makeClientActivo,
  makeLines,
  CLIENT_PROSPECTO_ID,
  TEAM_BENEFIT_ID,
  BONUS_BENEFIT_ID,
  DYNAMIC_BENEFIT_ID,
  FERIA_CAMPAIGN_ID
} from '../fixtures/commercial-fixtures.js';

const TODAY = '2026-11-15';

describe('US17 — reglas de campañas', () => {
  it('normaliza códigos con trim, espacios colapsados y mayúsculas', () => {
    expect(normalizeCampaignCode('feria')).toBe('FERIA');
    expect(normalizeCampaignCode(' FERIA ')).toBe('FERIA');
    expect(normalizeCampaignCode('Fe  ria')).toBe('FE RIA');
    expect(normalizeCampaignCode(null)).toBe('');
    expect(normalizeCampaignCode(42)).toBe('');
  });

  it('calcula el estado con fechas inclusivas y deshabilitada gana', () => {
    const campaign = makeCampaign({ startsAt: '2026-11-01', endsAt: '2026-11-15' });
    expect(campaignStatus(campaign, '2026-10-31')).toBe('futura');
    expect(campaignStatus(campaign, '2026-11-01')).toBe('vigente');
    expect(campaignStatus(campaign, '2026-11-15')).toBe('vigente');
    expect(campaignStatus(campaign, '2026-11-16')).toBe('finalizada');
    expect(campaignStatus({ ...campaign, enabled: false }, '2026-11-10')).toBe('deshabilitada');
  });

  it('valida código único incluyendo deshabilitadas y conserva el registro anterior', () => {
    const campaigns = [makeCampaign()];
    const duplicate = validateCampaign(
      { code: ' feria ', name: 'Otra', startsAt: '2026-11-01', endsAt: '2026-11-30' },
      { campaigns }
    );
    expect(duplicate.valid).toBe(false);
    expect(duplicate.errors.map((error) => error.code)).toContain('CAMPAIGN_CODE_DUPLICATE');
    expect(campaigns).toHaveLength(1);
    expect(campaigns[0].code).toBe('FERIA');

    const disabled = validateCampaign(
      { code: 'FERIA', name: 'Otra', startsAt: '2026-11-01', endsAt: '2026-11-30' },
      { campaigns: [{ ...makeCampaign(), enabled: false }] }
    );
    expect(disabled.valid).toBe(false);
  });

  it('rechaza fechas inválidas, invertidas, nombre vacío y compatibilidad asimétrica', () => {
    const campaigns = makeCampaigns();
    const invalid = validateCampaign(
      { code: 'NUEVA', name: '', startsAt: '2026-02-30', endsAt: '2026-01-01' },
      { campaigns }
    );
    expect(invalid.valid).toBe(false);
    const codes = invalid.errors.map((error) => error.code);
    expect(codes).toContain('CAMPAIGN_NAME_REQUIRED');
    expect(codes).toContain('CAMPAIGN_DATE_INVALID');

    const inverted = validateCampaign(
      { code: 'NUEVA', name: 'Nueva', startsAt: '2026-11-30', endsAt: '2026-11-01' },
      { campaigns }
    );
    expect(inverted.errors.map((error) => error.code)).toContain('CAMPAIGN_DATE_ORDER');

    const asymmetric = validateCampaign(
      {
        code: 'NUEVA',
        name: 'Nueva',
        startsAt: '2026-11-01',
        endsAt: '2026-11-30',
        compatibleCampaignIds: ['cmp_bodega']
      },
      { campaigns: [makeBodegaCampaign()], currentId: 'cmp_nueva' }
    );
    expect(asymmetric.errors.map((error) => error.code)).toContain('CAMPAIGN_COMPAT_ASYMMETRIC');

    const self = validateCampaign(
      {
        code: 'NUEVA',
        name: 'Nueva',
        startsAt: '2026-11-01',
        endsAt: '2026-11-30',
        compatibleCampaignIds: ['cmp_nueva']
      },
      { campaigns, currentId: 'cmp_nueva' }
    );
    expect(self.errors.map((error) => error.code)).toContain('CAMPAIGN_COMPAT_SELF');

    const unknown = validateCampaign(
      {
        code: 'NUEVA',
        name: 'Nueva',
        startsAt: '2026-11-01',
        endsAt: '2026-11-30',
        compatibleCampaignIds: ['cmp_inexistente']
      },
      { campaigns }
    );
    expect(unknown.errors.map((error) => error.code)).toContain('CAMPAIGN_COMPAT_UNKNOWN');
  });
});

describe('US17 — reglas de beneficios', () => {
  const campaigns = makeCampaigns();

  it('exige código de canje único solo en el mecanismo por código', () => {
    const base = makeBonusBenefit();
    const duplicate = validateBenefit({ ...base, id: undefined, name: 'Otro bono' }, { campaigns, benefits: [base] });
    expect(duplicate.errors.map((error) => error.code)).toContain('BENEFIT_CODE_DUPLICATE');

    const missing = validateBenefit({ ...base, id: undefined, redemptionCode: '' }, { campaigns, benefits: [] });
    expect(missing.errors.map((error) => error.code)).toContain('BENEFIT_CODE_REQUIRED');

    const notAllowed = validateBenefit(
      { ...makeTeamBenefit(), id: undefined, redemptionCode: 'X' },
      { campaigns, benefits: [] }
    );
    expect(notAllowed.errors.map((error) => error.code)).toContain('BENEFIT_CODE_NOT_ALLOWED');
  });

  it('valida porcentaje, fijo, prioridad, cupos y elegibilidad', () => {
    const invalid = validateBenefit(
      {
        ...makeTeamBenefit(),
        id: undefined,
        name: 'Inválido',
        value: 101,
        priority: -1,
        limits: { total: 0, perClient: -2, maxParticipationsPerClient: null },
        eligibility: { productIds: [''], clientCategories: ['Desconocido'] }
      },
      { campaigns, benefits: [] }
    );
    const codes = invalid.errors.map((error) => error.code);
    expect(codes).toContain('BENEFIT_PERCENT_RANGE');
    expect(codes).toContain('BENEFIT_PRIORITY_INVALID');
    expect(codes).toContain('BENEFIT_LIMIT_INVALID');
    expect(codes).toContain('BENEFIT_CATEGORY_INVALID');

    const zeroFixed = validateBenefit({ ...makeBonusBenefit(), id: undefined, value: 0 }, { campaigns, benefits: [] });
    expect(zeroFixed.errors.map((error) => error.code)).toContain('BENEFIT_FIXED_RANGE');
  });

  it('exige límite de participaciones en dinámicas y lo prohíbe en los demás', () => {
    const dynamic = validateBenefit(
      {
        ...makeDynamicBenefit(),
        id: undefined,
        limits: { total: null, perClient: null, maxParticipationsPerClient: null }
      },
      { campaigns, benefits: [] }
    );
    expect(dynamic.errors.map((error) => error.code)).toContain('BENEFIT_PARTICIPATION_LIMIT_INVALID');

    const direct = validateBenefit(
      {
        ...makeTeamBenefit(),
        id: undefined,
        limits: { total: null, perClient: null, maxParticipationsPerClient: 2 }
      },
      { campaigns, benefits: [] }
    );
    expect(direct.errors.map((error) => error.code)).toContain('BENEFIT_PARTICIPATION_LIMIT_INVALID');
  });

  it('valida pesos, premios y rama sin beneficio de una dinámica', () => {
    const empty = validateDynamic({ outcomes: [] });
    expect(empty.errors.map((error) => error.code)).toContain('DYNAMIC_EMPTY');

    const wrongSum = validateDynamic({
      outcomes: [
        { id: 'a', label: 'A', weight: 40, prize: true, type: 'porcentaje', value: 10 },
        { id: 'b', label: 'B', weight: 59, prize: false, type: null, value: null }
      ]
    });
    expect(wrongSum.errors.map((error) => error.code)).toContain('DYNAMIC_WEIGHT_SUM');

    const badPrize = validateDynamic({
      outcomes: [{ id: 'a', label: 'A', weight: 100, prize: true, type: 'porcentaje', value: 0 }]
    });
    expect(badPrize.errors.map((error) => error.code)).toContain('DYNAMIC_PRIZE_INVALID');

    const badNoPrize = validateDynamic({
      outcomes: [{ id: 'a', label: 'A', weight: 100, prize: false, type: 'fijo', value: 100 }]
    });
    expect(badNoPrize.errors.map((error) => error.code)).toContain('DYNAMIC_NO_PRIZE_INVALID');
  });
});

describe('US17 — disponibilidad de cupos', () => {
  it('cuenta reservado y consumido, excluye liberado y respeta límites', () => {
    const benefit = makeTeamBenefit({ limits: { total: 3, perClient: 2, maxParticipationsPerClient: null } });
    const usages = [
      { id: 'u1', benefitId: TEAM_BENEFIT_ID, entityId: CLIENT_PROSPECTO_ID, state: 'reservado' },
      { id: 'u2', benefitId: TEAM_BENEFIT_ID, entityId: CLIENT_PROSPECTO_ID, state: 'consumido' },
      { id: 'u3', benefitId: TEAM_BENEFIT_ID, entityId: 'cli_activo', state: 'reservado' },
      { id: 'u4', benefitId: TEAM_BENEFIT_ID, entityId: 'cli_activo', state: 'liberado' }
    ];
    const availability = benefitAvailability({
      benefit,
      entityId: CLIENT_PROSPECTO_ID,
      usages,
      participations: []
    });
    expect(availability.reserved).toBe(2);
    expect(availability.consumed).toBe(1);
    expect(availability.available).toBe(0);
    expect(availability.clientAvailable).toBe(0);
  });

  it('devuelve null cuando no hay límite y no inventa un número', () => {
    const benefit = makeTeamBenefit({ limits: { total: null, perClient: null, maxParticipationsPerClient: null } });
    const availability = benefitAvailability({ benefit, entityId: CLIENT_PROSPECTO_ID, usages: [] });
    expect(availability.available).toBeNull();
    expect(availability.clientAvailable).toBeNull();
  });

  it('cuenta participaciones de dinámica por cliente', () => {
    const benefit = makeDynamicBenefit();
    const participations = [{ id: 'p1', benefitId: DYNAMIC_BENEFIT_ID, entityId: CLIENT_PROSPECTO_ID }];
    const availability = benefitAvailability({
      benefit,
      entityId: CLIENT_PROSPECTO_ID,
      usages: [],
      participations
    });
    expect(availability.participationsUsed).toBe(1);
    expect(availability.participationsRemaining).toBe(0);
  });
});

describe('US18 — evaluación de condiciones', () => {
  const campaigns = makeCampaigns();
  const lines = makeLines();
  const entity = makeClientProspecto();

  it('marca campaña no vigente y cliente fuera de categoría', () => {
    const inactive = evaluarCondiciones({
      today: '2027-01-10',
      entity,
      lines,
      selection: { discounts: [] },
      campaigns,
      benefits: [makeTeamBenefit()],
      usages: [],
      participations: []
    });
    expect(inactive.candidates[0].reason).toBe('CAMPAIGN_NOT_ACTIVE');

    const restricted = makeTeamBenefit({
      eligibility: { productIds: [], allowUnreferenced: true, clientCategories: ['Activo'] }
    });
    const notEligible = evaluarCondiciones({
      today: TODAY,
      entity,
      lines,
      selection: { discounts: [] },
      campaigns,
      benefits: [restricted],
      usages: [],
      participations: []
    });
    expect(notEligible.candidates[0].reason).toBe('CLIENT_NOT_ELIGIBLE');
  });

  it('rechaza producto no elegible y límites globales o por cliente', () => {
    const product = makeTeamBenefit({
      eligibility: { productIds: ['PRD-OTRO'], allowUnreferenced: false, clientCategories: [] }
    });
    const productResult = evaluarCondiciones({
      today: TODAY,
      entity,
      lines,
      selection: { discounts: [] },
      campaigns,
      benefits: [product],
      usages: [],
      participations: []
    });
    expect(productResult.candidates[0].reason).toBe('PRODUCT_NOT_ELIGIBLE');

    const limited = makeTeamBenefit({ limits: { total: 1, perClient: null, maxParticipationsPerClient: null } });
    const limitResult = evaluarCondiciones({
      today: TODAY,
      entity,
      lines,
      selection: { discounts: [] },
      campaigns,
      benefits: [limited],
      usages: [{ id: 'u1', benefitId: TEAM_BENEFIT_ID, entityId: CLIENT_PROSPECTO_ID, state: 'reservado' }],
      participations: []
    });
    expect(limitResult.candidates[0].reason).toBe('BENEFIT_LIMIT_REACHED');
  });

  it('exige compatibilidad bilateral entre campañas distintas', () => {
    const independent = makeCampaigns().map((campaign) => ({ ...campaign, compatibleCampaignIds: [] }));
    const other = makeBonusBenefit({ campaignId: 'cmp_bodega' });
    const result = evaluarCondiciones({
      today: TODAY,
      entity,
      lines,
      selection: {
        discounts: [
          { benefitId: TEAM_BENEFIT_ID, scope: 'partida', lineId: 'lin_compresores' },
          { benefitId: BONUS_BENEFIT_ID, scope: 'oportunidad' }
        ]
      },
      campaigns: independent,
      benefits: [makeTeamBenefit(), other],
      usages: [],
      participations: []
    });
    expect(result.valid).toBe(false);
    expect(result.conflicts.map((conflict) => conflict.code)).toContain('BENEFIT_CONFLICT');
  });

  it('permite dos beneficios de la misma campaña y rechaza manual sin permiso', () => {
    const same = evaluarCondiciones({
      today: TODAY,
      entity,
      lines,
      selection: {
        discounts: [
          { benefitId: TEAM_BENEFIT_ID, scope: 'partida', lineId: 'lin_compresores' },
          { benefitId: BONUS_BENEFIT_ID, scope: 'oportunidad' }
        ]
      },
      campaigns,
      benefits: [makeTeamBenefit(), makeBonusBenefit()],
      usages: [],
      participations: []
    });
    expect(same.conflicts).toHaveLength(0);

    const manual = evaluarCondiciones({
      today: TODAY,
      entity,
      lines,
      selection: {
        discounts: [
          { benefitId: TEAM_BENEFIT_ID, scope: 'partida', lineId: 'lin_compresores' },
          { source: 'manual', scope: 'oportunidad', type: 'fijo', value: 1000 }
        ]
      },
      campaigns,
      benefits: [makeTeamBenefit()],
      usages: [],
      participations: []
    });
    expect(manual.conflicts.map((conflict) => conflict.code)).toContain('MANUAL_NOT_COMPATIBLE');
  });

  it('descuenta del saldo la reserva que se está editando', () => {
    const benefit = makeTeamBenefit({ limits: { total: 1, perClient: null, maxParticipationsPerClient: null } });
    const usages = [
      { id: 'u1', benefitId: TEAM_BENEFIT_ID, entityId: CLIENT_PROSPECTO_ID, state: 'reservado', discountId: 'dsc_1' }
    ];
    const input = {
      today: TODAY,
      entity,
      lines,
      selection: { discounts: [{ benefitId: TEAM_BENEFIT_ID, scope: 'partida', lineId: 'lin_compresores' }] },
      campaigns,
      benefits: [benefit],
      usages,
      participations: []
    };
    expect(evaluarCondiciones(input).candidates[0].reason).toBe('BENEFIT_LIMIT_REACHED');
    expect(evaluarCondiciones({ ...input, discountBeingEdited: 'dsc_1' }).candidates[0].eligible).toBe(true);
  });

  it('marca límite de participaciones de una dinámica', () => {
    const result = evaluarCondiciones({
      today: TODAY,
      entity: makeClientActivo(),
      lines,
      selection: { discounts: [] },
      campaigns,
      benefits: [makeDynamicBenefit()],
      usages: [],
      participations: [{ id: 'p1', benefitId: DYNAMIC_BENEFIT_ID, entityId: 'cli_activo' }]
    });
    expect(result.candidates[0].reason).toBe('PARTICIPATION_LIMIT_REACHED');
  });
});

describe('US18 — sorteo determinista', () => {
  const benefit = makeDynamicBenefit();

  it('devuelve el primer resultado con random 0 y el último cerca de 1', () => {
    expect(resolverDinamica(benefit, 0).outcomeId).toBe('out_10');
    expect(resolverDinamica(benefit, 0.999999).outcomeId).toBe('out_none');
  });

  it('respeta los límites de cada intervalo', () => {
    expect(resolverDinamica(benefit, 0.59).outcomeId).toBe('out_10');
    expect(resolverDinamica(benefit, 0.6).outcomeId).toBe('out_5000');
    expect(resolverDinamica(benefit, 0.89).outcomeId).toBe('out_5000');
    expect(resolverDinamica(benefit, 0.9).outcomeId).toBe('out_none');
  });

  it('normaliza valores fuera de rango y conserva la rama sin premio', () => {
    expect(resolverDinamica(benefit, -5).outcomeId).toBe('out_10');
    expect(resolverDinamica(benefit, 5).outcomeId).toBe('out_none');
    const noPrize = resolverDinamica(benefit, 0.95);
    expect(noPrize.prize).toBe(false);
    expect(noPrize.type).toBeUndefined();
    expect(noPrize.value).toBeUndefined();
    expect(noPrize.label).toBe('Sin beneficio');
  });

  it('usa el mismo resultado para la misma fuente inyectada', () => {
    expect(resolverDinamica(benefit, 0.42)).toEqual(resolverDinamica(benefit, 0.42));
  });
});

describe('US17/U20 — catálogo y compatibilidad de ejemplo', () => {
  it('el fixture FERIA incluye dos beneficios y compatibilidad bilateral', () => {
    const campaigns = makeCampaigns();
    expect(campaigns[0].id).toBe(FERIA_CAMPAIGN_ID);
    expect(campaigns[0].compatibleCampaignIds).toContain('cmp_bodega');
    expect(campaigns[1].compatibleCampaignIds).toContain(FERIA_CAMPAIGN_ID);
    expect(makeBenefits().map((benefit) => benefit.id)).toEqual([
      TEAM_BENEFIT_ID,
      BONUS_BENEFIT_ID,
      DYNAMIC_BENEFIT_ID
    ]);
  });
});
