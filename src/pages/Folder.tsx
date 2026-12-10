import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { useCategoryFeed } from '../data/useCategoryFeed';
import { channelsInCategories } from '../data/folders';
import { VideoCard } from '../components/VideoCard';
import { CategoryCard, NewCategoryCard, plural } from '../components/CategoryCard';
import { BackIcon, FolderIcon, SyncIcon } from '../components/Icons';

export function FolderPage() {
  const { id } = useParams();
  const { folders, categories, channels, ready, loadError } = useData();
  const [tab, setTab] = useState<'feed' | 'categories'>('feed');
  const folder = folders.find((f) => f.id === id);
  const inside = categories.filter((c) => c.folderId === id);
  const insideKey = inside.map((c) => c.id).join(',');
  const list = useMemo(() => channelsInCategories(channels, insideKey ? insideKey.split(',') : []), [channels, insideKey]);
  const active = useMemo(() => Object.values(channels).filter((c) => c.status !== 'unsubscribed'), [channels]);
  const feed = useCategoryFeed(list);

  if (loadError) return <div className="empty">{loadError}</div>;
  if (!ready) return <div className="empty">Loading…</div>;
  if (!folder) return <div className="empty">Folder not found. <Link to="/">Go home</Link></div>;

  return (
    <>
      <div className="page-head row">
        <Link to="/" className="icon-btn mobile-only" aria-label="Back"><BackIcon /></Link>
        <FolderIcon />
        <div className="grow">
          <h1>{folder.name}</h1>
          <p className="muted">{plural(inside.length, 'category', 'categories')} · {plural(list.length, 'channel')}</p>
        </div>
        {tab === 'feed' && (
          <button className="icon-btn" onClick={feed.refresh} disabled={feed.loading} aria-label="Refresh feed">
            <SyncIcon spinning={feed.loading} />
          </button>
        )}
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'feed'} className={tab === 'feed' ? 'on' : ''} onClick={() => setTab('feed')}>Feed</button>
        <button role="tab" aria-selected={tab === 'categories'} className={tab === 'categories' ? 'on' : ''} onClick={() => setTab('categories')}>Categories</button>
      </div>

      {tab === 'feed' ? (
        <>
          {feed.error && <div className="banner banner-error">{feed.error}</div>}
          {!list.length ? (
            <div className="empty">
              {inside.length ? 'No channels in these categories yet.' : 'This folder has no categories yet.'}{' '}
              <button className="link" onClick={() => setTab('categories')}>Add a category</button>
            </div>
          ) : !feed.videos.length && feed.loading ? (
            <div className="video-grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="video-card skeleton" />)}</div>
          ) : (
            <div className="video-grid">{feed.videos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
          )}
        </>
      ) : (
        <>
          <div className="cat-grid">
            {inside.map((c) => <CategoryCard key={c.id} cat={c} active={active} />)}
            <NewCategoryCard folderId={folder.id} />
          </div>
          <p className="muted small">To move an existing category into this folder, use Settings → Categories.</p>
        </>
      )}
    </>
  );
}
