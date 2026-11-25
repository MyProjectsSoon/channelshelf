import { describe, expect, it } from 'vitest';
import { diffSubscriptions, statusForCategories, uploadsPlaylistFor } from './diff';
import type { Channel, Subscription } from '../types';

const sub = (id: string, title = id): Subscription => ({
  channelId: id, title, description: '', thumbnail: `t-${id}`, subscribedAt: '2026-01-01T00:00:00Z',
});
const chan = (id: string, over: Partial<Channel> = {}): Channel => ({
  id, title: id, description: '', thumbnail: `t-${id}`, uploadsPlaylistId: uploadsPlaylistFor(id),
  categoryIds: [], subscribedAt: '2026-01-01T00:00:00Z', firstSeenAt: 1, status: 'categorized', ...over,
});

describe('diffSubscriptions', () => {
  it('initial import adds everything as uncategorized without prompting', () => {
    const d = diffSubscriptions({}, [sub('UCa'), sub('UCb')], 100, true);
    expect(d.created.map((c) => c.status)).toEqual(['uncategorized', 'uncategorized']);
    expect(d.promptIds).toEqual([]);
  });

  it('new channels after the initial import get prompted', () => {
    const known = { UCa: chan('UCa', { categoryIds: ['x'] }) };
    const d = diffSubscriptions(known, [sub('UCa'), sub('UCnew')], 100, false);
    expect(d.created).toHaveLength(1);
    expect(d.created[0]).toMatchObject({ id: 'UCnew', status: 'new', uploadsPlaylistId: 'UUnew', firstSeenAt: 100 });
    expect(d.promptIds).toEqual(['UCnew']);
    expect(d.updates).toEqual([]);
  });

  it('marks channels missing from YouTube as unsubscribed', () => {
    const known = { UCa: chan('UCa'), UCb: chan('UCb'), UCgone: chan('UCgone', { status: 'unsubscribed' }) };
    const d = diffSubscriptions(known, [sub('UCa')], 100, false);
    expect(d.updates).toEqual([{ id: 'UCb', patch: { status: 'unsubscribed' } }]);
  });

  it('does not mass-unsubscribe on an empty response', () => {
    const d = diffSubscriptions({ UCa: chan('UCa') }, [], 100, false);
    expect(d.updates).toEqual([]);
  });

  it('re-subscribing keeps old categories, or prompts again if there were none', () => {
    const known = {
      UCa: chan('UCa', { status: 'unsubscribed', categoryIds: ['x'] }),
      UCb: chan('UCb', { status: 'unsubscribed' }),
    };
    const d = diffSubscriptions(known, [sub('UCa'), sub('UCb')], 100, false);
    expect(d.updates.find((u) => u.id === 'UCa')?.patch.status).toBe('categorized');
    expect(d.updates.find((u) => u.id === 'UCb')?.patch.status).toBe('new');
    expect(d.promptIds).toEqual(['UCb']);
  });

  it('refreshes changed titles and thumbnails, ignores duplicates', () => {
    const d = diffSubscriptions({ UCa: chan('UCa') }, [sub('UCa', 'Renamed'), sub('UCa', 'Renamed')], 100, false);
    expect(d.updates).toEqual([{ id: 'UCa', patch: { title: 'Renamed' } }]);
  });
});

describe('helpers', () => {
  it('derives uploads playlist and status', () => {
    expect(uploadsPlaylistFor('UCabc')).toBe('UUabc');
    expect(statusForCategories([])).toBe('uncategorized');
    expect(statusForCategories(['a'])).toBe('categorized');
  });
});
