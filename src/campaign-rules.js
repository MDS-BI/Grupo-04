/**
 * Reglas puras de campañas y beneficios (US-17 a US-22).
 *
 * Este módulo no lee `localStorage`, no toca el DOM, no usa `Date.now()` ni
 * `Math.random()` y no muta sus entradas. La fecha (`today`) y la fuente
 * aleatoria (`random`) se inyectan desde el llamador.
 */

import { CRM_CATEGORIES } from './module-config.js';
import { isValidCalendarDate } from './crm-rules.js';

export const MECHANISMS = Object.freeze(['directo', 'codigo', 'dinamica']);
export const SCOPES = Object.freeze(['partida', 'oportunidad']);
export const DISCOUNT_TYPES = Object.freeze(['porcentaje', 'fijo']);
export const USAGE_STATES = Object.freeze(['reservado', 'consumido', 'liberado']);
export const CAMPAIGN_STATUSES = Object.freeze(['futura', 'vigente', 'finalizada', 'deshabilitada']);

const ACTIVE_STATES = new Set(['reservado', 'consumido']);

function error(code, field, message) {
  return { code, field, message };
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function toInteger(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

/** Recorta, colapsa espacios internos y convierte a mayúsculas. */
export function normalizeCampaignCode(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').toUpperCase();
}

/** Estado derivado de una campaña con fechas locales inclusivas. */
export function campaignStatus(campaign, today) {
  if (!campaign || typeof campaign !== 'object') return 'deshabilitada';
  if (campaign.enabled === false) return 'deshabilitada';
  const day = String(today ?? '');
  const startsAt = String(campaign.startsAt ?? '');
  const endsAt = String(campaign.endsAt ?? '');
  if (!isValidCalendarDate(day)) {
    // Sin una fecha de referencia válida la campaña no se considera vigente.
    return 'futura';
  }
  if (startsAt && day < startsAt) return 'futura';
  if (endsAt && day > endsAt) return 'finalizada';
  return 'vigente';
}

/** Cuenta reservas activas y consumos; `liberado` nunca cuenta. */
export function contarUso(usages, benefitId, entityId) {
  const list = asArray(usages);
  let total = 0;
  for (const usage of list) {
    if (!usage || usage.benefitId !== benefitId) continue;
    if (!ACTIVE_STATES.has(usage.state)) continue;
    if (entityId !== undefined && entityId !== null && usage.entityId !== entityId) continue;
    total += 1;
  }
  return total;
}

function countState(usages, benefitId, state, entityId) {
  let total = 0;
  for (const usage of asArray(usages)) {
    if (!usage || usage.benefitId !== benefitId || usage.state !== state) continue;
    if (entityId !== undefined && entityId !== null && usage.entityId !== entityId) continue;
    total += 1;
  }
  return total;
}

/** Saldo disponible, reservado y consumido de un beneficio. */
export function benefitAvailability({ benefit, entityId, usages = [], participations = [] } = {}) {
  if (!benefit || typeof benefit !== 'object') {
    return {
      total: null,
      reserved: 0,
      consumed: 0,
      available: null,
      participationsUsed: 0,
      participationsRemaining: null
    };
  }
  const limits = benefit.limits || {};
  const total = Number.isInteger(limits.total) ? limits.total : null;
  const reserved = countState(usages, benefit.id, 'reservado');
  const consumed = countState(usages, benefit.id, 'consumido');
  const usedGlobal = reserved + consumed;
  const available = total === null ? null : Math.max(0, total - usedGlobal);

  const clientReserved = countState(usages, benefit.id, 'reservado', entityId);
  const clientConsumed = countState(usages, benefit.id, 'consumido', entityId);
  const clientUsed = clientReserved + clientConsumed;
  const perClient = Number.isInteger(limits.perClient) ? limits.perClient : null;
  const clientAvailable = perClient === null ? null : Math.max(0, perClient - clientUsed);

  let participationsUsed = 0;
  if (benefit.mechanism === 'dinamica') {
    for (const participation of asArray(participations)) {
      if (!participation || participation.benefitId !== benefit.id) continue;
      if (entityId !== undefined && entityId !== null && participation.entityId !== entityId) continue;
      participationsUsed += 1;
    }
  }
  const participationLimit = Number.isInteger(limits.maxParticipationsPerClient)
    ? limits.maxParticipationsPerClient
    : null;
  const participationsRemaining =
    benefit.mechanism === 'dinamica' && participationLimit !== null
      ? Math.max(0, participationLimit - participationsUsed)
      : null;

  return {
    total,
    reserved,
    consumed,
    available,
    participationsUsed,
    participationsRemaining,
    clientReserved,
    clientConsumed,
    clientAvailable
  };
}

function normalizeCampaignValue(payload, existing) {
  return {
    id: payload.id !== undefined ? payload.id : existing ? existing.id : undefined,
    code: normalizeCampaignCode(payload.code),
    name: String(payload.name ?? '').trim(),
    description: String(payload.description ?? '').trim(),
    startsAt: String(payload.startsAt ?? '').trim(),
    endsAt: String(payload.endsAt ?? '').trim(),
    enabled: payload.enabled === undefined ? true : payload.enabled !== false,
    compatibleCampaignIds: asArray(payload.compatibleCampaignIds).map((value) => String(value)),
    allowsManualDiscount: payload.allowsManualDiscount === true
  };
}

/** Valida los datos de cabecera de una campaña. */
export function validateCampaign(payload = {}, context = {}) {
  const campaigns = asArray(context.campaigns);
  const currentId = context.currentId;
  const value = normalizeCampaignValue(
    payload,
    campaigns.find((item) => item && item.id === currentId)
  );
  const errors = [];

  if (!value.code) {
    errors.push(error('CAMPAIGN_CODE_REQUIRED', 'code', 'El código de la campaña es obligatorio.'));
  } else {
    const clash = campaigns.find(
      (campaign) => campaign && campaign.id !== currentId && normalizeCampaignCode(campaign.code) === value.code
    );
    if (clash) {
      errors.push(error('CAMPAIGN_CODE_DUPLICATE', 'code', 'Ya existe una campaña con ese código.'));
    }
  }

  if (!value.name) {
    errors.push(error('CAMPAIGN_NAME_REQUIRED', 'name', 'El nombre de la campaña es obligatorio.'));
  } else if (value.name.length > 120) {
    errors.push(error('CAMPAIGN_NAME_TOO_LONG', 'name', 'El nombre no puede superar los 120 caracteres.'));
  }

  if (!isValidCalendarDate(value.startsAt)) {
    errors.push(error('CAMPAIGN_DATE_INVALID', 'startsAt', 'La fecha de inicio debe ser una fecha válida.'));
  }
  if (!isValidCalendarDate(value.endsAt)) {
    errors.push(error('CAMPAIGN_DATE_INVALID', 'endsAt', 'La fecha de finalización debe ser una fecha válida.'));
  }
  if (isValidCalendarDate(value.startsAt) && isValidCalendarDate(value.endsAt) && value.endsAt < value.startsAt) {
    errors.push(error('CAMPAIGN_DATE_ORDER', 'endsAt', 'La fecha final debe ser igual o posterior al inicio.'));
  }

  const byId = new Map(campaigns.map((campaign) => [campaign && campaign.id, campaign]));
  const seen = new Set();
  for (const compatibleId of value.compatibleCampaignIds) {
    if (compatibleId === currentId || (value.id && compatibleId === value.id)) {
      errors.push(error('CAMPAIGN_COMPAT_SELF', 'compatible', 'Una campaña no puede ser compatible consigo misma.'));
      continue;
    }
    const target = byId.get(compatibleId);
    if (!target) {
      errors.push(error('CAMPAIGN_COMPAT_UNKNOWN', 'compatible', 'La campaña compatible no existe.'));
      continue;
    }
    if (seen.has(compatibleId)) continue;
    seen.add(compatibleId);
    if (currentId) {
      const reciprocal = asArray(target.compatibleCampaignIds).includes(currentId);
      if (!reciprocal) {
        errors.push(
          error(
            'CAMPAIGN_COMPAT_ASYMMETRIC',
            'compatible',
            `La compatibilidad con ${target.code || target.name || 'la campaña'} debe ser recíproca.`
          )
        );
      }
    }
  }

  return { valid: errors.length === 0, errors, value: errors.length === 0 ? value : undefined };
}

function normalizeBenefitValue(payload, existing) {
  const limits = payload.limits || (existing && existing.limits) || {};
  const eligibility = payload.eligibility || (existing && existing.eligibility) || {};
  const mechanism = String(payload.mechanism ?? (existing && existing.mechanism) ?? 'directo');
  return {
    id: payload.id !== undefined ? payload.id : existing ? existing.id : undefined,
    campaignId: String(payload.campaignId ?? (existing && existing.campaignId) ?? ''),
    name: String(payload.name ?? '').trim(),
    mechanism,
    redemptionCode:
      mechanism === 'codigo'
        ? normalizeCampaignCode(payload.redemptionCode ?? (existing && existing.redemptionCode))
        : null,
    scope: String(payload.scope ?? (existing && existing.scope) ?? 'oportunidad'),
    type: String(payload.type ?? (existing && existing.type) ?? 'porcentaje'),
    value: toInteger(payload.value !== undefined ? payload.value : existing && existing.value),
    priority: toInteger(payload.priority !== undefined ? payload.priority : existing && existing.priority) ?? 0,
    eligibility: {
      productIds: asArray(eligibility.productIds)
        .map((id) => String(id).trim())
        .filter(Boolean),
      allowUnreferenced: eligibility.allowUnreferenced === true,
      clientCategories: asArray(eligibility.clientCategories).map((value) => String(value).trim())
    },
    limits: {
      total: Number.isInteger(limits.total) ? limits.total : null,
      perClient: Number.isInteger(limits.perClient) ? limits.perClient : null,
      maxParticipationsPerClient: toInteger(limits.maxParticipationsPerClient)
    },
    outcomes: asArray(payload.outcomes !== undefined ? payload.outcomes : existing && existing.outcomes).map(
      (outcome) => ({
        id: String(outcome.id ?? ''),
        label: String(outcome.label ?? '').trim(),
        weight: Number(outcome.weight),
        prize: outcome.prize === true,
        type: outcome.prize === true ? String(outcome.type ?? '') : null,
        value: outcome.prize === true ? toInteger(outcome.value) : null
      })
    )
  };
}

/** Valida los resultados y pesos de una dinámica. */
export function validateDynamic(benefit = {}) {
  const outcomes = asArray(benefit.outcomes);
  const errors = [];
  if (outcomes.length === 0) {
    errors.push(error('DYNAMIC_EMPTY', 'outcomes', 'La dinámica necesita al menos un resultado.'));
    return { valid: false, errors };
  }
  let sum = 0;
  for (const outcome of outcomes) {
    const weight = Number(outcome && outcome.weight);
    if (!Number.isFinite(weight) || weight <= 0) {
      errors.push(error('DYNAMIC_WEIGHT_INVALID', 'outcomes', 'Cada resultado debe tener un peso mayor que cero.'));
    } else {
      sum += weight;
    }
    if (outcome && outcome.prize === true) {
      const prizeType = String(outcome.type ?? '');
      const prizeValue = toInteger(outcome.value);
      const validType = DISCOUNT_TYPES.includes(prizeType);
      const validValue =
        prizeType === 'porcentaje'
          ? prizeValue !== null && prizeValue >= 1 && prizeValue <= 100
          : prizeValue !== null && prizeValue > 0;
      if (!validType || !validValue || !String(outcome.label ?? '').trim()) {
        errors.push(
          error('DYNAMIC_PRIZE_INVALID', 'outcomes', 'El resultado con premio debe indicar tipo y valor válidos.')
        );
      }
    } else if (outcome && outcome.type !== null && outcome.type !== undefined && outcome.type !== '') {
      errors.push(error('DYNAMIC_NO_PRIZE_INVALID', 'outcomes', 'Un resultado sin premio no lleva tipo ni valor.'));
    } else if (outcome && outcome.value !== null && outcome.value !== undefined && outcome.value !== '') {
      errors.push(error('DYNAMIC_NO_PRIZE_INVALID', 'outcomes', 'Un resultado sin premio no lleva tipo ni valor.'));
    }
  }
  if (Math.abs(sum - 100) > 0) {
    errors.push(error('DYNAMIC_WEIGHT_SUM', 'outcomes', 'La suma de los pesos debe ser exactamente 100.'));
  }
  return { valid: errors.length === 0, errors };
}

/** Valida un beneficio y su relación con la campaña. */
export function validateBenefit(payload = {}, context = {}) {
  const campaigns = asArray(context.campaigns);
  const benefits = asArray(context.benefits);
  const existing = benefits.find((item) => item && item.id === context.currentId);
  const value = normalizeBenefitValue(payload, existing);
  const errors = [];

  if (!campaigns.some((campaign) => campaign && campaign.id === value.campaignId)) {
    errors.push(error('BENEFIT_CAMPAIGN_UNKNOWN', 'campaignId', 'La campaña del beneficio no existe.'));
  }
  if (!value.name) {
    errors.push(error('BENEFIT_NAME_REQUIRED', 'name', 'El nombre del beneficio es obligatorio.'));
  } else if (value.name.length > 120) {
    errors.push(error('BENEFIT_NAME_TOO_LONG', 'name', 'El nombre del beneficio no puede superar los 120 caracteres.'));
  }
  if (!MECHANISMS.includes(value.mechanism)) {
    errors.push(error('BENEFIT_MECHANISM_INVALID', 'mechanism', 'El mecanismo del beneficio no es válido.'));
  }
  if (value.mechanism === 'codigo') {
    if (!value.redemptionCode) {
      errors.push(error('BENEFIT_CODE_REQUIRED', 'redemptionCode', 'El código de canje es obligatorio.'));
    } else {
      const clash = benefits.find(
        (benefit) =>
          benefit &&
          benefit.id !== context.currentId &&
          normalizeCampaignCode(benefit.redemptionCode) === value.redemptionCode
      );
      if (clash) {
        errors.push(
          error('BENEFIT_CODE_DUPLICATE', 'redemptionCode', 'Ya existe un beneficio con ese código de canje.')
        );
      }
    }
  } else if (payload.redemptionCode) {
    errors.push(
      error('BENEFIT_CODE_NOT_ALLOWED', 'redemptionCode', 'Solo el mecanismo por código lleva código de canje.')
    );
  }
  if (!SCOPES.includes(value.scope)) {
    errors.push(error('BENEFIT_SCOPE_INVALID', 'scope', 'El alcance del beneficio no es válido.'));
  }
  if (!DISCOUNT_TYPES.includes(value.type)) {
    errors.push(error('BENEFIT_TYPE_INVALID', 'type', 'El tipo de descuento no es válido.'));
  } else if (value.type === 'porcentaje') {
    if (value.value === null || value.value < 1 || value.value > 100) {
      errors.push(error('BENEFIT_PERCENT_RANGE', 'value', 'El porcentaje debe ser un entero entre 1 y 100.'));
    }
  } else if (value.value === null || value.value <= 0) {
    errors.push(error('BENEFIT_FIXED_RANGE', 'value', 'El monto fijo debe ser un entero mayor que cero.'));
  }
  if (!Number.isInteger(value.priority) || value.priority < 0) {
    errors.push(error('BENEFIT_PRIORITY_INVALID', 'priority', 'La prioridad debe ser un entero mayor o igual a cero.'));
  }
  const limits = value.limits || {};
  for (const key of ['total', 'perClient']) {
    const limit = limits[key];
    if (limit !== null && (!Number.isInteger(limit) || limit <= 0)) {
      errors.push(
        error('BENEFIT_LIMIT_INVALID', 'limits', 'Los cupos deben ser enteros mayores que cero o sin límite.')
      );
    }
  }
  if (value.mechanism === 'dinamica') {
    if (!Number.isInteger(limits.maxParticipationsPerClient) || limits.maxParticipationsPerClient < 1) {
      errors.push(
        error(
          'BENEFIT_PARTICIPATION_LIMIT_INVALID',
          'limits',
          'La dinámica exige un límite de participaciones por cliente.'
        )
      );
    }
  } else if (limits.maxParticipationsPerClient !== null) {
    errors.push(
      error(
        'BENEFIT_PARTICIPATION_LIMIT_INVALID',
        'limits',
        'Solo las dinámicas llevan límite de participaciones por cliente.'
      )
    );
  }
  if (value.eligibility.productIds.some((id) => !id)) {
    errors.push(
      error('BENEFIT_ELIGIBILITY_INVALID', 'eligibility', 'Los productos elegibles deben ser identificadores válidos.')
    );
  }
  if (value.eligibility.clientCategories.some((category) => !CRM_CATEGORIES.includes(category))) {
    errors.push(error('BENEFIT_CATEGORY_INVALID', 'eligibility', 'Las categorías de cliente no son válidas.'));
  }
  if (value.mechanism === 'dinamica') {
    errors.push(...validateDynamic(value).errors);
  }

  return { valid: errors.length === 0, errors, value: errors.length === 0 ? value : undefined };
}

function lineMatches(benefit, lines) {
  const productIds = asArray(benefit.eligibility && benefit.eligibility.productIds);
  if (productIds.length === 0) return true;
  return asArray(lines).some((line) => {
    if (!line) return false;
    const productId = String(line.productId ?? '').trim();
    if (productId && productIds.includes(productId)) return true;
    return !productId && benefit.eligibility.allowUnreferenced === true;
  });
}

function campaignsCompatible(first, second, campaignsById) {
  if (!first || !second) return false;
  if (first.id === second.id) return true;
  const a = campaignsById.get(first.id);
  const b = campaignsById.get(second.id);
  if (!a || !b) return false;
  return asArray(a.compatibleCampaignIds).includes(b.id) && asArray(b.compatibleCampaignIds).includes(a.id);
}

/**
 * Evalúa el catálogo contra un cliente, sus partidas, la selección de descuentos
 * y los cupos vigentes. No elige por el usuario: devuelve conflictos.
 */
export function evaluarCondiciones(input = {}) {
  const {
    today,
    entity,
    lines = [],
    selection = {},
    campaigns = [],
    benefits = [],
    usages = [],
    participations = [],
    discountBeingEdited = null
  } = input;

  const campaignById = new Map(asArray(campaigns).map((campaign) => [campaign && campaign.id, campaign]));
  const effectiveUsages = asArray(usages).filter(
    (usage) => !(discountBeingEdited && usage && usage.discountId === discountBeingEdited)
  );
  const entityId = entity && (entity.entity_id || entity.entityId || entity.id);
  const errors = [];
  const conflicts = [];
  const availability = {};
  const candidates = [];

  for (const benefit of asArray(benefits)) {
    if (!benefit || !benefit.id) continue;
    const campaign = campaignById.get(benefit.campaignId);
    const state = campaign ? campaignStatus(campaign, today) : 'deshabilitada';
    const av = benefitAvailability({ benefit, entityId, usages: effectiveUsages, participations });
    availability[benefit.id] = av;

    let reason = null;
    if (!campaign || state !== 'vigente') reason = 'CAMPAIGN_NOT_ACTIVE';
    else if (
      asArray(benefit.eligibility && benefit.eligibility.clientCategories).length > 0 &&
      !benefit.eligibility.clientCategories.includes(entity && entity.category)
    ) {
      reason = 'CLIENT_NOT_ELIGIBLE';
    } else if (!lineMatches(benefit, lines)) {
      reason = 'PRODUCT_NOT_ELIGIBLE';
    } else if (av.available === 0 || av.clientAvailable === 0) {
      reason = 'BENEFIT_LIMIT_REACHED';
    } else if (benefit.mechanism === 'dinamica' && av.participationsRemaining === 0) {
      reason = 'PARTICIPATION_LIMIT_REACHED';
    }

    candidates.push({
      benefitId: benefit.id,
      campaignId: benefit.campaignId,
      name: benefit.name || '',
      mechanism: benefit.mechanism,
      scope: benefit.scope,
      type: benefit.type,
      value: benefit.value,
      eligible: reason === null,
      reason,
      availability: av
    });
  }

  const discounts = asArray(selection && selection.discounts);
  const selectedBenefits = discounts
    .filter((discount) => discount && discount.source !== 'manual' && discount.benefitId)
    .map((discount) => ({
      discount,
      benefit: asArray(benefits).find((benefit) => benefit && benefit.id === discount.benefitId)
    }))
    .filter((entry) => entry.benefit);

  for (let i = 0; i < selectedBenefits.length; i += 1) {
    const left = selectedBenefits[i];
    const leftCampaign = campaignById.get(left.benefit.campaignId);
    if (!leftCampaign) {
      errors.push(error('REFERENCE_MISSING', 'selection', 'La campaña de un beneficio seleccionado no existe.'));
      continue;
    }
    for (let j = i + 1; j < selectedBenefits.length; j += 1) {
      const right = selectedBenefits[j];
      const rightCampaign = campaignById.get(right.benefit.campaignId);
      if (!rightCampaign) continue;
      if (
        left.discount.lineId &&
        left.discount.lineId === right.discount.lineId &&
        left.benefit.id === right.benefit.id
      ) {
        conflicts.push(
          error('BENEFIT_CONFLICT', 'selection', 'El mismo beneficio no puede repetirse en la misma partida.')
        );
      } else if (!campaignsCompatible(leftCampaign, rightCampaign, campaignById)) {
        conflicts.push(
          error('BENEFIT_CONFLICT', 'selection', `Estos beneficios no pueden combinarse. Elige cuál mantener.`)
        );
      }
    }
  }

  const hasManual = discounts.some((discount) => discount && discount.source === 'manual');
  if (hasManual) {
    for (const entry of selectedBenefits) {
      const campaign = campaignById.get(entry.benefit.campaignId);
      if (campaign && campaign.allowsManualDiscount !== true) {
        conflicts.push(error('MANUAL_NOT_COMPATIBLE', 'selection', 'La campaña no admite descuentos manuales.'));
      }
    }
  }

  // Un beneficio seleccionado que no es elegible produce un error estable.
  for (const entry of selectedBenefits) {
    const candidate = candidates.find((item) => item.benefitId === entry.benefit.id);
    if (candidate && candidate.reason) {
      const message =
        candidate.reason === 'BENEFIT_LIMIT_REACHED'
          ? 'No quedan cupos disponibles para este beneficio.'
          : candidate.reason === 'PARTICIPATION_LIMIT_REACHED'
            ? 'El cliente alcanzó el límite de participaciones.'
            : candidate.reason === 'CLIENT_NOT_ELIGIBLE'
              ? 'El cliente no cumple las condiciones de este beneficio.'
              : candidate.reason === 'PRODUCT_NOT_ELIGIBLE'
                ? 'La partida no es elegible para este beneficio.'
                : 'La campaña no está vigente.';
      errors.push(error(candidate.reason, 'selection', message));
    }
  }

  return { valid: errors.length === 0 && conflicts.length === 0, errors, conflicts, candidates, availability };
}

/** Elige un resultado de dinámica de forma determinista con la fuente inyectada. */
export function resolverDinamica(benefit, random) {
  const outcomes = asArray(benefit && benefit.outcomes);
  if (outcomes.length === 0) return null;
  const clamped = Math.min(Math.max(Number.isFinite(Number(random)) ? Number(random) : 0, 0), 0.999999999999);
  const threshold = clamped * 100;
  let cumulative = 0;
  let chosen = outcomes[outcomes.length - 1];
  for (const outcome of outcomes) {
    cumulative += Number(outcome.weight) || 0;
    if (threshold < cumulative) {
      chosen = outcome;
      break;
    }
  }
  const result = {
    outcomeId: chosen.id,
    label: chosen.label || (chosen.prize ? 'Beneficio' : 'Sin beneficio'),
    prize: chosen.prize === true
  };
  if (chosen.prize === true) {
    result.type = chosen.type;
    result.value = chosen.value;
  }
  return result;
}
