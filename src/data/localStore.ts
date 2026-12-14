import type { Category, Channel, Folder, SyncMeta } from '../types';
import { sortCategories, sortFolders, type Store, type StoreState } from './store';
import { statusForCategories } from '../sync/diff';
import { planCategoryRestore, planFolderRestore } from './organize';

interface Saved {
  categories: Category[];
  folders: Folder[];
  channels: Record<string, Channel>;
  meta: SyncMeta | null;
}

const newId = () => Math.random().toString(36).slice(2, 10);

/** Browser-only store used by demo mode (no Firebase needed). */
export function createLocalStore(key = 'channelshelf-demo'): Store {
  let data: Saved = { categories: [], folders: [], channels: {}, meta: null };
  try {
    const raw = localStorage.getItem(key);
    if (raw) data = { ...data, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable: keep in memory */
  }
  data.folders ??= [];
  const listeners = new Set<(s: StoreState) => void>();

  const snapshot = (): StoreState => ({
    ready: true,
    categories: sortCategories(data.categories),
    folders: sortFolders(data.folders),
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
    async addCategory(name, color, folderId = null) {
      const id = newId();
      data.categories.push({ id, name, color, emoji: null, folderId, order: Date.now(), createdAt: Date.now() });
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
    async moveCategory(id, folderId, ids) {
      const pos = new Map(ids.map((x, i) => [x, i]));
      data.categories = data.categories.map((c) => ({
        ...c,
        order: pos.get(c.id) ?? c.order,
        ...(c.id === id ? { folderId } : {}),
      }));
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
    async restoreCategory(snap) {
      for (const p of planCategoryRestore(snap, data.channels)) {
        data.channels[p.id] = { ...data.channels[p.id], ...p.patch };
      }
      data.categories = [...data.categories.filter((c) => c.id !== snap.category.id), { ...snap.category }];
      commit();
    },
    async addFolder(name) {
      const id = newId();
      data.folders.push({ id, name, order: Date.now(), createdAt: Date.now() });
      commit();
      return id;
    },
    async updateFolder(id, patch) {
      data.folders = data.folders.map((f) => (f.id === id ? { ...f, ...patch } : f));
      commit();
    },
    async reorderFolders(ids) {
      data.folders = data.folders.map((f) => ({ ...f, order: ids.indexOf(f.id) }));
      commit();
    },
    async deleteFolder(id) {
      data.folders = data.folders.filter((f) => f.id !== id);
      data.categories = data.categories.map((c) => (c.folderId === id ? { ...c, folderId: null } : c));
      commit();
    },
    async restoreFolder(snap) {
      const back = new Set(planFolderRestore(snap, data.categories));
      data.folders = [...data.folders.filter((f) => f.id !== snap.folder.id), { ...snap.folder }];
      data.categories = data.categories.map((c) => (back.has(c.id) ? { ...c, folderId: snap.folder.id } : c));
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
