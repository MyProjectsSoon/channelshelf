import {
  arrayRemove,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
  type FirestoreError,
  type WriteBatch,
} from 'firebase/firestore';
import type { Category, Channel, Folder, SyncMeta } from '../types';
import { emptyState, sortCategories, sortFolders, type Store, type StoreState } from './store';
import { statusForCategories } from '../sync/diff';
import { definedOnly, planCategoryRestore, planFolderRestore } from './organize';

const BATCH_LIMIT = 450;

async function inBatches<T>(db: Firestore, items: T[], apply: (b: WriteBatch, item: T) => void) {
  for (let i = 0; i < items.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    items.slice(i, i + BATCH_LIMIT).forEach((item) => apply(batch, item));
    await batch.commit();
  }
}

export function createFirestoreStore(db: Firestore, uid: string): Store {
  const root = `users/${uid}`;
  const catCol = collection(db, root, 'categories');
  const chCol = collection(db, root, 'channels');
  const folderCol = collection(db, root, 'folders');
  const metaDoc = doc(db, root, 'meta', 'sync');
  let channelsCache: Record<string, Channel> = {};
  let categoriesCache: Category[] = [];

  return {
    watch(cb) {
      const state: StoreState = { ...emptyState };
      const loaded = { cat: false, ch: false, meta: false, folders: false };
      const emit = () => {
        state.ready = loaded.cat && loaded.ch && loaded.meta && loaded.folders;
        cb({ ...state });
      };
      const onError = (e: FirestoreError) => {
        console.error('Firestore listener failed', e);
        state.loadError =
          e.code === 'permission-denied'
            ? 'Firestore refused access (permission denied). Deploy the security rules: firebase deploy --only firestore:rules'
            : `Couldn't load your data from Firestore: ${e.message}`;
        emit();
      };
      const unsubs = [
        onSnapshot(catCol, (snap) => {
          state.categories = categoriesCache = sortCategories(
            snap.docs.map((d) => ({ ...(d.data() as Omit<Category, 'id'>), id: d.id })),
          );
          loaded.cat = true;
          emit();
        }, onError),
        onSnapshot(folderCol, (snap) => {
          state.folders = sortFolders(snap.docs.map((d) => ({ ...(d.data() as Omit<Folder, 'id'>), id: d.id })));
          loaded.folders = true;
          emit();
        }, onError),
        onSnapshot(chCol, (snap) => {
          const map: Record<string, Channel> = {};
          snap.docs.forEach((d) => (map[d.id] = { ...(d.data() as Channel), id: d.id }));
          state.channels = channelsCache = map;
          loaded.ch = true;
          emit();
        }, onError),
        onSnapshot(metaDoc, (snap) => {
          state.meta = snap.exists() ? (snap.data() as SyncMeta) : null;
          loaded.meta = true;
          emit();
        }, onError),
      ];
      return () => unsubs.forEach((u) => u());
    },

    async addCategory(name, color, folderId = null) {
      const ref = doc(catCol);
      await setDoc(ref, { name, color, emoji: null, folderId, order: Date.now(), createdAt: Date.now() });
      return ref.id;
    },

    async updateCategory(id, patch) {
      await updateDoc(doc(catCol, id), patch);
    },

    async reorderCategories(ids) {
      await inBatches(db, ids, (b, id) => b.update(doc(catCol, id), { order: ids.indexOf(id) }));
    },

    async moveCategory(id, folderId, ids) {
      await inBatches(db, ids.map((cid, i) => [cid, i] as const), (b, [cid, i]) =>
        b.update(doc(catCol, cid), cid === id ? { order: i, folderId } : { order: i }),
      );
    },

    async deleteCategory(id) {
      const affected = Object.values(channelsCache).filter((c) => c.categoryIds.includes(id));
      await inBatches(db, affected, (b, c) => {
        const remaining = c.categoryIds.filter((x) => x !== id);
        b.update(doc(chCol, c.id), {
          categoryIds: arrayRemove(id),
          ...(c.status === 'categorized' ? { status: statusForCategories(remaining) } : {}),
        });
      });
      const batch = writeBatch(db);
      batch.delete(doc(catCol, id));
      await batch.commit();
    },

    async restoreCategory(snap) {
      const { id, ...rest } = snap.category;
      // Category first, so channels never point at a category that doesn't exist yet.
      await setDoc(doc(catCol, id), definedOnly(rest));
      const patches = planCategoryRestore(snap, channelsCache);
      await inBatches(db, patches, (b, p) => b.update(doc(chCol, p.id), p.patch));
    },

    async addFolder(name) {
      const ref = doc(folderCol);
      await setDoc(ref, { name, order: Date.now(), createdAt: Date.now() });
      return ref.id;
    },

    async updateFolder(id, patch) {
      await updateDoc(doc(folderCol, id), patch);
    },

    async reorderFolders(ids) {
      await inBatches(db, ids, (b, id) => b.update(doc(folderCol, id), { order: ids.indexOf(id) }));
    },

    async deleteFolder(id) {
      const inside = categoriesCache.filter((c) => c.folderId === id);
      await inBatches(db, inside, (b, c) => b.update(doc(catCol, c.id), { folderId: null }));
      const batch = writeBatch(db);
      batch.delete(doc(folderCol, id));
      await batch.commit();
    },

    async restoreFolder(snap) {
      const { id, ...rest } = snap.folder;
      await setDoc(doc(folderCol, id), definedOnly(rest));
      const back = planFolderRestore(snap, categoriesCache);
      await inBatches(db, back, (b, cid) => b.update(doc(catCol, cid), { folderId: id }));
    },

    async putChannels(channels) {
      await inBatches(db, channels, (b, c) => b.set(doc(chCol, c.id), c, { merge: true }));
    },

    async patchChannels(updates) {
      await inBatches(db, updates, (b, u) => b.update(doc(chCol, u.id), u.patch));
    },

    async setMeta(meta) {
      await setDoc(metaDoc, meta, { merge: true });
    },
  };
}
