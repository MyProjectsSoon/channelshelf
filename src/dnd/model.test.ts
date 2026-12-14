import { describe, expect, it } from 'vitest';
import { accepts, dndId, dropAction, dropPriority, type DragData } from './model';

const d = (area: DragData['area'], kind: DragData['kind'], id: string, container: string | null = null): DragData => ({
  area, kind, id, container, label: id,
});

describe('dndId', () => {
  it('prefixes area and kind', () => expect(dndId('side', 'cat', 'abc')).toBe('side:cat:abc'));
});

describe('accepts', () => {
  it('lets channels drop on sidebar and tray categories only', () => {
    const ch = d('chan', 'chan', 'c1');
    expect(accepts(ch, d('side', 'cat', 'k'))).toBe(true);
    expect(accepts(ch, d('tray', 'cat', 'k'))).toBe(true);
    expect(accepts(ch, d('home', 'cat', 'k'))).toBe(false);
    expect(accepts(ch, d('side', 'folder', 'f'))).toBe(true); // hover only, springs the folder open
    expect(accepts(ch, d('side', 'zone', 'root'))).toBe(false);
  });

  it('lets categories move between Home and the sidebar, but keeps Settings and folder pages separate', () => {
    expect(accepts(d('home', 'cat', 'a'), d('side', 'folder', 'f'))).toBe(true);
    expect(accepts(d('side', 'cat', 'a'), d('home', 'zone', 'root'))).toBe(true);
    expect(accepts(d('home', 'cat', 'a'), d('set', 'cat', 'b'))).toBe(false);
    expect(accepts(d('set', 'cat', 'a'), d('set', 'cat', 'b'))).toBe(true);
    expect(accepts(d('set', 'cat', 'a'), d('set', 'folder', 'f'))).toBe(false);
    expect(accepts(d('fold', 'cat', 'a'), d('fold', 'cat', 'b'))).toBe(true);
    expect(accepts(d('fold', 'cat', 'a'), d('side', 'cat', 'b'))).toBe(false);
  });

  it('only reorders folders within the same area', () => {
    expect(accepts(d('home', 'folder', 'f'), d('home', 'folder', 'g'))).toBe(true);
    expect(accepts(d('home', 'folder', 'f'), d('side', 'folder', 'g'))).toBe(false);
    expect(accepts(d('home', 'folder', 'f'), d('home', 'cat', 'a'))).toBe(false);
  });
});

describe('dropPriority', () => {
  it('prefers items over folders over zones', () => {
    expect(dropPriority('cat')).toBeLessThan(dropPriority('folder'));
    expect(dropPriority('folder')).toBeLessThan(dropPriority('zone'));
  });
});

describe('dropAction', () => {
  it('adds a channel to a category', () => {
    expect(dropAction(d('chan', 'chan', 'c1'), d('side', 'cat', 'k'))).toEqual({ type: 'addChannel', channelId: 'c1', categoryId: 'k' });
    expect(dropAction(d('chan', 'chan', 'c1'), d('side', 'folder', 'f'))).toEqual({ type: 'none' });
  });

  it('places a category onto a category, a folder, or a zone', () => {
    const a = d('home', 'cat', 'a');
    expect(dropAction(a, d('side', 'cat', 'b', 'f'))).toEqual({ type: 'placeCategory', categoryId: 'a', overId: 'b', folderId: null });
    expect(dropAction(a, d('home', 'folder', 'f'))).toEqual({ type: 'placeCategory', categoryId: 'a', overId: null, folderId: 'f' });
    expect(dropAction(a, d('side', 'zone', 'root', null))).toEqual({ type: 'placeCategory', categoryId: 'a', overId: null, folderId: null });
  });

  it('reorders flat lists in Settings, and folders anywhere', () => {
    expect(dropAction(d('set', 'cat', 'a'), d('set', 'cat', 'b'))).toEqual({ type: 'reorderCategories', categoryId: 'a', overId: 'b' });
    expect(dropAction(d('side', 'folder', 'f'), d('side', 'folder', 'g'))).toEqual({ type: 'reorderFolders', folderId: 'f', overId: 'g' });
  });

  it('does nothing when dropped outside, on itself, or on something it does not accept', () => {
    expect(dropAction(d('home', 'cat', 'a'), null)).toEqual({ type: 'none' });
    expect(dropAction(d('home', 'cat', 'a'), d('side', 'cat', 'a'))).toEqual({ type: 'none' });
    expect(dropAction(d('home', 'folder', 'f'), d('home', 'folder', 'f'))).toEqual({ type: 'none' });
    expect(dropAction(d('fold', 'cat', 'a'), d('home', 'cat', 'b'))).toEqual({ type: 'none' });
  });
});
