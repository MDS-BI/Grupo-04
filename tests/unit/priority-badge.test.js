import { describe, it, expect } from 'vitest';
import { renderPriorityBadge } from '../../src/components/ui.js';

describe('renderPriorityBadge — pill compartida del Panel y de Tickets', () => {
  it.each([
    ['Alta', 'alta'],
    ['Media', 'media'],
    ['Baja', 'baja']
  ])('pinta %s con la variante %s, etiqueta y conteo', (priority, variant) => {
    const badge = renderPriorityBadge(priority, 3);

    expect(badge.tagName).toBe('SPAN');
    expect(badge.classList.contains('priority-badge')).toBe(true);
    expect(badge.classList.contains(`priority-badge--${variant}`)).toBe(true);
    expect(badge.dataset.priority).toBe(priority);
    expect(badge.querySelector('.priority-badge__label').textContent).toBe(priority);
    expect(badge.querySelector('.priority-badge__count').textContent).toBe('3');
  });

  it('omite el conteo cuando no se recibe, sin inventar un cero', () => {
    const badge = renderPriorityBadge('Media');

    expect(badge.querySelector('.priority-badge__label').textContent).toBe('Media');
    const count = badge.querySelector('.priority-badge__count');
    expect(count).not.toBeNull();
    expect(count.textContent).toBe('');
    expect(count.hidden).toBe(true);
  });

  it('una prioridad desconocida usa texto atenuado y ninguna clase de color de prioridad', () => {
    const badge = renderPriorityBadge('Urgente');

    expect(badge.classList.contains('priority-badge')).toBe(true);
    expect(badge.classList.contains('priority-badge--none')).toBe(true);
    for (const variant of ['alta', 'media', 'baja']) {
      expect(badge.classList.contains(`priority-badge--${variant}`)).toBe(false);
    }
    expect(badge.dataset.priority).toBe('Urgente');
    expect(badge.querySelector('.priority-badge__label').textContent).toBe('Urgente');
  });

  it('sin prioridad muestra un texto neutro en lugar de una etiqueta vacía', () => {
    const badge = renderPriorityBadge('');

    expect(badge.dataset.priority).toBe('');
    expect(badge.classList.contains('priority-badge--none')).toBe(true);
    expect(badge.querySelector('.priority-badge__label').textContent).toBe('Sin prioridad');
  });
});
