// Reglas puras del módulo CRM. No acceden a localStorage ni al DOM.
import { getConfig, isCrmProfile } from './module-config.js';

/** Código de cliente comparable: recorta espacios y pasa a mayúsculas. */
export function normalizeCode(value) {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

/** Texto comparable para búsqueda: recorta, minúsculas y sin diacríticos. */
export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function isValidEmail(value) {
  if (value === undefined || value === null || String(value).trim() === '') return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}

/** Valida un valor contra un catálogo declarado (arreglo de opciones). */
export function isValidCatalogValue(value, catalog) {
  if (!Array.isArray(catalog)) return false;
  return catalog.includes(String(value ?? '').trim());
}

/** Fecha de calendario real en formato YYYY-MM-DD, sin pasar por UTC. */
export function isValidCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

/**
 * Compara dos fechas de calendario `YYYY-MM-DD` como cadenas.
 * Devuelve -1 si a < b, 0 si son iguales y 1 si a > b.
 */
export function compareCalendarDates(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** Fecha local del dispositivo como `YYYY-MM-DD`, sin conversión a UTC. */
export function todayLocal(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Catálogo declarado en ModuleConfig, si existe. */
export function catalog(name, config = getConfig()) {
  const catalogs = (config && config.catalogs) || {};
  return Array.isArray(catalogs[name]) ? catalogs[name] : [];
}

/**
 * Estado del próximo contacto calculado con el día local del dispositivo.
 * Devuelve "Sin programar", "Vencido", "Para hoy" o "Programado".
 */
export function getTargetDateStatus(targetDate, today = todayLocal()) {
  if (!targetDate || !isValidCalendarDate(String(targetDate))) return 'Sin programar';
  const comparison = compareCalendarDates(String(targetDate), today);
  if (comparison < 0) return 'Vencido';
  if (comparison === 0) return 'Para hoy';
  return 'Programado';
}

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

const REQUIRED_CLIENT_FIELDS = [
  ['name', 'El nombre es obligatorio'],
  ['code', 'El código es obligatorio'],
  ['category', 'El tipo de cliente es obligatorio'],
  ['accountOwner', 'El responsable comercial es obligatorio'],
  ['acquisitionSource', 'El origen de captación es obligatorio']
];

/**
 * Valida un cliente aplicando las reglas CRM (obligatorios, catálogos,
 * correo, fecha de próximo contacto y unicidad de código normalizado).
 * Si el perfil no declara catálogos, se conserva el respaldo genérico.
 */
export function validateClient(client, context = {}) {
  const config = context.config || getConfig();
  const entities = Array.isArray(context.entities) ? context.entities : [];
  const errors = {};

  for (const [field, message] of REQUIRED_CLIENT_FIELDS) {
    if (isBlank(client[field])) errors[field] = message;
  }

  const catalogRules = [
    ['category', 'category', 'El tipo de cliente'],
    ['accountOwner', 'accountOwner', 'El responsable comercial'],
    ['acquisitionSource', 'acquisitionSource', 'El origen de captación']
  ];
  for (const [field, catalogName, label] of catalogRules) {
    if (errors[field]) continue;
    const options = catalog(catalogName, config);
    if (options.length === 0) continue;
    if (!isValidCatalogValue(client[field], options)) {
      errors[field] = `${label} debe ser uno de: ${options.join(', ')}`;
    }
  }

  if (!errors.code) {
    const normalized = normalizeCode(client.code);
    const duplicated = entities.some(
      (entity) => entity && entity.id !== context.currentId && normalizeCode(entity.code) === normalized
    );
    if (duplicated) errors.code = `Ya existe un cliente con el código ${normalized}`;
  }

  if (!isValidEmail(client.email)) errors.email = 'El correo electrónico no es válido';

  if (!isBlank(client.targetDate) && !isValidCalendarDate(String(client.targetDate))) {
    errors.targetDate = 'La fecha de próximo contacto debe ser una fecha válida (YYYY-MM-DD)';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Transiciones declaradas en el ciclo de vida configurado. */
export function canTransition(from, to, config = getConfig()) {
  const lifecycle = config.statusLifecycle;
  if (!lifecycle) return false;
  if (!from || !to || from === to) return false;
  return (lifecycle.transitions[from] || []).includes(to);
}

/** Estados siguientes permitidos para una etapa; vacío en estados finales. */
export function nextStatuses(status, config = getConfig()) {
  const lifecycle = config.statusLifecycle;
  if (!lifecycle || !status) return [];
  return [...(lifecycle.transitions[status] || [])];
}

/**
 * Valida un cambio de etapa: transiciones declaradas, estados finales sin
 * reapertura y motivo obligatorio al entrar en Perdida.
 */
export function validateStatusChange(from, to, lossReason) {
  if (from === to) return { valid: true };
  if (!from || !to) return { valid: false, error: 'La etapa de la oportunidad es obligatoria' };
  if (!canTransition(from, to)) {
    return {
      valid: false,
      error: `Transición no permitida de "${from}" a "${to}". Las oportunidades cerradas no se reabren en el MVP.`
    };
  }
  if (to === 'Perdida' && isBlank(lossReason)) {
    return { valid: false, error: 'El motivo de pérdida es obligatorio al marcar la oportunidad como Perdida' };
  }
  return { valid: true };
}

const CLIENT_FILTERS = ['category', 'accountOwner', 'acquisitionSource'];

function matchesClientFilters(client, filters = {}) {
  return CLIENT_FILTERS.every((key) => !filters[key] || client[key] === filters[key]);
}

/**
 * Busca clientes y prospectos por nombre o código con normalización
 * `trim → minúsculas → sin diacríticos` y filtros combinados con AND.
 * Si se entregan contactos, también coinciden nombre, correo o teléfono del
 * contacto y devuelven el cliente asociado (CA-12-05).
 */
export function searchClients(criterion, filters = {}, entities = [], contacts = []) {
  const query = normalizeText(criterion);
  if (!query) return [];
  const contactList = Array.isArray(contacts) ? contacts : [];
  const matchesContact = (entity) =>
    contactList.some(
      (contact) =>
        contact &&
        contact.entity_id === entity.entity_id &&
        (normalizeText(contact.name).includes(query) ||
          normalizeText(contact.email).includes(query) ||
          normalizeText(contact.phone).includes(query))
    );
  return entities.filter(
    (entity) =>
      entity &&
      matchesClientFilters(entity, filters) &&
      (normalizeText(entity.name).includes(query) ||
        normalizeText(entity.code).includes(query) ||
        matchesContact(entity))
  );
}

const OPPORTUNITY_FILTERS = ['status', 'opportunityOwner'];

/**
 * Busca oportunidades por asunto o folio y devuelve cada resultado con su
 * cliente vinculado. Los filtros se combinan con AND.
 */
export function searchOpportunities(criterion, filters = {}, documents = [], entities = []) {
  const query = normalizeText(criterion);
  if (!query) return [];
  const byEntityId = new Map(entities.map((entity) => [entity.entity_id, entity]));

  return documents
    .filter((document) => {
      if (!document) return false;
      const title = normalizeText(document.opportunityTitle);
      const folio = String(document.folio ?? '');
      const matchesText = title.includes(query) || folio.includes(query);
      if (!matchesText) return false;
      if (!OPPORTUNITY_FILTERS.every((key) => !filters[key] || document[key] === filters[key])) return false;
      if (filters.category) {
        const client = byEntityId.get(document.entity_id);
        if (!client || client.category !== filters.category) return false;
      }
      return true;
    })
    .map((document) => ({ document, client: byEntityId.get(document.entity_id) || null }));
}

/** Monto CLP: número finito, entero y mayor o igual que cero. */
export function validateAmount(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { valid: false, error: 'El monto es obligatorio' };
  }
  const amount = Number(value);
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount < 0) {
    return { valid: false, error: 'El monto debe ser un número entero no negativo en CLP' };
  }
  return { valid: true };
}

/** Fechas de calendario reales y cierre igual o posterior a la apertura. */
export function validateOpportunityDates(startDate, endDate) {
  const errors = {};
  if (isBlank(startDate)) errors.startDate = 'La fecha de apertura es obligatoria';
  else if (!isValidCalendarDate(String(startDate)))
    errors.startDate = 'La fecha de apertura debe ser una fecha válida (YYYY-MM-DD)';

  if (isBlank(endDate)) errors.endDate = 'La fecha estimada de cierre es obligatoria';
  else if (!isValidCalendarDate(String(endDate)))
    errors.endDate = 'La fecha estimada de cierre debe ser una fecha válida (YYYY-MM-DD)';

  if (!errors.startDate && !errors.endDate && compareCalendarDates(String(endDate), String(startDate)) < 0) {
    errors.endDate = 'La fecha de cierre debe ser igual o posterior a la fecha de apertura';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Unicidad global de la pareja serie + folio, excluyendo el registro actual. */
export function isFolioUnique(series, folio, documents = [], currentId) {
  const wantedSeries = String(series ?? '').trim();
  const wantedFolio = Number(folio);
  return !documents.some(
    (document) =>
      document &&
      document.id !== currentId &&
      String(document.series ?? '').trim() === wantedSeries &&
      Number(document.folio) === wantedFolio
  );
}

/**
 * Valida una oportunidad: cliente existente, asunto, folio único, fechas,
 * monto, responsable de catálogo y etapa inicial Nueva al crear.
 */
export function validateOpportunity(opportunity, context = {}) {
  const config = context.config || getConfig();
  const entities = Array.isArray(context.entities) ? context.entities : [];
  const documents = Array.isArray(context.documents) ? context.documents : [];
  const contacts = Array.isArray(context.contacts) ? context.contacts : null;
  const mode = context.mode || 'create';
  const errors = {};
  const entityId = opportunity.entityId || opportunity.entity_id;
  if (!entityId || !entities.some((entity) => entity.entity_id === entityId)) {
    errors.entityId = 'Selecciona un cliente existente para la oportunidad';
  }

  if (contacts && !isBlank(opportunity.contactId)) {
    const contact = contacts.find((item) => item && item.id === opportunity.contactId);
    if (!contact || contact.entity_id !== entityId) {
      errors.contactId = 'El contacto debe pertenecer al cliente de la oportunidad';
    }
  }

  if (isBlank(opportunity.opportunityTitle)) {
    errors.opportunityTitle = 'El asunto es obligatorio';
  }

  if (isBlank(opportunity.folio)) {
    errors.folio = 'El folio es obligatorio';
  } else {
    const folio = Number(opportunity.folio);
    if (!Number.isInteger(folio) || folio <= 0) {
      errors.folio = 'El folio debe ser un entero mayor que cero';
    } else if (!isFolioUnique(opportunity.series || 'OPP', folio, documents, context.currentId)) {
      errors.folio = `Ya existe una oportunidad con la serie y folio OPP/${folio}`;
    }
  }

  Object.assign(errors, validateOpportunityDates(opportunity.startDate, opportunity.endDate).errors);

  const amount = validateAmount(opportunity.totalAmount);
  if (!amount.valid) errors.totalAmount = amount.error;

  const owners = catalog('opportunityOwner', config);
  if (isBlank(opportunity.opportunityOwner)) {
    errors.opportunityOwner = 'El responsable de la oportunidad es obligatorio';
  } else if (owners.length > 0 && !isValidCatalogValue(opportunity.opportunityOwner, owners)) {
    errors.opportunityOwner = `El responsable debe ser uno de: ${owners.join(', ')}`;
  }

  const status = String(opportunity.status ?? '').trim();
  if (mode === 'create') {
    if (status && status !== 'Nueva') {
      errors.status = 'Una oportunidad nueva debe comenzar en la etapa Nueva';
    }
  } else if (status === 'Perdida' && isBlank(opportunity.lossReason)) {
    errors.lossReason = 'El motivo de pérdida es obligatorio al marcar la oportunidad como Perdida';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export const TICKET_REASONS = Object.freeze(['soporte', 'reclamo', 'consulta']);
export const TICKET_PRIORITIES = Object.freeze(['Alta', 'Media', 'Baja']);
export const TICKET_STATUSES = Object.freeze(['Nuevo', 'En proceso', 'En espera', 'Resuelto', 'Cerrado']);
export const TICKET_CHANNELS = Object.freeze(['Teléfono', 'Correo', 'WhatsApp', 'Presencial', 'Portal']);
export const TICKET_ASSIGNEES = Object.freeze(['Técnico A', 'Técnico B', 'Técnico C']);
export const TICKET_TEAMS = Object.freeze(['Soporte técnico', 'Terreno', 'Repuestos']);

/** Máquina de estados compartida: única fuente de transiciones del ticket. */
export const TICKET_TRANSITIONS = Object.freeze({
  Nuevo: Object.freeze(['En proceso']),
  'En proceso': Object.freeze(['En espera', 'Resuelto']),
  'En espera': Object.freeze(['En proceso', 'Resuelto']),
  Resuelto: Object.freeze(['Cerrado']),
  Cerrado: Object.freeze([])
});

export const TICKET_FOLIO_PATTERN = /^TKT-(\d{4})-(\d{4})$/;
export const TICKET_FOLIO_LIMIT = 9999;

/** Objetivos de SLA en horas desde `createdAt`, según la prioridad. */
export const SLA_HOURS_BY_PRIORITY = Object.freeze({ Alta: 24, Media: 72, Baja: 168 });

const HOUR_MS = 60 * 60 * 1000;

function ticketCatalog(name, fallback, config) {
  const declared = catalog(name, config);
  return declared.length > 0 ? declared : [...fallback];
}

/** Transiciones declaradas del ciclo de vida del ticket. */
export function canTransitionTicket(from, to) {
  if (!from || !to || from === to) return false;
  return (TICKET_TRANSITIONS[from] || []).includes(to);
}

/** Estados siguientes permitidos; vacío en `Cerrado`. */
export function nextTicketStatuses(status) {
  return [...(TICKET_TRANSITIONS[status] || [])];
}

/** Folio determinista `TKT-AAAA-####` con ceros a la izquierda. */
export function formatTicketFolio(year, sequence) {
  const numericYear = Number(year);
  const numericSequence = Number(sequence);
  if (!Number.isInteger(numericYear) || numericYear < 0 || !Number.isInteger(numericSequence) || numericSequence < 1) {
    throw new Error('El folio requiere un año y un correlativo válidos');
  }
  return `TKT-${String(numericYear).padStart(4, '0')}-${String(numericSequence).padStart(4, '0')}`;
}

/** Año local de `createdAt` usado para el correlativo anual. */
export function ticketFolioYear(createdAt) {
  const date = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.getFullYear();
}

/**
 * Siguiente folio `TKT-AAAA-####` del año local de `createdAt`: máximo
 * correlativo del año más uno. No reutiliza huecos y rechaza el agotamiento.
 */
export function nextTicketFolio(tickets = [], createdAt = new Date().toISOString()) {
  const year = ticketFolioYear(createdAt);
  if (year === null) throw new Error('La fecha de creación del ticket no es válida para asignar el folio');
  let maximum = 0;
  for (const ticket of Array.isArray(tickets) ? tickets : []) {
    const match = TICKET_FOLIO_PATTERN.exec(String(ticket && ticket.folio ? ticket.folio : ''));
    if (match && Number(match[1]) === year) maximum = Math.max(maximum, Number(match[2]));
  }
  if (maximum >= TICKET_FOLIO_LIMIT) {
    throw new Error(
      `Se alcanzó el límite de ${TICKET_FOLIO_LIMIT} folios del año ${year}. No se reciclan correlativos.`
    );
  }
  return formatTicketFolio(year, maximum + 1);
}

/** Vencimiento de SLA calculado desde `createdAt` y la prioridad vigente. */
export function computeSlaDueAt(createdAt, priority) {
  const hours = SLA_HOURS_BY_PRIORITY[String(priority ?? '').trim()];
  if (!hours) return null;
  if (createdAt === undefined || createdAt === null || String(createdAt).trim() === '') return null;
  const start = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (Number.isNaN(start.getTime())) return null;
  return new Date(start.getTime() + hours * HOUR_MS).toISOString();
}

/**
 * Semáforo del SLA. Abiertos: `now >= slaDueAt` → Vencido; 25 % restante o
 * menos → Por vencer. Resueltos/cerrados: `resolvedAt <= slaDueAt` → En plazo.
 */
export function getSlaStatus(ticket, now = new Date()) {
  if (!ticket) return 'Sin datos';
  const due = computeSlaDueAt(ticket.createdAt, ticket.priority);
  if (!due) return 'Sin datos';
  const dueMs = Date.parse(due);
  const closed = ticket.status === 'Resuelto' || ticket.status === 'Cerrado';
  let referenceMs;
  if (closed) {
    referenceMs = Date.parse(String(ticket.resolvedAt ?? ''));
  } else {
    const nowDate = now instanceof Date ? now : new Date(now);
    referenceMs = nowDate.getTime();
  }
  if (!Number.isFinite(referenceMs)) return 'Sin datos';
  if (closed) return referenceMs <= dueMs ? 'En plazo' : 'Vencido';
  if (referenceMs >= dueMs) return 'Vencido';
  const goalMs = SLA_HOURS_BY_PRIORITY[String(ticket.priority ?? '').trim()] * HOUR_MS;
  const remaining = dueMs - referenceMs;
  return remaining <= goalMs * 0.25 ? 'Por vencer' : 'En plazo';
}

/** Fecha de garantía opcional: fecha real de calendario `YYYY-MM-DD`. */
export function validateWarrantyDate(value) {
  if (isBlank(value)) return { valid: true, error: null };
  if (!isValidCalendarDate(String(value))) {
    return { valid: false, error: 'La fecha de garantía debe ser una fecha válida (YYYY-MM-DD)' };
  }
  return { valid: true, error: null };
}

/**
 * Nota de satisfacción: entero de 1 a 5 y comentario opcional recortado de
 * hasta 500 caracteres.
 */
export function validateSatisfaction(score, comment) {
  const errors = {};
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    errors.score = 'La satisfacción debe registrarse como una nota entera de 1 a 5';
  }
  const text = comment === undefined || comment === null ? '' : String(comment).trim();
  if (text.length > 500) {
    errors.comment = 'El comentario de satisfacción no puede superar los 500 caracteres';
  }
  return { valid: Object.keys(errors).length === 0, errors, score, comment: text || null };
}

/**
 * Agrega un evento al final del historial sin mutar el ticket recibido.
 * El `actor` explícito prevalece sobre el técnico vigente y sobre "Sistema".
 */
export function appendTicketHistory(ticket, event = {}, now = new Date().toISOString()) {
  if (!ticket || !ticket.id) throw new Error('El ticket no tiene identificador para registrar el historial');
  if (!event || !String(event.type ?? '').trim()) {
    throw new Error('El evento de historial requiere un tipo');
  }
  const history = Array.isArray(ticket.history) ? ticket.history : [];
  const actor = String(event.actor ?? ticket.assignee ?? '').trim() || 'Sistema';
  const entry = {
    id: `${ticket.id}:${history.length + 1}`,
    at: now,
    type: String(event.type).trim(),
    actor
  };
  if (event.field !== undefined && event.field !== null && event.field !== '') entry.field = event.field;
  if (event.from !== undefined) entry.from = event.from;
  if (event.to !== undefined) entry.to = event.to;
  if (event.note !== undefined && event.note !== null && String(event.note).trim() !== '') {
    entry.note = String(event.note).trim();
  }
  return { ...ticket, history: [...history, entry] };
}

/**
 * Valida un ticket v4: cliente existente, asunto, descripción, producto,
 * motivo, prioridad, canal, solicitante, técnico, equipo, garantía y vínculo
 * de origen. Los campos opcionales ausentes se toleran en datos históricos.
 */
export function validateTicket(ticket, context = {}) {
  const config = context.config || getConfig();
  const entities = Array.isArray(context.entities) ? context.entities : null;
  const contacts = Array.isArray(context.contacts) ? context.contacts : null;
  const documents = Array.isArray(context.documents) ? context.documents : null;
  const mode = context.mode || 'create';
  const errors = {};

  const entityId = ticket.entityId || ticket.entity_id;
  if (isBlank(entityId)) {
    errors.entityId = 'Selecciona un cliente para el ticket';
  } else if (entities && !entities.some((entity) => entity.entity_id === entityId)) {
    errors.entityId = 'Selecciona un cliente existente para el ticket';
  }

  const subject = String(ticket.subject ?? '').trim();
  if (!subject) {
    errors.subject = 'El asunto del ticket es obligatorio';
  } else if (subject.length > 120) {
    errors.subject = 'El asunto del ticket no puede superar los 120 caracteres';
  }

  if (isBlank(ticket.description)) {
    errors.description = 'La descripción del ticket es obligatoria';
  }

  if (isBlank(ticket.productName) && isBlank(ticket.productId)) {
    errors.productName = 'Indica el producto o su nombre de respaldo';
  }

  const reasons = ticketCatalog('reason', TICKET_REASONS, config);
  if (isBlank(ticket.reason)) {
    errors.reason = 'El motivo del ticket es obligatorio';
  } else if (!isValidCatalogValue(ticket.reason, reasons)) {
    errors.reason = `El motivo debe ser uno de: ${reasons.join(', ')}`;
  }

  const priorities = ticketCatalog('priority', TICKET_PRIORITIES, config);
  if (isBlank(ticket.priority)) {
    errors.priority = 'La prioridad del ticket es obligatoria';
  } else if (!isValidCatalogValue(ticket.priority, priorities)) {
    errors.priority = `La prioridad debe ser uno de: ${priorities.join(', ')}`;
  }

  const channels = ticketCatalog('channel', TICKET_CHANNELS, config);
  if (isBlank(ticket.channel)) {
    if (mode === 'create') errors.channel = 'El canal del ticket es obligatorio';
  } else if (!isValidCatalogValue(ticket.channel, channels)) {
    errors.channel = `El canal debe ser uno de: ${channels.join(', ')}`;
  }

  const assignees = ticketCatalog('assignee', TICKET_ASSIGNEES, config);
  if (!isBlank(ticket.assignee) && !isValidCatalogValue(ticket.assignee, assignees)) {
    errors.assignee = `El técnico debe ser uno de: ${assignees.join(', ')}`;
  }
  const teams = ticketCatalog('team', TICKET_TEAMS, config);
  if (!isBlank(ticket.team) && !isValidCatalogValue(ticket.team, teams)) {
    errors.team = `El equipo debe ser uno de: ${teams.join(', ')}`;
  }

  if (!isValidEmail(ticket.requesterEmail)) {
    errors.requesterEmail = 'El correo del solicitante no es válido';
  }

  const warranty = validateWarrantyDate(ticket.warrantyEndsAt);
  if (!warranty.valid) errors.warrantyEndsAt = warranty.error;

  if (!isBlank(ticket.contactId) && contacts) {
    const contact = contacts.find((item) => item && item.id === ticket.contactId);
    if (!contact) {
      errors.contactId = 'El contacto seleccionado no existe';
    } else if (contact.entity_id !== entityId) {
      errors.contactId = 'El contacto debe pertenecer al cliente del ticket';
    }
  }
  if (!isBlank(ticket.documentId) && documents) {
    const document = documents.find((item) => item && item.id === ticket.documentId);
    if (!document) {
      errors.documentId = 'La venta de origen no existe';
    } else if (document.entity_id !== entityId) {
      errors.documentId = 'La venta de origen debe pertenecer al cliente del ticket';
    }
  }

  const status = String(ticket.status ?? '').trim();
  if (mode === 'create') {
    if (status && status !== 'Nuevo') {
      errors.status = 'Un ticket nuevo debe comenzar en estado Nuevo';
    }
  } else if (status && !TICKET_STATUSES.includes(status)) {
    errors.status = `El estado del ticket debe ser uno de: ${TICKET_STATUSES.join(', ')}`;
  }

  if (
    mode !== 'create' &&
    status === 'Resuelto' &&
    isBlank(ticket.resolutionSummary) &&
    !ticket.legacyResolutionIncomplete
  ) {
    errors.resolutionSummary = 'El resumen de la solución es obligatorio al resolver el ticket';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export const ACTIVITY_TYPES = Object.freeze(['llamada', 'correo', 'reunion', 'nota', 'tarea']);
export const ACTIVITY_STATUSES = Object.freeze(['pendiente', 'completada']);

const ACTIVITY_TYPE_LABELS = Object.freeze({
  llamada: 'Llamada',
  correo: 'Correo',
  reunion: 'Reunión',
  nota: 'Nota',
  tarea: 'Tarea'
});

/**
 * Etiqueta de presentación del tipo de actividad. El valor almacenado sigue en
 * minúsculas; un tipo desconocido conserva su texto con la primera letra en
 * mayúscula.
 */
export function activityTypeLabel(type) {
  const value = String(type ?? '').trim();
  if (!value) return '';
  return ACTIVITY_TYPE_LABELS[value.toLowerCase()] || `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function catalogOrFallback(name, fallback, config) {
  const declared = catalog(name, config);
  return declared.length > 0 ? declared : [...fallback];
}

/**
 * Resuelve un ticket generando la fecha y hora de resolución en el sistema.
 * El resumen es obligatorio y no puede contener únicamente espacios.
 */
export function resolveTicket(ticket, summary, now = new Date().toISOString()) {
  if (isBlank(summary)) {
    throw new Error('El resumen de la solución es obligatorio al resolver el ticket');
  }
  if (!ticket || ticket.status === 'Cerrado') {
    throw new Error('El ticket está cerrado; los tickets cerrados son de solo lectura.');
  }
  if (ticket.status === 'Resuelto' && !ticket.legacyResolutionIncomplete) {
    throw new Error('El ticket ya está resuelto; los tickets resueltos no se reabren.');
  }
  if (ticket.status !== 'En proceso' && ticket.status !== 'En espera' && !ticket.legacyResolutionIncomplete) {
    throw new Error(`Transición de ticket no permitida de "${ticket.status ?? ''}" a "Resuelto".`);
  }
  return {
    ...ticket,
    status: 'Resuelto',
    resolutionSummary: String(summary).trim(),
    resolvedAt: now,
    updatedAt: now
  };
}

/**
 * Valida un contacto: cliente existente, nombre obligatorio y correo válido
 * cuando existe. No exige un correo único.
 */
export function validateContact(contact, context = {}) {
  const entities = Array.isArray(context.entities) ? context.entities : null;
  const errors = {};
  const entityId = contact.entityId || contact.entity_id;
  if (isBlank(entityId)) errors.entityId = 'Selecciona un cliente para el contacto';
  else if (entities && !entities.some((entity) => entity.entity_id === entityId)) {
    errors.entityId = 'Selecciona un cliente existente para el contacto';
  }
  if (isBlank(contact.name)) errors.name = 'El nombre del contacto es obligatorio';
  if (!isValidEmail(contact.email)) errors.email = 'El correo electrónico no es válido';
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Garantiza exactamente un contacto principal por cliente cuando tiene al
 * menos un contacto. Sin `preferredId` conserva el principal actual o el
 * primero; con `preferredId` marca ese y desmarca los demás.
 */
export function ensureSinglePrimary(contacts = [], entityId, preferredId) {
  const list = Array.isArray(contacts) ? contacts : [];
  const own = list.filter((contact) => contact && contact.entity_id === entityId);
  if (own.length === 0) return list.map((contact) => ({ ...contact }));
  const current = own.find((contact) => contact.isPrimary);
  const primaryId =
    preferredId && own.some((contact) => contact.id === preferredId) ? preferredId : current ? current.id : own[0].id;
  return list.map((contact) =>
    contact && contact.entity_id === entityId ? { ...contact, isPrimary: contact.id === primaryId } : { ...contact }
  );
}

let legacyContactSequence = 0;

/**
 * Migra `contactName` al primer contacto una sola vez y de forma idempotente.
 * No borra el valor heredado ni duplica un contacto con el mismo nombre.
 */
export function migrateLegacyContactName(entity, contacts = [], now = new Date().toISOString()) {
  const list = Array.isArray(contacts) ? contacts : [];
  const legacy = String(entity && entity.contactName ? entity.contactName : '').trim();
  if (!entity || !entity.entity_id || !legacy) return { contacts: list, migrated: false };
  const own = list.filter((contact) => contact && contact.entity_id === entity.entity_id);
  // Si el cliente ya tiene contactos, la migración ya ocurrió (o el usuario los
  // gestionó manualmente): no se vuelve a crear el contacto heredado.
  if (own.length > 0) return { contacts: list, migrated: false };
  legacyContactSequence += 1;
  const contact = {
    id: `con_${Date.now().toString(36)}${legacyContactSequence}`,
    entity_id: entity.entity_id,
    name: legacy,
    role: '',
    email: String(entity.email ?? '').trim() || undefined,
    phone: String(entity.phone ?? '').trim() || undefined,
    isPrimary: !own.some((item) => item.isPrimary),
    createdAt: now,
    updatedAt: now
  };
  return { contacts: [...list, contact], migrated: true, contact };
}

/**
 * Valida una actividad: cliente existente, tipo de catálogo, asunto, vencimiento
 * obligatorio en tareas, responsable y vínculos opcionales coherentes.
 */
export function validateActivity(activity, context = {}) {
  const config = context.config || getConfig();
  const entities = Array.isArray(context.entities) ? context.entities : null;
  const contacts = Array.isArray(context.contacts) ? context.contacts : null;
  const documents = Array.isArray(context.documents) ? context.documents : null;
  const mode = context.mode || 'create';
  const errors = {};

  const entityId = activity.entityId || activity.entity_id;
  if (isBlank(entityId)) errors.entityId = 'Selecciona un cliente para la actividad';
  else if (entities && !entities.some((entity) => entity.entity_id === entityId)) {
    errors.entityId = 'Selecciona un cliente existente para la actividad';
  }

  const types = catalogOrFallback('activityTypes', ACTIVITY_TYPES, config);
  const type = String(activity.type ?? '').trim();
  if (isBlank(type)) errors.type = 'El tipo de actividad es obligatorio';
  else if (!types.includes(type)) errors.type = `El tipo debe ser uno de: ${types.join(', ')}`;

  if (isBlank(activity.subject)) errors.subject = 'El asunto de la actividad es obligatorio';

  const dueDate = String(activity.dueDate ?? '').trim();
  if (type === 'tarea' && isBlank(dueDate)) {
    errors.dueDate = 'El vencimiento es obligatorio en una tarea';
  } else if (!isBlank(dueDate) && !isValidCalendarDate(dueDate)) {
    errors.dueDate = 'El vencimiento debe ser una fecha válida (YYYY-MM-DD)';
  }

  const owners = [...catalog('accountOwner', config), ...catalog('opportunityOwner', config)];
  if (isBlank(activity.owner)) errors.owner = 'El responsable de la actividad es obligatorio';
  else if (owners.length > 0 && !owners.includes(String(activity.owner).trim())) {
    errors.owner = `El responsable debe ser uno de: ${[...new Set(owners)].join(', ')}`;
  }

  if (!isBlank(activity.contactId) && contacts) {
    const linked = contacts.find((contact) => contact && contact.id === activity.contactId);
    if (!linked || linked.entity_id !== entityId) {
      errors.contactId = 'El contacto debe pertenecer al mismo cliente';
    }
  }
  if (!isBlank(activity.documentId) && documents) {
    const linked = documents.find((document) => document && document.id === activity.documentId);
    if (!linked || linked.entity_id !== entityId) {
      errors.documentId = 'La oportunidad debe pertenecer al mismo cliente';
    }
  }

  const status = String(activity.status ?? '').trim();
  if (mode === 'create') {
    if (status && status !== 'pendiente') {
      errors.status = 'Una actividad nueva debe comenzar pendiente';
    }
  } else if (status && !ACTIVITY_STATUSES.includes(status)) {
    errors.status = `El estado debe ser uno de: ${ACTIVITY_STATUSES.join(', ')}`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Actividad vencida: pendiente con vencimiento anterior al día local. */
export function isActivityOverdue(activity, today = todayLocal()) {
  if (!activity || activity.status === 'completada') return false;
  const dueDate = String(activity.dueDate ?? '');
  if (!isValidCalendarDate(dueDate)) return false;
  return compareCalendarDates(dueDate, today) < 0;
}

/** Completa una actividad registrando la fecha de cierre (sin reabrirla). */
export function completeActivity(activity, now = new Date().toISOString()) {
  if (!activity) throw new Error('La actividad no existe');
  if (activity.status === 'completada') return { ...activity };
  return { ...activity, status: 'completada', completedAt: now, updatedAt: now };
}

function reportIssue(issues, collection, item, field, message) {
  const reference =
    collection === 'entities'
      ? item && (item.code || item.name)
      : collection === 'documents'
        ? item && `${item.series || 'OPP'}/${item.folio}`
        : (item && (item.name || item.subject || item.id)) || null;
  issues.push({
    collection,
    id: item && item.id ? item.id : null,
    reference: reference || null,
    field,
    message
  });
}

function uniqueValues(items, key, normalize) {
  const seen = new Map();
  const duplicates = [];
  for (const item of items) {
    const value = normalize(item[key]);
    if (!value) continue;
    if (seen.has(value)) duplicates.push(item);
    else seen.set(value, item);
  }
  return duplicates;
}

/**
 * Verifica la integridad estructural de una instantánea completa sin corregir
 * datos: estructura, versión, obligatorios base, tipos, unicidad de
 * identificadores, códigos y `series+folio`, referencias huérfanas y, cuando
 * el perfil CRM está activo, las mismas reglas de los formularios (catálogos,
 * fechas y montos).
 */
export function validateIntegrity(snapshot = {}, config = getConfig(), options = {}) {
  const issues = [];
  const crm = isCrmProfile(config);
  const version = Number.isInteger(options.version) ? options.version : 4;
  const strictV4 = version >= 4;
  const collections = ['entities', 'documents', 'tickets', 'contacts', 'activities'];
  for (const name of collections) {
    if (snapshot[name] !== undefined && !Array.isArray(snapshot[name])) {
      issues.push({
        collection: name,
        id: null,
        reference: null,
        field: name,
        message: `La colección ${name} debe ser un arreglo`
      });
    }
  }
  const entities = Array.isArray(snapshot.entities) ? snapshot.entities : [];
  const documents = Array.isArray(snapshot.documents) ? snapshot.documents : [];
  const tickets = Array.isArray(snapshot.tickets) ? snapshot.tickets : [];
  const contacts = Array.isArray(snapshot.contacts) ? snapshot.contacts : [];
  const activities = Array.isArray(snapshot.activities) ? snapshot.activities : [];
  const entityIds = new Set(entities.map((entity) => entity && entity.entity_id));

  for (const entity of entities) {
    if (!entity || typeof entity !== 'object') {
      reportIssue(issues, 'entities', null, 'entity', 'Hay un cliente con estructura inválida');
      continue;
    }
    if (isBlank(entity.id)) reportIssue(issues, 'entities', entity, 'id', 'El cliente no tiene identificador');
    if (isBlank(entity.entity_id))
      reportIssue(issues, 'entities', entity, 'entity_id', 'El cliente no tiene identificador público');
    if (isBlank(entity.name)) reportIssue(issues, 'entities', entity, 'name', 'El cliente no tiene nombre');
    if (isBlank(entity.code)) reportIssue(issues, 'entities', entity, 'code', 'El cliente no tiene código');
    if (crm) {
      const clientErrors = validateClient(entity, { config, entities: [] }).errors;
      for (const [field, message] of Object.entries(clientErrors)) {
        if (field === 'name' || field === 'code') continue;
        reportIssue(issues, 'entities', entity, field, message);
      }
    }
  }
  for (const duplicated of uniqueValues(entities, 'id', (value) => String(value ?? '').trim())) {
    reportIssue(issues, 'entities', duplicated, 'id', `El identificador ${duplicated.id} está repetido`);
  }
  for (const duplicated of uniqueValues(entities, 'entity_id', (value) => String(value ?? '').trim())) {
    reportIssue(issues, 'entities', duplicated, 'entity_id', `El identificador público está repetido`);
  }
  for (const duplicated of uniqueValues(entities, 'code', (value) => normalizeCode(value))) {
    reportIssue(issues, 'entities', duplicated, 'code', `El código ${duplicated.code} está duplicado`);
  }

  for (const document of documents) {
    if (!document || typeof document !== 'object') {
      reportIssue(issues, 'documents', null, 'document', 'Hay una oportunidad con estructura inválida');
      continue;
    }
    if (isBlank(document.id)) reportIssue(issues, 'documents', document, 'id', 'La oportunidad no tiene identificador');
    const folio = Number(document.folio);
    if (!Number.isInteger(folio) || folio <= 0) {
      reportIssue(issues, 'documents', document, 'folio', 'La oportunidad no tiene un folio entero positivo');
    }
    if (isBlank(document.entity_id)) {
      reportIssue(issues, 'documents', document, 'entity_id', 'La oportunidad no indica su cliente');
    } else if (!entityIds.has(document.entity_id)) {
      reportIssue(
        issues,
        'documents',
        document,
        'entity_id',
        `La oportunidad ${document.series || 'OPP'}/${document.folio} referencia un cliente inexistente`
      );
    }
    if (document.totalAmount !== undefined && document.totalAmount !== null && document.totalAmount !== '') {
      const amount = Number(document.totalAmount);
      if (!Number.isFinite(amount) || amount < 0) {
        reportIssue(issues, 'documents', document, 'totalAmount', 'El monto de la oportunidad no es válido');
      }
    }
    if (!isBlank(document.startDate) && !isValidCalendarDate(String(document.startDate))) {
      reportIssue(issues, 'documents', document, 'startDate', 'La fecha de apertura no es válida');
    }
    if (!isBlank(document.endDate) && !isValidCalendarDate(String(document.endDate))) {
      reportIssue(issues, 'documents', document, 'endDate', 'La fecha de cierre no es válida');
    }
    if (!isBlank(document.contactId)) {
      const contact = contacts.find((item) => item && item.id === document.contactId);
      if (!contact || contact.entity_id !== document.entity_id) {
        reportIssue(
          issues,
          'documents',
          document,
          'contactId',
          'La oportunidad referencia un contacto inexistente o de otro cliente'
        );
      }
    }
    if (crm) {
      const opportunityErrors = validateOpportunity(
        { ...document, entityId: document.entity_id, series: document.series || 'OPP' },
        { config, entities, documents: [], contacts, mode: 'update' }
      ).errors;
      for (const [field, message] of Object.entries(opportunityErrors)) {
        if (field === 'entityId' || field === 'folio' || field === 'lossReason') continue;
        reportIssue(issues, 'documents', document, field, message);
      }
      const lifecycle = config.statusLifecycle;
      if (lifecycle && !isBlank(document.status) && !lifecycle.statuses.includes(String(document.status).trim())) {
        reportIssue(issues, 'documents', document, 'status', 'La etapa de la oportunidad no es válida');
      }
    }
  }
  for (const duplicated of uniqueValues(documents, 'id', (value) => String(value ?? '').trim())) {
    reportIssue(issues, 'documents', duplicated, 'id', `El identificador ${duplicated.id} está repetido`);
  }
  const folioKeys = new Map();
  for (const document of documents) {
    if (!document || isBlank(document.folio)) continue;
    const key = `${String(document.series ?? '').trim()}|${Number(document.folio)}`;
    if (folioKeys.has(key)) {
      reportIssue(
        issues,
        'documents',
        document,
        'folio',
        `La pareja serie/folio ${document.series || 'OPP'}/${document.folio} está repetida`
      );
    } else {
      folioKeys.set(key, document);
    }
  }

  const ticketDocumentById = new Map(documents.map((document) => [document && document.id, document]));
  for (const ticket of tickets) {
    if (!ticket || typeof ticket !== 'object') {
      reportIssue(issues, 'tickets', null, 'ticket', 'Hay un ticket con estructura inválida');
      continue;
    }
    if (isBlank(ticket.id)) reportIssue(issues, 'tickets', ticket, 'id', 'El ticket no tiene identificador');
    if (isBlank(ticket.entity_id)) {
      reportIssue(issues, 'tickets', ticket, 'entity_id', 'El ticket no indica su cliente');
    } else if (!entityIds.has(ticket.entity_id)) {
      reportIssue(issues, 'tickets', ticket, 'entity_id', 'El ticket referencia un cliente inexistente');
    }
    if (isBlank(ticket.reason)) reportIssue(issues, 'tickets', ticket, 'reason', 'El ticket no tiene motivo');
    if (isBlank(ticket.description))
      reportIssue(issues, 'tickets', ticket, 'description', 'El ticket no tiene descripción');
    if (isBlank(ticket.priority)) reportIssue(issues, 'tickets', ticket, 'priority', 'El ticket no tiene prioridad');
    const ticketReasons = ticketCatalog('reason', TICKET_REASONS, config);
    if (!isBlank(ticket.reason) && !isValidCatalogValue(ticket.reason, ticketReasons)) {
      reportIssue(issues, 'tickets', ticket, 'reason', `El motivo debe ser uno de: ${ticketReasons.join(', ')}`);
    }
    const ticketPriorities = ticketCatalog('priority', TICKET_PRIORITIES, config);
    if (!isBlank(ticket.priority) && !isValidCatalogValue(ticket.priority, ticketPriorities)) {
      reportIssue(
        issues,
        'tickets',
        ticket,
        'priority',
        `La prioridad debe ser uno de: ${ticketPriorities.join(', ')}`
      );
    }
    if (!TICKET_STATUSES.includes(String(ticket.status ?? '').trim())) {
      reportIssue(issues, 'tickets', ticket, 'status', 'El estado del ticket no es válido');
    }
    if (strictV4) {
      const folio = String(ticket.folio ?? '');
      if (!TICKET_FOLIO_PATTERN.test(folio)) {
        reportIssue(issues, 'tickets', ticket, 'folio', 'El ticket no tiene un folio válido TKT-AAAA-####');
      }
      if (isBlank(ticket.subject)) {
        reportIssue(issues, 'tickets', ticket, 'subject', 'El ticket no tiene asunto');
      } else if (String(ticket.subject).trim().length > 120) {
        reportIssue(issues, 'tickets', ticket, 'subject', 'El asunto del ticket supera los 120 caracteres');
      }
      const history = Array.isArray(ticket.history) ? ticket.history : [];
      if (history.length === 0) {
        reportIssue(issues, 'tickets', ticket, 'history', 'El ticket no tiene historial');
      }
      for (const event of history) {
        if (!event || isBlank(event.id) || isBlank(event.type) || isBlank(event.at)) {
          reportIssue(issues, 'tickets', ticket, 'history', 'El historial contiene un evento incompleto');
          break;
        }
      }
      const channels = ticketCatalog('channel', TICKET_CHANNELS, config);
      if (!isBlank(ticket.channel) && !isValidCatalogValue(ticket.channel, channels)) {
        reportIssue(issues, 'tickets', ticket, 'channel', `El canal debe ser uno de: ${channels.join(', ')}`);
      }
      const assignees = ticketCatalog('assignee', TICKET_ASSIGNEES, config);
      if (!isBlank(ticket.assignee) && !isValidCatalogValue(ticket.assignee, assignees)) {
        reportIssue(issues, 'tickets', ticket, 'assignee', `El técnico debe ser uno de: ${assignees.join(', ')}`);
      }
      const teams = ticketCatalog('team', TICKET_TEAMS, config);
      if (!isBlank(ticket.team) && !isValidCatalogValue(ticket.team, teams)) {
        reportIssue(issues, 'tickets', ticket, 'team', `El equipo debe ser uno de: ${teams.join(', ')}`);
      }
      if (!isBlank(ticket.warrantyEndsAt) && !isValidCalendarDate(String(ticket.warrantyEndsAt))) {
        reportIssue(issues, 'tickets', ticket, 'warrantyEndsAt', 'La fecha de garantía no es válida');
      }
      if (!isBlank(ticket.contactId)) {
        const contact = contacts.find((item) => item && item.id === ticket.contactId);
        if (contact && contact.entity_id !== ticket.entity_id) {
          reportIssue(issues, 'tickets', ticket, 'contactId', 'El ticket referencia un contacto de otro cliente');
        }
      }
      if (!isBlank(ticket.documentId)) {
        const linked = ticketDocumentById.get(ticket.documentId);
        if (linked && linked.entity_id !== ticket.entity_id) {
          reportIssue(issues, 'tickets', ticket, 'documentId', 'El ticket referencia una venta de otro cliente');
        }
      }
    }
    if (
      ticket.status === 'Resuelto' &&
      isBlank(ticket.resolutionSummary) &&
      ticket.legacyResolutionIncomplete !== true
    ) {
      reportIssue(
        issues,
        'tickets',
        ticket,
        'resolutionSummary',
        'Un ticket resuelto sin resumen debe identificarse como histórico mediante migración'
      );
    }
  }
  const ticketFolios = new Map();
  for (const ticket of tickets) {
    if (!ticket || typeof ticket !== 'object' || isBlank(ticket.folio)) continue;
    const key = String(ticket.folio).trim();
    if (ticketFolios.has(key)) {
      reportIssue(issues, 'tickets', ticket, 'folio', `El folio ${key} está repetido`);
    } else {
      ticketFolios.set(key, ticket);
    }
  }
  for (const duplicated of uniqueValues(tickets, 'id', (value) => String(value ?? '').trim())) {
    reportIssue(issues, 'tickets', duplicated, 'id', `El identificador ${duplicated.id} está repetido`);
  }

  const contactIds = new Set(contacts.map((contact) => contact && contact.id));
  const contactsByEntity = new Map();
  for (const contact of contacts) {
    if (!contact || typeof contact !== 'object') {
      reportIssue(issues, 'contacts', null, 'contact', 'Hay un contacto con estructura inválida');
      continue;
    }
    if (isBlank(contact.id)) reportIssue(issues, 'contacts', contact, 'id', 'El contacto no tiene identificador');
    if (isBlank(contact.name)) reportIssue(issues, 'contacts', contact, 'name', 'El contacto no tiene nombre');
    if (!isValidEmail(contact.email)) {
      reportIssue(issues, 'contacts', contact, 'email', 'El correo del contacto no es válido');
    }
    if (isBlank(contact.entity_id)) {
      reportIssue(issues, 'contacts', contact, 'entity_id', 'El contacto no indica su cliente');
    } else if (!entityIds.has(contact.entity_id)) {
      reportIssue(issues, 'contacts', contact, 'entity_id', 'El contacto referencia un cliente inexistente');
    } else {
      const list = contactsByEntity.get(contact.entity_id) || [];
      list.push(contact);
      contactsByEntity.set(contact.entity_id, list);
    }
  }
  for (const duplicated of uniqueValues(contacts, 'id', (value) => String(value ?? '').trim())) {
    reportIssue(issues, 'contacts', duplicated, 'id', `El identificador ${duplicated.id} está repetido`);
  }
  for (const [entityId, list] of contactsByEntity.entries()) {
    const primaries = list.filter((contact) => contact.isPrimary === true);
    if (primaries.length !== 1) {
      reportIssue(
        issues,
        'contacts',
        primaries[0] || list[0],
        'isPrimary',
        `El cliente ${entityId} debe tener exactamente un contacto principal`
      );
    }
  }

  const documentById = new Map(documents.map((document) => [document && document.id, document]));
  for (const activity of activities) {
    if (!activity || typeof activity !== 'object') {
      reportIssue(issues, 'activities', null, 'activity', 'Hay una actividad con estructura inválida');
      continue;
    }
    if (isBlank(activity.id)) reportIssue(issues, 'activities', activity, 'id', 'La actividad no tiene identificador');
    if (isBlank(activity.subject))
      reportIssue(issues, 'activities', activity, 'subject', 'La actividad no tiene asunto');
    if (isBlank(activity.entity_id)) {
      reportIssue(issues, 'activities', activity, 'entity_id', 'La actividad no indica su cliente');
    } else if (!entityIds.has(activity.entity_id)) {
      reportIssue(issues, 'activities', activity, 'entity_id', 'La actividad referencia un cliente inexistente');
    }
    if (!ACTIVITY_TYPES.includes(String(activity.type ?? '').trim())) {
      reportIssue(issues, 'activities', activity, 'type', 'El tipo de actividad no es válido');
    }
    if (String(activity.type ?? '').trim() === 'tarea' && isBlank(activity.dueDate)) {
      reportIssue(issues, 'activities', activity, 'dueDate', 'La tarea no tiene vencimiento');
    }
    if (!isBlank(activity.dueDate) && !isValidCalendarDate(String(activity.dueDate))) {
      reportIssue(issues, 'activities', activity, 'dueDate', 'El vencimiento de la actividad no es válido');
    }
    if (!isBlank(activity.contactId) && !contactIds.has(activity.contactId)) {
      reportIssue(issues, 'activities', activity, 'contactId', 'La actividad referencia un contacto inexistente');
    }
    if (!isBlank(activity.documentId)) {
      const linked = documentById.get(activity.documentId);
      if (!linked) {
        reportIssue(
          issues,
          'activities',
          activity,
          'documentId',
          'La actividad referencia una oportunidad inexistente'
        );
      } else if (linked.entity_id !== activity.entity_id) {
        reportIssue(
          issues,
          'activities',
          activity,
          'documentId',
          'La actividad y la oportunidad pertenecen a clientes distintos'
        );
      }
    }
  }
  for (const duplicated of uniqueValues(activities, 'id', (value) => String(value ?? '').trim())) {
    reportIssue(issues, 'activities', duplicated, 'id', `El identificador ${duplicated.id} está repetido`);
  }

  // ==========================================================================
  // Validaciones del esquema comercial v5 (aditivas; colecciones ausentes se
  // ignoran para conservar la compatibilidad con instantáneas v1–v4).
  // ==========================================================================
  const hasCommercial = ['campaigns', 'benefits', 'participations', 'usages', 'lines', 'discounts'].some(
    (name) => snapshot[name] !== undefined
  );

  if (hasCommercial) {
    const campaigns = Array.isArray(snapshot.campaigns) ? snapshot.campaigns : [];
    const benefits = Array.isArray(snapshot.benefits) ? snapshot.benefits : [];
    const lines = Array.isArray(snapshot.lines) ? snapshot.lines : [];
    const discounts = Array.isArray(snapshot.discounts) ? snapshot.discounts : [];
    const participations = Array.isArray(snapshot.participations) ? snapshot.participations : [];
    const usages = Array.isArray(snapshot.usages) ? snapshot.usages : [];
    const campaignIds = new Set(campaigns.map((campaign) => campaign && campaign.id));
    const benefitIds = new Set(benefits.map((benefit) => benefit && benefit.id));
    const documentIds = new Set(documents.map((document) => document && document.id));
    const lineById = new Map(lines.map((line) => [line && line.id, line]));
    const media = ['porcentaje', 'fijo'];
    const scopes = ['partida', 'oportunidad'];
    const mechanisms = ['directo', 'codigo', 'dinamica'];
    const usageStates = ['reservado', 'consumido', 'liberado'];
    const categories = (config.catalogs && config.catalogs.category) || ['Prospecto', 'Activo', 'Inactivo'];

    for (const campaign of campaigns) {
      if (!campaign || typeof campaign !== 'object') {
        reportIssue(issues, 'campaigns', null, 'campaign', 'Hay una campaña con estructura inválida');
        continue;
      }
      if (isBlank(campaign.id)) reportIssue(issues, 'campaigns', campaign, 'id', 'La campaña no tiene identificador');
      if (isBlank(campaign.code)) {
        reportIssue(issues, 'campaigns', campaign, 'code', 'La campaña no tiene código');
      } else if (isBlank(campaign.name)) {
        reportIssue(issues, 'campaigns', campaign, 'name', 'La campaña no tiene nombre');
      }
      if (!isValidCalendarDate(String(campaign.startsAt ?? ''))) {
        reportIssue(issues, 'campaigns', campaign, 'startsAt', 'La fecha de inicio de la campaña no es válida');
      }
      if (!isValidCalendarDate(String(campaign.endsAt ?? ''))) {
        reportIssue(issues, 'campaigns', campaign, 'endsAt', 'La fecha final de la campaña no es válida');
      }
      if (
        isValidCalendarDate(String(campaign.startsAt ?? '')) &&
        isValidCalendarDate(String(campaign.endsAt ?? '')) &&
        String(campaign.endsAt) < String(campaign.startsAt)
      ) {
        reportIssue(issues, 'campaigns', campaign, 'endsAt', 'La fecha final de la campaña es anterior al inicio');
      }
      const compatible = Array.isArray(campaign.compatibleCampaignIds) ? campaign.compatibleCampaignIds : [];
      for (const compatibleId of compatible) {
        if (compatibleId === campaign.id) {
          reportIssue(
            issues,
            'campaigns',
            campaign,
            'compatibleCampaignIds',
            'Una campaña no puede ser compatible consigo misma'
          );
        } else if (!campaignIds.has(compatibleId)) {
          reportIssue(
            issues,
            'campaigns',
            campaign,
            'compatibleCampaignIds',
            'La campaña referencia una compatibilidad inexistente'
          );
        } else {
          const target = campaigns.find((item) => item && item.id === compatibleId);
          const reciprocal = Array.isArray(target && target.compatibleCampaignIds)
            ? target.compatibleCampaignIds.includes(campaign.id)
            : false;
          if (!reciprocal) {
            reportIssue(
              issues,
              'campaigns',
              campaign,
              'compatibleCampaignIds',
              'La compatibilidad entre campañas debe ser recíproca'
            );
          }
        }
      }
    }
    for (const duplicated of uniqueValues(campaigns, 'code', (value) => normalizeCode(value))) {
      reportIssue(issues, 'campaigns', duplicated, 'code', `El código de campaña ${duplicated.code} está duplicado`);
    }

    const benefitCodes = [];
    for (const benefit of benefits) {
      if (!benefit || typeof benefit !== 'object') {
        reportIssue(issues, 'benefits', null, 'benefit', 'Hay un beneficio con estructura inválida');
        continue;
      }
      if (isBlank(benefit.id)) reportIssue(issues, 'benefits', benefit, 'id', 'El beneficio no tiene identificador');
      if (!campaignIds.has(benefit.campaignId)) {
        reportIssue(issues, 'benefits', benefit, 'campaignId', 'El beneficio referencia una campaña inexistente');
      }
      if (isBlank(benefit.name)) reportIssue(issues, 'benefits', benefit, 'name', 'El beneficio no tiene nombre');
      if (!mechanisms.includes(String(benefit.mechanism))) {
        reportIssue(issues, 'benefits', benefit, 'mechanism', 'El mecanismo del beneficio no es válido');
      }
      if (benefit.mechanism === 'codigo') {
        if (isBlank(benefit.redemptionCode)) {
          reportIssue(issues, 'benefits', benefit, 'redemptionCode', 'El beneficio por código no tiene código');
        } else {
          benefitCodes.push(benefit);
        }
      }
      if (!scopes.includes(String(benefit.scope))) {
        reportIssue(issues, 'benefits', benefit, 'scope', 'El alcance del beneficio no es válido');
      }
      if (!media.includes(String(benefit.type))) {
        reportIssue(issues, 'benefits', benefit, 'type', 'El tipo de descuento no es válido');
      } else if (benefit.type === 'porcentaje') {
        if (!Number.isInteger(benefit.value) || benefit.value < 1 || benefit.value > 100) {
          reportIssue(issues, 'benefits', benefit, 'value', 'El porcentaje del beneficio no es válido');
        }
      } else if (!Number.isInteger(benefit.value) || benefit.value <= 0) {
        reportIssue(issues, 'benefits', benefit, 'value', 'El monto fijo del beneficio no es válido');
      }
      if (!Number.isInteger(benefit.priority) || benefit.priority < 0) {
        reportIssue(issues, 'benefits', benefit, 'priority', 'La prioridad del beneficio no es válida');
      }
      const limits = benefit.limits || {};
      for (const key of ['total', 'perClient', 'maxParticipationsPerClient']) {
        const value = limits[key];
        if (value !== null && value !== undefined && (!Number.isInteger(value) || value <= 0)) {
          reportIssue(issues, 'benefits', benefit, 'limits', 'Un límite del beneficio no es válido');
        }
      }
      const eligibility = benefit.eligibility || {};
      if (Array.isArray(eligibility.clientCategories)) {
        for (const category of eligibility.clientCategories) {
          if (!categories.includes(category)) {
            reportIssue(
              issues,
              'benefits',
              benefit,
              'eligibility',
              'La categoría de cliente del beneficio no es válida'
            );
          }
        }
      }
      if (benefit.mechanism === 'dinamica') {
        const outcomes = Array.isArray(benefit.outcomes) ? benefit.outcomes : [];
        if (outcomes.length === 0) {
          reportIssue(issues, 'benefits', benefit, 'outcomes', 'La dinámica no tiene resultados');
        }
        const sum = outcomes.reduce((total, outcome) => total + (Number(outcome && outcome.weight) || 0), 0);
        if (outcomes.length > 0 && Math.abs(sum - 100) > 0) {
          reportIssue(issues, 'benefits', benefit, 'outcomes', 'Los pesos de la dinámica no suman 100');
        }
        if (!Number.isInteger(limits.maxParticipationsPerClient) || limits.maxParticipationsPerClient < 1) {
          reportIssue(
            issues,
            'benefits',
            benefit,
            'limits',
            'La dinámica no declara límite de participaciones por cliente'
          );
        }
      }
    }
    for (const duplicated of uniqueValues(benefitCodes, 'redemptionCode', (value) => normalizeCode(value))) {
      reportIssue(issues, 'benefits', duplicated, 'redemptionCode', 'El código de canje está duplicado');
    }

    for (const line of lines) {
      if (!line || typeof line !== 'object') {
        reportIssue(issues, 'lines', null, 'line', 'Hay una partida con estructura inválida');
        continue;
      }
      if (isBlank(line.id)) reportIssue(issues, 'lines', line, 'id', 'La partida no tiene identificador');
      if (!documentIds.has(line.documentId)) {
        reportIssue(issues, 'lines', line, 'documentId', 'La partida referencia una oportunidad inexistente');
      }
      if (isBlank(line.description))
        reportIssue(issues, 'lines', line, 'description', 'La partida no tiene descripción');
      if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
        reportIssue(issues, 'lines', line, 'quantity', 'La cantidad de la partida no es válida');
      }
      if (!Number.isSafeInteger(line.unitPrice) || line.unitPrice < 0) {
        reportIssue(issues, 'lines', line, 'unitPrice', 'El precio de la partida no es válido');
      }
    }

    for (const discount of discounts) {
      if (!discount || typeof discount !== 'object') {
        reportIssue(issues, 'discounts', null, 'discount', 'Hay un descuento con estructura inválida');
        continue;
      }
      if (isBlank(discount.id)) reportIssue(issues, 'discounts', discount, 'id', 'El descuento no tiene identificador');
      if (!documentIds.has(discount.documentId)) {
        reportIssue(issues, 'discounts', discount, 'documentId', 'El descuento referencia una oportunidad inexistente');
      }
      if (discount.scope === 'partida') {
        const line = lineById.get(discount.lineId);
        if (!line || line.documentId !== discount.documentId) {
          reportIssue(issues, 'discounts', discount, 'lineId', 'El descuento referencia una partida inexistente');
        }
      }
      if (discount.source === 'campana') {
        if (!campaignIds.has(discount.campaignId) || !benefitIds.has(discount.benefitId)) {
          reportIssue(
            issues,
            'discounts',
            discount,
            'benefitId',
            'El descuento referencia una campaña o beneficio inexistente'
          );
        }
        if (!discount.conditionsSnapshot || typeof discount.conditionsSnapshot !== 'object') {
          reportIssue(
            issues,
            'discounts',
            discount,
            'conditionsSnapshot',
            'El descuento de campaña no conserva sus condiciones congeladas'
          );
        }
      } else if (discount.source === 'manual') {
        if (isBlank(discount.manualReason)) {
          reportIssue(issues, 'discounts', discount, 'manualReason', 'El descuento manual no tiene motivo');
        }
      } else {
        reportIssue(issues, 'discounts', discount, 'source', 'El origen del descuento no es válido');
      }
      if (!Number.isSafeInteger(discount.amount) || discount.amount < 0) {
        reportIssue(issues, 'discounts', discount, 'amount', 'El monto del descuento no es válido');
      }
      if (Number.isFinite(Number(discount.baseAmount)) && Number(discount.amount) > Number(discount.baseAmount)) {
        reportIssue(issues, 'discounts', discount, 'amount', 'El descuento supera su base');
      }
    }

    for (const participation of participations) {
      if (!participation || typeof participation !== 'object') {
        reportIssue(issues, 'participations', null, 'participation', 'Hay una participación con estructura inválida');
        continue;
      }
      if (isBlank(participation.id)) {
        reportIssue(issues, 'participations', participation, 'id', 'La participación no tiene identificador');
      }
      if (isBlank(participation.operationId)) {
        reportIssue(issues, 'participations', participation, 'operationId', 'La participación no tiene operación');
      }
      // Las participaciones se conservan anonimizadas tras eliminar al cliente,
      // ligadas solo al entityId interno; no se bloquea el historial.
      if (!campaignIds.has(participation.campaignId) || !benefitIds.has(participation.benefitId)) {
        reportIssue(
          issues,
          'participations',
          participation,
          'benefitId',
          'La participación referencia una campaña o beneficio inexistente'
        );
      }
      if (!['codigo', 'dinamica'].includes(String(participation.mechanism))) {
        reportIssue(
          issues,
          'participations',
          participation,
          'mechanism',
          'El mecanismo de la participación no es válido'
        );
      }
    }
    for (const duplicated of uniqueValues(participations, 'operationId', (value) => String(value ?? '').trim())) {
      reportIssue(
        issues,
        'participations',
        duplicated,
        'operationId',
        'El identificador de operación de la participación está repetido'
      );
    }

    const reservedKeys = new Set();
    for (const usage of usages) {
      if (!usage || typeof usage !== 'object') {
        reportIssue(issues, 'usages', null, 'usage', 'Hay un uso con estructura inválida');
        continue;
      }
      if (isBlank(usage.id)) reportIssue(issues, 'usages', usage, 'id', 'El uso no tiene identificador');
      if (!usageStates.includes(String(usage.state))) {
        reportIssue(issues, 'usages', usage, 'state', 'El estado del uso no es válido');
      }
      if (!benefitIds.has(usage.benefitId)) {
        reportIssue(issues, 'usages', usage, 'benefitId', 'El uso referencia un beneficio inexistente');
      }
      if (!documentIds.has(usage.documentId) && usage.state === 'reservado') {
        reportIssue(issues, 'usages', usage, 'documentId', 'El uso referencia una oportunidad inexistente');
      }
      if (!entityIds.has(usage.entityId) && usage.entityDeleted !== true) {
        reportIssue(issues, 'usages', usage, 'entityId', 'El uso referencia un cliente inexistente');
      }
      if (usage.participationId) {
        const participation = participations.find((item) => item && item.id === usage.participationId);
        if (!participation) {
          reportIssue(issues, 'usages', usage, 'participationId', 'El uso referencia una participación inexistente');
        } else if (participation.entityId !== usage.entityId || participation.benefitId !== usage.benefitId) {
          reportIssue(
            issues,
            'usages',
            usage,
            'participationId',
            'La participación del uso pertenece a otro cliente o beneficio'
          );
        }
      }
      if (usage.state === 'reservado') {
        const key = `${usage.documentId}|${usage.lineId || ''}|${usage.benefitId}`;
        if (reservedKeys.has(key)) {
          reportIssue(issues, 'usages', usage, 'state', 'Existe más de una reserva activa para la misma aplicación');
        } else {
          reservedKeys.add(key);
        }
      }
    }

    const lastOperations =
      snapshot.lastOperations && typeof snapshot.lastOperations === 'object' && !Array.isArray(snapshot.lastOperations)
        ? snapshot.lastOperations
        : {};
    const operations = Object.entries(lastOperations);
    if (operations.length > 200) {
      reportIssue(issues, 'lastOperations', null, 'lastOperations', 'La ventana de operaciones supera 200 entradas');
    }
    const snapshotRevision = Number.isInteger(snapshot.revision) ? snapshot.revision : 0;
    for (const [key, entry] of operations) {
      if (isBlank(key)) {
        reportIssue(issues, 'lastOperations', null, 'lastOperations', 'Hay una operación con clave vacía');
        continue;
      }
      if (!entry || typeof entry !== 'object' || isBlank(entry.type)) {
        reportIssue(issues, 'lastOperations', entry, 'lastOperations', 'Hay una operación sin tipo válido');
        continue;
      }
      if (!Number.isInteger(entry.revision) || entry.revision > snapshotRevision) {
        reportIssue(
          issues,
          'lastOperations',
          entry,
          'lastOperations',
          'La revisión de una operación supera la de la instantánea'
        );
      }
    }
  }

  return { valid: issues.length === 0, issues };
}

/** Protege los identificadores inmutables al actualizar un registro. */
export function assertImmutableIdentity(previous, next) {
  if (!previous || !next) return { valid: true, errors: [] };
  const errors = [];
  if (previous.id !== next.id) errors.push('El identificador no puede cambiar');
  if (previous.entity_id !== next.entity_id) errors.push('El cliente asociado no puede reasignarse');
  return { valid: errors.length === 0, errors, error: errors[0] };
}

/**
 * Compara un cambio de etapa con la versión anterior: rechaza saltos no
 * declarados, reaperturas y pérdidas sin motivo.
 */
export function assertStatusTransition(previous, next) {
  if (!previous || !next || previous.status === next.status) return { valid: true };
  return validateStatusChange(previous.status, next.status, next.lossReason);
}

/** Diferencia real entre dos borradores: ignora diferencias de vacío y espacios. */
export function hasRealChanges(initial = {}, current = {}) {
  const keys = new Set([...Object.keys(initial || {}), ...Object.keys(current || {})]);
  for (const key of keys) {
    const before = String(initial && initial[key] !== undefined && initial[key] !== null ? initial[key] : '').trim();
    const after = String(current && current[key] !== undefined && current[key] !== null ? current[key] : '').trim();
    if (before !== after) return true;
  }
  return false;
}
