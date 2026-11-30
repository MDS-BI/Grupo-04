/** Formulario de campaña y editor de beneficios (US-17). */

import { normalizeCampaignCode } from '../campaign-rules.js';

function qs(id) {
  return document.getElementById(id);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const FIELD_ERROR_CODES = {
  code: 'code',
  name: 'name',
  startsAt: 'startsAt',
  endsAt: 'endsAt',
  compatible: 'compatible'
};

const CAMPAIGN_FIELD_INPUTS = {
  code: 'campaign-code',
  name: 'campaign-name',
  startsAt: 'campaign-starts-at',
  endsAt: 'campaign-ends-at'
};

const BENEFIT_FIELD_INPUTS = {
  name: 'benefit-name',
  redemptionCode: 'benefit-code',
  value: 'benefit-value',
  priority: 'benefit-priority',
  campaignId: 'benefit-mechanism',
  eligibility: 'benefit-product-ids',
  limits: 'benefit-limit-total'
};

export function renderCompatibleCampaignOptions(campaigns = [], selected = [], currentId = null) {
  const container = qs('campaign-compatible');
  if (!container) return;
  container.innerHTML = '';
  const chosen = new Set(selected || []);
  for (const campaign of campaigns) {
    if (!campaign || campaign.id === currentId) continue;
    const label = element('label', 'check-row');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'campaign-compatible-option';
    input.value = campaign.id;
    input.dataset.campaignId = campaign.id;
    input.checked = chosen.has(campaign.id);
    label.append(input, document.createTextNode(` ${campaign.code || campaign.name || campaign.id}`));
    container.appendChild(label);
  }
  if (!container.children.length) {
    container.appendChild(element('p', 'muted', 'No hay otras campañas para combinar.'));
  }
}

export function renderBenefitRows(container, benefits = [], { onEdit = null } = {}) {
  if (!container) return;
  container.innerHTML = '';
  if (!benefits.length) {
    container.appendChild(element('li', 'muted', 'Sin beneficios aún.'));
    return;
  }
  for (const benefit of benefits) {
    const item = element('li', 'benefit-row');
    item.dataset.benefitId = benefit.id || '';
    const summary = element(
      'span',
      'benefit-row__summary',
      `${benefit.name || 'Beneficio'} · ${benefit.type === 'porcentaje' ? `${benefit.value} %` : `$${benefit.value}`} · ${benefit.mechanism}`
    );
    const edit = element('button', 'btn btn-ghost btn-sm', 'Editar beneficio');
    edit.type = 'button';
    edit.dataset.action = 'edit-benefit';
    edit.dataset.benefitId = benefit.id || '';
    edit.setAttribute('aria-label', `Editar beneficio ${benefit.name || ''}`.trim());
    if (typeof onEdit === 'function') edit.addEventListener('click', () => onEdit(benefit.id));
    item.append(summary, edit);
    container.appendChild(item);
  }
}

export function renderOutcomes(container, outcomes = []) {
  if (!container) return;
  container.innerHTML = '';
  outcomes.forEach((outcome, index) => addOutcomeRow(outcome, index));
  updateWeightTotal();
}

function addOutcomeRow(outcome = {}, index = null) {
  const container = qs('benefit-outcomes');
  if (!container) return;
  const position = index === null ? container.children.length : index;
  const row = element('fieldset', 'outcome-row');
  row.dataset.outcomeId = outcome.id || `out_${position + 1}`;
  row.dataset.prize = String(outcome.prize !== false);
  const legend = element('legend', null, `Resultado ${position + 1}`);
  row.appendChild(legend);

  const label = element('label', null, 'Texto del resultado');
  const labelInput = document.createElement('input');
  labelInput.type = 'text';
  labelInput.className = 'outcome-label';
  labelInput.value = outcome.label || '';
  label.append(labelInput);
  row.appendChild(label);

  const weight = element('label', null, 'Peso (0-100)');
  const weightInput = document.createElement('input');
  weightInput.type = 'number';
  weightInput.className = 'outcome-weight';
  weightInput.min = '0';
  weightInput.step = '1';
  weightInput.value = outcome.weight === undefined ? '0' : String(outcome.weight);
  weightInput.addEventListener('input', updateWeightTotal);
  weight.append(weightInput);
  row.appendChild(weight);

  const prize = element('label', 'check-row');
  const prizeInput = document.createElement('input');
  prizeInput.type = 'checkbox';
  prizeInput.className = 'outcome-prize';
  prizeInput.checked = outcome.prize !== false;
  const type = document.createElement('select');
  type.className = 'outcome-type';
  type.innerHTML = '<option value="porcentaje">Porcentaje</option><option value="fijo">Monto fijo</option>';
  type.value = outcome.type || 'porcentaje';
  const value = document.createElement('input');
  value.type = 'number';
  value.className = 'outcome-value';
  value.min = '1';
  value.step = '1';
  value.value = outcome.value === undefined || outcome.value === null ? '' : String(outcome.value);
  const sync = () => {
    const on = prizeInput.checked;
    row.dataset.prize = String(on);
    type.disabled = !on;
    value.disabled = !on;
  };
  prizeInput.addEventListener('change', sync);
  prize.append(prizeInput, document.createTextNode(' Entrega premio'));
  row.appendChild(prize);
  row.append(type, value);
  sync();

  const remove = element('button', 'btn btn-ghost btn-sm', 'Quitar resultado');
  remove.type = 'button';
  remove.dataset.action = 'remove-outcome';
  remove.addEventListener('click', () => {
    row.remove();
    updateWeightTotal();
  });
  row.appendChild(remove);
  container.appendChild(row);
}

export function addOutcome() {
  addOutcomeRow({}, null);
}

export function collectOutcomeRows() {
  const container = qs('benefit-outcomes');
  if (!container) return [];
  return [...container.querySelectorAll('[data-outcome-id]')].map((row, index) => {
    const prizeInput = row.querySelector('.outcome-prize');
    const prize = Boolean(prizeInput && prizeInput.checked);
    const typeInput = row.querySelector('.outcome-type');
    const valueInput = row.querySelector('.outcome-value');
    return {
      id: row.dataset.outcomeId || `out_${index + 1}`,
      label: row.querySelector('.outcome-label') ? row.querySelector('.outcome-label').value.trim() : '',
      weight: Number(row.querySelector('.outcome-weight') ? row.querySelector('.outcome-weight').value : 0),
      prize,
      type: prize ? (typeInput ? typeInput.value : 'porcentaje') : null,
      value: prize ? Number(valueInput ? valueInput.value : 0) : null
    };
  });
}

export function updateWeightTotal() {
  const total = collectOutcomeRows().reduce((sum, outcome) => sum + (Number(outcome.weight) || 0), 0);
  const output = qs('benefit-weight-total');
  if (output) output.textContent = `Suma de pesos: ${total} %`;
  return total;
}

export function syncBenefitMechanism() {
  const mechanism = qs('benefit-mechanism') ? qs('benefit-mechanism').value : 'directo';
  const codeField = qs('benefit-code-field');
  if (codeField) codeField.hidden = mechanism !== 'codigo';
  const outcomesField = qs('benefit-outcomes-field');
  if (outcomesField) outcomesField.hidden = mechanism !== 'dinamica';
  const participationLimit = qs('benefit-participation-limit-field');
  if (participationLimit) participationLimit.hidden = mechanism !== 'dinamica';
  if (qs('benefit-code') && mechanism !== 'codigo') qs('benefit-code').value = '';
}

export function clearCampaignErrors() {
  for (const kind of Object.values(FIELD_ERROR_CODES)) {
    const el = qs(`error-campaign-${kind}`);
    if (el) el.textContent = '';
  }
  for (const id of ['campaign-code', 'campaign-name', 'campaign-starts-at', 'campaign-ends-at']) {
    const input = qs(id);
    if (input) input.removeAttribute('aria-invalid');
  }
}

export function showCampaignErrors(errors = []) {
  clearCampaignErrors();
  let first = null;
  for (const item of errors) {
    const field = FIELD_ERROR_CODES[item.field] || item.field;
    const el = qs(`error-campaign-${field}`);
    if (el) el.textContent = item.message;
    const inputId = CAMPAIGN_FIELD_INPUTS[field];
    const input = inputId ? qs(inputId) : null;
    if (input) input.setAttribute('aria-invalid', 'true');
    if (!first) first = input || el;
  }
  return first;
}

export function showBenefitErrors(errors = []) {
  for (const el of document.querySelectorAll('.error[id^="error-benefit-"]')) el.textContent = '';
  for (const input of document.querySelectorAll(
    '#benefit-name, #benefit-code, #benefit-value, #benefit-priority, #benefit-limit-total, #benefit-limit-per-client, #benefit-participation-limit'
  )) {
    input.removeAttribute('aria-invalid');
  }
  let first = null;
  for (const item of errors) {
    const el = qs(`error-benefit-${item.field}`);
    if (el) el.textContent = item.message;
    const input = qs(BENEFIT_FIELD_INPUTS[item.field] || '');
    if (input) input.setAttribute('aria-invalid', 'true');
    if (!first) first = input || el;
  }
  return first;
}

export function collectCampaignPayload() {
  const compatible = qs('campaign-compatible')
    ? [...qs('campaign-compatible').querySelectorAll('input[type="checkbox"]:checked')].map((input) => input.value)
    : [];
  return {
    id: qs('campaign-id') ? qs('campaign-id').value || undefined : undefined,
    code: qs('campaign-code') ? normalizeCampaignCode(qs('campaign-code').value) : '',
    name: qs('campaign-name') ? qs('campaign-name').value : '',
    description: qs('campaign-description') ? qs('campaign-description').value : '',
    startsAt: qs('campaign-starts-at') ? qs('campaign-starts-at').value : '',
    endsAt: qs('campaign-ends-at') ? qs('campaign-ends-at').value : '',
    enabled: qs('campaign-enabled') ? qs('campaign-enabled').checked : true,
    allowsManualDiscount: qs('campaign-allows-manual') ? qs('campaign-allows-manual').checked : false,
    compatibleCampaignIds: compatible
  };
}

export function collectBenefitPayload(campaignId) {
  const numberOrNull = (id) => {
    const input = qs(id);
    if (!input || input.value === '') return null;
    const value = Number(input.value);
    return Number.isFinite(value) ? value : null;
  };
  const products = qs('benefit-product-ids')
    ? qs('benefit-product-ids')
        .value.split(',')
        .map((value) => value.trim())
        .filter(Boolean)
    : [];
  const categories = qs('benefit-client-categories')
    ? [...qs('benefit-client-categories').querySelectorAll('input[type="checkbox"]:checked')].map(
        (input) => input.value
      )
    : [];
  const mechanism = qs('benefit-mechanism') ? qs('benefit-mechanism').value : 'directo';
  return {
    id: qs('benefit-benefit-id') ? qs('benefit-benefit-id').value || undefined : undefined,
    campaignId,
    name: qs('benefit-name') ? qs('benefit-name').value : '',
    mechanism,
    redemptionCode: mechanism === 'codigo' && qs('benefit-code') ? qs('benefit-code').value : null,
    scope: qs('benefit-scope') ? qs('benefit-scope').value : 'oportunidad',
    type: qs('benefit-type') ? qs('benefit-type').value : 'porcentaje',
    value: numberOrNull('benefit-value'),
    priority: numberOrNull('benefit-priority') ?? 0,
    eligibility: {
      productIds: products,
      allowUnreferenced: qs('benefit-allow-unreferenced') ? qs('benefit-allow-unreferenced').checked : false,
      clientCategories: categories
    },
    limits: {
      total: numberOrNull('benefit-limit-total'),
      perClient: numberOrNull('benefit-limit-per-client'),
      maxParticipationsPerClient: mechanism === 'dinamica' ? numberOrNull('benefit-participation-limit') : null
    },
    outcomes: mechanism === 'dinamica' ? collectOutcomeRows() : []
  };
}

export function resetBenefitForm() {
  if (qs('benefit-benefit-id')) qs('benefit-benefit-id').value = '';
  for (const id of [
    'benefit-name',
    'benefit-code',
    'benefit-value',
    'benefit-priority',
    'benefit-limit-total',
    'benefit-limit-per-client',
    'benefit-participation-limit',
    'benefit-product-ids'
  ]) {
    if (qs(id)) qs(id).value = '';
  }
  if (qs('benefit-mechanism')) qs('benefit-mechanism').value = 'directo';
  if (qs('benefit-scope')) qs('benefit-scope').value = 'oportunidad';
  if (qs('benefit-type')) qs('benefit-type').value = 'porcentaje';
  if (qs('benefit-allow-unreferenced')) qs('benefit-allow-unreferenced').checked = false;
  const categories = qs('benefit-client-categories');
  if (categories) {
    for (const input of categories.querySelectorAll('input[type="checkbox"]')) input.checked = false;
  }
  renderOutcomes(qs('benefit-outcomes'), []);
  showBenefitErrors([]);
  syncBenefitMechanism();
}

export function startBenefitEdit(benefit) {
  if (!benefit) return;
  if (qs('benefit-benefit-id')) qs('benefit-benefit-id').value = benefit.id || '';
  if (qs('benefit-name')) qs('benefit-name').value = benefit.name || '';
  if (qs('benefit-mechanism')) qs('benefit-mechanism').value = benefit.mechanism || 'directo';
  if (qs('benefit-code')) qs('benefit-code').value = benefit.redemptionCode || '';
  if (qs('benefit-scope')) qs('benefit-scope').value = benefit.scope || 'oportunidad';
  if (qs('benefit-type')) qs('benefit-type').value = benefit.type || 'porcentaje';
  if (qs('benefit-value')) qs('benefit-value').value = benefit.value ?? '';
  if (qs('benefit-priority')) qs('benefit-priority').value = benefit.priority ?? 0;
  if (qs('benefit-limit-total')) {
    qs('benefit-limit-total').value = benefit.limits && benefit.limits.total !== null ? benefit.limits.total : '';
  }
  if (qs('benefit-limit-per-client')) {
    qs('benefit-limit-per-client').value =
      benefit.limits && benefit.limits.perClient !== null ? benefit.limits.perClient : '';
  }
  if (qs('benefit-participation-limit')) {
    qs('benefit-participation-limit').value =
      benefit.limits && benefit.limits.maxParticipationsPerClient !== null
        ? benefit.limits.maxParticipationsPerClient
        : '';
  }
  if (qs('benefit-product-ids')) {
    qs('benefit-product-ids').value = (
      benefit.eligibility && benefit.eligibility.productIds ? benefit.eligibility.productIds : []
    ).join(', ');
  }
  if (qs('benefit-allow-unreferenced')) {
    qs('benefit-allow-unreferenced').checked = Boolean(benefit.eligibility && benefit.eligibility.allowUnreferenced);
  }
  const categories = qs('benefit-client-categories');
  if (categories) {
    const selected = new Set((benefit.eligibility && benefit.eligibility.clientCategories) || []);
    for (const input of categories.querySelectorAll('input[type="checkbox"]')) {
      input.checked = selected.has(input.value);
    }
  }
  renderOutcomes(qs('benefit-outcomes'), benefit.outcomes || []);
  showBenefitErrors([]);
  syncBenefitMechanism();
}

export function startCampaignEdit(campaign, benefits, campaigns) {
  if (!campaign) return;
  if (qs('campaign-form')) qs('campaign-form').dataset.mode = 'edit';
  if (qs('campaign-id')) qs('campaign-id').value = campaign.id || '';
  if (qs('campaign-code')) qs('campaign-code').value = campaign.code || '';
  if (qs('campaign-name')) qs('campaign-name').value = campaign.name || '';
  if (qs('campaign-description')) qs('campaign-description').value = campaign.description || '';
  if (qs('campaign-starts-at')) qs('campaign-starts-at').value = campaign.startsAt || '';
  if (qs('campaign-ends-at')) qs('campaign-ends-at').value = campaign.endsAt || '';
  if (qs('campaign-enabled')) qs('campaign-enabled').checked = campaign.enabled !== false;
  if (qs('campaign-allows-manual')) {
    qs('campaign-allows-manual').checked = campaign.allowsManualDiscount === true;
  }
  renderCompatibleCampaignOptions(campaigns || [], campaign.compatibleCampaignIds || [], campaign.id);
  renderBenefitRows(qs('benefit-list-items'), benefits || []);
  clearCampaignErrors();
  if (qs('campaign-cancel-edit')) qs('campaign-cancel-edit').hidden = false;
}

export function clearCampaignForm() {
  if (qs('campaign-form')) qs('campaign-form').dataset.mode = 'create';
  if (qs('campaign-id')) qs('campaign-id').value = '';
  for (const id of [
    'campaign-code',
    'campaign-name',
    'campaign-description',
    'campaign-starts-at',
    'campaign-ends-at'
  ]) {
    if (qs(id)) qs(id).value = '';
  }
  if (qs('campaign-enabled')) qs('campaign-enabled').checked = true;
  if (qs('campaign-allows-manual')) qs('campaign-allows-manual').checked = false;
  renderCompatibleCampaignOptions([], [], null);
  renderBenefitRows(qs('benefit-list-items'), []);
  if (qs('campaign-cancel-edit')) qs('campaign-cancel-edit').hidden = true;
  if (qs('campaign-message')) {
    qs('campaign-message').textContent = '';
    qs('campaign-message').className = 'message';
  }
  clearCampaignErrors();
  resetBenefitForm();
}
