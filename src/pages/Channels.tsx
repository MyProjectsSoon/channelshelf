import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { ChannelCard } from '../components/ChannelCard';

type Filter = 'all' | 'none' | 'unsubscribed';

export function Channels() {
  const { channels, ready, loadError } = useData();
  const [params, setParams] = useSearchParams();
  const filter = (params.get('filter') as Filter) || 'all';
  const [q, setQ] = useState('');
  // Keep cards that were uncategorized when the page opened, so they don't vanish mid-edit.
  const [pinned] = useState(() => new Set(Object.values(channels).filter((c) => !c.categoryIds.length).map((c) => c.id)));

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

  return (
    <>
      <div className="page-head">
        <h1>Channels</h1>
      </div>
      <div className="toolbar">
        <input className="search" type="search" placeholder="Search channels" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="segmented">
          {(['all', 'none', 'unsubscribed'] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? 'on' : ''} onClick={() => setParams(f === 'all' ? {} : { filter: f })}>
              {f === 'all' ? 'All' : f === 'none' ? 'No category' : 'Unsubscribed'}
            </button>
          ))}
        </div>
      </div>
      <div className="channel-list">
        {list.map((c) => <ChannelCard key={c.id} channel={c} startOpen={filter === 'none'} />)}
        {!list.length && <div className="empty">{filter === 'none' ? 'Every channel has a category.' : 'No channels match.'}</div>}
      </div>
    </>
  );
}
