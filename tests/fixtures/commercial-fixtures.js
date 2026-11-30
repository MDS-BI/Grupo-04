/**
 * Datos sintéticos estables para las pruebas de `003-crm-campanas`.
 *
 * Cada fábrica devuelve una copia nueva para que ninguna prueba comparta
 * referencias; los identificadores son deterministas.
 */

export const FERIA_CAMPAIGN_ID = 'cmp_feria';
export const BODEGA_CAMPAIGN_ID = 'cmp_bodega';
export const TEAM_BENEFIT_ID = 'ben_equipos_10';
export const BONUS_BENEFIT_ID = 'ben_bono_5000';
export const DYNAMIC_BENEFIT_ID = 'ben_dinamica';
export const CLIENT_PROSPECTO_ID = 'cli_prospecto';
export const CLIENT_ACTIVO_ID = 'cli_activo';
export const OTHER_CLIENT_ID = 'cli_otro';

const NOW = '2026-11-01T10:00:00.000Z';

export function makeCampaign(overrides = {}) {
  return {
    id: FERIA_CAMPAIGN_ID,
    code: 'FERIA',
    name: 'Feria de equipos',
    description: 'Campaña comercial de temporada',
    startsAt: '2026-11-01',
    endsAt: '2026-12-31',
    enabled: true,
    compatibleCampaignIds: [],
    allowsManualDiscount: false,
    version: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

export function makeBodegaCampaign(overrides = {}) {
  return makeCampaign({
    id: BODEGA_CAMPAIGN_ID,
    code: 'BODEGA',
    name: 'Liquidación de bodega',
    ...overrides
  });
}

export function makeTeamBenefit(overrides = {}) {
  return {
    id: TEAM_BENEFIT_ID,
    campaignId: FERIA_CAMPAIGN_ID,
    name: '10 % equipos',
    mechanism: 'directo',
    redemptionCode: null,
    scope: 'partida',
    type: 'porcentaje',
    value: 10,
    priority: 1,
    eligibility: { productIds: ['PRD-COMPRESOR'], allowUnreferenced: false, clientCategories: [] },
    limits: { total: 5, perClient: null, maxParticipationsPerClient: null },
    outcomes: [],
    version: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

export function makeBonusBenefit(overrides = {}) {
  return {
    id: BONUS_BENEFIT_ID,
    campaignId: FERIA_CAMPAIGN_ID,
    name: 'Bono oportunidad',
    mechanism: 'codigo',
    redemptionCode: 'FERIA-5000',
    scope: 'oportunidad',
    type: 'fijo',
    value: 5000,
    priority: 2,
    eligibility: { productIds: [], allowUnreferenced: true, clientCategories: [] },
    limits: { total: 3, perClient: null, maxParticipationsPerClient: null },
    outcomes: [],
    version: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

export function makeDynamicBenefit(overrides = {}) {
  return {
    id: DYNAMIC_BENEFIT_ID,
    campaignId: FERIA_CAMPAIGN_ID,
    name: 'Rifa de feria',
    mechanism: 'dinamica',
    redemptionCode: null,
    scope: 'oportunidad',
    type: 'porcentaje',
    value: 10,
    priority: 3,
    eligibility: { productIds: [], allowUnreferenced: true, clientCategories: [] },
    limits: { total: null, perClient: null, maxParticipationsPerClient: 1 },
    outcomes: [
      { id: 'out_10', label: '10 % de descuento', weight: 60, prize: true, type: 'porcentaje', value: 10 },
      { id: 'out_5000', label: 'Bono de $5.000', weight: 30, prize: true, type: 'fijo', value: 5000 },
      { id: 'out_none', label: 'Sin beneficio', weight: 10, prize: false, type: null, value: null }
    ],
    version: 1,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

export function makeCampaigns() {
  const feria = makeCampaign();
  const bodega = makeBodegaCampaign({ compatibleCampaignIds: [FERIA_CAMPAIGN_ID] });
  feria.compatibleCampaignIds = [BODEGA_CAMPAIGN_ID];
  return [feria, bodega];
}

export function makeBenefits() {
  return [makeTeamBenefit(), makeBonusBenefit(), makeDynamicBenefit()];
}

export function makeClientProspecto(overrides = {}) {
  return {
    id: 'ent_prospecto',
    entity_id: CLIENT_PROSPECTO_ID,
    name: 'Prospecto Demo',
    code: 'CLI-PROSPECTO',
    category: 'Prospecto',
    accountOwner: 'Ejecutivo A',
    acquisitionSource: 'Referido',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

export function makeClientActivo(overrides = {}) {
  return {
    id: 'ent_activo',
    entity_id: CLIENT_ACTIVO_ID,
    name: 'Activo Demo',
    code: 'CLI-ACTIVO',
    category: 'Activo',
    accountOwner: 'Ejecutivo A',
    acquisitionSource: 'Referido',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

export function makeLines(documentId = 'doc_feria', overrides = {}) {
  return [
    {
      id: 'lin_compresores',
      documentId,
      description: 'Compresor industrial',
      productId: 'PRD-COMPRESOR',
      quantity: 2,
      unitPrice: 50000,
      position: 0,
      createdAt: NOW,
      updatedAt: NOW
    },
    {
      id: 'lin_servicio',
      documentId,
      description: 'Servicio de instalación',
      productId: null,
      quantity: 1,
      unitPrice: 20000,
      position: 1,
      createdAt: NOW,
      updatedAt: NOW
    }
  ].map((line) => ({ ...line, ...overrides }));
}

export function makeOpportunity(overrides = {}) {
  return {
    id: 'doc_feria',
    entity_id: CLIENT_PROSPECTO_ID,
    folio: 5001,
    series: 'OPP',
    currency: 'CLP',
    status: 'Negociación',
    opportunityTitle: 'Oportunidad de feria',
    opportunityOwner: 'Ejecutivo A',
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    baseAmount: 120000,
    totalAmount: 120000,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides
  };
}

/** Instantánea vacía con las doce colecciones y metadatos `v5`. */
export function makeSnapshot(overrides = {}) {
  return {
    schemaVersion: 5,
    revision: 0,
    committedAt: NOW,
    entities: [makeClientProspecto(), makeClientActivo()],
    documents: [],
    tickets: [],
    contacts: [],
    activities: [],
    trash: [],
    campaigns: [],
    benefits: [],
    participations: [],
    usages: [],
    lines: [],
    discounts: [],
    lastOperations: {},
    ...overrides
  };
}
