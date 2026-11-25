import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { useAuth } from '../auth/AuthContext';
import { createYouTubeApi, YouTubeAuthError, type YouTubeApi } from '../api/youtube';
import { createFirestoreStore } from './firestoreStore';
import { createLocalStore } from './localStore';
import { emptyState, type Store, type StoreState } from './store';
import { db } from '../firebase';
import { createMockYouTube } from '../demo/mockYouTube';
import { diffSubscriptions, statusForCategories } from '../sync/diff';
import { notifyNewChannels } from '../notify';
import type { Channel } from '../types';

const SYNC_EVERY_MS = 5 * 60_000;
const MIN_GAP_MS = 60_000;

interface DataValue extends StoreState {
  store: Store;
  api: YouTubeApi;
  demo: ReturnType<typeof createMockYouTube> | null;
  syncing: boolean;
  syncError: string | null;
  syncNow(): Promise<void>;
  setChannelCategories(channelId: string, categoryIds: string[]): Promise<void>;
  /** Channels waiting for the "pick a category" prompt, oldest first. */
  promptQueue: Channel[];
  /** Subscribed channels with no category. */
  uncategorized: Channel[];
  /** Handles YouTube auth errors (shows reconnect) and rethrows others. */
  handleApiError(e: unknown): void;
}

const Ctx = createContext<DataValue | null>(null);

export function DataProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const { mode, ytToken, markTokenInvalid } = useAuth();
  const tokenRef = useRef(ytToken);
  tokenRef.current = ytToken;

  const { store, api, demo } = useMemo(() => {
    if (mode === 'demo' || !db) {
      const mock = createMockYouTube();
      return { store: createLocalStore(), api: mock as YouTubeApi, demo: mock };
    }
    return { store: createFirestoreStore(db, uid), api: createYouTubeApi(() => tokenRef.current), demo: null };
  }, [mode, uid]);

  const [state, setState] = useState<StoreState>(emptyState);
  useEffect(() => store.watch(setState), [store]);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncingRef = useRef(false);
  const lastSyncRef = useRef(0);

  const handleApiError = useCallback(
    (e: unknown) => {
      if (e instanceof YouTubeAuthError) markTokenInvalid();
      else throw e;
    },
    [markTokenInvalid],
  );

  const syncNow = useCallback(async () => {
    const s = stateRef.current;
    if (syncingRef.current || !s.ready || !tokenRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    setSyncError(null);
    try {
      const subs = await api.listAllSubscriptions();
      const now = Date.now();
      const initial = !s.meta?.initialImportDone;
      const diff = diffSubscriptions(stateRef.current.channels, subs, now, initial);
      if (diff.created.length) await store.putChannels(diff.created);
      if (diff.updates.length) await store.patchChannels(diff.updates);
      await store.setMeta(
        initial ? { lastSyncAt: now, initialImportDone: true, initialImportAt: now } : { lastSyncAt: now },
      );
      lastSyncRef.current = now;
      if (diff.promptIds.length) {
        const titles = diff.promptIds.map(
          (id) => diff.created.find((c) => c.id === id)?.title ?? stateRef.current.channels[id]?.title ?? id,
        );
        notifyNewChannels(titles);
      }
    } catch (e) {
      try {
        handleApiError(e);
      } catch (other) {
        setSyncError((other as Error).message ?? String(other));
      }
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [api, store, handleApiError]);

  // Sync when data first loads / token arrives, every few minutes, and when the app comes back to the foreground.
  useEffect(() => {
    if (!state.ready || !ytToken) return;
    if (Date.now() - lastSyncRef.current > MIN_GAP_MS) syncNow();
    const interval = setInterval(syncNow, SYNC_EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastSyncRef.current > MIN_GAP_MS) syncNow();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [state.ready, ytToken, syncNow]);

  const setChannelCategories = useCallback(
    (channelId: string, categoryIds: string[]) =>
      store.patchChannels([{ id: channelId, patch: { categoryIds, status: statusForCategories(categoryIds) } }]),
    [store],
  );

  const promptQueue = useMemo(
    () => Object.values(state.channels).filter((c) => c.status === 'new').sort((a, b) => a.firstSeenAt - b.firstSeenAt),
    [state.channels],
  );
  const uncategorized = useMemo(
    () =>
      Object.values(state.channels)
        .filter((c) => c.status !== 'unsubscribed' && c.categoryIds.length === 0)
        .sort((a, b) => a.title.localeCompare(b.title)),
    [state.channels],
  );

  const value: DataValue = {
    ...state, store, api, demo, syncing, syncError, syncNow, setChannelCategories, promptQueue, uncategorized, handleApiError,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData(): DataValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData outside DataProvider');
  return v;
}
