/**
 * Protocolo de versión recuperable (US-08).
 *
 * Antes de sustituir datos se guarda una instantánea completa serializada en
 * `erp_base_module:crmRecovery`. La escritura de las colecciones solo se
 * confirma después de que la instantánea recuperable existe; si la aplicación
 * se interrumpe, `detectPendingRecovery` permite restaurarla antes de habilitar
 * nuevas escrituras.
 *
 * Este módulo no conoce el dominio: solo serializa y administra el marcador.
 */

export const RECOVERY_KEY = 'erp_base_module:crmRecovery';
export const SCHEMA_KEY = 'erp_base_module:schemaVersion';
export const MIGRATION_BACKUP_KEY = 'erp_base_module:crmBackup:v3';

/** Clave autoritativa del esquema comercial `v5`. */
export const SNAPSHOT_KEY = 'erp_base_module:crmSnapshot:v5';
/** Respaldo explícito previo a la migración comercial. */
export const BACKUP_V4_KEY = 'erp_base_module:crmBackup:v4';
export const SCHEMA_VERSION_V5 = 5;
export const COMMERCIAL_LOCK_NAME = 'erp_base_module:crm';

export const COLLECTION_KEYS = Object.freeze({
  entities: 'erp_base_module:entities',
  documents: 'erp_base_module:documents',
  tickets: 'erp_base_module:tickets',
  contacts: 'erp_base_module:crmContacts',
  activities: 'erp_base_module:crmActivities',
  trash: 'erp_base_module:crmTrash'
});

const V4_COLLECTION_KEYS = Object.keys(COLLECTION_KEYS);
const COMMERCIAL_COLLECTION_KEYS = Object.freeze([
  ...V4_COLLECTION_KEYS,
  'campaigns',
  'benefits',
  'participations',
  'usages',
  'lines',
  'discounts'
]);
const SNAPSHOT_META_KEYS = Object.freeze(['schemaVersion', 'revision', 'committedAt', 'lastOperations']);

export const CRM_STORAGE_KEYS = Object.freeze([
  ...Object.values(COLLECTION_KEYS),
  RECOVERY_KEY,
  SCHEMA_KEY,
  MIGRATION_BACKUP_KEY,
  SNAPSHOT_KEY,
  BACKUP_V4_KEY
]);

const QUOTA_MESSAGE =
  'No hay espacio suficiente para preparar una versión recuperable. La operación se rechazó y los datos anteriores se conservaron.';

const RECOVERY_MESSAGE =
  'No se pudo completar la recuperación de la operación interrumpida. Los datos no se modificaron; recarga la aplicación e inténtalo de nuevo.';

/** Indica si una clave pertenece al CRM (o es el borrado total del almacenamiento). */
export function isCrmStorageKey(key) {
  if (key === null || key === undefined) return true;
  return CRM_STORAGE_KEYS.includes(String(key));
}

/** Normaliza una instantánea a arreglos serializables (v4 y v5). */
export function serializeSnapshot(snapshot = {}) {
  const out = {};
  for (const key of COMMERCIAL_COLLECTION_KEYS) {
    if (snapshot[key] !== undefined || SNAPSHOT_META_KEYS.includes(key)) {
      out[key] = Array.isArray(snapshot[key]) ? snapshot[key] : [];
    }
  }
  for (const key of SNAPSHOT_META_KEYS) {
    if (snapshot[key] !== undefined) out[key] = snapshot[key];
  }
  return out;
}

function readRawMarker() {
  let raw;
  try {
    raw = localStorage.getItem(RECOVERY_KEY);
  } catch {
    return { error: RECOVERY_MESSAGE };
  }
  if (raw === null || raw === undefined || raw === '') return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { corrupt: true };
  }
  if (!parsed || typeof parsed !== 'object') return { corrupt: true };
  return parsed;
}

/** Marcador de recuperación vigente, o `null` si no existe. */
export function readRecoveryMarker() {
  return readRawMarker();
}

/**
 * Guarda una versión completa recuperable antes de reemplazar la vigente.
 * Si no hay espacio, la operación se rechaza sin tocar las colecciones.
 */
export function prepareSnapshot(snapshot) {
  const marker = {
    pending: true,
    preparedAt: new Date().toISOString(),
    snapshot: serializeSnapshot(snapshot)
  };
  try {
    localStorage.setItem(RECOVERY_KEY, JSON.stringify(marker));
  } catch {
    throw new Error(QUOTA_MESSAGE);
  }
  return marker;
}

/**
 * Marca la operación como confirmada conservando la versión anterior como
 * respaldo recuperable. Un fallo al actualizar el marcador no invalida la
 * escritura ya confirmada, pero deja preparada la versión recuperable.
 */
export function commitSnapshot(previousSnapshot) {
  const marker = {
    pending: false,
    committedAt: new Date().toISOString(),
    snapshot: serializeSnapshot(previousSnapshot)
  };
  try {
    localStorage.setItem(RECOVERY_KEY, JSON.stringify(marker));
  } catch {
    // La escritura de las colecciones ya se completó; el marcador previo sigue
    // siendo una versión completa y recuperable.
  }
  return marker;
}

/** Detecta una operación interrumpida o un marcador ilegible. */
export function detectPendingRecovery() {
  const marker = readRawMarker();
  if (marker === null) return { pending: false, corrupt: false };
  if (marker.error) return { pending: false, corrupt: true, error: marker.error };
  if (marker.corrupt) {
    return {
      pending: false,
      corrupt: true,
      error: 'No se pudo leer la versión recuperable: el marcador está corrupto. No se habilitaron escrituras.'
    };
  }
  return { pending: marker.pending === true, corrupt: false };
}

/** Indica si el almacenamiento permite nuevas escrituras. */
export function canWrite() {
  const state = detectPendingRecovery();
  return !state.pending && !state.corrupt;
}

/**
 * Restaura la versión recuperable usando el escritor que entrega el llamador.
 * Si la restauración falla, el marcador permanece pendiente para reintentar.
 */
export function restorePreviousSnapshot(applySnapshot) {
  const marker = readRawMarker();
  if (!marker || marker.corrupt || marker.error) {
    throw new Error(RECOVERY_MESSAGE);
  }
  if (marker.pending !== true) return { restored: false };
  try {
    applySnapshot(serializeSnapshot(marker.snapshot));
  } catch {
    throw new Error(RECOVERY_MESSAGE);
  }
  try {
    localStorage.setItem(
      RECOVERY_KEY,
      JSON.stringify({
        pending: false,
        recoveredAt: new Date().toISOString(),
        snapshot: serializeSnapshot(marker.snapshot)
      })
    );
  } catch {
    // La restauración ya se aplicó; el marcador se reemplazará en la próxima escritura.
  }
  return { restored: true, snapshot: serializeSnapshot(marker.snapshot) };
}

export function clearRecovery() {
  try {
    localStorage.removeItem(RECOVERY_KEY);
  } catch {
    // Sin almacenamiento no hay nada más que limpiar.
  }
}

let degradedTail = Promise.resolve();

function lockError(message) {
  const error = new Error(
    message || 'Este navegador no permite coordinar pestañas. Abre la demo en Chrome o Firefox actuales para guardar.'
  );
  error.code = 'LOCK_UNAVAILABLE';
  return error;
}

function runWithDegradedLock(callback) {
  const previous = degradedTail;
  let release;
  degradedTail = new Promise((resolve) => {
    release = resolve;
  });
  return previous.then(async () => {
    try {
      return await callback();
    } finally {
      release();
    }
  });
}

/**
 * Ejecuta `callback` dentro del bloqueo exclusivo entre pestañas.
 *
 * Orden de preferencia: adaptador inyectado, Web Locks nativo y, solo cuando
 * el entorno lo habilita explícitamente (`__CRM_DEGRADED_LOCK__`), una cola en
 * memoria para una sola pestaña.
 */
export async function withCommercialLock(callback, { lockAdapter } = {}) {
  if (lockAdapter) {
    if (typeof lockAdapter === 'function') return lockAdapter(callback);
    if (typeof lockAdapter.request === 'function') {
      return lockAdapter.request(COMMERCIAL_LOCK_NAME, { mode: 'exclusive' }, callback);
    }
    if (typeof lockAdapter.run === 'function') return lockAdapter.run(callback);
    throw lockError('El adaptador de bloqueo no es válido.');
  }
  const locks = typeof navigator !== 'undefined' && navigator ? navigator.locks : null;
  if (locks && typeof locks.request === 'function') {
    return locks.request(COMMERCIAL_LOCK_NAME, { mode: 'exclusive' }, callback);
  }
  if (typeof globalThis !== 'undefined' && globalThis.__CRM_DEGRADED_LOCK__ === true) {
    return runWithDegradedLock(callback);
  }
  throw lockError();
}
