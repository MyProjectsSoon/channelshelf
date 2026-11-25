import type { Channel, ChannelStatus, Subscription } from '../types';

export interface ChannelPatch {
  id: string;
  patch: Partial<Channel>;
}

export interface SyncDiff {
  /** Channels never seen before. */
  created: Channel[];
  /** Status / metadata changes to existing channels. */
  updates: ChannelPatch[];
  /** IDs that should trigger the "pick a category" prompt. */
  promptIds: string[];
}

/** Uploads playlist of a channel is its id with the "UC" prefix swapped for "UU". */
export function uploadsPlaylistFor(channelId: string): string {
  return channelId.startsWith('UC') ? 'UU' + channelId.slice(2) : '';
}

/**
 * Compare the subscriptions YouTube reports now with the channels we already know.
 * `initialImport` = first ever sync: everything goes in as "uncategorized" without prompting.
 */
export function diffSubscriptions(
  known: Record<string, Channel>,
  current: Subscription[],
  now: number,
  initialImport: boolean,
): SyncDiff {
  const created: Channel[] = [];
  const updates: ChannelPatch[] = [];
  const promptIds: string[] = [];
  const seen = new Set<string>();

  for (const s of current) {
    if (seen.has(s.channelId)) continue;
    seen.add(s.channelId);
    const k = known[s.channelId];

    if (!k) {
      const status: ChannelStatus = initialImport ? 'uncategorized' : 'new';
      created.push({
        id: s.channelId,
        title: s.title,
        description: s.description,
        thumbnail: s.thumbnail,
        uploadsPlaylistId: uploadsPlaylistFor(s.channelId),
        categoryIds: [],
        subscribedAt: s.subscribedAt,
        firstSeenAt: now,
        status,
      });
      if (status === 'new') promptIds.push(s.channelId);
      continue;
    }

    const patch: Partial<Channel> = {};
    if (k.title !== s.title) patch.title = s.title;
    if (k.thumbnail !== s.thumbnail) patch.thumbnail = s.thumbnail;

    if (k.status === 'unsubscribed') {
      // Re-subscribed: keep old categories if any, otherwise ask again.
      patch.subscribedAt = s.subscribedAt;
      if (k.categoryIds.length > 0) {
        patch.status = 'categorized';
      } else {
        patch.status = 'new';
        promptIds.push(k.id);
      }
    }
    if (Object.keys(patch).length) updates.push({ id: k.id, patch });
  }

  // An empty response while we know channels is more likely an API hiccup than
  // "unsubscribed from everything", so don't mass-mark in that case.
  if (current.length > 0) {
    for (const k of Object.values(known)) {
      if (!seen.has(k.id) && k.status !== 'unsubscribed') {
        updates.push({ id: k.id, patch: { status: 'unsubscribed' } });
      }
    }
  }

  return { created, updates, promptIds };
}

/** Status a channel should have after its categories are set by the user. */
export function statusForCategories(categoryIds: string[]): ChannelStatus {
  return categoryIds.length ? 'categorized' : 'uncategorized';
}
