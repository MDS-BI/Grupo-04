import { describe, it, expect } from 'vitest';
import {
  countClients,
  countOpenOpportunities,
  sumOpenAmount,
  overdueFollowUps,
  todayContacts,
  closeRate,
  formatCloseRate,
  formatClp,
  stageSummaryBars,
  formatHours,
  formatSatisfaction
} from '../../src/crm-metrics.js';

const TODAY = '2026-11-15';
const YESTERDAY = '2026-11-14';
const TOMORROW = '2026-11-16';

const entities = [
  { entity_id: 'cli_001', category: 'Activo', targetDate: YESTERDAY },
  { entity_id: 'cli_002', category: 'Activo', targetDate: TODAY },
  { entity_id: 'cli_003', category: 'Inactivo', targetDate: YESTERDAY },
  { entity_id: 'cli_004', category: 'Prospecto', targetDate: TOMORROW },
  { entity_id: 'cli_005', category: 'Prospecto' }
];

const documents = [
  { status: 'Negociación', totalAmount: 100000, currency: 'CLP' },
  { status: 'Propuesta', totalAmount: 200000, currency: 'CLP' },
  { status: 'Ganada', totalAmount: 50000, currency: 'CLP' },
  { status: 'Perdida', totalAmount: 75000, currency: 'CLP' }
];

describe('countClients', () => {
  it('counts every client, including prospects and inactive ones', () => {
    expect(countClients(entities)).toBe(5);
    expect(countClients([])).toBe(0);
  });
});

describe('countOpenOpportunities', () => {
  it('counts only Nueva, Contactada, Propuesta and Negociación', () => {
    expect(countOpenOpportunities(documents)).toBe(2);
    expect(
      countOpenOpportunities([
        { status: 'Nueva' },
        { status: 'Contactada' },
        { status: 'Propuesta' },
        { status: 'Negociación' },
        { status: 'Ganada' },
        { status: 'Perdida' }
      ])
    ).toBe(4);
  });

  it('returns zero without opportunities', () => {
    expect(countOpenOpportunities([])).toBe(0);
  });
});

describe('sumOpenAmount', () => {
  it('sums the amount of open opportunities without weighting', () => {
    expect(sumOpenAmount(documents)).toBe(300000);
  });

  it('ignores closed opportunities and invalid amounts', () => {
    expect(
      sumOpenAmount([
        { status: 'Ganada', totalAmount: 999 },
        { status: 'Nueva', totalAmount: 10 }
      ])
    ).toBe(10);
    expect(sumOpenAmount([{ status: 'Nueva', totalAmount: 'no-numérico' }])).toBe(0);
    expect(sumOpenAmount([])).toBe(0);
  });
});

describe('overdueFollowUps', () => {
  it('counts clients with a target date before the local today, excluding Inactivo', () => {
    expect(overdueFollowUps(entities, TODAY)).toBe(1);
  });

  it('does not double count clients and ignores blank or invalid dates', () => {
    const repeated = [
      { entity_id: 'cli_001', category: 'Activo', targetDate: YESTERDAY },
      { entity_id: 'cli_001', category: 'Activo', targetDate: YESTERDAY },
      { entity_id: 'cli_002', category: 'Activo', targetDate: '' }
    ];
    expect(overdueFollowUps(repeated, TODAY)).toBe(1);
  });

  it('excludes inactive clients even when their date is overdue', () => {
    expect(overdueFollowUps([{ category: 'Inactivo', targetDate: YESTERDAY }], TODAY)).toBe(0);
  });
});

describe('todayContacts', () => {
  it('counts clients whose next contact is the local today, excluding Inactivo', () => {
    expect(todayContacts(entities, TODAY)).toBe(1);
    expect(todayContacts([{ category: 'Inactivo', targetDate: TODAY }], TODAY)).toBe(0);
  });

  it('returns zero when no client is scheduled for today', () => {
    expect(todayContacts([{ category: 'Activo', targetDate: YESTERDAY }], TODAY)).toBe(0);
  });
});

describe('closeRate', () => {
  it('calculates won / (won + lost) as a percentage', () => {
    expect(closeRate(documents)).toBe(50);
  });

  it('returns Sin datos when the denominator is zero', () => {
    expect(closeRate([])).toBeNull();
    expect(closeRate([{ status: 'Nueva' }, { status: 'Negociación' }])).toBeNull();
    expect(formatCloseRate(null)).toBe('Sin datos');
  });

  it('formats the percentage for the panel', () => {
    expect(formatCloseRate(50)).toBe('50%');
    expect(formatCloseRate(0)).toBe('0%');
  });
});

describe('formatClp', () => {
  it('formats whole pesos with symbol and thousands separator, without decimals', () => {
    expect(formatClp(0)).toBe('$0');
    expect(formatClp(1234567)).toBe('$1.234.567');
    expect(formatClp(1500000)).toBe('$1.500.000');
  });

  it('normalizes non numeric or invalid values to $0 without NaN or Infinity', () => {
    expect(formatClp(null)).toBe('$0');
    expect(formatClp(undefined)).toBe('$0');
    expect(formatClp('no-es-un-monto')).toBe('$0');
    expect(formatClp(Number.NaN)).toBe('$0');
    expect(formatClp(Number.POSITIVE_INFINITY)).toBe('$0');
    expect(formatClp(-100)).toBe('$0');
    expect(formatClp('')).toBe('$0');
  });

  it('accepts numeric strings and rounds to whole pesos', () => {
    expect(formatClp('2500000')).toBe('$2.500.000');
    expect(formatClp(999.6)).toBe('$1.000');
  });
});

describe('stageSummaryBars', () => {
  const buckets = [
    { status: 'Nueva', count: 1, amount: 3200000 },
    { status: 'Contactada', count: 0, amount: 0 },
    { status: 'Negociación', count: 1, amount: 8500000 },
    { status: 'Ganada', count: 1, amount: 12400000 },
    { status: 'Perdida', count: 1, amount: 1200000 }
  ];

  it('escala cada barra contra el monto máximo y la mayor mide 1', () => {
    const bars = stageSummaryBars(buckets);

    expect(bars).toHaveLength(buckets.length);
    const won = bars.find((bar) => bar.status === 'Ganada');
    expect(won.amount).toBe(12400000);
    expect(won.ratio).toBe(1);
    expect(bars.find((bar) => bar.status === 'Nueva').ratio).toBeCloseTo(3200000 / 12400000, 5);
    expect(bars.find((bar) => bar.status === 'Negociación').ratio).toBeCloseTo(8500000 / 12400000, 5);
    expect(bars.find((bar) => bar.status === 'Contactada').ratio).toBe(0);
    bars.forEach((bar) => expect(bar.ratio).toBeGreaterThanOrEqual(0));
  });

  it('clasifica el resultado por etapa', () => {
    const results = Object.fromEntries(stageSummaryBars(buckets).map((bar) => [bar.status, bar.result]));

    expect(results.Nueva).toBe('open');
    expect(results.Contactada).toBe('open');
    expect(results.Negociación).toBe('open');
    expect(results.Ganada).toBe('won');
    expect(results.Perdida).toBe('lost');
  });

  it('con todos los montos en cero deja todas las barras en 0 sin NaN ni Infinity', () => {
    const bars = stageSummaryBars([
      { status: 'Nueva', count: 2, amount: 0 },
      { status: 'Ganada', count: 1, amount: 0 }
    ]);

    bars.forEach((bar) => {
      expect(bar.ratio).toBe(0);
      expect(Number.isFinite(bar.ratio)).toBe(true);
    });
  });

  it('normaliza montos no numéricos o negativos a 0', () => {
    const bars = stageSummaryBars([
      { status: 'Nueva', amount: -500 },
      { status: 'Ganada', amount: 'no-es-un-monto' },
      { status: 'Perdida', amount: null }
    ]);

    bars.forEach((bar) => {
      expect(bar.amount).toBe(0);
      expect(bar.ratio).toBe(0);
    });
  });

  it('tolera una entrada vacía o inválida', () => {
    expect(stageSummaryBars([])).toEqual([]);
    expect(stageSummaryBars(null)).toEqual([]);
  });
});

describe('formatHours y formatSatisfaction', () => {
  it('muestra las horas con una decimal y unidad', () => {
    expect(formatHours(80)).toBe('80.0 h');
    expect(formatHours(7.25)).toBe('7.3 h');
    expect(formatHours(0)).toBe('0.0 h');
  });

  it('usa Sin datos cuando la cifra no existe', () => {
    expect(formatHours(null)).toBe('Sin datos');
    expect(formatHours(undefined)).toBe('Sin datos');
    expect(formatHours(Number.NaN)).toBe('Sin datos');
    expect(formatSatisfaction(null)).toBe('Sin datos');
  });

  it('muestra la satisfacción sobre la escala de 5 con separador espaciado', () => {
    expect(formatSatisfaction(4)).toBe('4.0 / 5');
    expect(formatSatisfaction(3.5)).toBe('3.5 / 5');
  });
});
