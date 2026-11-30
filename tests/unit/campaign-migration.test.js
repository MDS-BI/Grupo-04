import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  SCHEMA_VERSION,
  SNAPSHOT_KEY,
  BACKUP_V4_KEY,
  SCHEMA_KEY,
  ENTITIES_KEY,
  DOCUMENTS_KEY,
  readCommercialSnapshot,
  readSnapshotForBackup,
  requestMigrationV5,
  applyMigrationV5,
  cancelMigrationV5,
  loadLines,
  loadDocuments,
  loadEntities,
  loadCampaigns,
  loadBenefits,
  loadParticipations,
  loadUsages,
  loadDiscounts,
  commitOperation
} from '../../src/storage.js';
import { validateIntegrity } from '../../src/crm-rules.js';
import { setActiveConfig, userConfig } from '../../src/module-config.js';
import { makeSnapshot, makeClientProspecto, makeOpportunity } from '../fixtures/commercial-fixtures.js';
import { enableDegradedLock } from '../fixtures/commercial-harness.js';

let restoreDegraded;

beforeEach(() => {
  localStorage.clear();
  setActiveConfig(userConfig);
  restoreDegraded = enableDegradedLock(true);
});

afterEach(() => {
  restoreDegraded();
});

function seedV4() {
  localStorage.setItem(ENTITIES_KEY, JSON.stringify([makeClientProspecto()]));
  localStorage.setItem(
    DOCUMENTS_KEY,
    JSON.stringify([makeOpportunity({ id: 'doc_1', folio: 7001, totalAmount: 120000 })])
  );
  localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: 4 }));
}

describe('Contrato de lectura v5', () => {
  it('reconoce la instantánea completa con metadatos y doce colecciones', () => {
    const snapshot = makeSnapshot({ revision: 7, committedAt: '2026-11-29T12:00:00.000Z' });
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
    const read = readCommercialSnapshot();
    expect(read.source).toBe('v5');
    expect(read.schemaVersion).toBe(5);
    expect(read.revision).toBe(7);
    expect(read.snapshot.committedAt).toBe('2026-11-29T12:00:00.000Z');
    for (const name of [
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
    ]) {
      expect(Array.isArray(read.snapshot[name])).toBe(true);
    }
  });

  it('normaliza lastOperations ausente a {} solo al leer', () => {
    localStorage.setItem(
      SNAPSHOT_KEY,
      JSON.stringify({ schemaVersion: 5, revision: 1, committedAt: null, entities: [], documents: [] })
    );
    expect(readCommercialSnapshot().snapshot.lastOperations).toEqual({});
    expect(JSON.parse(localStorage.getItem(SNAPSHOT_KEY)).lastOperations).toBeUndefined();
  });

  it('da precedencia a v5 sobre v4 sin borrar las claves v4', () => {
    seedV4();
    localStorage.setItem(
      SNAPSHOT_KEY,
      JSON.stringify(makeSnapshot({ entities: [makeClientProspecto({ name: 'Solo V5' })] }))
    );
    expect(readCommercialSnapshot().source).toBe('v5');
    expect(loadEntities()[0].name).toBe('Solo V5');
    expect(localStorage.getItem(ENTITIES_KEY)).toContain('Prospecto Demo');
  });

  it('informa STORAGE_CORRUPT y SCHEMA_INCOMPATIBLE sin reparar', () => {
    localStorage.setItem(SNAPSHOT_KEY, '{malformado');
    expect(() => readCommercialSnapshot()).toThrow(/corrupt|formato/i);

    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ schemaVersion: 9, revision: 1, committedAt: null }));
    const before = localStorage.getItem(SNAPSHOT_KEY);
    expect(() => readCommercialSnapshot()).toThrow(/esquema 9|incompatible/i);
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBe(before);
  });

  it('devuelve la instantánea v5 completa en el respaldo de lectura', () => {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(makeSnapshot({ revision: 3 })));
    const backup = readSnapshotForBackup();
    expect(backup.revision).toBe(3);
    expect(backup.campaigns).toEqual([]);
  });

  it('poda la ventana de operaciones a 200 entradas', async () => {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(makeSnapshot()));
    for (let index = 0; index < 201; index += 1) {
      const result = await commitOperation((snapshot) => ({ snapshot, result: index }), {
        operationId: `op-${index}`,
        type: 'test'
      });
      expect(result.ok).toBe(true);
    }
    const raw = JSON.parse(localStorage.getItem(SNAPSHOT_KEY));
    expect(Object.keys(raw.lastOperations)).toHaveLength(200);
    expect(raw.lastOperations['op-0']).toBeUndefined();
    expect(raw.lastOperations['op-200']).toBeTruthy();
  });

  it('la integridad rechaza 201 entradas y revisiones mayores que la instantánea', () => {
    const operations = {};
    for (let index = 0; index < 201; index += 1) {
      operations[`op-${index}`] = { type: 'test', at: null, revision: 1 };
    }
    const invalid = validateIntegrity(makeSnapshot({ revision: 1, lastOperations: operations }), userConfig, {
      version: 5
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.issues.some((issue) => issue.collection === 'lastOperations')).toBe(true);

    const stale = validateIntegrity(
      makeSnapshot({ revision: 1, lastOperations: { op: { type: 'test', at: null, revision: 5 } } }),
      userConfig,
      { version: 5 }
    );
    expect(stale.valid).toBe(false);
  });
});

describe('Migración v4 → v5', () => {
  it('copia las seis colecciones y deja las seis nuevas vacías', async () => {
    seedV4();
    const result = await applyMigrationV5();
    expect(result.ok).toBe(true);
    expect(result.revision).toBe(1);
    expect(loadEntities()).toHaveLength(1);
    expect(loadDocuments()).toHaveLength(1);
    expect(loadCampaigns()).toEqual([]);
    expect(loadBenefits()).toEqual([]);
    expect(loadParticipations()).toEqual([]);
    expect(loadUsages()).toEqual([]);
    expect(loadDiscounts()).toEqual([]);
  });

  it('crea una partida histórica por documento sin partidas, incluso con total cero', async () => {
    localStorage.setItem(ENTITIES_KEY, JSON.stringify([makeClientProspecto()]));
    localStorage.setItem(
      DOCUMENTS_KEY,
      JSON.stringify([
        makeOpportunity({ id: 'doc_a', folio: 7001, totalAmount: 120000 }),
        makeOpportunity({ id: 'doc_b', folio: 7002, totalAmount: 0 })
      ])
    );
    const result = await applyMigrationV5();
    expect(result.ok).toBe(true);
    const lines = loadLines();
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line.description).toBe('Monto histórico de la oportunidad');
      expect(line.quantity).toBe(1);
    }
    const byId = new Map(lines.map((line) => [line.documentId, line]));
    expect(byId.get('doc_a').unitPrice).toBe(120000);
    expect(byId.get('doc_b').unitPrice).toBe(0);
    expect(loadDocuments().every((document_) => document_.baseAmount === document_.totalAmount)).toBe(true);
    expect(loadDiscounts()).toEqual([]);
  });

  it('guarda el respaldo crmBackup:v4 y conserva las claves v4', async () => {
    seedV4();
    const before = localStorage.getItem(ENTITIES_KEY);
    await applyMigrationV5();
    const backup = JSON.parse(localStorage.getItem(BACKUP_V4_KEY));
    expect(backup.schemaVersion).toBe(4);
    expect(backup.collections.entities).toHaveLength(1);
    expect(localStorage.getItem(ENTITIES_KEY)).toBe(before);
  });

  it('es idempotente: repetir no duplica la partida histórica', async () => {
    seedV4();
    await applyMigrationV5();
    const revision = JSON.parse(localStorage.getItem(SNAPSHOT_KEY)).revision;
    const second = await applyMigrationV5();
    expect(second.ok).toBe(true);
    expect(second.alreadyMigrated).toBe(true);
    expect(JSON.parse(localStorage.getItem(SNAPSHOT_KEY)).revision).toBe(revision);
    expect(loadLines()).toHaveLength(1);
  });

  it('cancelar no escribe ni incrementa la revisión', () => {
    seedV4();
    const result = cancelMigrationV5();
    expect(result.applied).toBe(false);
    expect(result.keptVersion).toBe(4);
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBeNull();
  });

  it('un fallo de cuota conserva los datos v4 y el respaldo', async () => {
    seedV4();
    const before = localStorage.getItem(DOCUMENTS_KEY);
    const real = globalThis.localStorage;
    globalThis.localStorage = new Proxy(real, {
      get(target, prop) {
        if (prop === 'setItem') {
          return (key, value) => {
            if (key === SNAPSHOT_KEY) throw new Error('QuotaExceededError');
            target.setItem(key, value);
          };
        }
        const value = target[prop];
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
    let result;
    try {
      result = await applyMigrationV5();
    } finally {
      globalThis.localStorage = real;
    }
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('STORAGE_QUOTA');
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBeNull();
    expect(localStorage.getItem(DOCUMENTS_KEY)).toBe(before);
    expect(localStorage.getItem(BACKUP_V4_KEY)).toBeTruthy();
  });

  it('describe el plan con respaldo y pasos informados', () => {
    seedV4();
    const plan = requestMigrationV5();
    expect(plan.to).toBe(SCHEMA_VERSION);
    expect(plan.backupKey).toBe(BACKUP_V4_KEY);
    expect(plan.requiresConfirmation).toBe(true);
    expect(plan.steps.length).toBeGreaterThanOrEqual(2);
  });
});
