import { describe, expect, it } from 'vitest';
import { channelsInCategories, groupCategories } from './folders';
import type { Category, Channel, Folder } from '../types';

const cat = (id: string, folderId?: string | null): Category => ({
  id, name: id, color: '#fff', folderId, order: 0, createdAt: 0,
});
const folder = (id: string): Folder => ({ id, name: id, order: 0, createdAt: 0 });
const chan = (id: string, categoryIds: string[], over: Partial<Channel> = {}): Channel => ({
  id, title: id, description: '', thumbnail: '', uploadsPlaylistId: `UU${id}`,
  categoryIds, subscribedAt: '', firstSeenAt: 0, status: 'categorized', ...over,
});

describe('groupCategories', () => {
  it('splits top-level categories from foldered ones, keeping order', () => {
    const { loose, groups } = groupCategories(
      [cat('a'), cat('b', 'f1'), cat('c', null), cat('d', 'f1'), cat('e', 'f2')],
      [folder('f1'), folder('f2'), folder('f3')],
    );
    expect(loose.map((c) => c.id)).toEqual(['a', 'c']);
    expect(groups.map((g) => [g.folder.id, g.categories.map((c) => c.id)])).toEqual([
      ['f1', ['b', 'd']],
      ['f2', ['e']],
      ['f3', []],
    ]);
  });

  it('treats a category in a deleted folder as top level', () => {
    const { loose, groups } = groupCategories([cat('a', 'gone')], []);
    expect(loose.map((c) => c.id)).toEqual(['a']);
    expect(groups).toEqual([]);
  });
});

describe('channelsInCategories', () => {
  it('lists each subscribed channel once, sorted by title', () => {
    const channels = {
      z: chan('z', ['c1', 'c2']),
      a: chan('a', ['c2']),
      m: chan('m', ['c3']),
      gone: chan('gone', ['c1'], { status: 'unsubscribed' }),
    };
    expect(channelsInCategories(channels, ['c1', 'c2']).map((c) => c.id)).toEqual(['a', 'z']);
    expect(channelsInCategories(channels, [])).toEqual([]);
  });
});
