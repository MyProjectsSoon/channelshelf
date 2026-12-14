import { describe, expect, it } from 'vitest';
import {
  definedOnly, moveId, placeCategory, planCategoryRestore, planFolderRestore, snapshotCategory, snapshotFolder, withCategory,
} from './organize';
import { createLocalStore } from './localStore';
import type { Category, Channel, Folder } from '../types';
import type { StoreState } from './store';

const cat = (id: string, folderId: string | null = null, over: Partial<Category> = {}): Category => ({
  id, name: id, color: '#fff', emoji: null, folderId, order: 0, createdAt: 0, ...over,
});
const folder = (id: string): Folder => ({ id, name: id, order: 0, createdAt: 0 });
const chan = (id: string, categoryIds: string[], over: Partial<Channel> = {}): Channel => ({
  id, title: id, description: '', thumbnail: '', uploadsPlaylistId: `UU${id}`,
  categoryIds, subscribedAt: '', firstSeenAt: 0, status: categoryIds.length ? 'categorized' : 'uncategorized', ...over,
});

describe('moveId', () => {
  it('moves down and up like a list move', () => {
    expect(moveId(['a', 'b', 'c', 'd'], 'a', 'c')).toEqual(['b', 'c', 'a', 'd']);
    expect(moveId(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
  });
  it('returns the same array when nothing changes', () => {
    const ids = ['a', 'b'];
    expect(moveId(ids, 'a', 'a')).toBe(ids);
    expect(moveId(ids, 'x', 'a')).toBe(ids);
  });
});

describe('placeCategory', () => {
  // Display order: a, b (top level), f1: c, d, top level e, f2 empty.
  const cats = [cat('a'), cat('b'), cat('c', 'f1'), cat('d', 'f1'), cat('e')];
  const folders = ['f1', 'f2'];

  it('reorders within the top level (down lands after the target)', () => {
    const p = placeCategory(cats, folders, 'a', { overId: 'e' });
    expect(p).toEqual({ orderedIds: ['b', 'c', 'd', 'e', 'a'], folderId: null, changed: true });
  });

  it('reorders within the top level (up lands before the target)', () => {
    expect(placeCategory(cats, folders, 'e', { overId: 'a' }).orderedIds).toEqual(['e', 'a', 'b', 'c', 'd']);
  });

  it('moves into a folder at the spot of the category it was dropped on', () => {
    const p = placeCategory(cats, folders, 'a', { overId: 'd' });
    expect(p.folderId).toBe('f1');
    expect(p.orderedIds).toEqual(['b', 'c', 'a', 'd', 'e']);
  });

  it('moves out of a folder onto a top-level category', () => {
    const p = placeCategory(cats, folders, 'c', { overId: 'b' });
    expect(p.folderId).toBeNull();
    expect(p.orderedIds).toEqual(['a', 'c', 'b', 'd', 'e']);
  });

  it('dropping on a folder appends to the end of that folder', () => {
    const p = placeCategory(cats, folders, 'a', { folderId: 'f1' });
    expect(p).toEqual({ orderedIds: ['b', 'c', 'd', 'a', 'e'], folderId: 'f1', changed: true });
  });

  it('dropping on an empty folder keeps the order and changes the folder', () => {
    const p = placeCategory(cats, folders, 'b', { folderId: 'f2' });
    expect(p.folderId).toBe('f2');
    expect(p.changed).toBe(true);
  });

  it('dropping on the top level moves out of a folder to the end of the top level', () => {
    const p = placeCategory(cats, folders, 'c', { folderId: null });
    expect(p).toEqual({ orderedIds: ['a', 'b', 'd', 'e', 'c'], folderId: null, changed: true });
  });

  it('reports no change when dropped on itself or at its own spot', () => {
    expect(placeCategory(cats, folders, 'a', { overId: 'a' }).changed).toBe(false);
    expect(placeCategory(cats, folders, 'd', { folderId: 'f1' }).changed).toBe(false);
    expect(placeCategory(cats, folders, 'zzz', { folderId: 'f1' }).changed).toBe(false);
  });

  it('treats a category in a deleted folder as top level, and an unknown target folder as top level', () => {
    const list = [cat('a', 'gone'), cat('b')];
    expect(placeCategory(list, [], 'b', { overId: 'a' })).toEqual({ orderedIds: ['b', 'a'], folderId: null, changed: true });
    expect(placeCategory(list, [], 'a', { folderId: 'nope' }).folderId).toBeNull();
  });
});

describe('withCategory', () => {
  it('adds once', () => {
    expect(withCategory(['a'], 'b')).toEqual(['a', 'b']);
    const ids = ['a'];
    expect(withCategory(ids, 'a')).toBe(ids);
  });
});

describe('category undo', () => {
  const channels = {
    x: chan('x', ['k', 'del', 'm']),
    y: chan('y', ['del']),
    z: chan('z', ['k']),
    u: chan('u', ['del'], { status: 'unsubscribed' }),
  };

  it('snapshots each member with its position and status', () => {
    const snap = snapshotCategory(cat('del'), channels);
    expect(snap.members).toEqual([
      { channelId: 'x', index: 1, status: 'categorized' },
      { channelId: 'y', index: 0, status: 'categorized' },
      { channelId: 'u', index: 0, status: 'unsubscribed' },
    ]);
  });

  it('puts the category back at the same spot and restores the status', () => {
    const snap = snapshotCategory(cat('del'), channels);
    const after = {
      x: chan('x', ['k', 'm']),
      y: chan('y', []),
      z: chan('z', ['k']),
      u: chan('u', [], { status: 'unsubscribed' }),
    };
    expect(planCategoryRestore(snap, after)).toEqual([
      { id: 'x', patch: { categoryIds: ['k', 'del', 'm'] } },
      { id: 'y', patch: { categoryIds: ['del'], status: 'categorized' } },
      { id: 'u', patch: { categoryIds: ['del'] } },
    ]);
  });

  it('skips channels that are gone or already have it, and clamps the position', () => {
    const snap = snapshotCategory(cat('del'), { x: chan('x', ['a', 'b', 'del']), y: chan('y', ['del']) });
    const after = { x: chan('x', ['a']), y: chan('y', ['del']) };
    expect(planCategoryRestore(snap, after)).toEqual([{ id: 'x', patch: { categoryIds: ['a', 'del'] } }]);
  });

  it('keeps a "new" status (waiting for the prompt)', () => {
    const snap = snapshotCategory(cat('del'), { n: chan('n', ['del']) });
    expect(planCategoryRestore(snap, { n: chan('n', [], { status: 'new' }) })).toEqual([
      { id: 'n', patch: { categoryIds: ['del'] } },
    ]);
  });
});

describe('folder undo', () => {
  it('moves back only categories that are still at the top level', () => {
    const before = [cat('a', 'f'), cat('b', 'f'), cat('c', 'f'), cat('d')];
    const snap = snapshotFolder(folder('f'), before);
    expect(snap.categoryIds).toEqual(['a', 'b', 'c']);
    const after = [cat('a'), cat('b', 'other'), cat('d')]; // c deleted, b moved elsewhere meanwhile
    expect(planFolderRestore(snap, after)).toEqual(['a']);
  });
});

describe('definedOnly', () => {
  it('drops undefined values but keeps null', () => {
    expect(definedOnly({ a: 1, b: undefined, c: null })).toEqual({ a: 1, c: null });
  });
});

describe('local store: delete then restore', () => {
  const mem = () => {
    const values = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => void values.set(k, v),
      removeItem: (k: string) => void values.delete(k),
    };
  };
  const latest = (store: ReturnType<typeof createLocalStore>) => {
    let s!: StoreState;
    store.watch((x) => (s = x))();
    return s;
  };

  it('restores a deleted category exactly, including memberships', async () => {
    mem();
    const store = createLocalStore('t1');
    const f = await store.addFolder('F');
    const a = await store.addCategory('A', '#111', f);
    const b = await store.addCategory('B', '#222');
    await store.reorderCategories([a, b]); // created in the same millisecond: give them distinct orders
    await store.updateCategory(a, { emoji: '🎮' });
    await store.putChannels([chan('x', [b, a]), chan('y', [a]), chan('z', [])]);
    const before = latest(store);

    const snap = snapshotCategory(before.categories.find((c) => c.id === a)!, before.channels);
    await store.deleteCategory(a);
    const gone = latest(store);
    expect(gone.categories.map((c) => c.id)).toEqual([b]);
    expect(gone.channels.y.status).toBe('uncategorized');

    await store.restoreCategory(snap);
    const back = latest(store);
    expect(back.categories).toEqual(before.categories);
    expect(back.channels.x.categoryIds).toEqual([b, a]);
    expect(back.channels.y).toMatchObject({ categoryIds: [a], status: 'categorized' });
  });

  it('restores a deleted folder with its categories inside', async () => {
    mem();
    const store = createLocalStore('t2');
    const f = await store.addFolder('F');
    const a = await store.addCategory('A', '#111', f);
    await store.addCategory('B', '#222');
    const before = latest(store);
    const snap = snapshotFolder(before.folders[0], before.categories);
    await store.deleteFolder(f);
    expect(latest(store).categories.find((c) => c.id === a)?.folderId).toBeNull();
    await store.restoreFolder(snap);
    const back = latest(store);
    expect(back.folders).toEqual(before.folders);
    expect(back.categories).toEqual(before.categories);
  });

  it('moveCategory sets folder and order together', async () => {
    mem();
    const store = createLocalStore('t3');
    const f = await store.addFolder('F');
    const a = await store.addCategory('A', '#111');
    const b = await store.addCategory('B', '#222');
    await store.moveCategory(b, f, [b, a]);
    const s = latest(store);
    expect(s.categories.map((c) => [c.id, c.folderId ?? null])).toEqual([[b, f], [a, null]]);
  });
});
