/**
 * Cálculo puro de la oferta comercial (US-19 y US-20).
 *
 * `calcularOferta` es la única fuente del importe canónico: la vista previa y
 * la confirmación la invocan con las mismas entradas. No lee `localStorage`,
 * no toca el DOM, no usa reloj ni aleatoriedad y no muta sus entradas.
 */

import { DISCOUNT_TYPES } from './campaign-rules.js';

function error(code, field, message) {
  return { code, field, message };
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

/** Redondeo al peso con medio hacia arriba para valores no negativos. */
export function roundHalfUp(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n + 0.5);
}

function normalizeLines(lines) {
  return asArray(lines).map((line, index) => ({
    raw: line,
    id: line && (line.id || line.lineId) ? String(line.id || line.lineId) : `line_${index}`,
    description: String(line && line.description !== undefined ? line.description : '').trim(),
    productId: line && line.productId ? String(line.productId) : null,
    quantity: Number(line && line.quantity),
    unitPrice: Number(line && line.unitPrice)
  }));
}

/** Valida una partida con los códigos `LINE_*`. */
export function validateLine(line = {}) {
  const errors = [];
  const quantity = Number(line.quantity);
  const unitPrice = Number(line.unitPrice);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    errors.push(error('LINE_QUANTITY_INVALID', 'quantity', 'La cantidad debe ser un entero mayor que cero.'));
  }
  if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) {
    errors.push(error('LINE_UNIT_PRICE_INVALID', 'unitPrice', 'El precio debe ser un entero mayor o igual a cero.'));
  }
  if (!String(line.description ?? '').trim()) {
    errors.push(error('LINE_DESCRIPTION_REQUIRED', 'description', 'La descripción de la partida es obligatoria.'));
  }
  return { valid: errors.length === 0, errors };
}

function discountKey(discount, index) {
  return String((discount && (discount.id || discount.benefitId || discount.discountId)) || `discount_${index}`);
}

function discountPriority(discount) {
  const priority = Number(discount && discount.priority);
  return Number.isInteger(priority) ? priority : 0;
}

function sortDiscounts(entries) {
  return [...entries].sort((left, right) => {
    const byPriority = discountPriority(left.discount) - discountPriority(right.discount);
    if (byPriority !== 0) return byPriority;
    return left.key.localeCompare(right.key);
  });
}

function stepFor(discount, key, lineId, baseBefore, amount, order) {
  return {
    discountId: key,
    lineId: lineId ?? null,
    source: discount.source === 'manual' ? 'manual' : 'campana',
    scope: discount.scope === 'partida' ? 'partida' : 'oportunidad',
    type: discount.type === 'fijo' ? 'fijo' : 'porcentaje',
    value: Number(discount.value),
    baseBefore,
    amount,
    baseAfter: baseBefore - amount,
    order
  };
}

/**
 * Calcula base, descuentos por paso y total canónico.
 *
 * Orden: primero descuentos de partida y después generales; dentro de cada
 * alcance por `priority` ascendente y desempate por identificador.
 */
export function calcularOferta(input = {}) {
  const lines = normalizeLines(input.lines);
  const benefits = asArray(input.benefits);
  const discounts = asArray(input.discounts).map((discount) => {
    if (!discount || discount.source === 'manual' || !discount.benefitId) return discount;
    const benefit = benefits.find((item) => item && item.id === discount.benefitId);
    if (!benefit) return discount;
    return {
      ...discount,
      source: 'campana',
      campaignId: discount.campaignId || benefit.campaignId,
      scope: discount.scope || benefit.scope,
      type: discount.type || benefit.type,
      value: discount.value !== undefined ? discount.value : benefit.value,
      priority: discount.priority !== undefined && discount.priority !== null ? discount.priority : benefit.priority
    };
  });
  const errors = [];
  const rejections = [];

  for (const line of lines) {
    const validation = validateLine(line.raw || line);
    errors.push(...validation.errors);
  }
  if (errors.length > 0) {
    return {
      valid: false,
      baseAmount: 0,
      totalAmount: 0,
      lineDetails: [],
      discountDetails: [],
      errors,
      rejections
    };
  }

  const lineDetails = lines.map((line) => {
    const baseAmount = Math.trunc(line.quantity * line.unitPrice);
    return {
      lineId: line.id,
      description: line.description,
      productId: line.productId,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      baseAmount,
      discountTotal: 0,
      finalAmount: baseAmount,
      steps: []
    };
  });
  const baseAmount = lineDetails.reduce((total, line) => total + line.baseAmount, 0);

  const byLine = new Map(lineDetails.map((line) => [line.lineId, line]));
  const lineEntries = [];
  const globalEntries = [];
  discounts.forEach((discount, index) => {
    const entry = { discount, key: discountKey(discount, index) };
    if (discount && discount.scope === 'partida') lineEntries.push(entry);
    else globalEntries.push(entry);
  });

  const discountDetails = [];
  let order = 0;
  const apply = (entry, targetAmount, onApply) => {
    const { discount, key } = entry;
    const type = discount.type === 'fijo' ? 'fijo' : discount.type === 'porcentaje' ? 'porcentaje' : null;
    const value = Number(discount.value);
    if (!DISCOUNT_TYPES.includes(type) || !Number.isSafeInteger(value) || value <= 0) {
      rejections.push(error('DISCOUNT_INVALID_VALUE', 'value', 'El descuento no tiene un tipo o valor válido.'));
      return;
    }
    if (type === 'porcentaje' && (value < 1 || value > 100)) {
      rejections.push(error('DISCOUNT_INVALID_VALUE', 'value', 'El porcentaje debe estar entre 1 y 100.'));
      return;
    }
    if (targetAmount === 0) {
      rejections.push(error('DISCOUNT_ZERO_BALANCE', 'value', 'La partida no tiene saldo para descontar.'));
      return;
    }
    if (type === 'fijo' && value > targetAmount) {
      rejections.push(error('DISCOUNT_EXCEEDS_BALANCE', 'value', 'El descuento supera el saldo disponible.'));
      return;
    }
    const amount = type === 'porcentaje' ? roundHalfUp((targetAmount * value) / 100) : value;
    if (!Number.isSafeInteger(amount) || amount < 0) {
      rejections.push(error('DISCOUNT_INVALID_VALUE', 'value', 'El descuento produce un monto no válido.'));
      return;
    }
    const applied = Math.min(amount, targetAmount);
    const step = stepFor(discount, key, discount.lineId ?? null, targetAmount, applied, order);
    order += 1;
    discountDetails.push(step);
    onApply(step);
  };

  for (const entry of sortDiscounts(lineEntries)) {
    const lineId = entry.discount && entry.discount.lineId ? String(entry.discount.lineId) : null;
    const line = lineId ? byLine.get(lineId) : null;
    if (!line) {
      rejections.push(
        error('DISCOUNT_LINE_MISSING', 'lineId', 'El descuento de partida no indica una partida válida.')
      );
      continue;
    }
    apply(entry, line.finalAmount, (step) => {
      line.finalAmount -= step.amount;
      line.discountTotal += step.amount;
      line.steps.push(step);
    });
  }

  let globalBalance = lineDetails.reduce((total, line) => total + line.finalAmount, 0);
  for (const entry of sortDiscounts(globalEntries)) {
    apply(entry, globalBalance, (step) => {
      globalBalance -= step.amount;
    });
  }

  const discountTotal = discountDetails.reduce((total, step) => total + step.amount, 0);
  const totalAmount = Math.max(0, baseAmount - discountTotal);

  return {
    valid: errors.length === 0,
    baseAmount,
    totalAmount,
    lineDetails,
    discountDetails,
    errors,
    rejections
  };
}
