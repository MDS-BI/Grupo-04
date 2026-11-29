import { describe, it, expect, beforeEach } from 'vitest';
import { normalizeConfig, userConfig, setActiveConfig } from '../../src/module-config.js';
import { seedDemoData, seedDemoIfEmpty, seedDemo, isDemoKeyValid } from '../../src/demo-seed.js';
import { loadSnapshot, addEntity } from '../../src/storage.js';
import {
  countClients,
  countOpenOpportunities,
  countOpenTickets,
  countOverdueTickets,
  ticketPriorityDistribution,
  averageResolutionHours,
  slaCompliance,
  averageSatisfaction
} from '../../src/crm-metrics.js';

function useCrmProfile() {
  setActiveConfig(normalizeConfig(userConfig).config);
}

beforeEach(() => {
  localStorage.clear();
  useCrmProfile();
});

describe('datos sintéticos de la demo', () => {
  it('crea un conjunto válido de clientes, contactos, oportunidades, actividades y tickets', () => {
    seedDemoData();
    const snapshot = loadSnapshot();

    expect(snapshot.entities).toHaveLength(3);
    expect(snapshot.contacts).toHaveLength(4);
    expect(snapshot.documents).toHaveLength(3);
    expect(snapshot.activities).toHaveLength(4);
    expect(snapshot.tickets).toHaveLength(6);

    expect(countClients(snapshot.entities)).toBe(3);
    expect(countOpenOpportunities(snapshot.documents)).toBe(1);
    expect(snapshot.tickets.every((ticket) => /^TKT-\d{4}-\d{4}$/.test(ticket.folio))).toBe(true);
    expect(snapshot.tickets.every((ticket) => ticket.history.length > 0)).toBe(true);
  });

  it('reproduce la muestra de control del panel de soporte', () => {
    seedDemoData();
    const { tickets } = loadSnapshot();

    expect(countOpenTickets(tickets)).toBe(3);
    expect(countOverdueTickets(tickets, new Date())).toBe(1);
    expect(ticketPriorityDistribution(tickets)).toEqual([
      { priority: 'Alta', count: 2 },
      { priority: 'Media', count: 1 },
      { priority: 'Baja', count: 0 }
    ]);
    expect(averageResolutionHours(tickets)).toBe(80);
    expect(slaCompliance(tickets)).toBe(66.7);
    expect(averageSatisfaction(tickets)).toBe(4);
  });

  it('no vuelve a sembrar cuando el almacenamiento ya tiene datos', () => {
    expect(seedDemoIfEmpty()).toBe(true);
    expect(seedDemoIfEmpty()).toBe(false);
    expect(loadSnapshot().entities).toHaveLength(3);
  });

  it('no siembra si hay una migración de esquema pendiente', () => {
    localStorage.setItem('erp_base_module:schemaVersion', JSON.stringify({ schemaVersion: 3 }));

    expect(seedDemoIfEmpty()).toBe(false);
    expect(localStorage.getItem('erp_base_module:entities')).toBeNull();
  });

  it('reset borra los cambios y vuelve a dejar el conjunto completo', () => {
    seedDemoData();
    addEntity({
      name: 'Cliente agregado a mano',
      code: 'CLI-EXTRA',
      category: 'Prospecto',
      accountOwner: 'Ejecutivo A',
      acquisitionSource: 'Otro'
    });
    expect(loadSnapshot().entities).toHaveLength(4);

    expect(seedDemo({ reset: true })).toBe(true);
    expect(loadSnapshot().entities).toHaveLength(3);
  });

  it('respeta los datos que ya existían en el navegador', () => {
    localStorage.setItem(
      'erp_base_module:entities',
      JSON.stringify([{ id: 'ent_propio', entity_id: 'cli_propio', name: 'Cliente propio', code: 'CLI-PROPIO' }])
    );

    expect(seedDemoIfEmpty()).toBe(false);
    expect(JSON.parse(localStorage.getItem('erp_base_module:entities'))).toHaveLength(1);
  });

  it('solo acepta la clave exacta del acceso a la demo', () => {
    expect(isDemoKeyValid('admin123')).toBe(true);
    expect(isDemoKeyValid('  admin123  ')).toBe(true);
    expect(isDemoKeyValid('admin124')).toBe(false);
    expect(isDemoKeyValid('')).toBe(false);
    expect(isDemoKeyValid(null)).toBe(false);
  });
});
