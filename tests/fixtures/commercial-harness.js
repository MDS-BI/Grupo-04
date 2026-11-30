/**
 * Utilidades de prueba para el esquema comercial `v5`.
 *
 * No modifica `tests/setup.js`; cada prueba decide cuándo sembrar la
 * instantánea y cómo simular el bloqueo entre pestañas.
 */

import { vi } from 'vitest';
import { SNAPSHOT_KEY } from '../../src/storage-recovery.js';
import { makeSnapshot } from './commercial-fixtures.js';

export const SNAPSHOT_STORAGE_KEY = SNAPSHOT_KEY;

/** Escribe una instantánea `v5` completa en el almacenamiento actual. */
export function seedCommercialSnapshot(overrides = {}) {
  const snapshot = makeSnapshot(overrides);
  globalThis.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  globalThis.localStorage.setItem('erp_base_module:schemaVersion', JSON.stringify({ schemaVersion: 5 }));
  return snapshot;
}

/** Lee la instantánea `v5` vigente (o `null`). */
export function readCommercialSnapshotRaw() {
  const raw = globalThis.localStorage.getItem(SNAPSHOT_KEY);
  return raw ? JSON.parse(raw) : null;
}

/** Actualiza una instantánea existente sin pasar por las operaciones. */
export function mutateCommercialSnapshot(mutator) {
  const snapshot = readCommercialSnapshotRaw();
  const next = mutator(snapshot);
  globalThis.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(next || snapshot));
  return next || snapshot;
}

/**
 * Adaptador de bloqueo falso con cola de exclusión. Serializa las operaciones
 * que llegan en paralelo, simulando `navigator.locks`.
 */
export function createFakeLockAdapter() {
  let tail = Promise.resolve();
  const adapter = async (callback) => {
    let release;
    const current = tail;
    tail = new Promise((resolve) => {
      release = resolve;
    });
    await current;
    try {
      return await callback();
    } finally {
      release();
    }
  };
  adapter.entries = [];
  return adapter;
}

/** Inyecta la fecha usada por la interfaz (sin tocar el reloj real). */
export function withInjectedToday(today, callback) {
  const previous = globalThis.__CRM_TODAY__;
  globalThis.__CRM_TODAY__ = today;
  try {
    return callback();
  } finally {
    if (previous === undefined) delete globalThis.__CRM_TODAY__;
    else globalThis.__CRM_TODAY__ = previous;
  }
}

/** Espía las escrituras sin reemplazar el almacenamiento real. */
export function spySetItem() {
  const spy = vi.spyOn(globalThis.localStorage, 'setItem');
  return spy;
}

/** Permite el bloqueo degradado en entornos sin Web Locks (jsdom). */
export function enableDegradedLock(value = true) {
  const previous = globalThis.__CRM_DEGRADED_LOCK__;
  globalThis.__CRM_DEGRADED_LOCK__ = value;
  return () => {
    if (previous === undefined) delete globalThis.__CRM_DEGRADED_LOCK__;
    else globalThis.__CRM_DEGRADED_LOCK__ = previous;
  };
}
