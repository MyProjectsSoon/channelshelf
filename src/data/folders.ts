import type { Category, Channel, Folder } from '../types';

export interface FolderGroup {
  folder: Folder;
  categories: Category[];
}

/**
 * Splits categories into top-level ones and one group per folder, keeping the given order.
 * A category pointing at a folder that no longer exists counts as top level.
 */
export function groupCategories(categories: Category[], folders: Folder[]) {
  const known = new Set(folders.map((f) => f.id));
  const loose = categories.filter((c) => !c.folderId || !known.has(c.folderId));
  const groups: FolderGroup[] = folders.map((folder) => ({
    folder,
    categories: categories.filter((c) => c.folderId === folder.id),
  }));
  return { loose, groups };
}

/** Subscribed channels in any of the given categories, each listed once, sorted by title. */
export function channelsInCategories(channels: Record<string, Channel>, categoryIds: string[]): Channel[] {
  const ids = new Set(categoryIds);
  return Object.values(channels)
    .filter((c) => c.status !== 'unsubscribed' && c.categoryIds.some((id) => ids.has(id)))
    .sort((a, b) => a.title.localeCompare(b.title));
}
