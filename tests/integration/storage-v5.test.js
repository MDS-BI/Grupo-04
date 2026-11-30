import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  SCHEMA_VERSION,
  SNAPSHOT_KEY,
  BACKUP_V4_KEY,
  readCommercialSnapshot,
  saveCampaign,
  setCampaignEnabled,
  redeemBenefitCode,
  participateDynamic,
  saveOpportunityCommercial,
  releaseBenefit,
  closeOpportunity,
  deleteOpportunityCommercial,
  moveEntityToTrash,
  restoreFromTrash,
  purgeTrashEntry,
  applyMigrationV5,
  requestMigrationV5,
  loadCampaigns,
  loadBenefits,
  loadParticipations,
  loadUsages,
  loadLines,
  loadDiscounts,
  loadEntities,
  loadDocuments,
  ENTITIES_KEY,
  DOCUMENTS_KEY,
  SCHEMA_KEY
} from '../../src/storage.js';
import { withCommercialLock } from '../../src/storage-recovery.js';
import { setActiveConfig, userConfig } from '../../src/module-config.js';
import {
  makeCampaigns,
  makeBenefits,
  makeTeamBenefit,
  makeClientProspecto,
  makeOpportunity,
  makeLines,
  CLIENT_PROSPECTO_ID,
  TEAM_BENEFIT_ID,
  BONUS_BENEFIT_ID,
  DYNAMIC_BENEFIT_ID,
  FERIA_CAMPAIGN_ID
} from '../fixtures/commercial-fixtures.js';
import {
  seedCommercialSnapshot,
  readCommercialSnapshotRaw,
  createFakeLockAdapter,
  enableDegradedLock
} from '../fixtures/commercial-harness.js';

let restoreDegraded;

beforeEach(() => {
  localStorage.clear();
  setActiveConfig(userConfig);
  restoreDegraded = enableDegradedLock(true);
});

afterEach(() => {
  restoreDegraded();
  vi.restoreAllMocks();
});

function seedFull(overrides = {}) {
  return seedCommercialSnapshot({
    campaigns: makeCampaigns(),
    benefits: makeBenefits(),
    ...overrides
  });
}

describe('Lectura de la instantánea v5', () => {
  it('prioriza v5 sobre v4 y conserva las claves v4', () => {
    localStorage.setItem(ENTITIES_KEY, JSON.stringify([makeClientProspecto({ name: 'V4' })]));
    seedCommercialSnapshot({ entities: [makeClientProspecto({ name: 'V5' })] });
    const read = readCommercialSnapshot();
    expect(read.source).toBe('v5');
    expect(read.schemaVersion).toBe(5);
    expect(read.snapshot.entities[0].name).toBe('V5');
    expect(localStorage.getItem(ENTITIES_KEY)).toContain('V4');
  });

  it('lee v4 cuando no existe v5 y no escribe nada', () => {
    localStorage.setItem(ENTITIES_KEY, JSON.stringify([makeClientProspecto()]));
    const read = readCommercialSnapshot();
    expect(read.source).toBe('v4');
    expect(read.schemaVersion).toBe(4);
    expect(read.snapshot.campaigns).toEqual([]);
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBeNull();
  });

  it('devuelve una instantánea vacía cuando no hay datos', () => {
    const read = readCommercialSnapshot();
    expect(read.source).toBe('empty');
    expect(read.snapshot.campaigns).toEqual([]);
    expect(read.snapshot.lastOperations).toEqual({});
  });

  it('normaliza colecciones ausentes solo al leer', () => {
    const raw = { schemaVersion: 5, revision: 2, committedAt: null, entities: [], documents: [] };
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(raw));
    const read = readCommercialSnapshot();
    expect(read.source).toBe('v5');
    expect(read.snapshot.campaigns).toEqual([]);
    expect(read.snapshot.lastOperations).toEqual({});
    expect(JSON.parse(localStorage.getItem(SNAPSHOT_KEY)).campaigns).toBeUndefined();
  });

  it('rechaza JSON corrupto y esquema incompatible', () => {
    localStorage.setItem(SNAPSHOT_KEY, '{no-json');
    expect(() => readCommercialSnapshot()).toThrow(/corrupt|formato/i);

    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ schemaVersion: 6, revision: 1 }));
    expect(() => readCommercialSnapshot()).toThrow(/esquema 6|incompatible/i);
  });
});

describe('Protocolo de escritura atómica', () => {
  it('incrementa la revisión una sola vez y escribe una única instantánea', async () => {
    seedFull();
    const real = globalThis.localStorage;
    let writes = 0;
    globalThis.localStorage = new Proxy(real, {
      get(target, prop) {
        if (prop === 'setItem') {
          return (key, value) => {
            if (key === SNAPSHOT_KEY) writes += 1;
            target.setItem(key, value);
          };
        }
        const value = target[prop];
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
    let result;
    try {
      result = await saveCampaign(
        { code: 'NUEVA', name: 'Nueva', startsAt: '2026-11-01', endsAt: '2026-12-31' },
        { operationId: 'op-1' }
      );
    } finally {
      globalThis.localStorage = real;
    }
    expect(result.ok).toBe(true);
    expect(result.revision).toBe(1);
    expect(writes).toBe(1);
    const raw = readCommercialSnapshotRaw();
    expect(raw.revision).toBe(1);
    expect(raw.lastOperations['op-1']).toBeTruthy();
    expect(Object.keys(raw.lastOperations)).toHaveLength(1);
  });

  it('rechaza una revisión obsoleta sin escribir', async () => {
    seedFull();
    const before = localStorage.getItem(SNAPSHOT_KEY);
    const result = await saveCampaign(
      { code: 'NUEVA', name: 'Nueva', startsAt: '2026-11-01', endsAt: '2026-12-31' },
      { expectedRevision: 99 }
    );
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('STALE_REVISION');
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBe(before);
  });

  it('devuelve el resultado confirmado ante el mismo operationId sin rescribir', async () => {
    seedFull();
    const operations = [];
    const lock = createFakeLockAdapter();
    const first = await saveCampaign(
      { code: 'NUEVA', name: 'Nueva', startsAt: '2026-11-01', endsAt: '2026-12-31' },
      { operationId: 'same', lock }
    );
    const revision = first.revision;
    const second = await saveCampaign(
      { code: 'OTRA', name: 'Otra', startsAt: '2026-11-01', endsAt: '2026-12-31' },
      { operationId: 'same', lock }
    );
    expect(second.ok).toBe(true);
    expect(second.duplicate).toBe(true);
    expect(readCommercialSnapshotRaw().revision).toBe(revision);
    operations.length = 0;
  });

  it('rechaza el mismo operationId con otro tipo de operación', async () => {
    seedFull();
    const lock = createFakeLockAdapter();
    await saveCampaign(
      { code: 'NUEVA', name: 'Nueva', startsAt: '2026-11-01', endsAt: '2026-12-31' },
      { operationId: 'op-x', lock }
    );
    const second = await setCampaignEnabled(FERIA_CAMPAIGN_ID, false, { operationId: 'op-x', lock });
    expect(second.ok).toBe(false);
    expect(second.error.code).toBe('OPERATION_DUPLICATE');
  });

  it('conserva la instantánea anterior si la escritura por cuota falla', async () => {
    seedFull();
    const before = localStorage.getItem(SNAPSHOT_KEY);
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
      result = await saveCampaign({
        code: 'NUEVA',
        name: 'Nueva',
        startsAt: '2026-11-01',
        endsAt: '2026-12-31'
      });
    } finally {
      globalThis.localStorage = real;
    }
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('STORAGE_QUOTA');
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBe(before);
  });

  it('devuelve LOCK_UNAVAILABLE sin Web Locks cuando no se permite el modo degradado', async () => {
    seedFull();
    restoreDegraded();
    await expect(withCommercialLock(() => 1)).rejects.toMatchObject({ code: 'LOCK_UNAVAILABLE' });
    const result = await saveCampaign({
      code: 'NUEVA',
      name: 'Nueva',
      startsAt: '2026-11-01',
      endsAt: '2026-12-31'
    });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('LOCK_UNAVAILABLE');
    restoreDegraded = enableDegradedLock(true);
  });

  it('serializa dos escritores con el adaptador de bloqueo', async () => {
    seedFull();
    const lock = createFakeLockAdapter();
    const [a, b] = await Promise.all([
      setCampaignEnabled(FERIA_CAMPAIGN_ID, false, { lock }),
      setCampaignEnabled(FERIA_CAMPAIGN_ID, true, { lock })
    ]);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(readCommercialSnapshotRaw().revision).toBe(2);
  });
});

describe('Catálogo de campañas', () => {
  it('crea una campaña con beneficios y conserva IDs al editar', async () => {
    seedCommercialSnapshot();
    const created = await saveCampaign(
      {
        code: 'feria',
        name: 'Feria',
        startsAt: '2026-11-01',
        endsAt: '2026-12-31',
        benefits: [
          { ...makeTeamBenefit(), campaignId: undefined, id: undefined },
          { ...makeBenefits()[1], campaignId: undefined, id: undefined }
        ]
      },
      { operationId: 'create' }
    );
    expect(created.ok).toBe(true);
    const campaign = loadCampaigns()[0];
    expect(campaign.code).toBe('FERIA');
    expect(campaign.id).toMatch(/^cmp_/);
    const benefits = loadBenefits();
    expect(benefits).toHaveLength(2);
    const ids = benefits.map((benefit) => benefit.id);

    const edited = await saveCampaign({ ...campaign, name: 'Feria actualizada' }, { operationId: 'edit' });
    expect(edited.ok).toBe(true);
    expect(loadCampaigns()[0].id).toBe(campaign.id);
    expect(loadBenefits().map((benefit) => benefit.id)).toEqual(ids);
    expect(loadCampaigns()[0].version).toBe(2);
  });

  it('rechaza código duplicado normalizado y conserva el registro anterior', async () => {
    seedFull();
    const before = loadCampaigns()[0];
    const result = await saveCampaign({
      code: ' feria ',
      name: 'Duplicada',
      startsAt: '2026-11-01',
      endsAt: '2026-12-31'
    });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('CAMPAIGN_CODE_DUPLICATE');
    expect(loadCampaigns()[0]).toEqual(before);
  });

  it('desactiva sin borrar historial y no altera los beneficios', async () => {
    seedFull();
    const before = loadCampaigns()[0];
    const result = await setCampaignEnabled(FERIA_CAMPAIGN_ID, false);
    expect(result.ok).toBe(true);
    const after = loadCampaigns()[0];
    expect(after.enabled).toBe(false);
    expect(after.code).toBe(before.code);
    expect(loadBenefits()).toHaveLength(3);
  });
});

describe('Obtención de beneficios', () => {
  it('canjea un código vigente registrando la obtención', async () => {
    seedFull();
    const result = await redeemBenefitCode(
      { entityId: CLIENT_PROSPECTO_ID, code: 'feria-5000' },
      { operationId: 'redeem-1' }
    );
    expect(result.ok).toBe(true);
    expect(result.result.participation.entityId).toBe(CLIENT_PROSPECTO_ID);
    expect(result.result.participation.benefitId).toBe(BONUS_BENEFIT_ID);
    expect(loadParticipations()).toHaveLength(1);
    expect(loadUsages()).toHaveLength(0);
  });

  it('rechaza código inexistente y no altera el monto de la oportunidad', async () => {
    seedFull({ documents: [makeOpportunity()] });
    const result = await redeemBenefitCode({ entityId: CLIENT_PROSPECTO_ID, code: 'NO-EXISTE' });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('BENEFIT_NOT_FOUND');
    expect(loadDocuments()[0].totalAmount).toBe(120000);
  });

  it('participa con un resultado determinista y devuelve el mismo al repetir la operación', async () => {
    seedFull();
    const lock = createFakeLockAdapter();
    const first = await participateDynamic(
      { entityId: CLIENT_PROSPECTO_ID, benefitId: DYNAMIC_BENEFIT_ID, random: 0.95 },
      { operationId: 'dynamic-1', lock }
    );
    expect(first.ok).toBe(true);
    expect(first.result.outcome.outcomeId).toBe('out_none');
    expect(first.result.participation.outcomeId).toBe('out_none');
    const revision = first.revision;
    const second = await participateDynamic(
      { entityId: CLIENT_PROSPECTO_ID, benefitId: DYNAMIC_BENEFIT_ID, random: 0.1 },
      { operationId: 'dynamic-1', lock }
    );
    expect(second.duplicate).toBe(true);
    expect(second.result.outcome.outcomeId).toBe('out_none');
    expect(readCommercialSnapshotRaw().revision).toBe(revision);
    expect(loadParticipations()).toHaveLength(1);
  });

  it('rechaza una segunda participación cuando el límite es uno', async () => {
    seedFull();
    await participateDynamic(
      { entityId: CLIENT_PROSPECTO_ID, benefitId: DYNAMIC_BENEFIT_ID, random: 0.1 },
      { operationId: 'd1' }
    );
    const second = await participateDynamic(
      { entityId: CLIENT_PROSPECTO_ID, benefitId: DYNAMIC_BENEFIT_ID, random: 0.1 },
      { operationId: 'd2' }
    );
    expect(second.ok).toBe(false);
    expect(second.error.code).toBe('PARTICIPATION_LIMIT_REACHED');
    expect(loadParticipations()).toHaveLength(1);
  });
});

describe('Oportunidad comercial, reservas y consumo', () => {
  function opportunityPayload(overrides = {}) {
    return {
      document: {
        ...makeOpportunity({ status: 'Nueva', totalAmount: 120000 }),
        ...overrides
      },
      lines: makeLines('doc_feria'),
      selection: {
        discounts: [
          {
            id: 'dsc_equipos',
            benefitId: TEAM_BENEFIT_ID,
            source: 'campana',
            scope: 'partida',
            lineId: 'lin_compresores',
            type: 'porcentaje',
            value: 10,
            priority: 1
          }
        ]
      }
    };
  }

  it('escribe documento, partidas, descuentos y uso reservado en una sola operación', async () => {
    seedFull();
    const result = await saveOpportunityCommercial(opportunityPayload(), { operationId: 'save-1' });
    expect(result.ok).toBe(true);
    const document_ = loadDocuments()[0];
    expect(document_.baseAmount).toBe(120000);
    expect(document_.totalAmount).toBe(110000);
    expect(loadLines(document_.id)).toHaveLength(2);
    expect(loadDiscounts(document_.id)).toHaveLength(1);
    const usages = loadUsages();
    expect(usages).toHaveLength(1);
    expect(usages[0].state).toBe('reservado');
    expect(usages[0].amount).toBe(10000);
    expect(loadDiscounts(document_.id)[0].conditionsSnapshot.benefit.id).toBe(TEAM_BENEFIT_ID);
  });

  it('rechaza una línea inválida sin escribir', async () => {
    seedFull();
    const before = localStorage.getItem(SNAPSHOT_KEY);
    const result = await saveOpportunityCommercial({
      document: makeOpportunity(),
      lines: [{ id: 'l', description: '', quantity: 0, unitPrice: -1 }],
      selection: { discounts: [] }
    });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('LINE_INVALID');
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBe(before);
  });

  it('libera una reserva y conserva la participación', async () => {
    seedFull({ participations: [] });
    await saveOpportunityCommercial(opportunityPayload(), { operationId: 'save-release' });
    const usage = loadUsages()[0];
    const released = await releaseBenefit({ usageId: usage.id });
    expect(released.ok).toBe(true);
    expect(loadUsages()[0].state).toBe('liberado');
    expect(loadUsages()[0].releasedAt).toBeTruthy();
  });

  it('consume todas las reservas al cerrar y no las repone al borrar', async () => {
    seedFull({ documents: [makeOpportunity({ status: 'Negociación' })] });
    const payload = opportunityPayload();
    payload.document = { ...payload.document, status: 'Negociación' };
    const saved = await saveOpportunityCommercial(payload, { operationId: 'save-close' });
    expect(saved.ok).toBe(true);
    const documentId = saved.result.document.id;
    const closed = await closeOpportunity({ documentId, to: 'Ganada' });
    expect(closed.ok).toBe(true);
    expect(loadUsages()[0].state).toBe('consumido');
    expect(loadUsages()[0].consumedAt).toBeTruthy();
    await deleteOpportunityCommercial(documentId);
    expect(loadUsages()[0].state).toBe('consumido');
    expect(loadDocuments()).toHaveLength(0);
  });

  it('libera reservas al borrar una oportunidad abierta', async () => {
    seedFull();
    const saved = await saveOpportunityCommercial(opportunityPayload(), { operationId: 'save-open' });
    await deleteOpportunityCommercial(saved.result.document.id);
    expect(loadUsages()[0].state).toBe('liberado');
    expect(loadLines()).toHaveLength(0);
    expect(loadDiscounts()).toHaveLength(0);
  });

  it('rechaza cambios económicos en una oportunidad ganada', async () => {
    seedFull({ documents: [makeOpportunity({ status: 'Negociación' })] });
    const payload = opportunityPayload();
    payload.document = { ...payload.document, status: 'Negociación' };
    const saved = await saveOpportunityCommercial(payload, { operationId: 'save-closed' });
    expect(saved.ok).toBe(true);
    const documentId = saved.result.document.id;
    const closed = await closeOpportunity({ documentId, to: 'Ganada' });
    expect(closed.ok).toBe(true);
    const result = await saveOpportunityCommercial(
      {
        document: { ...loadDocuments()[0], totalAmount: 1 },
        lines: loadLines(documentId).map((line) => ({ ...line, unitPrice: 1 })),
        selection: { discounts: [] }
      },
      { operationId: 'save-closed-2' }
    );
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('CLOSED_OPPORTUNITY');
  });

  it('con un único cupo solo una de dos operaciones paralelas confirma la reserva', async () => {
    seedFull({
      benefits: [makeTeamBenefit({ limits: { total: 1, perClient: null, maxParticipationsPerClient: null } })],
      campaigns: makeCampaigns()
    });
    const lock = createFakeLockAdapter();
    const base = opportunityPayload();
    const first = { ...base, document: { ...base.document, id: 'doc_a', folio: 6001 } };
    const second = { ...base, document: { ...base.document, id: 'doc_b', folio: 6002 } };
    const [a, b] = await Promise.all([
      saveOpportunityCommercial(first, { lock, operationId: 'a' }),
      saveOpportunityCommercial(second, { lock, operationId: 'b' })
    ]);
    const confirmed = [a, b].filter((result) => result.ok);
    expect(confirmed).toHaveLength(1);
    expect(loadUsages().filter((usage) => usage.state === 'reservado')).toHaveLength(1);
  });
});

describe('Baja de cliente con usos y participaciones', () => {
  it('libera reservas, conserva consumos con entityDeleted y no reactiva al restaurar', () => {
    seedFull({
      documents: [makeOpportunity()],
      usages: [
        {
          id: 'use_reserved',
          operationId: 'op-r',
          entityId: CLIENT_PROSPECTO_ID,
          benefitId: TEAM_BENEFIT_ID,
          participationId: null,
          documentId: 'doc_feria',
          lineId: 'lin_compresores',
          discountId: null,
          state: 'reservado',
          amount: 1000,
          reservedAt: '2026-11-10T10:00:00.000Z',
          consumedAt: null,
          releasedAt: null,
          entityDeleted: false
        },
        {
          id: 'use_consumed',
          operationId: 'op-c',
          entityId: CLIENT_PROSPECTO_ID,
          benefitId: TEAM_BENEFIT_ID,
          participationId: null,
          documentId: 'doc_feria',
          lineId: 'lin_servicio',
          discountId: null,
          state: 'consumido',
          amount: 1000,
          reservedAt: '2026-11-10T10:00:00.000Z',
          consumedAt: '2026-11-11T10:00:00.000Z',
          releasedAt: null,
          entityDeleted: false
        }
      ],
      participations: [
        {
          id: 'par_1',
          operationId: 'op-p',
          entityId: CLIENT_PROSPECTO_ID,
          campaignId: FERIA_CAMPAIGN_ID,
          benefitId: BONUS_BENEFIT_ID,
          mechanism: 'codigo',
          outcomeId: null,
          resultLabel: 'Bono oportunidad',
          createdAt: '2026-11-10T10:00:00.000Z'
        }
      ]
    });

    const entry = moveEntityToTrash('ent_prospecto');
    const usages = loadUsages();
    expect(loadEntities()).toHaveLength(1);
    expect(usages.find((usage) => usage.id === 'use_reserved').state).toBe('liberado');
    expect(usages.find((usage) => usage.id === 'use_consumed').state).toBe('consumido');
    expect(usages.every((usage) => usage.entityDeleted === true)).toBe(true);
    expect(loadParticipations()[0].entityId).toBe(CLIENT_PROSPECTO_ID);

    restoreFromTrash(entry.id);
    expect(loadUsages()).toHaveLength(2);
    expect(loadUsages().find((usage) => usage.id === 'use_reserved').state).toBe('liberado');
    expect(loadParticipations()).toHaveLength(1);

    purgeTrashEntry(entry.id);
    expect(loadEntities()).toHaveLength(2);
    expect(loadUsages()).toHaveLength(2);
    expect(loadParticipations()[0].entityId).toBe(CLIENT_PROSPECTO_ID);
  });
});

describe('Migración v4 → v5', () => {
  it('describe la migración y no la aplica sin confirmación', () => {
    localStorage.setItem(ENTITIES_KEY, JSON.stringify([makeClientProspecto()]));
    const plan = requestMigrationV5();
    expect(plan.requiresConfirmation).toBe(true);
    expect(plan.to).toBe(SCHEMA_VERSION);
    expect(localStorage.getItem(SNAPSHOT_KEY)).toBeNull();
  });

  it('aplica con respaldo, crea una partida histórica y es idempotente', async () => {
    localStorage.setItem(ENTITIES_KEY, JSON.stringify([makeClientProspecto()]));
    localStorage.setItem(DOCUMENTS_KEY, JSON.stringify([makeOpportunity({ totalAmount: 0 })]));
    localStorage.setItem(SCHEMA_KEY, JSON.stringify({ schemaVersion: 4 }));

    const first = await applyMigrationV5();
    expect(first.ok).toBe(true);
    expect(first.alreadyMigrated).toBe(false);
    expect(localStorage.getItem(BACKUP_V4_KEY)).toBeTruthy();
    const raw = readCommercialSnapshotRaw();
    expect(raw.schemaVersion).toBe(5);
    expect(raw.lines).toHaveLength(1);
    expect(raw.lines[0].description).toBe('Monto histórico de la oportunidad');
    expect(raw.lines[0].unitPrice).toBe(0);
    expect(raw.documents[0].baseAmount).toBe(0);

    const second = await applyMigrationV5();
    expect(second.alreadyMigrated).toBe(true);
    expect(readCommercialSnapshotRaw().lines).toHaveLength(1);
  });
});
