import type { Category, Channel, SyncMeta } from '../types';
import { sortCategories, type Store, type StoreState } from './store';
import { statusForCategories } from '../sync/diff';

interface Saved {
  categories: Category[];
  channels: Record<string, Channel>;
  meta: SyncMeta | null;
}

/** Browser-only store used by demo mode (no Firebase needed). */
export function createLocalStore(key = 'channelshelf-demo'): Store {
  let data: Saved = { categories: [], channels: {}, meta: null };
  try {
    const raw = localStorage.getItem(key);
    if (raw) data = JSON.parse(raw);
  } catch {
    /* storage unavailable: keep in memory */
  }
  const listeners = new Set<(s: StoreState) => void>();

  const snapshot = (): StoreState => ({
    ready: true,
    categories: sortCategories(data.categories),
    channels: { ...data.channels },
    meta: data.meta,
  });
  const commit = () => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      /* ignore */
    }
    const s = snapshot();
    listeners.forEach((l) => l(s));
  };

  return {
    watch(cb) {
      listeners.add(cb);
      cb(snapshot());
      return () => listeners.delete(cb);
    },
    async addCategory(name, color) {
      const id = Math.random().toString(36).slice(2, 10);
      data.categories.push({ id, name, color, order: Date.now(), createdAt: Date.now() });
      commit();
      return id;
    },
    async updateCategory(id, patch) {
      data.categories = data.categories.map((c) => (c.id === id ? { ...c, ...patch } : c));
      commit();
    },
    async reorderCategories(ids) {
      data.categories = data.categories.map((c) => ({ ...c, order: ids.indexOf(c.id) }));
      commit();
    },
    async deleteCategory(id) {
      data.categories = data.categories.filter((c) => c.id !== id);
      for (const c of Object.values(data.channels)) {
        if (!c.categoryIds.includes(id)) continue;
        c.categoryIds = c.categoryIds.filter((x) => x !== id);
        if (c.status === 'categorized') c.status = statusForCategories(c.categoryIds);
      }
      commit();
    },
    async putChannels(channels) {
      channels.forEach((c) => (data.channels[c.id] = { ...data.channels[c.id], ...c }));
      commit();
    },
    async patchChannels(updates) {
      updates.forEach((u) => {
        if (data.channels[u.id]) data.channels[u.id] = { ...data.channels[u.id], ...u.patch };
      });
      commit();
    },
    async setMeta(meta) {
      data.meta = { ...(data.meta ?? { lastSyncAt: 0, initialImportDone: false, initialImportAt: 0 }), ...meta };
      commit();
    },
  };
}
