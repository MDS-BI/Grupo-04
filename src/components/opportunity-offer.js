/** Selección de beneficios, conflictos y vista previa (US-20). */

import { formatClp } from './campaign-list.js';

const REASON_LABELS = Object.freeze({
  CAMPAIGN_NOT_ACTIVE: 'La campaña no está vigente.',
  CLIENT_NOT_ELIGIBLE: 'El cliente no es elegible.',
  PRODUCT_NOT_ELIGIBLE: 'La partida no es elegible.',
  BENEFIT_LIMIT_REACHED: 'No quedan cupos disponibles.',
  PARTICIPATION_LIMIT_REACHED: 'Límite de participaciones alcanzado.',
  BENEFIT_CONFLICT: 'No puede combinarse con otro beneficio.'
});

function qs(id) {
  return document.getElementById(id);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Rellena `#offer-benefit-list` con elegibilidad, saldo y alcance. */
export function renderOfferBenefits(
  container,
  evaluation,
  { benefits = [], campaigns = [], lines = [], selected = [] } = {}
) {
  if (!container) return;
  container.innerHTML = '';
  const chosen = new Set(selected);
  const candidates = (evaluation && evaluation.candidates) || [];
  if (candidates.length === 0) return;

  for (const candidate of candidates) {
    const benefit = benefits.find((item) => item && item.id === candidate.benefitId);
    if (!benefit) continue;
    const campaign = campaigns.find((item) => item && item.id === benefit.campaignId);
    const item = element('article', 'offer-benefit');
    item.dataset.benefitId = benefit.id;
    item.dataset.scope = benefit.scope;
    item.dataset.available =
      candidate.availability && candidate.availability.available !== null
        ? String(candidate.availability.available)
        : '';
    item.dataset.eligible = String(Boolean(candidate.eligible));

    const label = element('label', 'check-row');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'offer-benefit';
    input.value = benefit.id;
    input.checked = chosen.has(benefit.id);
    input.disabled = !candidate.eligible;
    if (!candidate.eligible) item.setAttribute('aria-disabled', 'true');
    label.append(input);
    const value = benefit.type === 'porcentaje' ? `${benefit.value} %` : formatClp(benefit.value);
    label.append(
      document.createTextNode(
        ` ${benefit.name || 'Beneficio'} · ${value} · ${campaign ? campaign.code : 'sin campaña'}`
      )
    );
    item.appendChild(label);

    if (!candidate.eligible) {
      const reason = element('p', 'offer-benefit__reason', REASON_LABELS[candidate.reason] || 'No elegible.');
      reason.dataset.eligible = 'false';
      item.appendChild(reason);
    }

    if (benefit.scope === 'partida') {
      const select = document.createElement('select');
      select.className = 'offer-benefit__line';
      select.setAttribute('aria-label', `Partida destino de ${benefit.name || 'beneficio'}`);
      const blank = document.createElement('option');
      blank.value = '';
      blank.textContent = 'Selecciona la partida';
      select.appendChild(blank);
      for (const line of lines) {
        const option = document.createElement('option');
        option.value = line.id;
        option.textContent = line.description || line.id;
        select.appendChild(option);
      }
      item.appendChild(select);
    }

    const remove = element('button', 'btn btn-ghost btn-sm', 'Quitar beneficio');
    remove.type = 'button';
    remove.dataset.action = 'remove-benefit';
    remove.dataset.benefitId = benefit.id;
    remove.setAttribute('aria-label', `Quitar beneficio ${benefit.name || ''}`.trim());
    item.appendChild(remove);
    container.appendChild(item);
  }
}

/** Muestra los conflictos como alerta; no sustituye nada automáticamente. */
export function renderOfferConflicts(container, conflicts = []) {
  if (!container) return;
  container.innerHTML = '';
  container.setAttribute('role', 'alert');
  if (!conflicts.length) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  container.appendChild(
    element('p', 'offer-conflicts__title', 'Estos beneficios no pueden combinarse. Elige cuál mantener.')
  );
  const list = element('ul', 'offer-conflicts__list');
  for (const conflict of conflicts) {
    list.appendChild(element('li', 'offer-conflicts__item', conflict.message || 'Conflicto entre beneficios.'));
  }
  container.appendChild(list);
}

/** Lee la selección actual del panel de beneficios. */
export function collectOfferSelection(lines = []) {
  const container = qs('offer-benefit-list');
  const discounts = [];
  if (container) {
    for (const input of container.querySelectorAll('input[name="offer-benefit"]:checked')) {
      const item = input.closest('[data-benefit-id]');
      if (!item) continue;
      const lineSelect = item.querySelector('.offer-benefit__line');
      discounts.push({
        benefitId: input.value,
        scope: item.dataset.scope === 'partida' ? 'partida' : 'oportunidad',
        lineId: lineSelect && lineSelect.value ? lineSelect.value : null,
        priority: 0
      });
    }
  }
  const manualValue = qs('manual-discount-value') ? Number(qs('manual-discount-value').value) : NaN;
  const manualReason = qs('manual-discount-reason') ? qs('manual-discount-reason').value.trim() : '';
  if (Number.isFinite(manualValue) && manualValue > 0) {
    discounts.push({
      id: 'manual',
      source: 'manual',
      scope: 'oportunidad',
      type: qs('manual-discount-type') ? qs('manual-discount-type').value : 'fijo',
      value: Math.trunc(manualValue),
      manualReason,
      lineId: null,
      priority: 0
    });
  }
  return { discounts, lines };
}

/** Vista previa del cálculo sin escribir nada. */
export function renderOfferPreview(container, offer) {
  if (!container) return;
  container.innerHTML = '';
  const lines = (offer && offer.lineDetails) || [];
  if (lines.length) {
    const list = element('ul', 'offer-preview__lines');
    for (const line of lines) {
      list.appendChild(
        element(
          'li',
          'offer-preview__line',
          `${line.description}: ${line.quantity} × ${formatClp(line.unitPrice)} = ${formatClp(line.baseAmount)}`
        )
      );
    }
    container.appendChild(list);
  }
  container.appendChild(
    element(
      'p',
      'offer-preview__total',
      `Base ${formatClp(offer && offer.baseAmount)} · Descuentos ${formatClp(
        Math.max(0, Number((offer && offer.baseAmount) || 0) - Number((offer && offer.totalAmount) || 0))
      )} · Total ${formatClp(offer && offer.totalAmount)}`
    )
  );
  const rejections = (offer && offer.rejections) || [];
  if (rejections.length) {
    const list = element('ul', 'offer-preview__rejections');
    for (const rejection of rejections) {
      list.appendChild(element('li', 'offer-preview__rejection', rejection.message));
    }
    container.appendChild(list);
  }
  const empty = qs('offer-empty');
  if (empty) empty.hidden = Boolean(lines.length || (offer && offer.baseAmount));
}

export { REASON_LABELS };
