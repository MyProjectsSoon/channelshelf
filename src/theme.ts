/** Display modes. Saved per device (a phone may want Black while the PC stays Light). */
export const THEMES = [
  { id: 'system', label: 'System', hint: 'Legal pad by day, chalkboard by night' },
  { id: 'light', label: 'Light', hint: 'Yellow legal pad' },
  { id: 'dark', label: 'Dark', hint: 'Chalkboard in a wood frame' },
  { id: 'black', label: 'Black', hint: 'Night pad, pure black for OLED' },
  { id: 'sepia', label: 'Sepia', hint: 'Aged parchment notebook' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

const KEY = 'channelshelf-theme';
/** Browser toolbar color per resolved theme; matches the leather/wood top bar (--leather) in styles.css. */
const BAR: Record<Exclude<ThemeId, 'system'>, string> = {
  light: '#7b4a29', dark: '#6f4828', black: '#000000', sepia: '#5c2a1d',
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
