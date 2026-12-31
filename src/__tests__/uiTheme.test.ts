// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { UI_THEME_STORAGE_KEY, loadUiTheme, saveUiTheme } from '../utils/uiTheme';

describe('workspace color theme preference', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to Rose Aurora and persists a selected theme', () => {
    expect(loadUiTheme()).toBe('rose-aurora');
    expect(saveUiTheme('mint-blossom')).toBe(true);
    expect(localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe('mint-blossom');
    expect(loadUiTheme()).toBe('mint-blossom');
  });

  it('falls back to Rose Aurora for unknown stored values', () => {
    localStorage.setItem(UI_THEME_STORAGE_KEY, 'dark-mode');
    expect(loadUiTheme()).toBe('rose-aurora');
  });
});
