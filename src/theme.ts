/** Display modes. Saved per device (a phone may want Black while the PC stays Light). */
export const THEMES = [
  { id: 'system', label: 'System', hint: 'Snow by day, Nord by night' },
  { id: 'light', label: 'Light', hint: 'Snow: pale grey tiles' },
  { id: 'dark', label: 'Dark', hint: 'Nord: slate tiles, frost blue' },
  { id: 'black', label: 'Black', hint: 'Pure black for OLED' },
  { id: 'sepia', label: 'Warm', hint: 'Brown-grey tiles, amber' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

const KEY = 'channelshelf-theme';
/** Browser toolbar color per resolved theme; matches the workspace bar (--bar) in styles.css. */
const BAR: Record<Exclude<ThemeId, 'system'>, string> = {
  light: '#c7cfdc', dark: '#242933', black: '#0b0c0f', sepia: '#1d2021',
};

const media = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null);

export function getTheme(): ThemeId {
  try {
    const v = localStorage.getItem(KEY);
    if (v && THEMES.some((t) => t.id === v)) return v as ThemeId;
  } catch {
    /* storage unavailable */
  }
  return 'system';
}

function resolved(theme: ThemeId): Exclude<ThemeId, 'system'> {
  if (theme !== 'system') return theme;
  return media()?.matches ? 'light' : 'dark';
}

export function applyTheme(theme: ThemeId = getTheme()) {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[resolved(theme)]);
}

export function setTheme(theme: ThemeId) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* ignore: still applies for this visit */
  }
  applyTheme(theme);
}

/** Apply the saved theme now and keep the toolbar color right when the device switches light/dark. */
export function initTheme() {
  applyTheme();
  media()?.addEventListener?.('change', () => getTheme() === 'system' && applyTheme('system'));
}
