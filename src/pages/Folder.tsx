import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { useData } from '../data/DataContext';
import { useCategoryFeed } from '../data/useCategoryFeed';
import { channelsInCategories } from '../data/folders';
import { useOrganize } from '../data/useOrganize';
import { VideoCard } from '../components/VideoCard';
import { NewCategoryCard, SortableCategoryCard, plural } from '../components/CategoryCard';
import { BackIcon, FolderIcon, PlusIcon, SyncIcon, TrashIcon } from '../components/Icons';
import { EditableTitle } from '../components/EditableTitle';
import { dndId } from '../dnd/model';

export function FolderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { folders, categories, channels, ready, loadError, store } = useData();
  const organize = useOrganize();
  const [tab, setTab] = useState<'feed' | 'categories'>('feed');
  const [focusNew, setFocusNew] = useState(false);
  const folder = folders.find((f) => f.id === id);
  const inside = categories.filter((c) => c.folderId === id);
  const outside = categories.filter((c) => c.folderId !== id);
  const insideKey = inside.map((c) => c.id).join(',');
  const list = useMemo(() => channelsInCategories(channels, insideKey ? insideKey.split(',') : []), [channels, insideKey]);
  const active = useMemo(() => Object.values(channels).filter((c) => c.status !== 'unsubscribed'), [channels]);
  const feed = useCategoryFeed(list);

  if (loadError) return <div className="empty">{loadError}</div>;
  if (!ready) return <div className="empty">Loading…</div>;
  if (!folder) return <div className="empty">Folder not found. <Link to="/">Go home</Link></div>;

  const newCategory = () => {
    setTab('categories');
    setFocusNew(true);
  };
  const remove = () => {
    navigate('/');
    organize.deleteFolder(folder.id);
  };

  return (
    <>
      <div className="page-head row">
        <Link to="/" className="icon-btn mobile-only" aria-label="Back"><BackIcon /></Link>
        <FolderIcon />
        <div className="grow">
          <EditableTitle value={folder.name} what="folder" onSave={(name) => store.updateFolder(folder.id, { name })} />
          <p className="muted">{plural(inside.length, 'category', 'categories')} · {plural(list.length, 'channel')}</p>
        </div>
        {tab === 'feed' && (
          <button className="icon-btn" onClick={feed.refresh} disabled={feed.loading} aria-label="Refresh feed" title="Refresh feed">
            <SyncIcon spinning={feed.loading} />
          </button>
        )}
        <button className="icon-btn" onClick={newCategory} aria-label="New category in this folder" title="New category in this folder">
          <PlusIcon />
        </button>
        <button className="icon-btn danger-icon" onClick={remove} aria-label={`Delete folder ${folder.name}`}
          title="Delete folder (its categories move to the top level; you can undo)">
          <TrashIcon />
        </button>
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
              <button className="link" onClick={newCategory}>Add a category</button>
            </div>
          ) : !feed.videos.length && feed.loading ? (
            <div className="video-grid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="video-card skeleton" />)}</div>
          ) : (
            <div className="video-grid">{feed.videos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
          )}
        </>
      ) : (
        <>
          <SortableContext items={inside.map((c) => dndId('fold', 'cat', c.id))} strategy={rectSortingStrategy}>
            <div className="cat-grid">
              {inside.map((c) => <SortableCategoryCard key={c.id} cat={c} active={active} area="fold" container={folder.id} />)}
              <NewCategoryCard folderId={folder.id} autoFocus={focusNew} />
            </div>
          </SortableContext>
          {outside.length > 0 && (
            <label className="row folder-move">
              <span className="muted small">Move a category here</span>
              <select
                value=""
                onChange={(e) => e.target.value && organize.placeCategory(e.target.value, { overId: null, folderId: folder.id })}
                aria-label={`Move a category into ${folder.name}`}
              >
                <option value="">Choose…</option>
                {outside.map((c) => <option key={c.id} value={c.id}>{c.emoji ? `${c.emoji} ` : ''}{c.name}</option>)}
              </select>
            </label>
          )}
          {inside.length > 1 && <p className="muted small ux-hint">Drag cards to reorder them.</p>}
        </>
      )}
    </>
  );
}
