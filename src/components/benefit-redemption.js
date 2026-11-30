/** Canje por código y participación en dinámica (US-18). */

function qs(id) {
  return document.getElementById(id);
}

/** Rellena el selector de beneficios de dinámica. */
export function renderDynamicBenefitOptions(select, benefits = []) {
  if (!select) return;
  select.innerHTML = '';
  const dynamics = benefits.filter((benefit) => benefit && benefit.mechanism === 'dinamica');
  if (dynamics.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'Sin dinámicas disponibles';
    select.appendChild(option);
    return;
  }
  for (const benefit of dynamics) {
    const option = document.createElement('option');
    option.value = benefit.id;
    option.textContent = benefit.name || benefit.id;
    select.appendChild(option);
  }
}

/** Muestra u oculta el campo condicional según el mecanismo elegido. */
export function syncRedeemMechanism() {
  const mechanism = qs('redeem-mechanism') ? qs('redeem-mechanism').value : 'codigo';
  const codeField = qs('redeem-code-field');
  const benefitField = qs('redeem-benefit-field');
  if (codeField) codeField.hidden = mechanism !== 'codigo';
  if (benefitField) benefitField.hidden = mechanism !== 'dinamica';
}

export function collectRedeemPayload() {
  const mechanism = qs('redeem-mechanism') ? qs('redeem-mechanism').value : 'codigo';
  return {
    entityId: qs('redeem-entity') ? qs('redeem-entity').value : '',
    mechanism,
    code: qs('redeem-code') ? qs('redeem-code').value : '',
    benefitId: qs('redeem-benefit') ? qs('redeem-benefit').value : ''
  };
}

function renderResult(result) {
  const container = qs('redeem-result');
  if (!container) return;
  container.innerHTML = '';
  const prize = result && result.outcome ? result.outcome.prize : true;
  container.dataset.result = prize === false ? 'no-prize' : 'prize';
  if (prize === false) {
    container.textContent = 'Sin beneficio en esta participación.';
    return;
  }
  const label =
    (result && result.outcome && result.outcome.label) ||
    (result && result.benefit && result.benefit.name) ||
    (result && result.participation && result.participation.resultLabel) ||
    'Beneficio obtenido';
  container.textContent = label;
}

/** Presenta el resultado solo después de que la escritura se confirmó. */
export function showRedeemResult(result) {
  const error = qs('redeem-message');
  if (error) error.textContent = '';
  renderResult(result);
}

export function showRedeemError(message) {
  const error = qs('redeem-message');
  if (error) {
    error.setAttribute('role', 'alert');
    error.textContent = message || 'No se pudo obtener el beneficio.';
  }
}

export function clearRedeemMessages() {
  if (qs('redeem-message')) qs('redeem-message').textContent = '';
  if (qs('redeem-result')) {
    qs('redeem-result').textContent = '';
    delete qs('redeem-result').dataset.result;
  }
}

/** Deshabilita el botón mientras la operación está en curso. */
export function setRedeemBusy(busy) {
  const button = qs('redeem-submit');
  if (!button) return;
  button.disabled = Boolean(busy);
  button.setAttribute('aria-busy', String(Boolean(busy)));
}

/** Historial confirmado: recargar no vuelve a sortear. */
export function renderLastParticipation(participation) {
  if (!participation) return;
  renderResult({
    participation,
    outcome: participation.outcomeId
      ? { prize: participation.resultLabel !== 'Sin beneficio', label: participation.resultLabel }
      : null
  });
}
