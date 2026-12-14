import type { Category, Channel, ChannelStatus, Folder } from '../types';
import { statusForCategories, type ChannelPatch } from '../sync/diff';

/**
 * Pure helpers for organizing: reordering, moving categories between folders, and the snapshots
 * that let a delete be undone. Kept free of React and storage so both stores and the UI share them.
 */

/** Moves `id` to where `overId` is (array-move semantics). Returns `ids` itself when nothing changes. */
export function moveId(ids: string[], id: string, overId: string): string[] {
  const from = ids.indexOf(id);
  const to = ids.indexOf(overId);
  if (from < 0 || to < 0 || from === to) return ids;
  const next = [...ids];
  next.splice(from, 1);
  next.splice(to, 0, id);
  return next;
}

export interface Placement {
  /** Every category id in the new display order. */
  orderedIds: string[];
  /** Folder the moved category ends up in (null = top level). */
  folderId: string | null;
  changed: boolean;
}

type Placeable = Pick<Category, 'id' | 'folderId'>;

/**
 * Where a dragged category lands.
 * - `overId`: the category it was dropped on. It takes that category's spot (and folder). Within the same
 *   folder this behaves like a list move: dragging down lands after the target, dragging up lands before it.
 * - otherwise `folderId`: dropped on a folder (or the top level when null): it goes to the end of that folder.
 * `categories` must be in display order. A category pointing at a folder that no longer exists counts as top level.
 */
export function placeCategory(
  categories: Placeable[],
  folderIds: string[],
  activeId: string,
  target: { overId?: string | null; folderId?: string | null },
): Placement {
  const known = new Set(folderIds);
  const containerOf = (c: Placeable) => (c.folderId && known.has(c.folderId) ? c.folderId : null);
  const byId = new Map(categories.map((c) => [c.id, c]));
  const ids = categories.map((c) => c.id);
  const active = byId.get(activeId);
  if (!active) return { orderedIds: ids, folderId: null, changed: false };
  const from = containerOf(active);
  const over = target.overId ? byId.get(target.overId) : undefined;
  if (over && over.id === activeId) return { orderedIds: ids, folderId: from, changed: false };

  const to = over ? containerOf(over) : target.folderId && known.has(target.folderId) ? target.folderId : null;
  const rest = ids.filter((id) => id !== activeId);
  let at: number;
  if (over) {
    at = rest.indexOf(over.id);
    if (from === to && ids.indexOf(activeId) < ids.indexOf(over.id)) at += 1;
  } else {
    let last = -1;
    rest.forEach((id, i) => {
      if (containerOf(byId.get(id)!) === to) last = i;
    });
    at = last === -1 ? rest.length : last + 1;
  }
  const orderedIds = [...rest.slice(0, at), activeId, ...rest.slice(at)];
  const changed = to !== from || orderedIds.some((id, i) => id !== ids[i]);
  return { orderedIds, folderId: to, changed };
}

/** Adds a category to a channel's list (no duplicates). */
export function withCategory(categoryIds: string[], categoryId: string): string[] {
  return categoryIds.includes(categoryId) ? categoryIds : [...categoryIds, categoryId];
}

// ---------- Undo snapshots ----------

/** Everything needed to bring a deleted category back exactly as it was. */
export interface CategorySnapshot {
  category: Category;
  /** Channels that had the category, where it sat in their list, and their status at the time. */
  members: { channelId: string; index: number; status: ChannelStatus }[];
}

export function snapshotCategory(category: Category, channels: Record<string, Channel>): CategorySnapshot {
  const members = Object.values(channels)
    .filter((c) => c.categoryIds.includes(category.id))
    .map((c) => ({ channelId: c.id, index: c.categoryIds.indexOf(category.id), status: c.status }));
  return { category: { ...category }, members };
}

/**
 * Channel patches that put a restored category back on its channels, at its old position in each list.
 * Channels that are gone, or already have it again, are skipped. Status follows the categories,
 * except for "unsubscribed" and "new", which come from YouTube / the prompt and stay as they are now.
 */
export function planCategoryRestore(snap: CategorySnapshot, channels: Record<string, Channel>): ChannelPatch[] {
  const id = snap.category.id;
  const patches: ChannelPatch[] = [];
  for (const m of snap.members) {
    const ch = channels[m.channelId];
    if (!ch || ch.categoryIds.includes(id)) continue;
    const categoryIds = [...ch.categoryIds];
    categoryIds.splice(Math.min(m.index, categoryIds.length), 0, id);
    const status: ChannelStatus =
      ch.status === 'unsubscribed' || ch.status === 'new' ? ch.status : statusForCategories(categoryIds);
    patches.push({ id: ch.id, patch: status === ch.status ? { categoryIds } : { categoryIds, status } });
  }
  return patches;
}

/** Everything needed to bring a deleted folder back with its categories inside. */
export interface FolderSnapshot {
  folder: Folder;
  categoryIds: string[];
}

export function snapshotFolder(folder: Folder, categories: Category[]): FolderSnapshot {
  return { folder: { ...folder }, categoryIds: categories.filter((c) => c.folderId === folder.id).map((c) => c.id) };
}

/**
 * Categories to move back into a restored folder: the ones that were inside it, still exist, and
 * are still at the top level (a category the user has since put in another folder stays there).
 */
export function planFolderRestore(snap: FolderSnapshot, categories: Category[]): string[] {
  const wanted = new Set(snap.categoryIds);
  return categories.filter((c) => wanted.has(c.id) && !c.folderId).map((c) => c.id);
}

/** Drops keys whose value is undefined (Firestore rejects them). */
export function definedOnly<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}
