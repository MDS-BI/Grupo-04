import { getConfig, isCrmProfile } from './module-config.js';
import {
  normalizeCode,
  validateClient,
  validateOpportunity,
  validateStatusChange,
  validateTicket,
  canTransitionTicket,
  validateIntegrity,
  validateContact,
  ensureSinglePrimary,
  validateActivity,
  completeActivity,
  resolveTicket as resolveTicketRecord,
  assertImmutableIdentity,
  appendTicketHistory,
  nextTicketFolio,
  formatTicketFolio,
  computeSlaDueAt,
  validateSatisfaction,
  TICKET_FOLIO_PATTERN,
  TICKET_FOLIO_LIMIT
} from './crm-rules.js';
import {
  RECOVERY_KEY,
  SCHEMA_KEY as RECOVERY_SCHEMA_KEY,
  COLLECTION_KEYS,
  SNAPSHOT_KEY,
  BACKUP_V4_KEY,
  SCHEMA_VERSION_V5,
  withCommercialLock,
  isCrmStorageKey,
  prepareSnapshot as prepareRecovery,
  commitSnapshot as commitRecovery,
  detectPendingRecovery,
  restorePreviousSnapshot,
  canWrite as recoveryCanWrite
} from './storage-recovery.js';
import { createTrashEntry, trimTrash, restoreTrashEntry, purgeTrashEntry as purgeEntry } from './crm-trash.js';
import {
  normalizeCampaignCode,
  campaignStatus,
  validateCampaign,
  validateBenefit,
  benefitAvailability,
  evaluarCondiciones,
  resolverDinamica
} from './campaign-rules.js';
import { calcularOferta } from './opportunity-pricing.js';
import { todayLocal } from './crm-rules.js';

export const ENTITIES_KEY = COLLECTION_KEYS.entities;
export const DOCUMENTS_KEY = COLLECTION_KEYS.documents;
export const TICKETS_KEY = COLLECTION_KEYS.tickets;
export const CONTACTS_KEY = COLLECTION_KEYS.contacts;
export const ACTIVITIES_KEY = COLLECTION_KEYS.activities;
export const TRASH_KEY = COLLECTION_KEYS.trash;
export const SCHEMA_KEY = RECOVERY_SCHEMA_KEY;
export { RECOVERY_KEY, isCrmStorageKey, SNAPSHOT_KEY, BACKUP_V4_KEY };

// 1 → colecciones base · 2 → contactos, actividades, papelera y recuperación
// · 3 → resolución de tickets (US-11) · 4 → ticket de post-venta completo
// · 5 → campañas, beneficios, partidas, descuentos, participaciones y usos.
// Las ampliaciones son aditivas y no convierten datos existentes; la migración
// comercial es explícita.
export const SCHEMA_VERSION = SCHEMA_VERSION_V5;

export const MIGRATION_BACKUP_KEY = 'erp_base_module:crmBackup:v3';

const COMMERCIAL_COLLECTIONS = Object.freeze([
  'entities',
  'documents',
  'tickets',
  'contacts',
  'activities',
  'trash',
  'campaigns',
  'benefits',
  'participations',
  'usages',
  'lines',
  'discounts'
]);

const COLLECTION_LABELS = Object.freeze({
  entities: 'clientes',
  documents: 'oportunidades',
  tickets: 'tickets',
  contacts: 'contactos',
  activities: 'actividades',
  trash: 'papelera',
  campaigns: 'campañas',
  benefits: 'beneficios',
  participations: 'participaciones',
  usages: 'usos',
  lines: 'partidas',
  discounts: 'descuentos'
});

const V5_KEY_BY_COLLECTION = Object.freeze({
  [ENTITIES_KEY]: 'entities',
  [DOCUMENTS_KEY]: 'documents',
  [TICKETS_KEY]: 'tickets',
  [CONTACTS_KEY]: 'contacts',
  [ACTIVITIES_KEY]: 'activities',
  [TRASH_KEY]: 'trash'
});

const CORRUPT_MESSAGE =
  'No se pudo leer la información guardada: los datos están corruptos o tienen un formato inválido. No se modificó nada.';

const WRITE_MESSAGE =
  'No se pudo guardar: el almacenamiento del navegador está lleno o no está disponible. Los datos anteriores se conservaron.';

const BLOCKED_MESSAGE =
  'Las escrituras están bloqueadas: no se pudo verificar una versión íntegra de los datos. Recarga la aplicación o completa la recuperación antes de guardar.';

function readSchemaVersion() {
  const raw = localStorage.getItem(SCHEMA_KEY);
  if (raw === null || raw === undefined) return SCHEMA_VERSION;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('No se pudo leer el esquema guardado: la versión del esquema está corrupta. No se modificó nada.');
  }
  const version = typeof parsed === 'number' ? parsed : parsed && parsed.schemaVersion;
  if (!Number.isInteger(version) || version < 1) {
    throw new Error('No se pudo leer el esquema guardado: la versión del esquema no es válida. No se modificó nada.');
  }
  return version;
}

/** Versión de esquema almacenada (o la vigente cuando aún no existe). */
export function getStoredSchemaVersion() {
  return readSchemaVersion();
}

function assertCompatibleSchema() {
  const version = readSchemaVersion();
  if (version > SCHEMA_VERSION) {
    throw new Error(
      `La versión de esquema guardada (${version}) es incompatible con esta aplicación (${SCHEMA_VERSION}). Los datos no se modificaron; se requiere una migración explícita.`
    );
  }
}

function readCollectionV4(key, label) {
  assertCompatibleSchema();
  const raw = localStorage.getItem(key);
  if (raw === null || raw === undefined || raw === '') return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(CORRUPT_MESSAGE);
  }
  if (!Array.isArray(parsed)) throw new Error(`${CORRUPT_MESSAGE} (${label})`);
  return parsed;
}

function storageError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

/** Instantánea comercial vacía con las doce colecciones y metadatos `v5`. */
export function emptyCommercialSnapshot() {
  const snapshot = {
    schemaVersion: SCHEMA_VERSION_V5,
    revision: 0,
    committedAt: null,
    lastOperations: {}
  };
  for (const name of COMMERCIAL_COLLECTIONS) snapshot[name] = [];
  return snapshot;
}

function normalizeCommercialSnapshot(raw) {
  const snapshot = {
    schemaVersion: SCHEMA_VERSION_V5,
    revision: Number.isInteger(raw.revision) ? raw.revision : 0,
    committedAt: raw.committedAt ?? null,
    lastOperations:
      raw.lastOperations && typeof raw.lastOperations === 'object' && !Array.isArray(raw.lastOperations)
        ? raw.lastOperations
        : {}
  };
  for (const name of COMMERCIAL_COLLECTIONS) {
    snapshot[name] = Array.isArray(raw[name]) ? raw[name] : [];
  }
  return snapshot;
}

function assertV5Shape(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw storageError('STORAGE_CORRUPT', CORRUPT_MESSAGE);
  }
  const version = Number(parsed.schemaVersion);
  if (version > SCHEMA_VERSION_V5) {
    throw storageError(
      'SCHEMA_INCOMPATIBLE',
      `La instantánea guardada usa el esquema ${version}, incompatible con esta aplicación (${SCHEMA_VERSION_V5}). Los datos no se modificaron.`
    );
  }
  if (version !== SCHEMA_VERSION_V5) {
    throw storageError('STORAGE_CORRUPT', CORRUPT_MESSAGE);
  }
  if (!Number.isInteger(parsed.revision) || parsed.revision < 0) {
    throw storageError('STORAGE_CORRUPT', CORRUPT_MESSAGE);
  }
  for (const name of COMMERCIAL_COLLECTIONS) {
    if (parsed[name] !== undefined && !Array.isArray(parsed[name])) {
      throw storageError('STORAGE_CORRUPT', `${CORRUPT_MESSAGE} (${COLLECTION_LABELS[name] || name})`);
    }
  }
  if (
    parsed.lastOperations !== undefined &&
    (parsed.lastOperations === null ||
      typeof parsed.lastOperations !== 'object' ||
      Array.isArray(parsed.lastOperations))
  ) {
    throw storageError('STORAGE_CORRUPT', CORRUPT_MESSAGE);
  }
}

function readV5SnapshotIfPresent() {
  const raw = localStorage.getItem(SNAPSHOT_KEY);
  if (raw === null || raw === undefined || raw === '') return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw storageError('STORAGE_CORRUPT', CORRUPT_MESSAGE);
  }
  assertV5Shape(parsed);
  return normalizeCommercialSnapshot(parsed);
}

/**
 * Instantánea comercial vigente. Prioriza `v5`; si no existe lee `v4` y, si
 * tampoco hay datos, devuelve una instantánea vacía lista para el primer guardado.
 */
export function readCommercialSnapshot() {
  assertCompatibleSchema();
  const v5 = readV5SnapshotIfPresent();
  if (v5) {
    return { source: 'v5', snapshot: v5, revision: v5.revision, schemaVersion: SCHEMA_VERSION_V5 };
  }
  const v4 = readRawCollections();
  const hasData = COMMERCIAL_COLLECTIONS.some((name) => v4[name] && v4[name].length > 0);
  const hasSchema = localStorage.getItem(SCHEMA_KEY) !== null && localStorage.getItem(SCHEMA_KEY) !== undefined;
  if (!hasData && !hasSchema) {
    return { source: 'empty', snapshot: emptyCommercialSnapshot(), revision: 0, schemaVersion: SCHEMA_VERSION_V5 };
  }
  const snapshot = {
    ...emptyCommercialSnapshot(),
    ...v4,
    schemaVersion: Math.min(readSchemaVersion(), 4),
    revision: 0
  };
  return { source: 'v4', snapshot, revision: 0, schemaVersion: snapshot.schemaVersion };
}

/** Revisión vigente que la interfaz envía como `expectedRevision`. */
export function getCurrentRevision() {
  try {
    return readCommercialSnapshot().revision;
  } catch {
    return 0;
  }
}

function readCollection(key, label) {
  assertCompatibleSchema();
  const collection = V5_KEY_BY_COLLECTION[key];
  if (collection) {
    const v5 = readV5SnapshotIfPresent();
    if (v5) return v5[collection];
  }
  return readCollectionV4(key, label);
}

function restoreRaw(key, previous) {
  try {
    if (previous === null || previous === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, previous);
  } catch {
    // Si restaurar también falla, no hay más acciones posibles sin un backend.
  }
}

function readRawCollections() {
  return {
    entities: readCollectionV4(ENTITIES_KEY, 'clientes'),
    documents: readCollectionV4(DOCUMENTS_KEY, 'documentos'),
    tickets: readCollectionV4(TICKETS_KEY, 'tickets'),
    contacts: readCollectionV4(CONTACTS_KEY, 'contactos'),
    activities: readCollectionV4(ACTIVITIES_KEY, 'actividades'),
    trash: readCollectionV4(TRASH_KEY, 'papelera')
  };
}

function formatIssues(issues) {
  const first = issues[0];
  if (!first) return 'La información guardada no es válida.';
  const where = first.reference ? ` (${first.reference})` : '';
  return `La información guardada no es válida${where}: ${first.message}. No se modificó nada.`;
}

/**
 * Instantánea completa en memoria. Valida la integridad antes de devolverla,
 * de modo que ninguna operación escriba sobre un conjunto inválido.
 */
export function loadSnapshot() {
  const read = readCommercialSnapshot();
  const snapshot = read.snapshot;
  const integrity = validateIntegrity(snapshot, getConfig(), { version: read.schemaVersion });
  if (!integrity.valid) throw new Error(formatIssues(integrity.issues));
  return snapshot;
}

/** Copia completa de la instantánea sin validar (para respaldos y pruebas). */
export function readSnapshotForBackup() {
  const v5 = readV5SnapshotIfPresent();
  if (v5) return v5;
  return readRawCollections();
}

function writeRawSnapshot(snapshot) {
  localStorage.setItem(ENTITIES_KEY, JSON.stringify(snapshot.entities || []));
  localStorage.setItem(DOCUMENTS_KEY, JSON.stringify(snapshot.documents || []));
  localStorage.setItem(TICKETS_KEY, JSON.stringify(snapshot.tickets || []));
  localStorage.setItem(CONTACTS_KEY, JSON.stringify(snapshot.contacts || []));
  localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(snapshot.activities || []));
  localStorage.setItem(TRASH_KEY, JSON.stringify(snapshot.trash || []));
}

/**
 * Persiste la instantánea completa. Si existe una instantánea comercial `v5`
 * escribe una sola clave y conserva `v4`; en caso contrario mantiene el
 * protocolo histórico de seis colecciones.
 */
function saveSnapshot(snapshot) {
  assertCompatibleSchema();
  if (readSchemaVersion() < 4) {
    throw new Error(
      'Las escrituras están bloqueadas hasta completar la migración al esquema 4. Revisa el aviso de migración y confírmala.'
    );
  }
  if (!recoveryCanWrite()) throw new Error(BLOCKED_MESSAGE);

  const v5 = readV5SnapshotIfPresent();
  if (v5) return saveCommercialSnapshotSync(snapshot, v5);

  const normalized = {
    entities: Array.isArray(snapshot.entities) ? snapshot.entities : [],
    documents: Array.isArray(snapshot.documents) ? snapshot.documents : [],
    tickets: Array.isArray(snapshot.tickets) ? snapshot.tickets : [],
    contacts: Array.isArray(snapshot.contacts) ? snapshot.contacts : [],
    activities: Array.isArray(snapshot.activities) ? snapshot.activities : [],
    trash: Array.isArray(snapshot.trash) ? snapshot.trash : []
  };
  const integrity = validateIntegrity(normalized);
  if (!integrity.valid) throw new Error(formatIssues(integrity.issues));

  const previousCollections = readRawCollections();
  const previousRaw = {
    entities: localStorage.getItem(ENTITIES_KEY),
    documents: localStorage.getItem(DOCUMENTS_KEY),
    tickets: localStorage.getItem(TICKETS_KEY),
    contacts: localStorage.getItem(CONTACTS_KEY),
    activities: localStorage.getItem(ACTIVITIES_KEY),
    trash: localStorage.getItem(TRASH_KEY),
    schema: localStorage.getItem(SCHEMA_KEY),
    recovery: localStorage.getItem(RECOVERY_KEY)
  };

  prepareRecovery(previousCollections);

  try {
    writeRawSnapshot(normalized);
    localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: 4 }));
  } catch {
    restoreRaw(ENTITIES_KEY, previousRaw.entities);
    restoreRaw(DOCUMENTS_KEY, previousRaw.documents);
    restoreRaw(TICKETS_KEY, previousRaw.tickets);
    restoreRaw(CONTACTS_KEY, previousRaw.contacts);
    restoreRaw(ACTIVITIES_KEY, previousRaw.activities);
    restoreRaw(TRASH_KEY, previousRaw.trash);
    restoreRaw(SCHEMA_KEY, previousRaw.schema);
    restoreRaw(RECOVERY_KEY, previousRaw.recovery);
    throw new Error(WRITE_MESSAGE);
  }

  commitRecovery(previousCollections);
}

/**
 * Escritura sincrónica sobre una instantánea `v5` existente. La usan los
 * mutadores históricos (clientes, tickets, contactos…) para no divergir de las
 * colecciones comerciales; incrementa la revisión una sola vez.
 */
function saveCommercialSnapshotSync(snapshot, previous) {
  const next = normalizeCommercialSnapshot({
    ...previous,
    ...snapshot,
    schemaVersion: SCHEMA_VERSION_V5,
    revision: previous.revision + 1,
    committedAt: new Date().toISOString(),
    lastOperations: previous.lastOperations || {}
  });
  const integrity = validateIntegrity(next, getConfig(), { version: SCHEMA_VERSION_V5 });
  if (!integrity.valid) throw new Error(formatIssues(integrity.issues));

  prepareRecovery(previous);
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(next));
  } catch {
    throw new Error(WRITE_MESSAGE);
  }
  try {
    localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION_V5 }));
  } catch {
    // La instantánea ya es autoritativa por su `schemaVersion` interno.
  }
  commitRecovery(previous);
  return next;
}

function firstError(errors) {
  return Object.values(errors)[0] || 'No se pudo validar el registro';
}

export function loadEntities() {
  return readCollection(ENTITIES_KEY, 'clientes');
}

export function saveEntities(entities) {
  saveSnapshot({ ...loadSnapshot(), entities });
}

export function loadDocuments() {
  return readCollection(DOCUMENTS_KEY, 'documentos');
}

export function saveDocuments(documents) {
  saveSnapshot({ ...loadSnapshot(), documents });
}

export function loadTickets() {
  return readCollection(TICKETS_KEY, 'tickets');
}

export function saveTickets(tickets) {
  saveSnapshot({ ...loadSnapshot(), tickets });
}

export function loadContacts() {
  return readCollection(CONTACTS_KEY, 'contactos');
}

export function saveContacts(contacts) {
  saveSnapshot({ ...loadSnapshot(), contacts });
}

export function loadActivities() {
  return readCollection(ACTIVITIES_KEY, 'actividades');
}

export function saveActivities(activities) {
  saveSnapshot({ ...loadSnapshot(), activities });
}

export function loadTrash() {
  return readCollection(TRASH_KEY, 'papelera');
}

function readCommercialCollection(name) {
  const read = readCommercialSnapshot();
  if (read.source === 'empty') return [];
  if (read.source === 'v4') return [];
  return read.snapshot[name];
}

export function loadCampaigns() {
  return readCommercialCollection('campaigns');
}

export function loadBenefits() {
  return readCommercialCollection('benefits');
}

export function loadParticipations() {
  return readCommercialCollection('participations');
}

export function loadUsages() {
  return readCommercialCollection('usages');
}

export function loadLines(documentId) {
  const lines = readCommercialCollection('lines');
  return documentId ? lines.filter((line) => line && line.documentId === documentId) : lines;
}

export function loadDiscounts(documentId) {
  const discounts = readCommercialCollection('discounts');
  return documentId ? discounts.filter((discount) => discount && discount.documentId === documentId) : discounts;
}

export function loadLastOperations() {
  const read = readCommercialSnapshot();
  return read.source === 'v5' ? read.snapshot.lastOperations : {};
}

function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function declaredFields(target) {
  return getConfig().customFields.filter((f) => f.target === target);
}

export function isValidDate(value) {
  if (!value) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isEmpty(v) {
  return v === undefined || v === null || (typeof v === 'string' && !v.trim());
}

function normalizeCustomValue(field, value) {
  if (isEmpty(value)) return undefined;
  if (field.type === 'number') return Number(value);
  return String(value).trim();
}

function collectCustomErrors(target, data) {
  const errs = {};
  for (const f of declaredFields(target)) {
    const v = data ? data[f.key] : undefined;
    if (f.required && isEmpty(v)) {
      errs[f.key] = `${f.label} es obligatorio`;
      continue;
    }
    if (!isEmpty(v)) {
      if (f.type === 'number' && !Number.isFinite(Number(v))) {
        errs[f.key] = `${f.label} debe ser un número`;
        continue;
      }
      if (f.type === 'date' && !isValidDate(v)) {
        errs[f.key] = `${f.label} debe ser una fecha válida (YYYY-MM-DD)`;
        continue;
      }
      if (f.type === 'select' && !f.options.includes(String(v).trim())) {
        errs[f.key] = `${f.label} debe ser uno de: ${f.options.join(', ')}`;
      }
    }
  }
  return errs;
}

function validateLifecycleStatus(status, currentStatus, errors) {
  const lc = getConfig().statusLifecycle;
  if (!lc) return;
  if (currentStatus === undefined || currentStatus === null) {
    if (!isEmpty(status) && !lc.statuses.includes(status)) {
      errors.status = `El estado debe ser uno de: ${lc.statuses.join(', ')}`;
    }
    return;
  }
  if (status === currentStatus) return;
  const allowed = lc.transitions[currentStatus] || [];
  if (!allowed.includes(status)) {
    errors.status = `Transición de estado inválida de "${currentStatus}" a "${status}"`;
  }
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}

export function validateEntity({ name, code, email, targetDate, creditLimit, ...rest }) {
  const errors = {};
  if (!name || !name.trim()) errors.name = 'El nombre es obligatorio';
  if (!code || !code.trim()) errors.code = 'El código es obligatorio';
  if (!isEmpty(email) && !isValidEmail(email)) errors.email = 'El correo electrónico no es válido';
  if (!isEmpty(targetDate) && !isValidDate(targetDate))
    errors.targetDate = 'La fecha objetivo debe ser una fecha válida (YYYY-MM-DD)';
  if (!isEmpty(creditLimit)) {
    const c = Number(creditLimit);
    if (Number.isNaN(c) || c < 0) errors.creditLimit = 'El límite de crédito debe ser un número no negativo';
  }
  Object.assign(errors, collectCustomErrors('entity', rest));
  return { valid: Object.keys(errors).length === 0, errors };
}

function pickCustomFields(target, data) {
  const out = {};
  for (const f of declaredFields(target)) {
    const n = normalizeCustomValue(f, data[f.key]);
    if (n !== undefined) out[f.key] = n;
  }
  return out;
}

function textOrUndefined(value) {
  if (value === undefined || value === null) return undefined;
  return String(value).trim() || undefined;
}

const BASE_ENTITY_KEYS = new Set([
  'id',
  'entity_id',
  'name',
  'code',
  'taxId',
  'email',
  'phone',
  'address',
  'category',
  'description',
  'targetDate',
  'creditLimit',
  'paymentTerms',
  'createdAt',
  'updatedAt'
]);

const BASE_DOCUMENT_KEYS = new Set([
  'id',
  'entity_id',
  'contactId',
  'series',
  'folio',
  'startDate',
  'endDate',
  'quantity',
  'subtotal',
  'discount',
  'taxAmount',
  'totalAmount',
  'currency',
  'paymentTerms',
  'notes',
  'status',
  'createdAt',
  'updatedAt'
]);

/**
 * Conserva las claves guardadas que el perfil actual ya no declara ni son
 * campos base, para no reinterpretar ni borrar datos en silencio.
 */
function preservedUnknownKeys(target, existing) {
  if (!existing) return {};
  const declared = new Set(declaredFields(target).map((field) => field.key));
  const base = target === 'entity' ? BASE_ENTITY_KEYS : BASE_DOCUMENT_KEYS;
  const preserved = {};
  for (const [key, value] of Object.entries(existing)) {
    if (!base.has(key) && !declared.has(key)) preserved[key] = value;
  }
  return preserved;
}

function buildEntity(payload, existing) {
  const now = new Date().toISOString();
  return {
    ...preservedUnknownKeys('entity', existing),
    id: existing ? existing.id : generateId('ent'),
    entity_id: existing ? existing.entity_id : generateId('cli'),
    name: (payload.name || '').trim(),
    code: isCrmProfile() ? normalizeCode(payload.code) : (payload.code || '').trim(),
    taxId: textOrUndefined(payload.taxId),
    email: textOrUndefined(payload.email),
    phone: textOrUndefined(payload.phone),
    address: textOrUndefined(payload.address),
    category: textOrUndefined(payload.category),
    description: textOrUndefined(payload.description),
    targetDate: textOrUndefined(payload.targetDate),
    creditLimit: isEmpty(payload.creditLimit) ? undefined : Number(payload.creditLimit),
    paymentTerms: textOrUndefined(payload.paymentTerms),
    ...pickCustomFields('entity', payload),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now
  };
}

export function addEntity(payload) {
  const snapshot = loadSnapshot();
  const errors = { ...validateEntity(payload).errors };
  if (isCrmProfile()) Object.assign(errors, validateClient(payload, { entities: snapshot.entities }).errors);
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const entity = buildEntity(payload);
  saveSnapshot({ ...snapshot, entities: [...snapshot.entities, entity] });
  return entity;
}

export function updateEntity(id, updates) {
  const snapshot = loadSnapshot();
  const idx = snapshot.entities.findIndex((e) => e.id === id);
  if (idx === -1) throw new Error('Entidad no encontrada');
  const previous = snapshot.entities[idx];
  const identity = assertImmutableIdentity(previous, {
    ...previous,
    id: updates.id !== undefined ? updates.id : previous.id,
    entity_id: updates.entity_id !== undefined ? updates.entity_id : previous.entity_id
  });
  if (!identity.valid) throw new Error(identity.error);
  const merged = { ...previous, ...updates };
  const errors = { ...validateEntity(merged).errors };
  if (isCrmProfile()) {
    Object.assign(errors, validateClient(merged, { entities: snapshot.entities, currentId: previous.id }).errors);
  }
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const next = buildEntity(merged, previous);
  const entities = [...snapshot.entities];
  entities[idx] = next;
  saveSnapshot({ ...snapshot, entities });
  return next;
}

function commercialCascadeForEntity(snapshot, entityId, now) {
  return {
    usages: (snapshot.usages || []).map((usage) => {
      if (!usage || usage.entityId !== entityId) return usage;
      if (usage.state === 'reservado') {
        return { ...usage, state: 'liberado', releasedAt: now, entityDeleted: true };
      }
      return { ...usage, entityDeleted: true };
    }),
    participations: (snapshot.participations || []).map((participation) =>
      participation && participation.entityId === entityId ? { ...participation, entityDeleted: true } : participation
    )
  };
}

function aggregateFor(snapshot, entity) {
  const entityId = entity.entity_id;
  return {
    entity,
    documents: snapshot.documents.filter((item) => item.entity_id === entityId),
    tickets: snapshot.tickets.filter((item) => item.entity_id === entityId),
    contacts: snapshot.contacts.filter((item) => item.entity_id === entityId),
    activities: snapshot.activities.filter((item) => item.entity_id === entityId)
  };
}

function withoutEntity(snapshot, entity) {
  const entityId = entity.entity_id;
  return {
    entities: snapshot.entities.filter((item) => item.id !== entity.id),
    documents: snapshot.documents.filter((item) => item.entity_id !== entityId),
    tickets: snapshot.tickets.filter((item) => item.entity_id !== entityId),
    contacts: snapshot.contacts.filter((item) => item.entity_id !== entityId),
    activities: snapshot.activities.filter((item) => item.entity_id !== entityId),
    trash: snapshot.trash
  };
}

/**
 * Mueve el agregado completo del cliente a la papelera (máximo 50) y lo quita
 * de las colecciones activas en una sola instantánea atómica.
 */
export function moveEntityToTrash(id) {
  const snapshot = loadSnapshot();
  const target = snapshot.entities.find((entity) => entity.id === id);
  if (!target) throw new Error('Entidad no encontrada');
  const entry = createTrashEntry(aggregateFor(snapshot, target));
  const { entries } = trimTrash([...snapshot.trash, entry]);
  const next = {
    ...withoutEntity(snapshot, target),
    trash: entries,
    ...commercialCascadeForEntity(snapshot, target.entity_id, new Date().toISOString())
  };
  saveSnapshot(next);
  return entry;
}

/**
 * Elimina un cliente y mueve el agregado a la papelera en una sola escritura.
 * Si la escritura falla, no se modifica el estado previo.
 */
export function deleteEntity(id) {
  const snapshot = loadSnapshot();
  const target = snapshot.entities.find((entity) => entity.id === id);
  if (!target) {
    const newEntities = snapshot.entities.filter((entity) => entity.id !== id);
    saveSnapshot({ ...snapshot, entities: newEntities });
    return newEntities;
  }
  const entry = createTrashEntry(aggregateFor(snapshot, target));
  const { entries } = trimTrash([...snapshot.trash, entry]);
  const next = {
    ...withoutEntity(snapshot, target),
    trash: entries,
    ...commercialCascadeForEntity(snapshot, target.entity_id, new Date().toISOString())
  };
  saveSnapshot(next);
  return next.entities;
}

/** Restaura un cliente con todas sus relaciones; detecta conflictos de ids. */
export function restoreFromTrash(trashId) {
  const snapshot = loadSnapshot();
  const entry = snapshot.trash.find((item) => item.id === trashId);
  if (!entry) throw new Error('El elemento no está en la papelera');
  const result = restoreTrashEntry(entry, snapshot);
  if (!result.ok) {
    const error = new Error(result.conflicts[0] ? result.conflicts[0].message : 'No se pudo restaurar el elemento');
    error.conflicts = result.conflicts;
    throw error;
  }
  saveSnapshot(result.snapshot);
  return entry;
}

/** Purga definitiva de un elemento de la papelera. */
export function purgeTrashEntry(trashId) {
  const snapshot = loadSnapshot();
  const trash = purgeEntry(trashId, snapshot.trash);
  saveSnapshot({ ...snapshot, trash });
  return trash;
}

export function countDocumentsForEntity(entityId) {
  return loadDocuments().filter((d) => d.entity_id === entityId).length;
}

export function countTicketsForEntity(entityId) {
  return loadTickets().filter((t) => t.entity_id === entityId).length;
}

export function countContactsForEntity(entityId) {
  return loadContacts().filter((c) => c.entity_id === entityId).length;
}

export function countActivitiesForEntity(entityId) {
  return loadActivities().filter((a) => a.entity_id === entityId).length;
}

export function validateDocument(payload, currentStatus) {
  const { entityId, folio, startDate, endDate, quantity, subtotal, discount, status } = payload;
  const errors = {};
  const entities = loadEntities();
  if (!entityId || !entities.some((e) => e.entity_id === entityId)) {
    errors.entityId = 'Selecciona una entidad para el documento';
  }
  if (isEmpty(folio)) {
    errors.folio = 'El folio es obligatorio';
  } else {
    const f = Number(folio);
    if (!Number.isInteger(f) || f <= 0) errors.folio = 'El folio debe ser un entero positivo';
  }
  if (!startDate) {
    errors.startDate = 'La fecha de inicio es obligatoria';
  } else if (!isValidDate(startDate)) errors.startDate = 'La fecha de inicio debe ser una fecha válida (YYYY-MM-DD)';
  if (!endDate) {
    errors.endDate = 'La fecha de fin es obligatoria';
  } else if (!isValidDate(endDate)) errors.endDate = 'La fecha de fin debe ser una fecha válida (YYYY-MM-DD)';
  if (startDate && endDate && isValidDate(startDate) && isValidDate(endDate) && endDate < startDate) {
    errors.endDate = 'La fecha de fin debe ser igual o posterior a la fecha de inicio';
  }
  if (quantity !== undefined && quantity !== null && quantity !== '') {
    const n = Number(quantity);
    if (!Number.isInteger(n) || n <= 0) errors.quantity = 'La cantidad debe ser un entero positivo';
  }
  for (const [key, label] of [
    ['subtotal', 'El subtotal'],
    ['discount', 'El descuento'],
    ['taxAmount', 'El impuesto'],
    ['totalAmount', 'El importe total']
  ]) {
    const v = payload[key];
    if (v === undefined || v === null || v === '') continue;
    const n = Number(v);
    if (Number.isNaN(n) || n < 0) errors[key] = `${label} debe ser un número no negativo`;
  }
  if (
    !errors.subtotal &&
    !errors.discount &&
    subtotal !== undefined &&
    subtotal !== null &&
    subtotal !== '' &&
    discount !== undefined &&
    discount !== null &&
    discount !== '' &&
    Number(discount) > Number(subtotal)
  ) {
    errors.discount = 'El descuento no puede superar el subtotal';
  }
  validateLifecycleStatus((status || '').trim(), currentStatus, errors);
  Object.assign(errors, collectCustomErrors('document', payload));
  return { valid: Object.keys(errors).length === 0, errors };
}

function buildDocument(payload, existing) {
  const now = new Date().toISOString();
  return {
    ...preservedUnknownKeys('document', existing),
    id: existing ? existing.id : generateId('doc'),
    entity_id: payload.entityId || payload.entity_id,
    contactId: textOrUndefined(payload.contactId),
    series: textOrUndefined(payload.series),
    folio: Number(payload.folio),
    startDate: payload.startDate,
    endDate: payload.endDate,
    quantity: isEmpty(payload.quantity) ? undefined : Number(payload.quantity),
    subtotal: isEmpty(payload.subtotal) ? undefined : Number(payload.subtotal),
    discount: isEmpty(payload.discount) ? undefined : Number(payload.discount),
    taxAmount: isEmpty(payload.taxAmount) ? undefined : Number(payload.taxAmount),
    totalAmount: isEmpty(payload.totalAmount) ? undefined : Number(payload.totalAmount),
    currency: textOrUndefined(payload.currency),
    paymentTerms: textOrUndefined(payload.paymentTerms),
    notes: textOrUndefined(payload.notes),
    status: textOrUndefined(payload.status),
    ...pickCustomFields('document', payload),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now
  };
}

export function addDocument(payload) {
  const snapshot = loadSnapshot();
  const crm = isCrmProfile();
  const errors = { ...validateDocument(payload).errors };
  if (crm) {
    const candidate = {
      ...payload,
      entityId: payload.entityId || payload.entity_id,
      series: 'OPP',
      currency: 'CLP',
      status: payload.status || 'Nueva'
    };
    Object.assign(
      errors,
      validateOpportunity(candidate, {
        entities: snapshot.entities,
        documents: snapshot.documents,
        contacts: snapshot.contacts
      }).errors
    );
  }
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const document = buildDocument(crm ? { ...payload, series: 'OPP', currency: 'CLP', status: 'Nueva' } : payload);
  saveSnapshot({ ...snapshot, documents: [...snapshot.documents, document] });
  return document;
}

export function updateDocument(id, updates) {
  const snapshot = loadSnapshot();
  const idx = snapshot.documents.findIndex((d) => d.id === id);
  if (idx === -1) throw new Error('Documento no encontrado');
  const previous = snapshot.documents[idx];
  const merged = { ...previous, ...updates };
  const nextStatus = updates.status !== undefined ? (updates.status || '').trim() : previous.status;
  const crm = isCrmProfile();

  const identity = assertImmutableIdentity(previous, {
    ...merged,
    entity_id: updates.entity_id !== undefined ? updates.entity_id : previous.entity_id
  });
  if (!identity.valid) throw new Error(identity.error);

  const errors = {
    ...validateDocument(
      {
        entityId: merged.entity_id,
        series: merged.series,
        folio: merged.folio,
        startDate: merged.startDate,
        endDate: merged.endDate,
        quantity: merged.quantity,
        subtotal: merged.subtotal,
        discount: merged.discount,
        taxAmount: merged.taxAmount,
        totalAmount: merged.totalAmount,
        status: nextStatus,
        ...pickCustomFields('document', merged)
      },
      previous.status
    ).errors
  };

  if (crm) {
    const candidate = { ...merged, entityId: merged.entity_id, status: nextStatus };
    Object.assign(
      errors,
      validateOpportunity(candidate, {
        entities: snapshot.entities,
        documents: snapshot.documents,
        contacts: snapshot.contacts,
        currentId: previous.id,
        mode: 'update'
      }).errors
    );
    const change = validateStatusChange(previous.status, nextStatus, candidate.lossReason);
    if (!change.valid) errors.status = change.error;
  }

  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const next = buildDocument({ ...merged, status: nextStatus, entityId: merged.entity_id }, previous);
  const documents = [...snapshot.documents];
  documents[idx] = next;
  saveSnapshot({ ...snapshot, documents });
  return next;
}

function detachActivitiesFromDocument(snapshot, documentIds) {
  return snapshot.activities.map((activity) =>
    documentIds.includes(activity.documentId) ? { ...activity, documentId: null } : activity
  );
}

export function deleteDocument(id) {
  const snapshot = loadSnapshot();
  const newDocuments = snapshot.documents.filter((d) => d.id !== id);
  saveSnapshot({
    ...snapshot,
    documents: newDocuments,
    activities: detachActivitiesFromDocument(snapshot, [id])
  });
  return newDocuments;
}

export function deleteDocumentsForEntity(entityId) {
  const snapshot = loadSnapshot();
  const removed = snapshot.documents.filter((d) => d.entity_id === entityId).map((d) => d.id);
  const newDocuments = snapshot.documents.filter((d) => d.entity_id !== entityId);
  saveSnapshot({
    ...snapshot,
    documents: newDocuments,
    activities: detachActivitiesFromDocument(snapshot, removed)
  });
  return newDocuments;
}

function ticketText(value) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text || null;
}

function sameTicketValue(a, b) {
  return String(a ?? '').trim() === String(b ?? '').trim();
}

const TICKET_EDITABLE_FIELDS = [
  'subject',
  'description',
  'contactId',
  'requesterName',
  'requesterEmail',
  'requesterPhone',
  'productId',
  'productName',
  'equipmentReference',
  'warrantyEndsAt',
  'documentId',
  'reason',
  'channel',
  'assignee',
  'team',
  'priority'
];

function buildTicket(payload, existing, options = {}) {
  const now = options.now || new Date().toISOString();
  const entityId = existing ? existing.entity_id : payload.entityId || payload.entity_id;
  const priority = ticketText(payload.priority);
  const status = ticketText(payload.status) || (existing ? existing.status : 'Nuevo');
  const createdAt = existing ? existing.createdAt : options.createdAt || now;
  const history = Array.isArray(payload.history)
    ? payload.history
    : existing && Array.isArray(existing.history)
      ? existing.history
      : [];
  return {
    id: existing ? existing.id : generateId('tkt'),
    folio: existing ? existing.folio : options.folio || null,
    entity_id: entityId,
    contactId: ticketText(payload.contactId),
    requesterName: ticketText(payload.requesterName),
    requesterEmail: ticketText(payload.requesterEmail),
    requesterPhone: ticketText(payload.requesterPhone),
    subject: String(payload.subject ?? '').trim(),
    description: ticketText(payload.description),
    productId: ticketText(payload.productId),
    productName: ticketText(payload.productName),
    equipmentReference: ticketText(payload.equipmentReference),
    warrantyEndsAt: ticketText(payload.warrantyEndsAt),
    documentId: ticketText(payload.documentId),
    reason: ticketText(payload.reason),
    channel: ticketText(payload.channel),
    priority,
    status,
    assignee: ticketText(payload.assignee),
    team: ticketText(payload.team),
    slaDueAt: computeSlaDueAt(createdAt, priority) || null,
    firstResponseAt:
      payload.firstResponseAt !== undefined
        ? payload.firstResponseAt
        : existing
          ? (existing.firstResponseAt ?? null)
          : null,
    resolutionSummary: ticketText(payload.resolutionSummary),
    resolvedAt: payload.resolvedAt !== undefined ? payload.resolvedAt : existing ? (existing.resolvedAt ?? null) : null,
    closedAt: payload.closedAt !== undefined ? payload.closedAt : existing ? (existing.closedAt ?? null) : null,
    satisfactionScore:
      payload.satisfactionScore !== undefined && payload.satisfactionScore !== null
        ? payload.satisfactionScore
        : existing && Number.isInteger(existing.satisfactionScore)
          ? existing.satisfactionScore
          : null,
    satisfactionComment:
      payload.satisfactionComment !== undefined
        ? ticketText(payload.satisfactionComment)
        : existing
          ? (existing.satisfactionComment ?? null)
          : null,
    history,
    legacyResolutionIncomplete:
      existing && existing.legacyResolutionIncomplete === true
        ? true
        : payload.legacyResolutionIncomplete === true
          ? true
          : undefined,
    createdAt,
    updatedAt: now
  };
}

function validateTicketRecord(candidate, snapshot, mode) {
  const errors = validateTicket(
    { ...candidate, entityId: candidate.entityId || candidate.entity_id, status: candidate.status },
    {
      entities: snapshot.entities,
      contacts: snapshot.contacts,
      documents: snapshot.documents,
      mode
    }
  ).errors;
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));
}

/**
 * Añade un ticket validado con folio determinista y estado inicial `Nuevo`.
 * Ignora los campos generados aunque el formulario los envíe.
 */
export function addTicket(payload, options = {}) {
  const snapshot = loadSnapshot();
  const now = options.now || new Date().toISOString();
  const createdAt = options.createdAt || now;
  const safe = { ...payload };
  for (const key of [
    'folio',
    'history',
    'slaDueAt',
    'firstResponseAt',
    'resolvedAt',
    'closedAt',
    'satisfactionScore',
    'satisfactionComment'
  ]) {
    delete safe[key];
  }
  const candidate = { ...safe, entityId: payload.entityId || payload.entity_id, status: 'Nuevo' };
  validateTicketRecord(candidate, snapshot, 'create');

  const folio = nextTicketFolio(snapshot.tickets, createdAt);
  const fresh = loadSnapshot();
  if (fresh.tickets.some((ticket) => ticket && ticket.folio === folio)) {
    throw new Error('El folio asignado dejó de estar disponible. Recarga la aplicación antes de guardar.');
  }
  let ticket = buildTicket(candidate, null, { now, createdAt, folio });
  ticket = appendTicketHistory(ticket, { type: 'creacion', note: folio, actor: candidate.assignee }, now);
  saveSnapshot({ ...fresh, tickets: [...fresh.tickets, ticket] });
  return ticket;
}

/**
 * Actualiza un ticket conservando identidad, folio y fechas generadas. Aplica
 * las reglas de estado, prioridad congelada y solo lectura de `Cerrado`, y
 * agrega los eventos de historial en la misma instantánea atómica.
 */
export function updateTicket(id, updates = {}, options = {}) {
  const snapshot = loadSnapshot();
  const idx = snapshot.tickets.findIndex((ticket) => ticket.id === id);
  if (idx === -1) throw new Error('Ticket no encontrado');
  const previous = snapshot.tickets[idx];
  const now = options.now || new Date().toISOString();

  if (updates.id !== undefined && updates.id !== previous.id)
    throw new Error('El identificador del ticket no se puede modificar');
  if (updates.folio !== undefined && updates.folio !== previous.folio) {
    throw new Error('El folio del ticket es inmutable y no se puede modificar');
  }
  if (updates.entity_id !== undefined && updates.entity_id !== previous.entity_id) {
    throw new Error('El cliente del ticket no se puede reasignar');
  }
  if (updates.createdAt !== undefined && updates.createdAt !== previous.createdAt) {
    throw new Error('La fecha de creación del ticket no se puede modificar');
  }

  const nextStatus =
    updates.status !== undefined && String(updates.status).trim() !== ''
      ? String(updates.status).trim()
      : previous.status;
  const statusChanged = nextStatus !== previous.status;

  if (previous.status === 'Cerrado') {
    const meaningful = Object.entries(updates).some(
      ([key, value]) => key !== 'status' && !sameTicketValue(value, previous[key])
    );
    if (meaningful || statusChanged) {
      throw new Error('El ticket está cerrado; los tickets cerrados son de solo lectura.');
    }
    return { ...previous };
  }

  if (statusChanged && !canTransitionTicket(previous.status, nextStatus)) {
    throw new Error(
      `Transición de ticket no permitida de "${previous.status}" a "${nextStatus}". Los tickets resueltos no se reabren.`
    );
  }

  if (previous.status === 'Resuelto') {
    if (updates.priority !== undefined && !sameTicketValue(updates.priority, previous.priority)) {
      throw new Error('La prioridad del ticket está congelada desde que se resolvió.');
    }
    if (updates.assignee !== undefined && !sameTicketValue(updates.assignee, previous.assignee)) {
      throw new Error('El técnico no se reasigna cuando el ticket está resuelto.');
    }
    if (
      updates.resolutionSummary !== undefined &&
      !sameTicketValue(updates.resolutionSummary, previous.resolutionSummary)
    ) {
      throw new Error('La solución registrada no se puede modificar.');
    }
    if (
      updates.satisfactionScore !== undefined &&
      updates.satisfactionScore !== null &&
      !sameTicketValue(updates.satisfactionScore, previous.satisfactionScore)
    ) {
      throw new Error('La satisfacción se registra con la operación específica.');
    }
  }

  const merged = { ...previous };
  for (const field of TICKET_EDITABLE_FIELDS) {
    if (updates[field] !== undefined) merged[field] = updates[field];
  }
  merged.status = nextStatus;

  const events = [];
  if (statusChanged) {
    if (nextStatus === 'Resuelto') {
      if (String(updates.resolutionSummary ?? '').trim() === '') {
        throw new Error('El resumen de la solución es obligatorio al resolver el ticket');
      }
      merged.resolutionSummary = String(updates.resolutionSummary).trim();
      merged.resolvedAt = now;
      merged.firstResponseAt = merged.firstResponseAt || now;
      events.push({
        type: 'resolucion',
        field: 'status',
        from: previous.status,
        to: nextStatus,
        note: merged.resolutionSummary
      });
    } else if (nextStatus === 'Cerrado') {
      merged.closedAt = now;
      events.push({ type: 'cierre', field: 'status', from: previous.status, to: nextStatus });
    } else {
      if (previous.status === 'Nuevo' && !previous.firstResponseAt) merged.firstResponseAt = now;
      events.push({
        type: 'estado',
        field: 'status',
        from: previous.status,
        to: nextStatus,
        note: updates.statusNote
      });
    }
  }

  if (!sameTicketValue(merged.priority, previous.priority)) {
    events.push({ type: 'prioridad', field: 'priority', from: previous.priority, to: merged.priority });
  }
  if (!sameTicketValue(merged.assignee, previous.assignee)) {
    events.push({ type: 'asignacion', field: 'assignee', from: previous.assignee, to: merged.assignee });
  }
  if (!sameTicketValue(merged.team, previous.team)) {
    events.push({ type: 'equipo', field: 'team', from: previous.team, to: merged.team });
  }

  validateTicketRecord(merged, snapshot, 'update');

  let next = { ...merged, history: Array.isArray(previous.history) ? previous.history : [] };
  for (const event of events) next = appendTicketHistory(next, { ...event, actor: options.actor }, now);
  const saved = buildTicket(next, previous, { now });
  saved.status = nextStatus;
  const tickets = [...snapshot.tickets];
  tickets[idx] = saved;
  saveSnapshot({ ...snapshot, tickets });
  return saved;
}

/** Reasigna técnico o equipo de un ticket abierto en una sola escritura. */
export function assignTicket(id, changes = {}, options = {}) {
  const snapshot = loadSnapshot();
  const ticket = snapshot.tickets.find((item) => item.id === id);
  if (!ticket) throw new Error('Ticket no encontrado');
  if (!['Nuevo', 'En proceso', 'En espera'].includes(ticket.status)) {
    throw new Error('Solo se pueden asignar tickets abiertos (Nuevo, En proceso o En espera).');
  }
  const updates = {};
  if ('assignee' in changes) updates.assignee = changes.assignee;
  if ('team' in changes) updates.team = changes.team;
  if (updates.assignee === undefined) updates.assignee = ticket.assignee;
  if (updates.team === undefined) updates.team = ticket.team;
  const noChange = sameTicketValue(updates.assignee, ticket.assignee) && sameTicketValue(updates.team, ticket.team);
  if (noChange) return { ...ticket };
  return updateTicket(id, updates, options);
}

/** Resuelve un ticket con resumen obligatorio y satisfacción opcional. */
export function resolveTicket(id, summary, options = {}) {
  const snapshot = loadSnapshot();
  const idx = snapshot.tickets.findIndex((ticket) => ticket.id === id);
  if (idx === -1) throw new Error('Ticket no encontrado');
  const previous = snapshot.tickets[idx];
  if (previous.status === 'Cerrado') {
    throw new Error('El ticket está cerrado; los tickets cerrados son de solo lectura.');
  }
  if (previous.status === 'Resuelto') {
    throw new Error('El ticket ya está resuelto; los tickets resueltos no se reabren.');
  }
  if (previous.status !== 'En proceso' && previous.status !== 'En espera') {
    throw new Error(
      `Transición de ticket no permitida de "${previous.status}" a "Resuelto". Los tickets nuevos deben pasar por En proceso.`
    );
  }
  if (String(summary ?? '').trim() === '') {
    throw new Error('El resumen de la solución es obligatorio al resolver el ticket');
  }
  const now = options.now || new Date().toISOString();
  const resolvedRecord = resolveTicketRecord(previous, summary, now);
  let next = {
    ...previous,
    status: 'Resuelto',
    resolutionSummary: resolvedRecord.resolutionSummary,
    resolvedAt: now,
    firstResponseAt: previous.firstResponseAt || now
  };
  next = appendTicketHistory(
    next,
    {
      type: 'resolucion',
      field: 'status',
      from: previous.status,
      to: 'Resuelto',
      note: resolvedRecord.resolutionSummary,
      actor: options.actor
    },
    now
  );

  const hasScore =
    options.satisfactionScore !== undefined && options.satisfactionScore !== null && options.satisfactionScore !== '';
  if (hasScore) {
    const check = validateSatisfaction(options.satisfactionScore, options.satisfactionComment);
    if (!check.valid) throw new Error(firstError(check.errors));
    next = { ...next, satisfactionScore: check.score, satisfactionComment: check.comment };
    next = appendTicketHistory(
      next,
      { type: 'satisfaccion', field: 'satisfactionScore', to: check.score, actor: options.actor },
      now
    );
  }

  const saved = buildTicket(next, previous, { now });
  validateTicketRecord(saved, snapshot, 'update');
  const tickets = [...snapshot.tickets];
  tickets[idx] = saved;
  saveSnapshot({ ...snapshot, tickets });
  return saved;
}

/** Cierra un ticket resuelto; `Cerrado` es terminal. */
export function closeTicket(id, options = {}) {
  const snapshot = loadSnapshot();
  const idx = snapshot.tickets.findIndex((ticket) => ticket.id === id);
  if (idx === -1) throw new Error('Ticket no encontrado');
  const previous = snapshot.tickets[idx];
  if (previous.status !== 'Resuelto') {
    throw new Error(`Transición de ticket no permitida de "${previous.status}" a "Cerrado".`);
  }
  const now = options.now || new Date().toISOString();
  let next = { ...previous, status: 'Cerrado', closedAt: now };
  next = appendTicketHistory(
    next,
    { type: 'cierre', field: 'status', from: previous.status, to: 'Cerrado', actor: options.actor },
    now
  );
  const saved = buildTicket(next, previous, { now });
  const tickets = [...snapshot.tickets];
  tickets[idx] = saved;
  saveSnapshot({ ...snapshot, tickets });
  return saved;
}

/** Cambia el estado respetando la máquina de estados compartida. */
export function changeTicketStatus(id, to, options = {}) {
  const snapshot = loadSnapshot();
  const ticket = snapshot.tickets.find((item) => item.id === id);
  if (!ticket) throw new Error('Ticket no encontrado');
  if (!canTransitionTicket(ticket.status, to)) {
    throw new Error(`Transición de ticket no permitida de "${ticket.status}" a "${to}".`);
  }
  if (to === 'Resuelto') return resolveTicket(id, options.resolutionSummary, options);
  if (to === 'Cerrado') return closeTicket(id, options);
  return updateTicket(id, { status: to, statusNote: options.note }, options);
}

/** Registra la satisfacción una sola vez mientras el ticket está Resuelto. */
export function registerSatisfaction(id, score, comment, options = {}) {
  const snapshot = loadSnapshot();
  const idx = snapshot.tickets.findIndex((ticket) => ticket.id === id);
  if (idx === -1) throw new Error('Ticket no encontrado');
  const previous = snapshot.tickets[idx];
  if (previous.status !== 'Resuelto') {
    throw new Error('La satisfacción solo se registra mientras el ticket está Resuelto.');
  }
  if (Number.isInteger(previous.satisfactionScore)) {
    throw new Error('El ticket ya tiene una satisfacción registrada.');
  }
  const check = validateSatisfaction(score, comment);
  if (!check.valid) throw new Error(firstError(check.errors));
  const now = options.now || new Date().toISOString();
  let next = { ...previous, satisfactionScore: check.score, satisfactionComment: check.comment };
  next = appendTicketHistory(
    next,
    { type: 'satisfaccion', field: 'satisfactionScore', to: check.score, actor: options.actor },
    now
  );
  const saved = buildTicket(next, previous, { now });
  const tickets = [...snapshot.tickets];
  tickets[idx] = saved;
  saveSnapshot({ ...snapshot, tickets });
  return saved;
}

/** Elimina un ticket y su historial embebido; no toca al cliente. */
export function deleteTicket(id) {
  const snapshot = loadSnapshot();
  const ticket = snapshot.tickets.find((item) => item.id === id);
  if (!ticket) throw new Error('Ticket no encontrado');
  saveSnapshot({ ...snapshot, tickets: snapshot.tickets.filter((item) => item.id !== id) });
  return { deleted: true, ticket };
}

export function deleteTicketsForEntity(entityId) {
  const snapshot = loadSnapshot();
  const tickets = snapshot.tickets.filter((t) => t.entity_id !== entityId);
  saveSnapshot({ ...snapshot, tickets });
  return tickets;
}

function buildContact(payload, existing) {
  const now = new Date().toISOString();
  return {
    id: existing ? existing.id : generateId('con'),
    entity_id: existing ? existing.entity_id : payload.entityId || payload.entity_id,
    name: String(payload.name || '').trim(),
    role: textOrUndefined(payload.role),
    email: textOrUndefined(payload.email),
    phone: textOrUndefined(payload.phone),
    isPrimary: existing ? Boolean(existing.isPrimary) : Boolean(payload.isPrimary),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now
  };
}

export function addContact(payload) {
  const snapshot = loadSnapshot();
  const candidate = { ...payload, entityId: payload.entityId || payload.entity_id };
  const errors = validateContact(candidate, { entities: snapshot.entities }).errors;
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const contact = buildContact(candidate);
  const own = snapshot.contacts.filter((item) => item.entity_id === contact.entity_id);
  let contacts = [...snapshot.contacts, contact];
  contacts = ensureSinglePrimary(
    contacts,
    contact.entity_id,
    contact.isPrimary || own.length === 0 ? contact.id : undefined
  );
  const inserted = contacts.find((item) => item.id === contact.id);
  saveSnapshot({ ...snapshot, contacts });
  return inserted;
}

export function updateContact(id, updates) {
  const snapshot = loadSnapshot();
  const idx = snapshot.contacts.findIndex((c) => c.id === id);
  if (idx === -1) throw new Error('Contacto no encontrado');
  const previous = snapshot.contacts[idx];
  const identity = assertImmutableIdentity(previous, {
    ...previous,
    entity_id: updates.entity_id !== undefined ? updates.entity_id : previous.entity_id
  });
  if (!identity.valid) throw new Error(identity.error);

  const merged = { ...previous, ...updates };
  const errors = validateContact(merged, { entities: snapshot.entities }).errors;
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const next = buildContact(merged, previous);
  if (updates.isPrimary !== undefined) next.isPrimary = Boolean(updates.isPrimary);
  let contacts = [...snapshot.contacts];
  contacts[idx] = next;
  if (next.isPrimary) {
    contacts = ensureSinglePrimary(contacts, next.entity_id, next.id);
  } else {
    const own = contacts.filter((item) => item.entity_id === next.entity_id);
    if (!own.some((item) => item.isPrimary) && own.length > 0) {
      contacts = ensureSinglePrimary(contacts, next.entity_id, own[0].id);
    }
  }
  const saved = contacts.find((item) => item.id === next.id);
  saveSnapshot({ ...snapshot, contacts });
  return saved;
}

/**
 * Elimina un contacto. Las actividades vinculadas se reasignan al contacto
 * indicado o quedan sin vínculo; nunca se dejan referencias huérfanas. Si era
 * el principal, otro contacto del cliente pasa a serlo.
 */
export function deleteContact(id, { reassignTo = null } = {}) {
  const snapshot = loadSnapshot();
  const target = snapshot.contacts.find((c) => c.id === id);
  if (!target) throw new Error('Contacto no encontrado');
  if (reassignTo && !snapshot.contacts.some((c) => c.id === reassignTo && c.entity_id === target.entity_id)) {
    throw new Error('El contacto de reasignación debe pertenecer al mismo cliente');
  }
  if (reassignTo === id) {
    throw new Error('El contacto de reasignación no puede ser el mismo que se elimina');
  }
  const contacts = snapshot.contacts.filter((c) => c.id !== id);
  const normalized = ensureSinglePrimary(contacts, target.entity_id);
  const activities = snapshot.activities.map((activity) =>
    activity.contactId === id
      ? { ...activity, contactId: reassignTo || null, updatedAt: new Date().toISOString() }
      : activity
  );
  const documents = snapshot.documents.map((document) =>
    document.contactId === id
      ? { ...document, contactId: reassignTo || undefined, updatedAt: new Date().toISOString() }
      : document
  );
  saveSnapshot({ ...snapshot, contacts: normalized, activities, documents });
  return normalized;
}

export function deleteContactsForEntity(entityId) {
  const snapshot = loadSnapshot();
  const contacts = snapshot.contacts.filter((c) => c.entity_id !== entityId);
  const activities = snapshot.activities.map((activity) =>
    activity.entity_id === entityId ? { ...activity, contactId: null } : activity
  );
  saveSnapshot({ ...snapshot, contacts, activities });
  return contacts;
}

function buildActivity(payload, existing) {
  const now = new Date().toISOString();
  return {
    id: existing ? existing.id : generateId('act'),
    entity_id: existing ? existing.entity_id : payload.entityId || payload.entity_id,
    type: textOrUndefined(payload.type),
    subject: String(payload.subject || '').trim(),
    notes: textOrUndefined(payload.notes),
    dueDate: textOrUndefined(payload.dueDate),
    owner: textOrUndefined(payload.owner),
    contactId: textOrUndefined(payload.contactId),
    documentId: textOrUndefined(payload.documentId),
    status: existing ? existing.status : 'pendiente',
    completedAt: existing ? existing.completedAt : null,
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now
  };
}

export function addActivity(payload) {
  const snapshot = loadSnapshot();
  const candidate = { ...payload, entityId: payload.entityId || payload.entity_id, status: 'pendiente' };
  const errors = validateActivity(candidate, {
    entities: snapshot.entities,
    contacts: snapshot.contacts,
    documents: snapshot.documents
  }).errors;
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const activity = buildActivity(candidate);
  saveSnapshot({ ...snapshot, activities: [...snapshot.activities, activity] });
  return activity;
}

export function updateActivity(id, updates) {
  const snapshot = loadSnapshot();
  const idx = snapshot.activities.findIndex((a) => a.id === id);
  if (idx === -1) throw new Error('Actividad no encontrada');
  const previous = snapshot.activities[idx];
  const identity = assertImmutableIdentity(previous, {
    ...previous,
    entity_id: updates.entity_id !== undefined ? updates.entity_id : previous.entity_id
  });
  if (!identity.valid) throw new Error(identity.error);

  const merged = { ...previous, ...updates };
  if (merged.status === 'completada' && !merged.completedAt) merged.completedAt = new Date().toISOString();
  const errors = validateActivity(merged, {
    entities: snapshot.entities,
    contacts: snapshot.contacts,
    documents: snapshot.documents,
    mode: 'update'
  }).errors;
  if (Object.keys(errors).length > 0) throw new Error(firstError(errors));

  const next = buildActivity(merged, previous);
  next.status = merged.status || previous.status;
  next.completedAt = next.status === 'completada' ? merged.completedAt || next.completedAt : null;
  const activities = [...snapshot.activities];
  activities[idx] = next;
  saveSnapshot({ ...snapshot, activities });
  return next;
}

/** Marca la actividad como completada y registra la fecha de cierre. */
export function completeActivityById(id) {
  const snapshot = loadSnapshot();
  const idx = snapshot.activities.findIndex((a) => a.id === id);
  if (idx === -1) throw new Error('Actividad no encontrada');
  const next = completeActivity(snapshot.activities[idx]);
  const activities = [...snapshot.activities];
  activities[idx] = next;
  saveSnapshot({ ...snapshot, activities });
  return next;
}

export function deleteActivity(id) {
  const snapshot = loadSnapshot();
  const activities = snapshot.activities.filter((a) => a.id !== id);
  saveSnapshot({ ...snapshot, activities });
  return activities;
}

export function deleteActivitiesForEntity(entityId) {
  const snapshot = loadSnapshot();
  const activities = snapshot.activities.filter((a) => a.entity_id !== entityId);
  saveSnapshot({ ...snapshot, activities });
  return activities;
}

export function clearAll() {
  saveSnapshot({ entities: [], documents: [], tickets: [], contacts: [], activities: [], trash: [] });
}

/**
 * Completa una operación interrumpida antes de habilitar escrituras. Devuelve
 * el estado del bloqueo sin mostrar éxito cuando la recuperación no puede
 * verificarse.
 */
export function recoverPendingOperation() {
  const state = detectPendingRecovery();
  if (state.corrupt) {
    return {
      recovered: false,
      blocked: true,
      error: state.error || 'No se pudo verificar la versión recuperable. Las escrituras están bloqueadas.'
    };
  }
  if (!state.pending) return { recovered: false, blocked: false };
  try {
    const result = restorePreviousSnapshot((snapshot) => {
      if (snapshot.campaigns !== undefined || Number(snapshot.schemaVersion) === SCHEMA_VERSION_V5) {
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
      } else {
        writeRawSnapshot({
          entities: snapshot.entities,
          documents: snapshot.documents,
          tickets: snapshot.tickets,
          contacts: snapshot.contacts,
          activities: snapshot.activities,
          trash: snapshot.trash
        });
      }
      let version = SCHEMA_VERSION;
      try {
        version = readSchemaVersion();
      } catch {
        version = SCHEMA_VERSION;
      }
      localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: version }));
    });
    return { recovered: result.restored === true, blocked: false };
  } catch (error) {
    return {
      recovered: false,
      blocked: true,
      error: error && error.message ? error.message : 'No se pudo completar la recuperación.'
    };
  }
}

/** Indica si las escrituras están bloqueadas por una versión no verificable. */
export function isWriteBlocked() {
  return !recoveryCanWrite();
}

let pendingMigrationPlan = null;

function migrationSteps(stored) {
  const steps = [];
  if (stored < 2) {
    steps.push(
      'Agregar las colecciones de contactos, actividades y papelera sin reemplazar clientes, oportunidades ni tickets.'
    );
  }
  if (stored < 3) {
    steps.push(
      'Marcar los tickets resueltos históricos sin resumen con legacyResolutionIncomplete, sin inventar solución ni fecha.'
    );
  }
  if (stored < 4) {
    steps.push(
      'Ampliar los tickets con folio determinista, asunto copiado de la descripción, canal, historial y SLA; respaldar la instantánea antes de escribir y no inventar datos.'
    );
  }
  return steps;
}

/**
 * Solicita una migración explícita. No escribe nada: describe los pasos que
 * faltan y exige confirmación del usuario antes de aplicar.
 */
export function requestMigration(from, to = SCHEMA_VERSION) {
  const stored = Number.isInteger(from) ? from : readSchemaVersion();
  if (stored >= to) {
    pendingMigrationPlan = null;
    return { from: stored, to, steps: [], requiresConfirmation: false, backup: false };
  }
  pendingMigrationPlan = {
    from: stored,
    to,
    steps: migrationSteps(stored),
    requiresConfirmation: true,
    backup: true
  };
  return pendingMigrationPlan;
}

function rawCollectionsSnapshot() {
  return {
    entities: localStorage.getItem(ENTITIES_KEY),
    documents: localStorage.getItem(DOCUMENTS_KEY),
    tickets: localStorage.getItem(TICKETS_KEY),
    contacts: localStorage.getItem(CONTACTS_KEY),
    activities: localStorage.getItem(ACTIVITIES_KEY),
    trash: localStorage.getItem(TRASH_KEY),
    schema: localStorage.getItem(SCHEMA_KEY),
    recovery: localStorage.getItem(RECOVERY_KEY)
  };
}

function restoreRawCollections(previous) {
  restoreRaw(ENTITIES_KEY, previous.entities);
  restoreRaw(DOCUMENTS_KEY, previous.documents);
  restoreRaw(TICKETS_KEY, previous.tickets);
  restoreRaw(CONTACTS_KEY, previous.contacts);
  restoreRaw(ACTIVITIES_KEY, previous.activities);
  restoreRaw(TRASH_KEY, previous.trash);
  restoreRaw(SCHEMA_KEY, previous.schema);
  restoreRaw(RECOVERY_KEY, previous.recovery);
}

function migrateTicketToV4(ticket, folio, now) {
  const description = String(ticket.description ?? '').trim();
  const subject = String(ticket.subject ?? description)
    .trim()
    .slice(0, 120);
  const priority = ticket.priority ?? null;
  const status = ticket.status ?? 'Nuevo';
  const legacyIncomplete =
    status === 'Resuelto' && (!String(ticket.resolutionSummary ?? '').trim() || !ticket.resolvedAt)
      ? true
      : ticket.legacyResolutionIncomplete === true
        ? true
        : undefined;
  const history =
    Array.isArray(ticket.history) && ticket.history.length > 0
      ? ticket.history
      : [
          {
            id: `${ticket.id}:1`,
            at: now,
            type: 'migracion',
            note: 'Migración a esquema 4: no se reconstruyeron datos históricos.',
            actor: 'Sistema'
          }
        ];
  return {
    ...ticket,
    folio,
    contactId: ticket.contactId ?? null,
    requesterName: ticket.requesterName ?? null,
    requesterEmail: ticket.requesterEmail ?? null,
    requesterPhone: ticket.requesterPhone ?? null,
    subject: subject || 'Sin asunto',
    description,
    warrantyEndsAt: ticket.warrantyEndsAt ?? null,
    documentId: ticket.documentId ?? null,
    channel: ticket.channel ?? null,
    assignee: ticket.assignee ?? null,
    team: ticket.team ?? null,
    slaDueAt: computeSlaDueAt(ticket.createdAt, priority) || null,
    firstResponseAt: ticket.firstResponseAt ?? null,
    closedAt: ticket.closedAt ?? null,
    satisfactionScore: Number.isInteger(ticket.satisfactionScore) ? ticket.satisfactionScore : null,
    satisfactionComment: ticket.satisfactionComment ?? null,
    history,
    legacyResolutionIncomplete: legacyIncomplete
  };
}

function buildMigratedTickets(tickets, now) {
  const counters = new Map();
  const used = new Set();
  for (const ticket of tickets) {
    const match = TICKET_FOLIO_PATTERN.exec(String(ticket && ticket.folio ? ticket.folio : ''));
    if (match) {
      counters.set(Number(match[1]), Math.max(counters.get(Number(match[1])) || 0, Number(match[2])));
      used.add(String(ticket.folio));
    }
  }
  const ordered = [...tickets].sort((left, right) => {
    const leftTime = Date.parse(String(left && left.createdAt ? left.createdAt : ''));
    const rightTime = Date.parse(String(right && right.createdAt ? right.createdAt : ''));
    return leftTime - rightTime || String(left && left.id).localeCompare(String(right && right.id));
  });
  const folioById = new Map();
  for (const ticket of ordered) {
    const createdAt = Date.parse(String(ticket && ticket.createdAt ? ticket.createdAt : ''));
    if (!Number.isFinite(createdAt)) {
      throw new Error(
        `No se puede migrar el ticket ${ticket && ticket.id ? ticket.id : '(sin id)'}: su fecha de creación no es válida.`
      );
    }
    if (ticket.folio && TICKET_FOLIO_PATTERN.test(String(ticket.folio))) {
      folioById.set(ticket.id, ticket.folio);
      continue;
    }
    const year = new Date(createdAt).getFullYear();
    let sequence = (counters.get(year) || 0) + 1;
    while (used.has(formatTicketFolio(year, sequence))) sequence += 1;
    if (sequence > TICKET_FOLIO_LIMIT) {
      throw new Error(`Se agotó el correlativo anual de folios del año ${year}.`);
    }
    const folio = formatTicketFolio(year, sequence);
    counters.set(year, sequence);
    used.add(folio);
    folioById.set(ticket.id, folio);
  }
  return tickets.map((ticket) => migrateTicketToV4(ticket, folioById.get(ticket.id), now));
}

/**
 * Aplica la migración solicitada conservando un respaldo recuperable. Escribe
 * las colecciones verificadas y solo al final el marcador de versión.
 */
export function applyMigration() {
  if (!pendingMigrationPlan) throw new Error('No hay una migración solicitada pendiente de confirmación.');
  const plan = pendingMigrationPlan;
  const snapshot = readRawCollections();
  const now = new Date().toISOString();
  const tickets = buildMigratedTickets(snapshot.tickets, now);
  const migrated = { ...snapshot, tickets };

  const integrity = validateIntegrity(migrated, getConfig(), { version: plan.to });
  if (!integrity.valid) throw new Error(formatIssues(integrity.issues));

  const backup = {
    createdAt: now,
    schemaVersion: plan.from,
    collections: snapshot,
    ticketCount: snapshot.tickets.length
  };
  try {
    localStorage.setItem(MIGRATION_BACKUP_KEY, JSON.stringify(backup));
  } catch {
    throw new Error(
      'No hay espacio suficiente para guardar el respaldo de la migración. No se modificó nada; libera espacio e inténtalo de nuevo.'
    );
  }

  const previousRaw = rawCollectionsSnapshot();
  prepareRecovery(snapshot);
  try {
    writeRawSnapshot(migrated);
    const written = readRawCollections();
    const verification = validateIntegrity(written, getConfig(), { version: plan.to });
    if (!verification.valid) throw new Error(formatIssues(verification.issues));
    for (const collection of ['entities', 'documents', 'contacts', 'activities', 'trash']) {
      if (JSON.stringify(written[collection]) !== JSON.stringify(snapshot[collection])) {
        throw new Error(`La migración alteró la colección ${collection}; se restaura la instantánea anterior.`);
      }
    }
    localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: plan.to }));
  } catch (error) {
    restoreRawCollections(previousRaw);
    throw new Error(
      error && error.message
        ? `${error.message} No se modificó la instantánea anterior.`
        : 'La migración falló y se restauró la instantánea anterior.'
    );
  }
  commitRecovery(snapshot);
  pendingMigrationPlan = null;
  return { applied: true, ...plan, ticketCount: tickets.length };
}

/** Cancela la migración propuesta y conserva el formato original. */
export function cancelMigration() {
  const plan = pendingMigrationPlan;
  pendingMigrationPlan = null;
  return { applied: false, keptVersion: readSchemaVersion(), plan };
}

/** Respaldo guardado antes de la última migración, o `null`. */
export function loadMigrationBackup() {
  const raw = localStorage.getItem(MIGRATION_BACKUP_KEY);
  if (raw === null || raw === undefined || raw === '') return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('No se pudo leer el respaldo de migración: está corrupto. No se modificó nada.');
  }
  if (!parsed || typeof parsed !== 'object' || !parsed.collections || typeof parsed.collections !== 'object') {
    throw new Error('El respaldo de migración no tiene la forma esperada. No se modificó nada.');
  }
  return parsed;
}

/** Restaura explícitamente el respaldo de migración sin borrarlo. */
export function restoreMigrationBackup() {
  const backup = loadMigrationBackup();
  if (!backup) throw new Error('No existe un respaldo de migración para restaurar.');
  const version = Number(backup.schemaVersion);
  if (!Number.isInteger(version) || version < 1 || version > 3) {
    throw new Error('El respaldo de migración no declara una versión de origen válida (1 a 3).');
  }
  const collections = {};
  for (const name of ['entities', 'documents', 'tickets', 'contacts', 'activities', 'trash']) {
    const value = backup.collections[name];
    if (value !== undefined && !Array.isArray(value)) {
      throw new Error(`El respaldo de migración no es válido: la colección ${name} no es un arreglo.`);
    }
    collections[name] = Array.isArray(value) ? value : [];
  }
  const current = readRawCollections();
  const previousRaw = rawCollectionsSnapshot();
  prepareRecovery(current);
  try {
    writeRawSnapshot(collections);
    localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: version }));
  } catch {
    restoreRawCollections(previousRaw);
    throw new Error('No se pudo restaurar el respaldo; la instantánea actual se conservó.');
  }
  commitRecovery(current);
  return { restored: true, schemaVersion: version, ticketCount: collections.tickets.length };
}

// ============================================================================
// Operaciones comerciales (esquema v5)
// ============================================================================

function domainFailure(code, message, extra = {}) {
  const error = new Error(message);
  error.code = code;
  if (extra.errors) error.errors = extra.errors;
  if (extra.field) error.field = extra.field;
  return error;
}

function validationFailure(errors) {
  const first = errors[0] || { code: 'VALIDATION_ERROR', message: 'Los datos no son válidos.' };
  return domainFailure(first.code, first.message, { errors });
}

function failure(code, message, extra = {}) {
  return { ok: false, error: { code, message, ...extra } };
}

function deepClone(value) {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // Valores no clonables: se usa la copia JSON.
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function pruneOperations(operations) {
  const entries = Object.entries(operations || {});
  if (entries.length <= 200) return Object.fromEntries(entries);
  entries.sort((left, right) => {
    const leftRevision = Number(left[1] && left[1].revision) || 0;
    const rightRevision = Number(right[1] && right[1].revision) || 0;
    return leftRevision - rightRevision;
  });
  return Object.fromEntries(entries.slice(entries.length - 200));
}

function findEntity(snapshot, entityId) {
  return (snapshot.entities || []).find(
    (entity) => entity && (entity.entity_id === entityId || entity.id === entityId)
  );
}

function findCampaign(snapshot, id) {
  return (snapshot.campaigns || []).find((campaign) => campaign && campaign.id === id);
}

function findBenefit(snapshot, id) {
  return (snapshot.benefits || []).find((benefit) => benefit && benefit.id === id);
}

function campaignForBenefit(snapshot, benefit) {
  return benefit ? findCampaign(snapshot, benefit.campaignId) : null;
}

function nowFrom(options) {
  return (options && options.now) || new Date().toISOString();
}

function todayFrom(options) {
  return (options && options.today) || todayLocal();
}

/**
 * Ejecuta una mutación comercial dentro del bloqueo, sobre una copia profunda,
 * valida la instantánea completa y confirma con una sola escritura.
 */
export async function commitOperation(mutator, options = {}) {
  const expectedRevision = options.expectedRevision ?? null;
  const operationId = options.operationId ?? null;
  const type = options.type || 'operacion';
  try {
    return await withCommercialLock(
      async () => {
        const read = readCommercialSnapshot();
        if (read.source === 'v4') {
          return failure(
            'MIGRATION_REQUIRED',
            'Los datos comerciales deben migrarse antes de guardar. Confirma la migración del esquema 5.'
          );
        }
        const current = read.source === 'empty' ? emptyCommercialSnapshot() : read.snapshot;
        const revision = Number.isInteger(current.revision) ? current.revision : 0;
        if (expectedRevision !== null && expectedRevision !== undefined && expectedRevision !== revision) {
          return failure('STALE_REVISION', 'Los datos cambiaron en otra pestaña. Recarga para continuar.');
        }
        if (operationId && current.lastOperations && current.lastOperations[operationId]) {
          const previous = current.lastOperations[operationId];
          if (previous.type && previous.type !== type) {
            return failure('OPERATION_DUPLICATE', 'La operación ya se registró con otro tipo.');
          }
          return { ok: true, duplicate: true, revision, result: previous.result };
        }
        if (!recoveryCanWrite()) return failure('STORAGE_CORRUPT', BLOCKED_MESSAGE);

        const draft = deepClone(current);
        let outcome;
        try {
          outcome = mutator(draft);
        } catch (error) {
          if (error && error.code)
            return failure(error.code, error.message, error.errors ? { errors: error.errors } : {});
          return failure('DOMAIN_ERROR', error && error.message ? error.message : 'No se pudo completar la operación.');
        }
        const next = normalizeCommercialSnapshot(outcome && outcome.snapshot ? outcome.snapshot : draft);
        const result = outcome ? outcome.result : undefined;
        next.schemaVersion = SCHEMA_VERSION_V5;
        next.revision = revision + 1;
        next.committedAt = nowFrom(options);
        const operations = { ...(current.lastOperations || {}) };
        if (operationId) {
          operations[operationId] = { type, at: next.committedAt, result, revision: next.revision };
        }
        next.lastOperations = pruneOperations(operations);

        const integrity = validateIntegrity(next, getConfig(), { version: SCHEMA_VERSION_V5 });
        if (!integrity.valid) return failure('STORAGE_CORRUPT', formatIssues(integrity.issues));

        prepareRecovery(current);
        try {
          localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(next));
        } catch {
          return failure('STORAGE_QUOTA', WRITE_MESSAGE);
        }
        try {
          localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION_V5 }));
        } catch {
          // La instantánea ya es autoritativa por su schemaVersion interno.
        }
        commitRecovery(current);
        return { ok: true, revision: next.revision, result };
      },
      { lockAdapter: options.lock }
    );
  } catch (error) {
    if (error && error.code) return failure(error.code, error.message);
    return failure('STORAGE_CORRUPT', error && error.message ? error.message : CORRUPT_MESSAGE);
  }
}

function normalizeCompatibility(campaigns, campaign, now) {
  const selected = new Set(campaign.compatibleCampaignIds || []);
  const nextCampaigns = [];
  for (const other of campaigns) {
    if (!other) continue;
    if (other.id === campaign.id) {
      nextCampaigns.push(campaign);
      continue;
    }
    const compatible = Array.isArray(other.compatibleCampaignIds) ? other.compatibleCampaignIds : [];
    const had = compatible.includes(campaign.id);
    const shouldHave = selected.has(other.id);
    if (shouldHave && !had) {
      nextCampaigns.push({
        ...other,
        compatibleCampaignIds: [...compatible, campaign.id],
        version: (other.version || 1) + 1,
        updatedAt: now
      });
    } else if (!shouldHave && had) {
      nextCampaigns.push({
        ...other,
        compatibleCampaignIds: compatible.filter((id) => id !== campaign.id),
        version: (other.version || 1) + 1,
        updatedAt: now
      });
    } else {
      nextCampaigns.push(other);
    }
  }
  return nextCampaigns;
}

/** Crea o actualiza una campaña y sus beneficios. */
export async function saveCampaign(payload = {}, options = {}) {
  return commitOperation(
    (snapshot) => {
      const now = nowFrom(options);
      const today = todayFrom(options);
      const existing = payload.id ? findCampaign(snapshot, payload.id) : null;
      if (payload.id && !existing) {
        throw domainFailure('REFERENCE_MISSING', 'La campaña no existe.');
      }
      const validation = validateCampaign(payload, {
        campaigns: snapshot.campaigns,
        currentId: existing ? existing.id : null,
        today
      });
      if (!validation.valid) throw validationFailure(validation.errors);

      const id = existing ? existing.id : payload.id || generateId('cmp');
      const campaign = {
        ...(existing || {}),
        ...validation.value,
        id,
        version: existing ? (existing.version || 1) + 1 : 1,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now
      };
      let campaigns = normalizeCompatibility(snapshot.campaigns, campaign, now);
      if (!existing && !campaigns.some((item) => item.id === id)) campaigns = [...campaigns, campaign];

      let benefits = [...snapshot.benefits];
      if (Array.isArray(payload.benefits)) {
        for (const input of payload.benefits) {
          const current = input && input.id ? benefits.find((benefit) => benefit.id === input.id) : null;
          const check = validateBenefit(
            { ...input, campaignId: id },
            { campaigns, benefits, currentId: current ? current.id : null }
          );
          if (!check.valid) throw validationFailure(check.errors);
          const benefitNow = nowFrom(options);
          const benefit = {
            ...(current || {}),
            ...check.value,
            id: current ? current.id : input.id || generateId('ben'),
            campaignId: id,
            version: current ? (current.version || 1) + 1 : 1,
            createdAt: current ? current.createdAt : benefitNow,
            updatedAt: benefitNow
          };
          if (current) {
            benefits = benefits.map((item) => (item.id === current.id ? benefit : item));
          } else {
            benefits = [...benefits, benefit];
          }
        }
      }

      return {
        snapshot: { ...snapshot, campaigns, benefits },
        result: { campaign, benefits: benefits.filter((benefit) => benefit.campaignId === id) }
      };
    },
    { ...options, type: 'saveCampaign' }
  );
}

/** Activa o desactiva una campaña sin borrar su historial. */
export async function setCampaignEnabled(id, enabled, options = {}) {
  return commitOperation(
    (snapshot) => {
      const existing = findCampaign(snapshot, id);
      if (!existing) throw domainFailure('REFERENCE_MISSING', 'La campaña no existe.');
      const now = nowFrom(options);
      const campaign = {
        ...existing,
        enabled: enabled !== false,
        version: (existing.version || 1) + 1,
        updatedAt: now
      };
      return {
        snapshot: {
          ...snapshot,
          campaigns: snapshot.campaigns.map((item) => (item.id === id ? campaign : item))
        },
        result: { campaign }
      };
    },
    { ...options, type: 'setCampaignEnabled' }
  );
}

function assertEntityAndCampaign(snapshot, entityId, benefit, today) {
  const entity = findEntity(snapshot, entityId);
  if (!entity) throw domainFailure('REFERENCE_MISSING', 'El cliente no existe.');
  const campaign = campaignForBenefit(snapshot, benefit);
  if (!campaign) throw domainFailure('REFERENCE_MISSING', 'La campaña del beneficio no existe.');
  if (campaignStatus(campaign, today) !== 'vigente') {
    throw domainFailure('CAMPAIGN_NOT_ACTIVE', 'El código no existe o no está vigente.');
  }
  const categories = (benefit.eligibility && benefit.eligibility.clientCategories) || [];
  if (categories.length > 0 && !categories.includes(entity.category)) {
    throw domainFailure('CLIENT_NOT_ELIGIBLE', 'El cliente no cumple las condiciones de este beneficio.');
  }
  return { entity, campaign };
}

function createParticipation(snapshot, { operationId, entityId, campaignId, benefitId, mechanism, outcome, now }) {
  const participation = {
    id: generateId('par'),
    operationId: operationId || generateId('op'),
    entityId,
    campaignId,
    benefitId,
    mechanism,
    outcomeId: outcome ? outcome.outcomeId : null,
    resultLabel: outcome ? outcome.label : 'Beneficio obtenido',
    createdAt: now
  };
  return participation;
}

/** Canjea un código y registra la obtención del cliente. */
export async function redeemBenefitCode({ entityId, code } = {}, options = {}) {
  const operationId = options.operationId || null;
  return commitOperation(
    (snapshot) => {
      const now = nowFrom(options);
      const normalized = normalizeCampaignCode(code);
      const benefit = snapshot.benefits.find(
        (item) => item && item.mechanism === 'codigo' && normalizeCampaignCode(item.redemptionCode) === normalized
      );
      if (!benefit) throw domainFailure('BENEFIT_NOT_FOUND', 'El código no existe o no está vigente.');
      const { campaign } = assertEntityAndCampaign(snapshot, entityId, benefit, todayFrom(options));
      const availability = benefitAvailability({
        benefit,
        entityId,
        usages: snapshot.usages,
        participations: snapshot.participations
      });
      if (availability.available === 0 || availability.clientAvailable === 0) {
        throw domainFailure('BENEFIT_LIMIT_REACHED', 'No quedan cupos disponibles para este beneficio.');
      }
      const participation = createParticipation(snapshot, {
        operationId,
        entityId,
        campaignId: campaign.id,
        benefitId: benefit.id,
        mechanism: 'codigo',
        outcome: { outcomeId: null, label: benefit.name },
        now
      });
      return {
        snapshot: { ...snapshot, participations: [...snapshot.participations, participation] },
        result: { participation, benefit }
      };
    },
    { ...options, type: 'redeemBenefitCode' }
  );
}

/** Participa en una dinámica con una fuente aleatoria inyectada. */
export async function participateDynamic({ entityId, benefitId, random } = {}, options = {}) {
  const operationId = options.operationId || null;
  return commitOperation(
    (snapshot) => {
      const now = nowFrom(options);
      const benefit = findBenefit(snapshot, benefitId);
      if (!benefit || benefit.mechanism !== 'dinamica') {
        throw domainFailure('BENEFIT_NOT_FOUND', 'El beneficio de dinámica no existe.');
      }
      const { campaign } = assertEntityAndCampaign(snapshot, entityId, benefit, todayFrom(options));
      const availability = benefitAvailability({
        benefit,
        entityId,
        usages: snapshot.usages,
        participations: snapshot.participations
      });
      if (availability.participationsRemaining === 0) {
        throw domainFailure('PARTICIPATION_LIMIT_REACHED', 'El cliente alcanzó el límite de participaciones.');
      }
      if (availability.available === 0) {
        throw domainFailure('BENEFIT_LIMIT_REACHED', 'No quedan cupos disponibles para este beneficio.');
      }
      const outcome = resolverDinamica(benefit, random);
      const participation = createParticipation(snapshot, {
        operationId,
        entityId,
        campaignId: campaign.id,
        benefitId: benefit.id,
        mechanism: 'dinamica',
        outcome,
        now
      });
      return {
        snapshot: { ...snapshot, participations: [...snapshot.participations, participation] },
        result: { participation, outcome, benefit }
      };
    },
    { ...options, type: 'participateDynamic' }
  );
}

function selectionDiscounts(selection) {
  if (!selection) return [];
  if (Array.isArray(selection)) return selection;
  return Array.isArray(selection.discounts) ? selection.discounts : [];
}

function lineMatchesBenefit(line, benefit) {
  const productIds = (benefit.eligibility && benefit.eligibility.productIds) || [];
  if (productIds.length === 0) return true;
  const productId = String(line.productId ?? '').trim();
  if (productId) return productIds.includes(productId);
  return benefit.eligibility.allowUnreferenced === true;
}

function buildConditionsSnapshot(snapshot, benefit, now) {
  const campaign = campaignForBenefit(snapshot, benefit);
  return {
    campaign: campaign
      ? {
          id: campaign.id,
          code: campaign.code,
          name: campaign.name,
          version: campaign.version || 1,
          startsAt: campaign.startsAt,
          endsAt: campaign.endsAt,
          allowsManualDiscount: campaign.allowsManualDiscount === true
        }
      : null,
    benefit: {
      id: benefit.id,
      name: benefit.name,
      mechanism: benefit.mechanism,
      scope: benefit.scope,
      type: benefit.type,
      value: benefit.value,
      priority: benefit.priority,
      eligibility: deepClone(benefit.eligibility || {}),
      limits: deepClone(benefit.limits || {}),
      version: benefit.version || 1
    },
    frozenAt: now
  };
}

function participationFor(snapshot, entityId, benefit, requestedId) {
  if (requestedId) {
    const found = (snapshot.participations || []).find(
      (item) => item && item.id === requestedId && item.entityId === entityId && item.benefitId === benefit.id
    );
    if (found) return found;
    throw domainFailure('REFERENCE_MISSING', 'La obtención indicada no pertenece al cliente y beneficio.');
  }
  const used = new Set(
    (snapshot.usages || [])
      .filter((usage) => usage && usage.state !== 'liberado' && usage.participationId)
      .map((usage) => usage.participationId)
  );
  const candidates = (snapshot.participations || []).filter(
    (item) => item && item.entityId === entityId && item.benefitId === benefit.id && !used.has(item.id)
  );
  return candidates[candidates.length - 1] || null;
}

/**
 * Guarda una oportunidad con sus partidas, descuentos y reservas en una sola
 * escritura atómica.
 */
export async function saveOpportunityCommercial({ document: payload = {}, lines = [], selection } = {}, options = {}) {
  const operationId = options.operationId || null;
  return commitOperation(
    (snapshot) => {
      const now = nowFrom(options);
      const today = todayFrom(options);
      const documentId = payload.id || generateId('doc');
      const existing = snapshot.documents.find((item) => item && item.id === documentId) || null;
      const closed = existing && (existing.status === 'Ganada' || existing.status === 'Perdida');

      const draftLines = (lines || []).map((line, index) => ({
        ...line,
        id: line.id || generateId('lin'),
        documentId,
        quantity: Number(line.quantity),
        unitPrice: Number(line.unitPrice),
        position: index,
        createdAt: line.createdAt || now,
        updatedAt: now
      }));
      if (draftLines.length === 0) {
        throw domainFailure('LINE_REQUIRED', 'La oportunidad necesita al menos una partida.');
      }
      const draftDiscounts = selectionDiscounts(selection);
      const entity = findEntity(snapshot, payload.entityId || payload.entity_id || (existing && existing.entity_id));
      const offer = calcularOferta({
        lines: draftLines,
        discounts: draftDiscounts,
        benefits: snapshot.benefits,
        campaigns: snapshot.campaigns,
        entity: entity || {},
        today
      });
      if (!offer.valid) throw domainFailure('LINE_INVALID', offer.errors[0].message, { errors: offer.errors });
      if (offer.rejections.length > 0) {
        throw validationFailure(offer.rejections);
      }
      if (existing) {
        const existingLines = snapshot.lines.filter((line) => line.documentId === documentId);
        const changedLines =
          existingLines.length !== draftLines.length ||
          existingLines.some((line) => !draftLines.some((candidate) => candidate.id === line.id));
        if (closed && (changedLines || Number(existing.totalAmount) !== offer.totalAmount)) {
          throw domainFailure(
            'CLOSED_OPPORTUNITY',
            'La oportunidad está cerrada; no se pueden modificar partidas, descuentos ni importes.'
          );
        }
      }

      const previousReservations = (snapshot.usages || []).filter(
        (usage) => usage && usage.documentId === documentId && usage.state === 'reservado'
      );
      const evaluableUsages = (snapshot.usages || []).filter(
        (usage) => !(usage && usage.documentId === documentId && usage.state === 'reservado')
      );
      const evaluation = evaluarCondiciones({
        today,
        entity: entity || {},
        document: existing,
        lines: draftLines,
        selection: { discounts: draftDiscounts },
        campaigns: snapshot.campaigns,
        benefits: snapshot.benefits,
        usages: evaluableUsages,
        participations: snapshot.participations
      });
      if (evaluation.conflicts.length > 0) {
        throw domainFailure(evaluation.conflicts[0].code, evaluation.conflicts[0].message, {
          errors: evaluation.conflicts
        });
      }
      if (evaluation.errors.length > 0) {
        throw domainFailure(evaluation.errors[0].code, evaluation.errors[0].message, { errors: evaluation.errors });
      }

      const seen = new Set();
      const nextDiscounts = [];
      const nextUsages = [];
      for (const step of offer.discountDetails) {
        const draft = draftDiscounts.find((item, index) => {
          const key = item.id || item.benefitId || item.discountId || `discount_${index}`;
          return key === step.discountId;
        });
        if (!draft) continue;
        if (draft.source === 'manual') {
          const reason = String(draft.manualReason ?? '').trim();
          if (!reason) throw domainFailure('MANUAL_REASON_REQUIRED', 'El descuento manual exige un motivo.');
          const discount = {
            id: draft.id || generateId('dsc'),
            documentId,
            lineId: step.lineId,
            source: 'manual',
            campaignId: null,
            benefitId: null,
            outcomeId: null,
            manualReason: reason,
            scope: step.scope,
            type: step.type,
            value: step.value,
            priority: Number(draft.priority) || 0,
            baseAmount: step.baseBefore,
            amount: step.amount,
            order: step.order,
            conditionsSnapshot: null,
            createdAt: now
          };
          nextDiscounts.push(discount);
          continue;
        }

        const benefit = findBenefit(snapshot, draft.benefitId);
        if (!benefit) throw domainFailure('REFERENCE_MISSING', 'El beneficio seleccionado no existe.');
        const campaign = campaignForBenefit(snapshot, benefit);
        if (!campaign) throw domainFailure('REFERENCE_MISSING', 'La campaña del beneficio no existe.');
        if (step.scope === 'partida') {
          const line = draftLines.find((candidate) => candidate.id === step.lineId);
          if (!line || !lineMatchesBenefit(line, benefit)) {
            throw domainFailure('PRODUCT_NOT_ELIGIBLE', 'La partida no es elegible para este beneficio.');
          }
        }
        let type = step.type;
        let value = step.value;
        let outcomeId = null;
        let participation = null;
        if (benefit.mechanism === 'codigo' || benefit.mechanism === 'dinamica') {
          participation = participationFor(snapshot, entity.entity_id, benefit, draft.participationId);
          if (!participation) {
            throw domainFailure('REFERENCE_MISSING', 'El cliente debe obtener el beneficio antes de aplicarlo.');
          }
          outcomeId = participation.outcomeId || null;
          if (benefit.mechanism === 'dinamica') {
            const outcome = (benefit.outcomes || []).find((item) => item.id === outcomeId);
            if (!outcome || outcome.prize !== true) {
              throw domainFailure('BENEFIT_NOT_AVAILABLE', 'La participación no obtuvo un beneficio aplicable.');
            }
            type = outcome.type;
            value = outcome.value;
          }
        }
        const usageKey = `${documentId}|${step.lineId || ''}|${benefit.id}`;
        if (seen.has(usageKey)) {
          throw domainFailure('BENEFIT_CONFLICT', 'El mismo beneficio no puede repetirse en la misma partida.');
        }
        seen.add(usageKey);
        const discount = {
          id: draft.id || generateId('dsc'),
          documentId,
          lineId: step.lineId,
          source: 'campana',
          campaignId: campaign.id,
          benefitId: benefit.id,
          outcomeId,
          manualReason: null,
          scope: step.scope,
          type,
          value,
          priority: benefit.priority || 0,
          baseAmount: step.baseBefore,
          amount: step.amount,
          order: step.order,
          conditionsSnapshot: buildConditionsSnapshot(snapshot, benefit, now),
          createdAt: now
        };
        nextDiscounts.push(discount);
        nextUsages.push({
          id: generateId('use'),
          operationId: `${operationId || generateId('op')}:${benefit.id}:${step.lineId || 'all'}`,
          entityId: entity.entity_id,
          benefitId: benefit.id,
          participationId: participation ? participation.id : null,
          documentId,
          lineId: step.lineId,
          discountId: discount.id,
          state: 'reservado',
          amount: step.amount,
          reservedAt: now,
          consumedAt: null,
          releasedAt: null,
          entityDeleted: false
        });
      }

      const released = previousReservations.map((usage) => ({
        ...usage,
        state: 'liberado',
        releasedAt: now
      }));

      const merged = {
        ...(existing || {}),
        ...payload,
        id: documentId,
        entity_id: entity.entity_id,
        entityId: undefined,
        status: existing ? payload.status || existing.status : 'Nueva',
        series: existing ? existing.series || 'OPP' : 'OPP',
        currency: existing ? existing.currency || 'CLP' : 'CLP',
        baseAmount: offer.baseAmount,
        totalAmount: offer.totalAmount,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now
      };
      delete merged.entityId;
      const validation = validateOpportunity(merged, {
        entities: snapshot.entities,
        documents: snapshot.documents,
        contacts: snapshot.contacts,
        currentId: existing ? existing.id : null,
        mode: existing ? 'update' : 'create'
      });
      if (!validation.valid) {
        const errors = Object.entries(validation.errors).map(([field, message]) => ({
          code: 'VALIDATION_ERROR',
          field,
          message
        }));
        throw validationFailure(errors);
      }

      const documents = existing
        ? snapshot.documents.map((item) => (item.id === documentId ? merged : item))
        : [...snapshot.documents, merged];
      const nextLines = [...snapshot.lines.filter((line) => line.documentId !== documentId), ...draftLines];
      const discounts = [
        ...snapshot.discounts.filter((discount) => discount.documentId !== documentId),
        ...nextDiscounts
      ];
      const usages = [
        ...snapshot.usages.filter((usage) => !(usage.documentId === documentId && usage.state === 'reservado')),
        ...released,
        ...nextUsages
      ];
      const closedNow = merged.status === 'Ganada' || merged.status === 'Perdida';
      const finalUsages = closedNow
        ? usages.map((usage) =>
            usage && usage.documentId === documentId && usage.state === 'reservado'
              ? { ...usage, state: 'consumido', consumedAt: now }
              : usage
          )
        : usages;

      return {
        snapshot: { ...snapshot, documents, lines: nextLines, discounts, usages: finalUsages },
        result: {
          document: merged,
          lines: draftLines,
          discounts: nextDiscounts,
          usages: nextUsages,
          baseAmount: offer.baseAmount,
          totalAmount: offer.totalAmount
        }
      };
    },
    { ...options, type: 'saveOpportunityCommercial' }
  );
}

/** Libera una reserva concreta; la participación se conserva. */
export async function releaseBenefit({ usageId } = {}, options = {}) {
  return commitOperation(
    (snapshot) => {
      const usage = snapshot.usages.find((item) => item && item.id === usageId);
      if (!usage) throw domainFailure('REFERENCE_MISSING', 'El uso no existe.');
      if (usage.state !== 'reservado') {
        throw domainFailure('INVALID_USAGE_TRANSITION', 'Solo una reserva activa puede liberarse.');
      }
      const now = nowFrom(options);
      const updated = { ...usage, state: 'liberado', releasedAt: now };
      return {
        snapshot: {
          ...snapshot,
          usages: snapshot.usages.map((item) => (item.id === usageId ? updated : item))
        },
        result: { usage: updated }
      };
    },
    { ...options, type: 'releaseBenefit' }
  );
}

/** Cierra una oportunidad y consume sus reservas en la misma escritura. */
export async function closeOpportunity({ documentId, to, lossReason } = {}, options = {}) {
  return commitOperation(
    (snapshot) => {
      const document_ = snapshot.documents.find((item) => item && item.id === documentId);
      if (!document_) throw domainFailure('REFERENCE_MISSING', 'La oportunidad no existe.');
      const change = validateStatusChange(document_.status, to, lossReason);
      if (!change.valid) throw domainFailure('INVALID_TRANSITION', change.error);
      const now = nowFrom(options);
      const updated = {
        ...document_,
        status: to,
        lossReason: to === 'Perdida' ? String(lossReason ?? '').trim() : document_.lossReason,
        updatedAt: now
      };
      let usages = snapshot.usages;
      if (to === 'Ganada' || to === 'Perdida') {
        usages = usages.map((usage) =>
          usage && usage.documentId === documentId && usage.state === 'reservado'
            ? { ...usage, state: 'consumido', consumedAt: now }
            : usage
        );
      }
      return {
        snapshot: {
          ...snapshot,
          documents: snapshot.documents.map((item) => (item.id === documentId ? updated : item)),
          usages
        },
        result: {
          document: updated,
          usages: usages.filter((usage) => usage.documentId === documentId)
        }
      };
    },
    { ...options, type: 'closeOpportunity' }
  );
}

/** Elimina una oportunidad y libera solo sus reservas abiertas. */
export async function deleteOpportunityCommercial(id, options = {}) {
  return commitOperation(
    (snapshot) => {
      const document_ = snapshot.documents.find((item) => item && item.id === id);
      if (!document_) throw domainFailure('REFERENCE_MISSING', 'La oportunidad no existe.');
      const now = nowFrom(options);
      const usages = snapshot.usages.map((usage) =>
        usage && usage.documentId === id && usage.state === 'reservado'
          ? { ...usage, state: 'liberado', releasedAt: now }
          : usage
      );
      return {
        snapshot: {
          ...snapshot,
          documents: snapshot.documents.filter((item) => item.id !== id),
          lines: snapshot.lines.filter((line) => line.documentId !== id),
          discounts: snapshot.discounts.filter((discount) => discount.documentId !== id),
          usages
        },
        result: { deleted: true, id }
      };
    },
    { ...options, type: 'deleteOpportunityCommercial' }
  );
}

// ============================================================================
// Migración explícita v4 → v5
// ============================================================================

const HISTORIC_LINE_DESCRIPTION = 'Monto histórico de la oportunidad';

export function requestMigrationV5() {
  const read = readCommercialSnapshot();
  if (read.source === 'v5') {
    return { from: 5, to: 5, steps: [], requiresConfirmation: false, backup: false, backupKey: BACKUP_V4_KEY };
  }
  return {
    from: read.source === 'v4' ? 4 : 0,
    to: SCHEMA_VERSION_V5,
    requiresConfirmation: true,
    backup: true,
    backupKey: BACKUP_V4_KEY,
    steps: [
      'Copiar clientes, oportunidades, tickets, contactos, actividades y papelera sin cambios.',
      'Inicializar campañas, beneficios, participaciones, usos, partidas y descuentos.',
      'Crear una partida histórica por oportunidad sin partidas, conservando su monto.',
      'Guardar un respaldo en crmBackup:v4 y escribir la instantánea v5 una sola vez.'
    ]
  };
}

export function cancelMigrationV5() {
  return { applied: false, keptVersion: 4 };
}

/** Aplica la migración v4 → v5 con respaldo y una única escritura. */
export async function applyMigrationV5(options = {}) {
  try {
    return await withCommercialLock(
      async () => {
        const read = readCommercialSnapshot();
        if (read.source === 'v5') {
          return { ok: true, alreadyMigrated: true, revision: read.revision, backupKey: BACKUP_V4_KEY };
        }
        const now = nowFrom(options);
        const collections = readRawCollections();
        const integrityV4 = validateIntegrity(collections, getConfig(), { version: 4 });
        if (!integrityV4.valid) return failure('STORAGE_CORRUPT', formatIssues(integrityV4.issues));

        const backup = { createdAt: now, schemaVersion: 4, collections };
        try {
          localStorage.setItem(BACKUP_V4_KEY, JSON.stringify(backup));
        } catch {
          return failure(
            'STORAGE_QUOTA',
            'No hay espacio suficiente para guardar el respaldo crmBackup:v4. No se modificó nada.'
          );
        }

        const lines = [];
        const documents = collections.documents.map((document_) => {
          const amount = Number.isFinite(Number(document_.totalAmount)) ? Number(document_.totalAmount) : 0;
          lines.push({
            id: generateId('lin'),
            documentId: document_.id,
            description: HISTORIC_LINE_DESCRIPTION,
            productId: null,
            quantity: 1,
            unitPrice: Math.max(0, Math.trunc(amount)),
            position: 0,
            createdAt: now,
            updatedAt: now
          });
          return { ...document_, baseAmount: Math.max(0, Math.trunc(amount)) };
        });

        const next = normalizeCommercialSnapshot({
          ...collections,
          documents,
          lines,
          campaigns: [],
          benefits: [],
          participations: [],
          usages: [],
          discounts: [],
          lastOperations: {},
          schemaVersion: SCHEMA_VERSION_V5,
          revision: 1,
          committedAt: now
        });
        const integrity = validateIntegrity(next, getConfig(), { version: SCHEMA_VERSION_V5 });
        if (!integrity.valid) return failure('STORAGE_CORRUPT', formatIssues(integrity.issues));

        prepareRecovery(collections);
        try {
          localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(next));
        } catch {
          return failure('STORAGE_QUOTA', WRITE_MESSAGE);
        }
        try {
          localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION_V5 }));
        } catch {
          // La instantánea ya es autoritativa.
        }
        commitRecovery(collections);
        return { ok: true, alreadyMigrated: false, revision: next.revision, backupKey: BACKUP_V4_KEY };
      },
      { lockAdapter: options.lock }
    );
  } catch (error) {
    if (error && error.code) return failure(error.code, error.message);
    return failure('STORAGE_CORRUPT', error && error.message ? error.message : CORRUPT_MESSAGE);
  }
}

export function searchEntities(term) {
  const q = (term || '').trim().toLowerCase();
  if (!q) return loadEntities();
  const fields = [
    'name',
    'code',
    'taxId',
    'email',
    'phone',
    'address',
    'category',
    'description',
    'targetDate',
    'paymentTerms',
    ...declaredFields('entity').map((f) => f.key)
  ];
  return loadEntities().filter((e) =>
    fields.some((f) =>
      String(e[f] ?? '')
        .toLowerCase()
        .includes(q)
    )
  );
}
