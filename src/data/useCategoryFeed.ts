import { useCallback, useEffect, useState } from 'react';
import { useData } from './DataContext';
import type { Channel, Video } from '../types';
import { YouTubeAuthError } from '../api/youtube';

const TTL_MS = 15 * 60_000;
const CONCURRENCY = 6;
const memory = new Map<string, { ts: number; videos: Video[] }>();

function cached(playlistId: string): Video[] | null {
  const hit = memory.get(playlistId);
  if (hit && Date.now() - hit.ts < TTL_MS) return hit.videos;
  try {
    const raw = sessionStorage.getItem(`feed:${playlistId}`);
    if (raw) {
      const v = JSON.parse(raw);
      if (Date.now() - v.ts < TTL_MS) {
        memory.set(playlistId, v);
        return v.videos;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

function remember(playlistId: string, videos: Video[]) {
  const v = { ts: Date.now(), videos };
  memory.set(playlistId, v);
  try {
    sessionStorage.setItem(`feed:${playlistId}`, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

/** Latest uploads across a set of channels, newest first. Costs 1 quota unit per uncached channel. */
export function useCategoryFeed(channels: Channel[], limit = 60) {
  const { api, handleApiError } = useData();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const key = channels.map((c) => c.uploadsPlaylistId).sort().join(',');

  useEffect(() => {
    let cancelled = false;
    const ids = key ? key.split(',').filter(Boolean) : [];
    const results: Video[] = [];
    const todo: string[] = [];
    for (const id of ids) {
      const hit = nonce === 0 ? cached(id) : null;
      if (hit) results.push(...hit);
      else todo.push(id);
    }
    const publish = () =>
      !cancelled &&
      setVideos([...results].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit));
    publish();
    if (!todo.length) return;

    setLoading(true);
    setError(null);
    let next = 0;
    const worker = async () => {
      while (!cancelled && next < todo.length) {
        const id = todo[next++];
        try {
          const vids = await api.listRecentUploads(id, 10);
          remember(id, vids);
          results.push(...vids);
          publish();
        } catch (e) {
          if (e instanceof YouTubeAuthError) {
            handleApiError(e);
            break;
          }
          if (!cancelled) setError((e as Error).message);
        }
      }
    };
    Promise.all(Array.from({ length: Math.min(CONCURRENCY, todo.length) }, worker)).finally(
      () => !cancelled && setLoading(false),
    );
    return () => {
      cancelled = true;
    };
  }, [key, api, handleApiError, limit, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  return { videos, loading, error, refresh };
}
