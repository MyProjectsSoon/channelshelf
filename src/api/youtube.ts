import type { Subscription, Video } from '../types';

export interface YouTubeApi {
  listAllSubscriptions(): Promise<Subscription[]>;
  listRecentUploads(playlistId: string, max?: number): Promise<Video[]>;
}

/** Thrown when the Google access token is missing or expired; UI asks the user to reconnect. */
export class YouTubeAuthError extends Error {
  constructor() {
    super('YouTube access expired. Please reconnect.');
  }
}

const BASE = 'https://www.googleapis.com/youtube/v3';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

function thumb(t: Json): string {
  return t?.medium?.url || t?.high?.url || t?.default?.url || '';
}

export function createYouTubeApi(getToken: () => string | null): YouTubeApi {
  async function call(path: string, params: Record<string, string>): Promise<Json> {
    const token = getToken();
    if (!token) throw new YouTubeAuthError();
    const res = await fetch(`${BASE}/${path}?${new URLSearchParams(params)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) throw new YouTubeAuthError();
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body?.error?.message || `YouTube API error ${res.status}`);
      (err as Error & { status?: number }).status = res.status;
      throw err;
    }
    return body;
  }

  return {
    async listAllSubscriptions() {
      const out: Subscription[] = [];
      let pageToken = '';
      do {
        const params: Record<string, string> = { part: 'snippet', mine: 'true', maxResults: '50' };
        if (pageToken) params.pageToken = pageToken;
        const body = await call('subscriptions', params);
        for (const item of body.items ?? []) {
          const sn = item.snippet;
          out.push({
            channelId: sn.resourceId.channelId,
            title: sn.title,
            description: sn.description ?? '',
            thumbnail: thumb(sn.thumbnails),
            subscribedAt: sn.publishedAt,
          });
        }
        pageToken = body.nextPageToken ?? '';
      } while (pageToken);
      return out;
    },

    async listRecentUploads(playlistId, max = 10) {
      try {
        const body = await call('playlistItems', {
          part: 'snippet,contentDetails',
          playlistId,
          maxResults: String(max),
        });
        return (body.items ?? [])
          .filter((i: Json) => !['Private video', 'Deleted video'].includes(i.snippet?.title))
          .map(
            (i: Json): Video => ({
              id: i.contentDetails.videoId,
              title: i.snippet.title,
              thumbnail: thumb(i.snippet.thumbnails),
              publishedAt: i.contentDetails.videoPublishedAt || i.snippet.publishedAt,
              channelId: i.snippet.videoOwnerChannelId || i.snippet.channelId,
              channelTitle: i.snippet.videoOwnerChannelTitle || i.snippet.channelTitle,
            }),
          );
      } catch (e) {
        // Channels with no uploads have no uploads playlist.
        if ((e as { status?: number }).status === 404) return [];
        throw e;
      }
    },
  };
}
