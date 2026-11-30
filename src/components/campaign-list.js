/** Catálogo de campañas (US-17). Presenta y delega; no calcula saldos. */

import { campaignStatus, CAMPAIGN_STATUSES } from '../campaign-rules.js';

export const CAMPAIGN_STATUS_LABELS = Object.freeze({
  futura: 'Futura',
  vigente: 'Vigente',
  finalizada: 'Finalizada',
  deshabilitada: 'Deshabilitada'
});

const AMOUNT_FORMATTER = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });

export function formatClp(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '$0';
  return `$${AMOUNT_FORMATTER.format(numeric)}`;
}

/** Fecha `YYYY-MM-DD` a `dd-mm-aaaa` sin reinterpretar la zona horaria. */
export function formatLocalDate(value) {
  const text = String(value ?? '');
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return text || '—';
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function statusLabel(status) {
  return CAMPAIGN_STATUS_LABELS[status] || status;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Texto legible del saldo resumido de un beneficio. */
export function availabilityText(availability) {
  if (!availability || availability.available === null || availability.available === undefined) return 'Sin límite';
  return `${availability.available} disponibles`;
}

/**
 * Renderiza el catálogo. `availabilityFor(benefitId)` devuelve el saldo global;
 * el contenedor vacío lo administra la vista.
 */
export function renderCampaignList(
  container,
  campaigns = [],
  { today, benefits = [], availabilityFor = () => null, onEdit = null, onToggle = null } = {}
) {
  if (!container) return false;
  container.innerHTML = '';
  if (!Array.isArray(campaigns) || campaigns.length === 0) return false;

  for (const campaign of campaigns) {
    const status = campaignStatus(campaign, today);
    const card = element('article', `campaign-card campaign-card--${status}`);
    card.dataset.campaignId = campaign.id || '';
    card.dataset.campaignStatus = status;

    const header = element('header', 'campaign-card__header');
    header.append(
      element('span', 'campaign-code', campaign.code || 'Sin código'),
      element('span', `campaign-status campaign-status--${status}`, statusLabel(status))
    );
    card.appendChild(header);
    card.appendChild(element('h3', 'campaign-name', campaign.name || 'Campaña sin nombre'));
    if (campaign.description) card.appendChild(element('p', 'campaign-description', campaign.description));
    card.appendChild(
      element('p', 'campaign-dates', `${formatLocalDate(campaign.startsAt)} → ${formatLocalDate(campaign.endsAt)}`)
    );

    const list = element('ul', 'campaign-benefits');
    const own = benefits.filter((benefit) => benefit && benefit.campaignId === campaign.id);
    if (own.length === 0) {
      list.appendChild(element('li', 'muted', 'Sin beneficios registrados'));
    } else {
      own.forEach((benefit) => {
        const item = element('li', 'campaign-benefit');
        item.dataset.benefitId = benefit.id || '';
        const value = benefit.type === 'porcentaje' ? `${benefit.value} %` : formatClp(benefit.value);
        item.textContent = `${benefit.name || 'Beneficio'} · ${value}`;
        list.appendChild(item);
      });
    }
    card.appendChild(list);

    const availability = own.map((benefit) => availabilityFor(benefit.id)).find(Boolean) || null;
    const summary = element('p', 'campaign-availability', availabilityText(availability));
    if (availability && availability.available !== null && availability.available !== undefined) {
      summary.dataset.available = String(availability.available);
    }
    card.appendChild(summary);

    const actions = element('div', 'campaign-card__actions');
    const edit = element('button', 'btn btn-secondary btn-sm', 'Editar campaña');
    edit.type = 'button';
    edit.dataset.action = 'edit-campaign';
    edit.dataset.campaignId = campaign.id || '';
    edit.setAttribute('aria-label', `Editar campaña ${campaign.code || campaign.name || ''}`.trim());
    if (typeof onEdit === 'function') edit.addEventListener('click', () => onEdit(campaign.id));
    actions.appendChild(edit);

    const toggle = element(
      'button',
      'btn btn-ghost btn-sm',
      campaign.enabled === false ? 'Habilitar campaña' : 'Deshabilitar campaña'
    );
    toggle.type = 'button';
    toggle.dataset.action = 'toggle-campaign';
    toggle.dataset.campaignId = campaign.id || '';
    toggle.setAttribute('aria-pressed', String(campaign.enabled !== false));
    toggle.setAttribute(
      'aria-label',
      `${campaign.enabled === false ? 'Habilitar' : 'Deshabilitar'} campaña ${campaign.code || campaign.name || ''}`
    );
    if (typeof onToggle === 'function') toggle.addEventListener('click', () => onToggle(campaign.id));
    actions.appendChild(toggle);
    card.appendChild(actions);
    container.appendChild(card);
  }
  return true;
}

export { CAMPAIGN_STATUSES, statusLabel };
