import type { YouTubeApi } from '../api/youtube';
import type { Subscription, Video } from '../types';

/** Fake YouTube used by demo mode so the whole app can be tried without a Google account. */
const NAMES = [
  'Pixel Kitchen', 'Orbit Lab', 'Daily Lift', 'Synth Garage', 'Trail Notes', 'Code Bench',
  'Ink & Brush', 'Market Pulse', 'Tiny Garden', 'Retro Bytes', 'Chess Corner', 'Night Sky Club',
];
const EXTRA = ['Bike Fix Friday', 'Word Nerds', 'Fold Studio', 'Deep Sea Log', 'Bread Science', 'Pocket Robots'];
const HUES = [4, 38, 210, 150, 270, 330, 188, 60, 100, 18, 240, 290];

function avatar(name: string, i: number): string {
  const letters = name.split(' ').map((w) => w[0]).join('').slice(0, 2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88"><rect width="88" height="88" fill="hsl(${HUES[i % HUES.length]} 60% 45%)"/><text x="44" y="56" font-family="sans-serif" font-size="32" font-weight="700" fill="white" text-anchor="middle">${letters}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function thumbnail(i: number, j: number): string {
  const h = HUES[i % HUES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 55% 40%)"/><stop offset="1" stop-color="hsl(${(h + 40 + j * 15) % 360} 60% 22%)"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><circle cx="${60 + j * 37}" cy="${90 + (j % 3) * 15}" r="${30 + j * 3}" fill="white" opacity=".12"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const TOPICS = ['in 10 minutes', 'explained', 'a full guide', 'what nobody tells you', 'week 12 update', 'Q&A', 'I tried it for 30 days', 'beginner mistakes'];

const KEY = 'channelshelf-demo-subs';
const id = (i: number) => `UCdemo${String(i).padStart(4, '0')}xxxxxxxxxxxx`;

function load(): number[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return NAMES.map((_, i) => i);
}
function save(list: number[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

const ALL = [...NAMES, ...EXTRA];

export function createMockYouTube(): YouTubeApi & { simulateSubscribe(): string | null } {
  let subs = load();
  return {
    async listAllSubscriptions(): Promise<Subscription[]> {
      await new Promise((r) => setTimeout(r, 250));
      return subs.map((i) => ({
        channelId: id(i),
        title: ALL[i],
        description: `${ALL[i]} — a demo channel about ${ALL[i].toLowerCase()}.`,
        thumbnail: avatar(ALL[i], i),
        subscribedAt: new Date(Date.now() - (ALL.length - i) * 86400000 * 9).toISOString(),
      }));
    },
    async listRecentUploads(playlistId: string): Promise<Video[]> {
      await new Promise((r) => setTimeout(r, 120));
      const i = Number(playlistId.slice(6, 10));
      return Array.from({ length: 5 }, (_, j) => ({
        id: `demo-${i}-${j}`,
        title: `${ALL[i].split(' ')[0]} ${TOPICS[(i + j) % TOPICS.length]}`,
        thumbnail: thumbnail(i, j),
        publishedAt: new Date(Date.now() - (j * 3 + (i % 4)) * 3600000 * 7).toISOString(),
        channelId: id(i),
        channelTitle: ALL[i],
      }));
    },
    simulateSubscribe() {
      const next = ALL.findIndex((_, i) => !subs.includes(i));
      if (next < 0) return null;
      subs = [...subs, next];
      save(subs);
      return ALL[next];
    },
  };
}
