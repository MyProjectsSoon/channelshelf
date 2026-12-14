import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { ChannelCard } from '../components/ChannelCard';

type Filter = 'all' | 'none' | 'unsubscribed';

export function Channels() {
  const { channels, categories, ready, loadError } = useData();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const filter = (params.get('filter') as Filter) || 'all';
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  // Keep cards that were uncategorized when the page opened, so they don't vanish mid-edit.
  const [pinned] = useState(() => new Set(Object.values(channels).filter((c) => !c.categoryIds.length).map((c) => c.id)));

  // "/" from another page lands here with the search focused.
  useEffect(() => {
    if (ready && (location.state as { focusSearch?: boolean } | null)?.focusSearch) searchRef.current?.focus();
  }, [ready, location.state]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return Object.values(channels)
      .filter((c) => {
        if (filter === 'unsubscribed') return c.status === 'unsubscribed';
        if (c.status === 'unsubscribed') return false;
        if (filter === 'none') return c.categoryIds.length === 0 || pinned.has(c.id);
        return true;
      })
      .filter((c) => !needle || c.title.toLowerCase().includes(needle))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [channels, filter, q, pinned]);

  if (loadError) return <div className="empty">{loadError}</div>;
  if (!ready) return <div className="empty">Loading…</div>;

  const emptyText = q.trim()
    ? `No channels match “${q.trim()}”.`
    : filter === 'none'
      ? 'Every channel has a category. Nice and tidy.'
      : filter === 'unsubscribed'
        ? 'No unsubscribed channels.'
        : 'No channels yet.';

  return (
    <>
      <div className="page-head">
        <h1>Channels</h1>
        {categories.length > 0 && Object.keys(channels).length > 0 && (
          <p className="muted small ux-hint">
            <span className="desktop-only">Drag a channel onto a category in the sidebar to add it, or use Edit.</span>
            <span className="mobile-only">Press and hold a channel, then drop it on a category. Or use Edit.</span>
          </p>
        )}
      </div>
      <div className="toolbar">
        <div className="search-wrap">
          <input
            id="channel-search"
            ref={searchRef}
            className="search"
            type="search"
            placeholder="Search channels"
            aria-keyshortcuts="/"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                if (q) setQ('');
                else e.currentTarget.blur();
              }
            }}
          />
          {!q && <kbd className="kbd search-kbd" aria-hidden>/</kbd>}
        </div>
        <div className="segmented">
          {(['all', 'none', 'unsubscribed'] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? 'on' : ''} aria-pressed={filter === f} onClick={() => setParams(f === 'all' ? {} : { filter: f })}>
              {f === 'all' ? 'All' : f === 'none' ? 'No category' : 'Unsubscribed'}
            </button>
          ))}
        </div>
      </div>
      <div className="channel-list">
        {list.map((c) => <ChannelCard key={c.id} channel={c} startOpen={filter === 'none'} />)}
        {!list.length && (
          <div className="empty">
            {emptyText}
            {q.trim() && (
              <>
                {' '}
                <button type="button" className="link" onClick={() => setQ('')}>Clear search</button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
