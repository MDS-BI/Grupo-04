export const THEME_KEY = 'crm:theme';
export const DEFAULT_THEME = 'dark';
export const THEME_VALUES = Object.freeze(['dark', 'light']);

export function resolveTheme(value) {
  return value === 'light' || value === 'dark' ? value : DEFAULT_THEME;
}

export function toggleTheme(theme) {
  return resolveTheme(theme) === 'dark' ? 'light' : 'dark';
}

export function readTheme(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const value = target?.getItem(THEME_KEY);
    if (value === 'light' || value === 'dark') return { theme: value, source: 'stored' };
    return { theme: DEFAULT_THEME, source: 'default' };
  } catch {
    return { theme: DEFAULT_THEME, source: 'memory' };
  }
}

export function saveTheme(theme, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    target?.setItem(THEME_KEY, resolveTheme(theme));
    return Boolean(target);
  } catch {
    return false;
  }
}

export function applyTheme(theme, root = globalThis.document?.documentElement) {
  const resolved = resolveTheme(theme);
  if (!root) return resolved;
  root.setAttribute('data-theme', resolved);
  if (root.style) root.style.colorScheme = resolved;
  return resolved;
}
