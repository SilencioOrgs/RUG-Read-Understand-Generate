export type ThemePreference = 'light' | 'dark';

/**
 * Normalizes a persisted or raw dark-mode flag into a strict boolean.
 */
export function resolveDarkModeFlag(raw: unknown, fallback = false): boolean {
  if (typeof raw === 'boolean') return raw;
  if (raw === 'dark' || raw === 'true') return true;
  if (raw === 'light' || raw === 'false') return false;
  return fallback;
}

/**
 * Returns the semantic theme label for a given darkMode boolean.
 */
export function getThemeLabel(darkMode: boolean): ThemePreference {
  return darkMode ? 'dark' : 'light';
}

/**
 * Synchronizes the `.dark` class and native `color-scheme` on a root DOM element.
 */
export function applyThemeToElement(
  root: { classList: { toggle: (token: string, force?: boolean) => boolean }; style: { colorScheme: string } } | null | undefined,
  darkMode: boolean,
): void {
  if (!root) return;
  root.classList.toggle('dark', darkMode);
  root.style.colorScheme = darkMode ? 'dark' : 'light';
}
