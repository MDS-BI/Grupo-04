/** Saldos disponible/reservado/consumido de los beneficios (US-21 y US-22). */

import { benefitAvailability } from '../campaign-rules.js';
import { formatClp, formatLocalDate } from './campaign-list.js';

const STATE_LABELS = Object.freeze({
  reservado: 'Reservado',
  consumido: 'Consumido',
  liberado: 'Liberado'
});

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function stateRow(state, count) {
  const row = element('li', `benefit-usage benefit-usage--${state}`);
  row.dataset.usageState = state;
  row.textContent = `${STATE_LABELS[state]}: ${count}`;
  return row;
}

/**
 * Renderiza `#benefit-availability`. El estado se muestra con texto y clase;
 * `entityDeleted` se presenta como «Referencia histórica» sin datos de contacto.
 */
export function renderBenefitAvailability(
  container,
  {
    campaigns = [],
    benefits = [],
    usages = [],
    participations = [],
    entities = [],
    documents = [],
    lines = [],
    entityId = null
  } = {}
) {
  if (!container) return;
  container.innerHTML = '';
  const active = benefits.filter((benefit) => {
    const campaign = campaigns.find((item) => item && item.id === benefit.campaignId);
    return campaign && campaign.enabled !== false;
  });
  if (!active.length) {
    container.appendChild(element('p', 'muted', 'No hay beneficios disponibles para consultar.'));
    return;
  }
  const entity = entityId
    ? entities.find((item) => item && (item.entity_id === entityId || item.id === entityId))
    : null;

  for (const benefit of active) {
    const availability = benefitAvailability({ benefit, entityId, usages, participations });
    const article = element('article', 'benefit-availability__item');
    article.dataset.benefitId = benefit.id || '';
    article.dataset.usageState = availability.reserved > 0 ? 'reservado' : 'liberado';
    article.appendChild(element('h3', 'benefit-availability__name', benefit.name || 'Beneficio'));

    const available = availability.available === null ? 'Sin límite' : String(availability.available);
    const line = element(
      'p',
      'benefit-availability__available',
      `Disponible: ${available} · ${formatClp(benefit.value)}`
    );
    line.dataset.available = availability.available === null ? '' : String(availability.available);
    article.appendChild(line);

    const list = element('ul', 'benefit-availability__states');
    list.appendChild(stateRow('reservado', availability.reserved));
    list.appendChild(stateRow('consumido', availability.consumed));
    article.appendChild(list);

    const detailed = usages.filter((usage) => usage && usage.benefitId === benefit.id);
    if (detailed.length > 0) {
      const history = element('ul', 'benefit-usage-detail');
      for (const usage of detailed) {
        const participation = participations.find((item) => item && item.id === usage.participationId);
        const mechanism = participation ? participation.mechanism : benefit.mechanism;
        const client = entityFor(entities, usage.entityId);
        const document_ = documents.find((item) => item && item.id === usage.documentId);
        const line_ = lines.find((item) => item && item.id === usage.lineId);
        const scopeText = line_ ? line_.description : document_ ? `OPP-${document_.folio}` : 'Oportunidad';
        const stateLabel = STATE_LABELS[usage.state] || usage.state;
        const date = usage.consumedAt || usage.releasedAt || usage.reservedAt || '';
        const row = element(
          'li',
          `benefit-usage-detail__item benefit-usage-detail__item--${usage.state}`,
          `${mechanism} · ${client || 'Referencia histórica'} · ${scopeText} · ${stateLabel} · ${displayUsageDate(date)}`
        );
        row.dataset.usageId = usage.id || '';
        row.dataset.usageState = usage.state || '';
        if (client === null || usage.entityDeleted === true) row.dataset.entityDeleted = 'true';
        history.appendChild(row);
      }
      article.appendChild(history);
    }

    if (entity && benefit.mechanism === 'dinamica' && availability.participationsRemaining !== null) {
      article.appendChild(
        element(
          'p',
          'benefit-availability__participations',
          `Participaciones restantes: ${availability.participationsRemaining}`
        )
      );
    }
    container.appendChild(article);
  }
}

function entityFor(entities, entityId) {
  const entity = entities.find((item) => item && (item.entity_id === entityId || item.id === entityId));
  return entity ? entity.name || entity.code || null : null;
}

function displayUsageDate(value) {
  const text = String(value ?? '');
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return formatLocalDate(text.slice(0, 10));
  return text || '—';
}

export { STATE_LABELS };
