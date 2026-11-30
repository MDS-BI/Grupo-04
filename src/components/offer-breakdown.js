/** Desglose de solo lectura del cálculo comercial (US-20 y US-22). */

import { formatClp } from './campaign-list.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function scopeLabel(scope) {
  return scope === 'partida' ? 'Partida' : 'Oportunidad';
}

function typeValue(type, value) {
  return type === 'porcentaje' ? `${value} %` : formatClp(value);
}

/** Convierte un descuento persistido en un paso presentable. */
export function stepFromDiscount(discount) {
  const snapshot = discount.conditionsSnapshot || {};
  const benefit = snapshot.benefit || {};
  const campaign = snapshot.campaign || {};
  return {
    discountId: discount.id,
    lineId: discount.lineId || null,
    source: discount.source === 'manual' ? 'manual' : 'campana',
    scope: discount.scope === 'partida' ? 'partida' : 'oportunidad',
    type: discount.type === 'fijo' ? 'fijo' : 'porcentaje',
    value: discount.value,
    baseBefore: Number(discount.baseAmount) || 0,
    amount: Number(discount.amount) || 0,
    baseAfter: Math.max(0, (Number(discount.baseAmount) || 0) - (Number(discount.amount) || 0)),
    order: discount.order || 0,
    label:
      discount.source === 'manual'
        ? discount.manualReason || 'Descuento manual'
        : benefit.name || campaign.name || 'Beneficio',
    campaignCode: campaign.code || '',
    mechanism: benefit.mechanism || ''
  };
}

/**
 * Renderiza una lista semántica de pasos y los totales. Acepta el resultado de
 * `calcularOferta` o una colección de descuentos persistidos con su documento.
 */
export function renderOfferBreakdown(container, offer = {}) {
  if (!container) return;
  container.innerHTML = '';
  const discountDetails = Array.isArray(offer.discountDetails)
    ? offer.discountDetails
    : Array.isArray(offer.discounts)
      ? offer.discounts.map(stepFromDiscount)
      : [];
  const baseAmount = Number(offer.baseAmount ?? (offer.document && offer.document.baseAmount) ?? 0) || 0;
  const totalAmount = Number(offer.totalAmount ?? (offer.document && offer.document.totalAmount) ?? baseAmount) || 0;

  container.appendChild(element('h3', 'offer-breakdown__title', 'Desglose de la oferta'));

  if (discountDetails.length === 0) {
    container.appendChild(element('p', 'offer-breakdown__empty', 'Sin descuentos aplicados'));
  } else {
    const list = element('ol', 'offer-breakdown__steps');
    const ordered = [...discountDetails].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    for (const step of ordered) {
      const item = element('li', 'offer-step');
      item.dataset.source = step.source === 'manual' ? 'manual' : 'campana';
      item.dataset.scope = step.scope === 'partida' ? 'partida' : 'oportunidad';
      item.dataset.type = step.type === 'fijo' ? 'fijo' : 'porcentaje';
      const origin = step.source === 'manual' ? 'Descuento manual' : `Campaña ${step.campaignCode || ''}`.trim();
      const label = step.label ? ` · ${step.label}` : '';
      item.textContent = `${origin}${label} · ${scopeLabel(step.scope)} · ${typeValue(step.type, step.value)} · −${formatClp(step.amount)} (saldo ${formatClp(step.baseAfter)})`;
      list.appendChild(item);
    }
    container.appendChild(list);
  }

  const totals = element('dl', 'offer-breakdown__totals');
  const addRow = (term, value, id) => {
    const dt = element('dt', null, term);
    const dd = element('dd', null, formatClp(value));
    if (id) dd.id = id;
    totals.append(dt, dd);
  };
  addRow('Base', baseAmount);
  addRow('Descuentos', Math.max(0, baseAmount - totalAmount));
  addRow('Total final', totalAmount);
  container.appendChild(totals);
}

/** Total de descuentos aplicados, sin recalcular el catálogo vigente. */
export function storedOfferTotals(document_, discounts = []) {
  const baseAmount =
    Number(
      document_ && document_.baseAmount !== undefined ? document_.baseAmount : document_ && document_.totalAmount
    ) || 0;
  const totalAmount = Number(document_ && document_.totalAmount) || 0;
  return {
    baseAmount,
    totalAmount,
    discountTotal: discounts.reduce((total, discount) => total + (Number(discount.amount) || 0), 0)
  };
}
