import test from 'node:test';
import assert from 'node:assert/strict';
import { applyThemeToElement, getThemeLabel, resolveDarkModeFlag } from './theme';

test('resolveDarkModeFlag normalizes booleans, strings, and fallbacks', () => {
  assert.equal(resolveDarkModeFlag(true), true);
  assert.equal(resolveDarkModeFlag(false), false);
  assert.equal(resolveDarkModeFlag('dark'), true);
  assert.equal(resolveDarkModeFlag('light'), false);
  assert.equal(resolveDarkModeFlag(undefined, false), false);
  assert.equal(resolveDarkModeFlag(null, true), true);
});

test('getThemeLabel maps darkMode boolean to light or dark', () => {
  assert.equal(getThemeLabel(false), 'light');
  assert.equal(getThemeLabel(true), 'dark');
});

test('applyThemeToElement toggles dark class and updates colorScheme', () => {
  const classes = new Set<string>();
  const mockRoot = {
    classList: {
      toggle(token: string, force?: boolean) {
        const shouldAdd = force ?? !classes.has(token);
        if (shouldAdd) {
          classes.add(token);
        } else {
          classes.delete(token);
        }
        return shouldAdd;
      },
    },
    style: { colorScheme: '' },
  };

  applyThemeToElement(mockRoot, true);
  assert.equal(classes.has('dark'), true);
  assert.equal(mockRoot.style.colorScheme, 'dark');

  applyThemeToElement(mockRoot, false);
  assert.equal(classes.has('dark'), false);
  assert.equal(mockRoot.style.colorScheme, 'light');
});
