import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { useCategoryFeed } from '../data/useCategoryFeed';
import { ChannelCard } from '../components/ChannelCard';
import { VideoCard } from '../components/VideoCard';
import { BackIcon, SyncIcon } from '../components/Icons';

export function CategoryPage() {
  const { id } = useParams();
  const { categories, channels, ready, loadError } = useData();
  const [tab, setTab] = useState<'feed' | 'channels'>('feed');
  const cat = categories.find((c) => c.id === id);
  const list = Object.values(channels)
    .filter((c) => c.status !== 'unsubscribed' && c.categoryIds.includes(id ?? ''))
    .sort((a, b) => a.title.localeCompare(b.title));
  const feed = useCategoryFeed(list);

  if (loadError) return <div className="empty">{loadError}</div>;
  if (!ready) return <div className="empty">Loading…</div>;
  if (!cat) return <div className="empty">Category not found. <Link to="/">Go home</Link></div>;

  return (
    <>
      <div className="page-head row">
        <Link to="/" className="icon-btn mobile-only" aria-label="Back"><BackIcon /></Link>
        <span className="dot dot-lg" style={{ background: cat.color }} />
        <div className="grow">
          <h1>{cat.name}</h1>
          <p className="muted">{list.length} channel{list.length === 1 ? '' : 's'}</p>
        </div>
        {tab === 'feed' && (
          <button className="icon-btn" onClick={feed.refresh} disabled={feed.loading} aria-label="Refresh feed">
            <SyncIcon spinning={feed.loading} />
          </button>
        )}
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'feed'} className={tab === 'feed' ? 'on' : ''} onClick={() => setTab('feed')}>Feed</button>
        <button role="tab" aria-selected={tab === 'channels'} className={tab === 'channels' ? 'on' : ''} onClick={() => setTab('channels')}>Channels</button>
      </div>

      {tab === 'feed' ? (
        <>
          {feed.error && <div className="banner banner-error">{feed.error}</div>}
          {!list.length ? (
            <div className="empty">No channels here yet. <Link to="/channels">Add some</Link></div>
          ) : !feed.videos.length && feed.loading ? (
            <div className="video-grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="video-card skeleton" />)}</div>
          ) : (
            <div className="video-grid">{feed.videos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
          )}
        </>
      ) : (
        <div className="channel-list">
          {list.map((c) => <ChannelCard key={c.id} channel={c} />)}
          <Link to="/channels" className="btn btn-ghost">Add channels to {cat.name}</Link>
        </div>
      )}
    </>
  );
}
