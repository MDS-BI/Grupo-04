import { describe, expect, it, vi } from 'vitest';
import {
  THEME_KEY,
  DEFAULT_THEME,
  THEME_VALUES,
  resolveTheme,
  toggleTheme,
  readTheme,
  saveTheme,
  applyTheme
} from '../../src/theme.js';

describe('theme preference', () => {
  it('exports the independent key and dark default, and resolves only supported values', () => {
    expect(THEME_KEY).toBe('crm:theme');
    expect(DEFAULT_THEME).toBe('dark');
    expect(THEME_VALUES).toEqual(['dark', 'light']);
    for (const value of ['light', 'dark']) expect(resolveTheme(value)).toBe(value);
    for (const value of [undefined, '', 'LIGHT', 'system', '"light"']) {
      expect(resolveTheme(value)).toBe('dark');
    }
    expect(toggleTheme('dark')).toBe('light');
    expect(toggleTheme('light')).toBe('dark');
    expect(toggleTheme('invalid')).toBe('light');
  });

  it('reads and saves the preference independently from CRM storage', () => {
    const values = new Map();
    const storage = {
      getItem: vi.fn((key) => values.get(key) ?? null),
      setItem: vi.fn((key, value) => values.set(key, value))
    };

    expect(readTheme(storage)).toEqual({ theme: 'dark', source: 'default' });
    saveTheme('light', storage);
    expect(readTheme(storage)).toEqual({ theme: 'light', source: 'stored' });
    expect([...values.entries()]).toEqual([['crm:theme', 'light']]);
  });

  it('falls back to memory when storage fails and reports unsuccessful writes', () => {
    const storage = {
      getItem: () => {
        throw new Error('unavailable');
      },
      setItem: () => {
        throw new Error('unavailable');
      }
    };

    expect(readTheme(storage)).toEqual({ theme: 'dark', source: 'memory' });
    expect(saveTheme('light', storage)).toBe(false);
    expect(saveTheme('light', { setItem: vi.fn() })).toBe(true);
  });

  it('applies the theme and color scheme without writing storage', () => {
    const root = document.createElement('html');
    const theme = applyTheme('light', root);

    expect(theme).toBe('light');
    expect(root.getAttribute('data-theme')).toBe('light');
    expect(root.style.colorScheme).toBe('light');
  });
});
