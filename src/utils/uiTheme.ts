import { DEFAULT_UI_THEME, UI_THEME_OPTIONS, type UiThemeId } from '../data/uiThemes';

export const UI_THEME_STORAGE_KEY = 'archslide:ui-theme';

export function loadUiTheme(): UiThemeId {
  try {
    const stored = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    return UI_THEME_OPTIONS.find((theme) => theme.id === stored)?.id ?? DEFAULT_UI_THEME;
  } catch {
    return DEFAULT_UI_THEME;
  }
}

export function saveUiTheme(theme: UiThemeId): boolean {
  try {
    window.localStorage.setItem(UI_THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}
