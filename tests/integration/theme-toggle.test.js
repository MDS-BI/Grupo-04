import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles.css'), 'utf8');
let dom;

function cssRule(selector) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const pattern = /([^{}]+)\{([^}]*)\}/g;
  const rules = [];
  let match = pattern.exec(source);
  while (match) {
    if (
      match[1]
        .split(',')
        .map((item) => item.trim())
        .includes(selector)
    )
      rules.push(match[2]);
    match = pattern.exec(source);
  }
  return rules.join('\n');
}

async function bootWithStorage(storedTheme, storageFailure = false) {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  const storage = dom.window.localStorage;
  if (storedTheme !== undefined) storage.setItem('crm:theme', storedTheme);
  globalThis.localStorage = storageFailure
    ? new Proxy(storage, {
        get(target, property) {
          if (property === 'getItem') {
            return (key) => {
              if (key === 'crm:theme') throw new Error('unavailable');
              return target.getItem(key);
            };
          }
          if (property === 'setItem') {
            return (key, value) => {
              if (key === 'crm:theme') throw new Error('unavailable');
              return target.setItem(key, value);
            };
          }
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        }
      })
    : storage;
  vi.resetModules();
  await import('../../src/app.js').then(({ boot }) => boot());
}

beforeEach(async () => {
  vi.resetModules();
  await bootWithStorage();
});

afterEach(() => {
  dom.window.close();
});

describe('theme selector', () => {
  it('defaults to dark and updates/persists the selected theme without reloading', () => {
    expect(document.documentElement.dataset.theme).toBe('dark');
    const selector = document.querySelector('#theme-selector');
    const light = selector.querySelector('[data-theme-option="light"]');
    const dark = selector.querySelector('[data-theme-option="dark"]');

    expect(selector.getAttribute('role')).toBe('group');
    expect(selector.getAttribute('aria-label')).toBe('Tema de la interfaz');
    expect(light.getAttribute('aria-pressed')).toBe('false');
    expect(dark.getAttribute('aria-pressed')).toBe('true');

    light.click();

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(globalThis.localStorage.getItem('crm:theme')).toBe('light');
    expect(light.getAttribute('aria-pressed')).toBe('true');
    expect(dark.getAttribute('aria-pressed')).toBe('false');
    expect(document.activeElement).toBe(light);
  });

  it('uses the stored value on boot and leaves a working selector when storage is unavailable', async () => {
    dom.window.close();
    await bootWithStorage('light');
    expect(document.documentElement.dataset.theme).toBe('light');

    dom.window.close();
    await bootWithStorage(undefined, true);

    expect(document.documentElement.dataset.theme).toBe('dark');
    const light = document.querySelector('[data-theme-option="light"]');
    light.click();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(light.getAttribute('aria-pressed')).toBe('true');
  });

  it('rejects invalid stored values and never changes commercial storage during repeated toggles', async () => {
    dom.window.close();
    await bootWithStorage('system');
    expect(document.documentElement.dataset.theme).toBe('dark');

    globalThis.localStorage.setItem('erp_base_module:schemaVersion', '{"schemaVersion":5}');
    globalThis.localStorage.setItem('erp_base_module:entities', 'unchanged');
    const commercialKeys = [...Array(globalThis.localStorage.length).keys()]
      .map((index) => globalThis.localStorage.key(index))
      .filter((key) => key !== 'crm:theme')
      .sort();
    const commercialValues = commercialKeys.map((key) => globalThis.localStorage.getItem(key));

    for (let index = 0; index < 10; index += 1) {
      document.querySelector(`[data-theme-option="${index % 2 === 0 ? 'light' : 'dark'}"]`).click();
    }

    expect(globalThis.localStorage.getItem('crm:theme')).toBe('dark');
    expect(commercialKeys).toEqual(
      [...Array(globalThis.localStorage.length).keys()]
        .map((index) => globalThis.localStorage.key(index))
        .filter((key) => key !== 'crm:theme')
        .sort()
    );
    expect(commercialKeys.map((key) => globalThis.localStorage.getItem(key))).toEqual(commercialValues);
  });

  it('uses active-theme tokens for overlays, banners, campaign cards, and board columns', () => {
    expect(cssRule('.overlay')).toMatch(/background:\s*var\(--surface\)/);
    expect(cssRule('.overlay')).toMatch(/color:\s*var\(--text\)/);
    expect(cssRule('.storage-warning')).toMatch(/background:\s*var\(--warning-soft\)/);
    expect(cssRule('.config-error')).toMatch(/background:\s*var\(--danger-soft\)/);
    expect(cssRule('.campaign-card')).toMatch(/background:\s*var\(--surface\)/);
    expect(cssRule('.commercial-column')).toMatch(/background:\s*var\(--board-column\)/);
    expect(cssRule('::selection')).toMatch(/background:\s*var\(--accent-soft\)/);
  });
});
