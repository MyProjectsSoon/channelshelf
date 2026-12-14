import type { Category, Channel, Folder, SyncMeta } from '../types';
import type { ChannelPatch } from '../sync/diff';
import type { CategorySnapshot, FolderSnapshot } from './organize';

export interface StoreState {
  ready: boolean;
  categories: Category[];
  folders: Folder[];
  channels: Record<string, Channel>;
  meta: SyncMeta | null;
  /** Set when the store can't load (e.g. Firestore rules deny access), so pages don't spin forever. */
  loadError?: string | null;
}

export const emptyState: StoreState = {
  ready: false, categories: [], folders: [], channels: {}, meta: null, loadError: null,
};

export interface Store {
  watch(cb: (s: StoreState) => void): () => void;
  addCategory(name: string, color: string, folderId?: string | null): Promise<string>;
  updateCategory(id: string, patch: Partial<Omit<Category, 'id'>>): Promise<void>;
  reorderCategories(orderedIds: string[]): Promise<void>;
  /** Puts a category in a folder (null = top level) and saves the new order of all categories in one go. */
  moveCategory(id: string, folderId: string | null, orderedIds: string[]): Promise<void>;
  /** Deletes the category and removes it from every channel that had it. */
  deleteCategory(id: string): Promise<void>;
  /** Undo for deleteCategory: recreates the category with the same id and puts it back on its channels. */
  restoreCategory(snapshot: CategorySnapshot): Promise<void>;
  addFolder(name: string): Promise<string>;
  updateFolder(id: string, patch: Partial<Omit<Folder, 'id'>>): Promise<void>;
  reorderFolders(orderedIds: string[]): Promise<void>;
  /** Deletes the folder; its categories move back to the top level (nothing else is lost). */
  deleteFolder(id: string): Promise<void>;
  /** Undo for deleteFolder: recreates the folder with the same id and moves its categories back in. */
  restoreFolder(snapshot: FolderSnapshot): Promise<void>;
  putChannels(channels: Channel[]): Promise<void>;
  patchChannels(updates: ChannelPatch[]): Promise<void>;
  setMeta(meta: Partial<SyncMeta>): Promise<void>;
}

export function sortCategories(list: Category[]): Category[] {
  return [...list].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

export function sortFolders(list: Folder[]): Folder[] {
  return [...list].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}
