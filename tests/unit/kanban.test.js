import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { canTransition, nextStatuses, validateStatusChange } from '../../src/crm-rules.js';
import { stageDistribution } from '../../src/crm-metrics.js';
import { setActiveConfig, userConfig } from '../../src/module-config.js';
import { renderCommercialBoard } from '../../src/components/commercial-board.js';

const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles.css'), 'utf8');

/** Declaraciones de todas las reglas cuyo selector incluye `selector`. */
function cssRule(selector) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = [];
  const pattern = /([^{}]+)\{([^}]*)\}/g;
  let match = pattern.exec(source);
  while (match) {
    const selectors = match[1].split(',').map((item) => item.trim());
    if (selectors.includes(selector)) blocks.push(match[2]);
    match = pattern.exec(source);
  }
  return blocks.join('\n');
}

setActiveConfig(userConfig);

describe('US15 — Kanban editable', () => {
  it('deriva los destinos de canTransition y rechaza saltos', () => {
    expect(nextStatuses('Nueva')).toEqual(['Contactada', 'Perdida']);
    expect(canTransition('Nueva', 'Contactada')).toBe(true);
    expect(canTransition('Nueva', 'Ganada')).toBe(false);
    expect(validateStatusChange('Nueva', 'Ganada').valid).toBe(false);
  });

  it('exige motivo al pasar a Perdida y bloquea estados finales', () => {
    expect(validateStatusChange('Negociación', 'Perdida').valid).toBe(false);
    expect(validateStatusChange('Negociación', 'Perdida', 'Precio').valid).toBe(true);
    expect(nextStatuses('Ganada')).toEqual([]);
    expect(nextStatuses('Perdida')).toEqual([]);
    expect(canTransition('Ganada', 'Nueva')).toBe(false);
  });

  it('recalcula conteos y montos por columna tras mover una oportunidad', () => {
    const documents = [
      { id: 'doc_1', status: 'Nueva', totalAmount: 100000 },
      { id: 'doc_2', status: 'Contactada', totalAmount: 200000 }
    ];
    const before = stageDistribution(documents, ['Nueva', 'Contactada', 'Ganada']);
    expect(before.find((bucket) => bucket.status === 'Nueva')).toMatchObject({ count: 1, amount: 100000 });
    expect(before.find((bucket) => bucket.status === 'Contactada')).toMatchObject({ count: 1, amount: 200000 });

    documents[0].status = 'Contactada';
    const after = stageDistribution(documents, ['Nueva', 'Contactada', 'Ganada']);
    expect(after.find((bucket) => bucket.status === 'Nueva')).toMatchObject({ count: 0, amount: 0 });
    expect(after.find((bucket) => bucket.status === 'Contactada')).toMatchObject({ count: 2, amount: 300000 });
  });
});

describe('US-UI-02 — tarjeta y franja del embudo (005)', () => {
  it('reconstruye la tarjeta como una columna de cuatro bloques sin borde interno', () => {
    const card = cssRule('.commercial-card');
    expect(card).toMatch(/display:\s*flex/);
    expect(card).toMatch(/flex-direction:\s*column/);
    expect(card).toMatch(/gap:\s*var\(--card-gap\)/);
    expect(card).toMatch(/text-align:\s*left/);
    expect(card).toMatch(/padding:\s*(12px|var\(--space-3\))/);
    expect(card).toMatch(/border-radius:\s*(8px|var\(--radius-md\))/);
    expect(card).not.toMatch(/display:\s*grid/);

    const open = cssRule('.commercial-card__open');
    expect(open).toMatch(/(border:\s*(0|none)|border-width:\s*0)/);
    expect(open).toMatch(/background:\s*none/);
    expect(open).toMatch(/padding:\s*0/);
    expect(open).toMatch(/text-align:\s*left/);

    expect(css).toMatch(/overflow-wrap:\s*break-word/);
    expect(css).toMatch(/hyphens:\s*none/);
    expect(css).not.toMatch(/overflow-wrap:\s*anywhere/);
  });

  it('conserva el orden título → cliente → monto → cierre dentro del botón', () => {
    document.body.innerHTML = '<section id="commercial-board"><div id="commercial-columns"></div></section>';
    renderCommercialBoard(
      [{ entity_id: 'cli_001', name: 'Agroindustrial del Sur SpA' }],
      [
        {
          id: 'doc_1',
          entity_id: 'cli_001',
          status: 'Nueva',
          totalAmount: 8500000,
          endDate: '2026-11-30',
          opportunityTitle: 'Compra de compresor'
        }
      ],
      {}
    );

    const open = document.querySelector('.commercial-card__open');
    expect(open).not.toBeNull();
    expect([...open.children].map((node) => node.tagName.toLowerCase())).toEqual(['strong', 'span', 'b', 'small']);
    expect(open.querySelector('strong').textContent).toBe('Compra de compresor');
    expect(open.querySelector('span').textContent).toBe('Agroindustrial del Sur SpA');
    expect(open.querySelector('b').textContent).toContain('8.500.000');
    expect(open.querySelector('small').textContent).toContain('Cierre: 2026-11-30');
    expect(document.querySelectorAll('.commercial-card')).toHaveLength(1);
  });

  it('pinta una franja superior de 3 px por etapa con su token', () => {
    expect(css).toMatch(/--stage-rail:\s*3px/);
    expect(cssRule('.commercial-column')).toMatch(/border-top:\s*var\(--stage-rail\) solid/);

    const rails = [
      ['Nueva', '--stage-open'],
      ['Contactada', '--stage-open'],
      ['Propuesta', '--stage-open'],
      ['Negociación', '--stage-negotiation'],
      ['Ganada', '--stage-won'],
      ['Perdida', '--stage-lost']
    ];
    for (const [status, token] of rails) {
      expect(cssRule(`.commercial-column[data-status='${status}']`)).toMatch(
        new RegExp(`border-top-color:\\s*var\\(${token}\\)`)
      );
    }
  });
});
