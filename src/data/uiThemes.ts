export const UI_THEME_OPTIONS = [
  { id: 'rose-aurora', label: 'Rose Aurora' },
  { id: 'peach-sunset', label: 'Peach Sunset' },
  { id: 'sky-orchid', label: 'Sky Orchid' },
  { id: 'mint-blossom', label: 'Mint Blossom' },
] as const;

export type UiThemeId = typeof UI_THEME_OPTIONS[number]['id'];
export const DEFAULT_UI_THEME: UiThemeId = 'rose-aurora';
