import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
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

let dom;
let storage;

function qs(id) {
  return document.getElementById(id);
}

function submitForm(id) {
  qs(id).dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
}

function fill(id, value) {
  const element = qs(id);
  element.value = value;
  element.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  element.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}

function yesterday() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function relativeDay(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function startDom() {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
  globalThis.alert = vi.fn();
  globalThis.confirm = vi.fn(() => true);
  w.scrollTo = vi.fn();
  w.localStorage.clear();
  vi.resetModules();
  const { boot } = await import('../../src/app.js');
  await boot();
  storage = await import('../../src/storage.js');
}

function seedClient(overrides = {}) {
  return storage.addEntity({
    name: 'Empresa Demo 1',
    code: 'CLI-DEMO-003',
    category: 'Activo',
    accountOwner: 'Ejecutivo A',
    acquisitionSource: 'Referido',
    ...overrides
  });
}

function openClientDetail(client) {
  const input = qs('global-search-input');
  input.value = client.code;
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  qs('search-results-list').querySelector('[data-open-entity]').click();
}

function fillActivity(values) {
  fill('activity-type', values.type ?? 'llamada');
  fill('activity-subject', values.subject ?? 'Llamar a compras');
  if (values.owner) fill('activity-owner', values.owner);
  if (values.dueDate) fill('activity-due-date', values.dueDate);
}

beforeEach(async () => {
  await startDom();
});

afterEach(() => {
  dom.window.close();
});

describe('US13 — actividades y tareas', () => {
  it('registra una actividad desde la ficha y la muestra como vencida', () => {
    const client = seedClient();
    openClientDetail(client);
    qs('entity-detail-body').querySelector('[data-new-activity]').click();
    expect(qs('view-activities').hidden).toBe(false);
    expect(qs('activity-entity').value).toBe(client.entity_id);

    fillActivity({ type: 'tarea', subject: 'Llamar a compras', owner: 'Ejecutivo A', dueDate: yesterday() });
    submitForm('activity-form');

    const activities = storage.loadActivities();
    expect(activities).toHaveLength(1);
    expect(activities[0].status).toBe('pendiente');
    expect(qs('activity-list-items').textContent).toContain('Llamar a compras');
    expect(qs('activity-list-items').textContent).toContain('Vencida');
  });

  it('rechaza una tarea sin vencimiento y conserva lo escrito', () => {
    const client = seedClient();
    openClientDetail(client);
    qs('entity-detail-body').querySelector('[data-new-activity]').click();
    fillActivity({ type: 'tarea', owner: 'Ejecutivo A' });
    submitForm('activity-form');

    expect(storage.loadActivities()).toHaveLength(0);
    expect(qs('error-activity-due-date').textContent).toMatch(/vencimiento/i);
    expect(qs('activity-subject').value).toBe('Llamar a compras');
  });

  it('completa, edita y elimina una actividad', () => {
    const client = seedClient();
    const activity = storage.addActivity({
      entityId: client.entity_id,
      type: 'nota',
      subject: 'Nota pendiente',
      owner: 'Ejecutivo A'
    });

    qs('nav-activities').click();
    expect(qs('view-activities').hidden).toBe(false);
    qs('activity-list-items').querySelector('[data-complete-activity]').click();
    expect(storage.loadActivities()[0].status).toBe('completada');
    expect(storage.loadActivities()[0].completedAt).toBeTruthy();

    qs('activity-list-items').querySelector('[data-edit-activity]').click();
    fill('activity-subject', 'Nota editada');
    submitForm('activity-form');
    expect(storage.loadActivities()[0].subject).toBe('Nota editada');
    expect(storage.loadActivities()[0].status).toBe('completada');

    qs('activity-list-items').querySelector('[data-delete-activity]').click();
    expect(storage.loadActivities()).toHaveLength(0);
    expect(activity.id).toBeTruthy();
  });

  it('conserva las actividades del cliente en la papelera al eliminarlo', () => {
    const client = seedClient();
    storage.addActivity({
      entityId: client.entity_id,
      type: 'llamada',
      subject: 'Seguimiento',
      owner: 'Ejecutivo A'
    });
    storage.deleteEntity(client.id);
    const trash = storage.loadTrash();
    expect(trash).toHaveLength(1);
    expect(trash[0].activities).toHaveLength(1);
    expect(storage.loadActivities()).toHaveLength(0);
  });
});

describe('US-UI-05 — badges, acciones y tipos de actividad (005)', () => {
  function seedActivities(client) {
    const completed = storage.addActivity({
      entityId: client.entity_id,
      type: 'reunion',
      subject: 'Reunión anual',
      owner: 'Ejecutivo A',
      dueDate: relativeDay(1)
    });
    storage.completeActivityById(completed.id);
    storage.addActivity({
      entityId: client.entity_id,
      type: 'llamada',
      subject: 'Llamada pendiente',
      owner: 'Ejecutivo A',
      dueDate: relativeDay(1)
    });
    storage.addActivity({
      entityId: client.entity_id,
      type: 'nota',
      subject: 'Nota de hoy',
      owner: 'Ejecutivo A',
      dueDate: relativeDay(0)
    });
    storage.addActivity({
      entityId: client.entity_id,
      type: 'correo',
      subject: 'Correo vencido',
      owner: 'Ejecutivo A',
      dueDate: relativeDay(-1)
    });
    qs('nav-activities').click();
  }

  function itemFor(subject) {
    return [...qs('activity-list-items').children].find((item) => item.textContent.includes(subject));
  }

  it('pinta cada bucket con su variante textual y el badge al final del encabezado', () => {
    seedActivities(seedClient());

    const expectations = [
      ['Reunión anual', 'completada', 'Completada'],
      ['Llamada pendiente', 'pendiente', 'Pendiente'],
      ['Nota de hoy', 'para-hoy', 'Para hoy'],
      ['Correo vencido', 'vencida', 'Vencida']
    ];

    for (const [subject, bucket, label] of expectations) {
      const item = itemFor(subject);
      expect(item).not.toBeUndefined();
      expect(item.dataset.bucket).toBe(bucket);

      const headline = item.querySelector('.client-summary-headline');
      const badge = headline.querySelector('.status-badge');
      expect(badge.classList.contains(`status-badge--${bucket}`)).toBe(true);
      expect(badge.textContent).toBe(label);
      expect(headline.lastElementChild).toBe(badge);
      expect(item.textContent).not.toMatch(/Pendiente.*Vencida|Vencida.*Pendiente/);
      if (bucket === 'vencida') expect(badge.textContent).not.toBe('Pendiente');
    }
  });

  it('jerarquiza las acciones como botones compactos conservando sus data-*', () => {
    seedActivities(seedClient());

    const overdue = itemFor('Correo vencido');
    const complete = overdue.querySelector('[data-complete-activity]');
    const edit = overdue.querySelector('[data-edit-activity]');
    const remove = overdue.querySelector('[data-delete-activity]');

    for (const button of [complete, edit, remove]) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.classList.contains('btn')).toBe(true);
      expect(button.classList.contains('btn-compact')).toBe(true);
    }
    expect(complete.classList.contains('btn-compact--complete')).toBe(true);
    expect(edit.classList.contains('btn-compact--neutral')).toBe(true);
    expect(remove.classList.contains('btn-compact--danger')).toBe(true);

    const completed = itemFor('Reunión anual');
    expect(completed.querySelector('[data-complete-activity]')).toBeNull();
    expect(completed.querySelector('[data-edit-activity]')).not.toBeNull();
    expect(completed.querySelector('[data-delete-activity]')).not.toBeNull();
  });

  it('muestra el tipo capitalizado sin alterar los datos guardados', () => {
    const client = seedClient();
    seedActivities(client);

    expect(itemFor('Reunión anual').textContent).toContain('Reunión');
    expect(itemFor('Llamada pendiente').textContent).toContain('Llamada');
    expect(itemFor('Nota de hoy').textContent).toContain('Nota');
    expect(itemFor('Correo vencido').textContent).toContain('Correo');
    expect(storage.loadActivities().map((activity) => activity.type)).toEqual(['reunion', 'llamada', 'nota', 'correo']);
  });

  it('declara los colores de cada badge y la jerarquía de acciones en CSS', () => {
    expect(cssRule('.client-summary-headline')).toMatch(/justify-content:\s*space-between/);
    expect(cssRule('.client-summary-headline')).toMatch(/align-items:\s*center/);
    expect(cssRule('.inline-actions')).toMatch(/gap:\s*var\(--space-2\)/);

    expect(cssRule('.status-badge--completada')).toMatch(/background:\s*var\(--success-soft\)/);
    expect(cssRule('.status-badge--completada')).toMatch(/color:\s*var\(--success\)/);
    expect(cssRule('.status-badge--completada')).toMatch(/border-color:\s*var\(--success-border\)/);

    for (const variant of ['pendiente', 'para-hoy']) {
      expect(cssRule(`.status-badge--${variant}`)).toMatch(/background:\s*var\(--warning-soft\)/);
      expect(cssRule(`.status-badge--${variant}`)).toMatch(/color:\s*var\(--warning-text\)/);
    }

    expect(cssRule('.status-badge--vencida')).toMatch(/background:\s*var\(--overdue-soft\)/);
    expect(cssRule('.status-badge--vencida')).toMatch(/color:\s*var\(--overdue-text\)/);

    const compact = cssRule('.btn.btn-compact');
    expect(compact).toMatch(/padding:\s*4px 10px/);
    expect(compact).toMatch(/border-radius:\s*6px/);
    expect(compact).toMatch(/font-size:\s*13px/);
    expect(compact).toMatch(/text-decoration:\s*none/);

    expect(cssRule('.btn-compact--complete')).toMatch(/background:\s*var\(--accent-soft\)/);
    expect(cssRule('.btn-compact--neutral')).toMatch(/border-color:\s*var\(--neutral-strong-border\)/);
    expect(cssRule('.btn-compact--danger')).toMatch(/color:\s*var\(--danger\)/);
  });
});
