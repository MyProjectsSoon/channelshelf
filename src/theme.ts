/** Display modes. Saved per device (a phone may want Black while the PC stays Light). */
export const THEMES = [
  { id: 'system', label: 'System', hint: 'Follows your device' },
  { id: 'light', label: 'Light', hint: 'Bright and neutral' },
  { id: 'dark', label: 'Dark', hint: 'Dim grey' },
  { id: 'black', label: 'Black', hint: 'Pure black, saves battery on OLED' },
  { id: 'sepia', label: 'Sepia', hint: 'Warm paper tones' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

const KEY = 'channelshelf-theme';
/** Browser toolbar color per resolved theme; keep in sync with --bg in styles.css. */
const BAR: Record<Exclude<ThemeId, 'system'>, string> = {
  light: '#f6f6f4', dark: '#111214', black: '#000000', sepia: '#f4ecd8',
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
