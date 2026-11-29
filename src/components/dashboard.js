import { renderCommercialBoard } from './commercial-board.js';
import { renderStageDistribution } from './stage-distribution.js';
import { getConfig, isCrmProfile } from '../module-config.js';
import { loadEntities, loadDocuments, loadActivities, loadTickets } from '../storage.js';
import {
  countClients,
  countOpenOpportunities,
  sumOpenAmount,
  overdueFollowUps,
  todayContacts,
  closeRate,
  formatCloseRate,
  activitiesToday,
  overdueActivities,
  countOpenTickets,
  countOverdueTickets,
  ticketPriorityDistribution,
  averageResolutionHours,
  slaCompliance,
  averageSatisfaction,
  formatOneDecimal,
  formatClp,
  stageDistribution,
  OPEN_STATUSES
} from '../crm-metrics.js';

export function recordCounts() {
  return {
    entities: loadEntities().length,
    documents: loadDocuments().length
  };
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = String(value);
}

/** Escribe un KPI y marca si el dato no existe para atenuarlo sin `tabular-nums`. */
function setKpiValue(id, value, missing = false) {
  const element = document.getElementById(id);
  if (!element) return;
  element.textContent = String(value);
  element.classList.toggle('kpi__value--missing', Boolean(missing));
}

/** Pinta las prioridades como tres badges independientes con su conteo. */
function renderPriorityBadges(tickets) {
  const container = document.getElementById('stat-priority-distribution');
  if (!container) return;
  container.replaceChildren();
  ticketPriorityDistribution(tickets).forEach((bucket) => {
    const badge = document.createElement('span');
    badge.className = `priority-badge priority-badge--${bucket.priority.toLowerCase()}`;
    badge.dataset.priority = bucket.priority;

    const label = document.createElement('span');
    label.className = 'priority-badge__label';
    label.textContent = bucket.priority;

    const count = document.createElement('span');
    count.className = 'priority-badge__count';
    count.textContent = String(bucket.count);

    badge.append(label, count);
    container.appendChild(badge);
  });
}

function reportReadError(error) {
  const banner = document.getElementById('storage-warning');
  if (!banner) return;
  banner.textContent = error && error.message ? error.message : 'No se pudo leer la información guardada.';
  banner.hidden = false;
}

/**
 * Recalcula el panel en cada render a partir de los registros actuales.
 * No lee ni guarda totales derivados en localStorage.
 */
export function renderDashboard(options = {}) {
  const config = getConfig();
  const labels = config.labels;
  const crm = isCrmProfile(config);

  let entities = [];
  let documents = [];
  let activities = [];
  let tickets = [];
  try {
    entities = loadEntities();
    documents = loadDocuments();
    activities = loadActivities();
    tickets = loadTickets();
  } catch (error) {
    reportReadError(error);
  }

  const isEmpty = entities.length === 0 && documents.length === 0;
  const statuses = (config.statusLifecycle && config.statusLifecycle.statuses) || [];
  const buckets = stageDistribution(documents, statuses);
  const hasOpen = buckets.some((bucket) => OPEN_STATUSES.includes(bucket.status) && bucket.count > 0);

  renderCommercialBoard(entities, documents, { onMove: options.onMove, buckets });
  renderStageDistribution({
    container: document.getElementById('stage-distribution'),
    buckets,
    hasOpen
  });

  const baseGrid = document.getElementById('base-stat-grid');
  if (baseGrid) baseGrid.hidden = crm;
  const crmGrid = document.getElementById('crm-stat-grid');
  if (crmGrid) crmGrid.hidden = !crm || isEmpty;
  const distribution = document.getElementById('stage-distribution');
  if (distribution) distribution.hidden = !crm || isEmpty;
  const emptyState = document.getElementById('dashboard-empty-state');
  if (emptyState) emptyState.hidden = !crm || !isEmpty;
  const hint = document.getElementById('dashboard-empty-hint');
  if (hint) hint.hidden = !crm || !isEmpty;
  const activityCard = document.getElementById('stat-activities-card');
  if (activityCard) activityCard.hidden = !crm;
  const activityOverdueCard = document.getElementById('stat-activities-overdue-card');
  if (activityOverdueCard) activityOverdueCard.hidden = !crm;
  const supportGrid = document.getElementById('support-stat-grid');
  if (supportGrid) supportGrid.hidden = !crm;

  setText('stat-entities', entities.length);
  setText('stat-documents', documents.length);
  setText('stat-entities-label', labels.entities);
  setText('stat-documents-label', labels.documents);

  if (!crm) return;

  const clients = countClients(entities);
  const openCount = countOpenOpportunities(documents);
  const openAmount = sumOpenAmount(documents);
  const overdue = overdueFollowUps(entities);
  const today = todayContacts(entities);
  const rate = closeRate(documents);

  setText('stat-clients', clients);
  setText('stat-open-opportunities', openCount);
  setKpiValue('stat-open-amount', formatClp(openAmount));
  setText('stat-overdue-followups', overdue);
  setText('stat-today-contacts', today);
  setKpiValue('stat-close-rate', formatCloseRate(rate), rate === null);
  setText('stat-activities-today', activitiesToday(activities));
  setText('stat-activities-overdue', overdueActivities(activities));

  const resolution = averageResolutionHours(tickets);
  const compliance = slaCompliance(tickets);
  const satisfaction = averageSatisfaction(tickets);
  setText('stat-open-tickets', countOpenTickets(tickets));
  setText('stat-overdue-tickets', countOverdueTickets(tickets));
  renderPriorityBadges(tickets);
  setKpiValue('stat-avg-resolution', formatOneDecimal(resolution), resolution === null);
  setKpiValue(
    'stat-sla-compliance',
    compliance === null ? 'Sin datos' : `${formatOneDecimal(compliance)} %`,
    compliance === null
  );
  setKpiValue('stat-avg-satisfaction', formatOneDecimal(satisfaction), satisfaction === null);

  setText('stat-clients-label', `${labels.entities} registrados`);
  setText('stat-open-opportunities-label', `${labels.documents} abiertas`);
  setText('stat-open-amount-label', 'Monto abierto (CLP)');
  setText('stat-overdue-followups-label', 'Seguimientos vencidos');
  setText('stat-today-contacts-label', 'Contactos para hoy');
  setText('stat-close-rate-label', 'Tasa de cierre');
  setText('stat-activities-label', 'Actividades para hoy');
  setText('stat-activities-overdue-label', 'Actividades vencidas');
}
