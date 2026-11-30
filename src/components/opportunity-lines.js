/** Editor de partidas de una oportunidad (US-19). */

import { validateLine } from '../opportunity-pricing.js';
import { formatClp } from './campaign-list.js';

function qs(id) {
  return document.getElementById(id);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function lineBase(line) {
  const quantity = Number(line && line.quantity);
  const unitPrice = Number(line && line.unitPrice);
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) return 0;
  return Math.trunc(quantity * unitPrice);
}

/** Renderiza `#line-list` con una fila por partida. */
export function renderLineList(container, lines = [], { onRemove = null } = {}) {
  if (!container) return false;
  container.innerHTML = '';
  if (!lines.length) return false;
  lines.forEach((line) => {
    const row = element('li', 'line-row');
    row.dataset.lineId = line.id || '';
    row.appendChild(element('span', 'line-description', line.description || 'Sin descripción'));
    if (line.productId) row.appendChild(element('span', 'line-product', line.productId));
    row.appendChild(element('span', 'line-quantity-value', `Cantidad: ${line.quantity}`));
    row.appendChild(element('span', 'line-unit-price-value', `Precio: ${formatClp(line.unitPrice)}`));
    const base = element('span', 'line-base', formatClp(lineBase(line)));
    base.dataset.lineBase = String(lineBase(line));
    row.appendChild(base);
    const remove = element('button', 'btn btn-ghost btn-sm', 'Quitar partida');
    remove.type = 'button';
    remove.dataset.action = 'remove-line';
    remove.setAttribute('aria-label', `Quitar partida ${line.description || ''}`.trim());
    if (typeof onRemove === 'function') remove.addEventListener('click', () => onRemove(line.id));
    row.appendChild(remove);
    container.appendChild(row);
  });
  return true;
}

export function readLineDraft() {
  return {
    description: qs('line-description') ? qs('line-description').value : '',
    productId: qs('line-product-id') ? qs('line-product-id').value : null,
    quantity: qs('line-quantity') ? Number(qs('line-quantity').value) : NaN,
    unitPrice: qs('line-unit-price') ? Number(qs('line-unit-price').value) : NaN
  };
}

export function clearLineDraft() {
  for (const id of ['line-description', 'line-product-id', 'line-quantity', 'line-unit-price']) {
    if (qs(id)) qs(id).value = '';
  }
}

export function showLineErrors(errors = []) {
  for (const field of ['description', 'quantity', 'unitPrice']) {
    const el = qs(`error-line-${field}`);
    if (el) el.textContent = '';
    const input = qs(
      `line-${field === 'description' ? 'description' : field === 'quantity' ? 'quantity' : 'unit-price'}`
    );
    if (input) input.removeAttribute('aria-invalid');
  }
  let first = null;
  for (const item of errors) {
    const el = qs(`error-line-${item.field}`);
    if (el) {
      el.textContent = item.message;
      if (!first) first = el;
    }
    const input = qs(
      `line-${item.field === 'description' ? 'description' : item.field === 'quantity' ? 'quantity' : 'unit-price'}`
    );
    if (input) input.setAttribute('aria-invalid', 'true');
  }
  return first;
}

export function validateLineDraft(draft) {
  return validateLine(draft);
}

/** Actualiza los totales de solo lectura del editor. */
export function renderOfferTotals({ baseAmount = 0, totalAmount = 0 } = {}) {
  const discount = Math.max(0, Number(baseAmount) - Number(totalAmount));
  if (qs('offer-base-amount')) qs('offer-base-amount').textContent = formatClp(baseAmount);
  if (qs('offer-discount-total')) qs('offer-discount-total').textContent = formatClp(discount);
  if (qs('offer-total-amount')) qs('offer-total-amount').textContent = formatClp(totalAmount);
  const totalInput = qs('totalAmount');
  if (totalInput) {
    totalInput.value = String(Number(totalAmount) || 0);
    totalInput.readOnly = true;
  }
}

export function renderLineEmpty(visible) {
  const empty = qs('line-empty');
  if (empty) empty.hidden = !visible;
}
