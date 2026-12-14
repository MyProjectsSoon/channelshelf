/**
 * What can be dragged where. Pure, so the rules are unit-tested (model.test.ts).
 *
 * Every draggable/droppable carries DragData. The same category can appear in several places at once
 * (Home grid, sidebar, Settings list), so ids are prefixed with the area: "side:cat:abc".
 */

/** home = Home page grid, side = desktop sidebar, set = Settings lists, fold = folder page grid,
 *  chan = channel cards, tray = drop tray shown on phones while dragging a channel. */
export type Area = 'home' | 'side' | 'set' | 'fold' | 'chan' | 'tray';
/** zone = the top level (or a folder's area) as a whole, used to drop "at the end". */
export type Kind = 'cat' | 'folder' | 'zone' | 'chan';

export interface DragData {
  kind: Kind;
  area: Area;
  id: string;
  /** For categories and zones: the folder they're in (null = top level). */
  container?: string | null;
  /** Human-readable name, used for screen reader announcements. */
  label: string;
}

export const dndId = (area: Area, kind: Kind, id: string) => `${area}:${kind}:${id}`;

/** Home and sidebar share one layout (top level + folders), so a category can be dragged between them. */
const LAYOUT_AREAS: Area[] = ['home', 'side'];

/** Whether `target` is a valid drop target while dragging `active`. */
export function accepts(active: DragData, target: DragData): boolean {
  switch (active.kind) {
    case 'chan':
      // Channels go onto categories (sidebar or phone tray). Sidebar folders accept the hover so they spring open.
      return (target.kind === 'cat' && (target.area === 'side' || target.area === 'tray')) ||
        (target.kind === 'folder' && target.area === 'side');
    case 'folder':
      return target.kind === 'folder' && target.area === active.area;
    case 'cat':
      if (LAYOUT_AREAS.includes(active.area)) {
        return LAYOUT_AREAS.includes(target.area) && (target.kind === 'cat' || target.kind === 'folder' || target.kind === 'zone');
      }
      return target.kind === 'cat' && target.area === active.area;
    default:
      return false;
  }
}

/** When several targets are under the pointer, the most specific wins: an item, then a folder, then a zone. */
export function dropPriority(kind: Kind): number {
  return kind === 'zone' ? 2 : kind === 'folder' ? 1 : 0;
}

export type DropAction =
  | { type: 'none' }
  | { type: 'addChannel'; channelId: string; categoryId: string }
  /** Move a category in the folder layout: onto another category (overId) or to the end of a folder / the top level. */
  | { type: 'placeCategory'; categoryId: string; overId: string | null; folderId: string | null }
  /** Flat reorder of all categories (Settings list). */
  | { type: 'reorderCategories'; categoryId: string; overId: string }
  | { type: 'reorderFolders'; folderId: string; overId: string };

/** What a drop means. `over` is null when dropped outside any target. */
export function dropAction(active: DragData, over: DragData | null): DropAction {
  if (!over || !accepts(active, over)) return { type: 'none' };
  if (active.kind === 'chan') {
    return over.kind === 'cat' ? { type: 'addChannel', channelId: active.id, categoryId: over.id } : { type: 'none' };
  }
  if (active.kind === 'folder') {
    return over.id === active.id ? { type: 'none' } : { type: 'reorderFolders', folderId: active.id, overId: over.id };
  }
  if (active.kind === 'cat') {
    if (over.kind === 'cat' && over.id === active.id) return { type: 'none' };
    if (active.area === 'set') return { type: 'reorderCategories', categoryId: active.id, overId: over.id };
    if (over.kind === 'cat') return { type: 'placeCategory', categoryId: active.id, overId: over.id, folderId: null };
    if (over.kind === 'folder') return { type: 'placeCategory', categoryId: active.id, overId: null, folderId: over.id };
    return { type: 'placeCategory', categoryId: active.id, overId: null, folderId: over.container ?? null };
  }
  return { type: 'none' };
}
