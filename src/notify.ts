const PREF_KEY = 'channelshelf-notify';

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationsEnabled(): boolean {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  try {
    return localStorage.getItem(PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export async function setNotificationsEnabled(on: boolean): Promise<boolean> {
  try {
    localStorage.setItem(PREF_KEY, on ? 'on' : 'off');
  } catch {
    /* ignore */
  }
  if (!on || !notificationsSupported()) return false;
  if (Notification.permission === 'default') await Notification.requestPermission();
  return Notification.permission === 'granted';
}

/** Shown only when the app is in the background; in the foreground the prompt itself is enough. */
export async function notifyNewChannels(titles: string[]): Promise<void> {
  if (!titles.length || !notificationsEnabled() || !document.hidden) return;
  const title = titles.length === 1 ? 'New subscription' : `${titles.length} new subscriptions`;
  const body =
    titles.length === 1
      ? `${titles[0]} — pick a category`
      : `${titles.slice(0, 3).join(', ')}${titles.length > 3 ? '…' : ''} — pick categories`;
  const options: NotificationOptions = { body, icon: '/icon-192.png', tag: 'new-subs', data: { url: '/' } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, options);
      return;
    }
    // Desktop fallback when no service worker is active (e.g. dev server).
    const n = new Notification(title, options);
    n.onclick = () => window.focus();
  } catch {
    /* Notifications are best-effort. */
  }
}
