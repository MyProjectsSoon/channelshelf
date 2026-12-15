import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SortableContext, rectSortingStrategy, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useData } from '../data/DataContext';
import { groupCategories, type FolderGroup } from '../data/folders';
import { NewCategoryCard, SortableCategoryCard, plural } from '../components/CategoryCard';
import { FolderIcon } from '../components/Icons';
import { DropZone } from '../dnd/DropZone';
import { dndId } from '../dnd/model';
import { useSortableItem } from '../dnd/useSortableItem';
import type { Channel } from '../types';

export function Home() {
  const { categories, folders, channels, uncategorized, store, ready, meta, loadError } = useData();
  const [folderName, setFolderName] = useState('');
  const [addingFolder, setAddingFolder] = useState(false);
  const active = Object.values(channels).filter((c) => c.status !== 'unsubscribed');

  if (loadError) return <div className="empty">{loadError}</div>;
  if (!ready) return <div className="empty">Loading…</div>;
  if (!meta?.initialImportDone) return <div className="empty">Importing your subscriptions…</div>;

  const { loose, groups } = groupCategories(categories, folders);

  const addFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    await store.addFolder(folderName.trim());
    setFolderName('');
    setAddingFolder(false);
  };
  const cancelFolder = () => {
    setAddingFolder(false);
    setFolderName('');
  };

  return (
    <>
      <div className="page-head row">
        <div className="grow">
          <h1>home</h1>
          <p className="muted">
            {plural(active.length, 'channel')} · {plural(categories.length, 'category', 'categories')}
            {folders.length > 0 && ` · ${plural(folders.length, 'folder')}`}
          </p>
        </div>
        {!addingFolder && (
          <button className="btn btn-small" onClick={() => setAddingFolder(true)}><FolderIcon size={16} /> New folder</button>
        )}
      </div>

      {addingFolder && (
        <form className="row new-folder" onSubmit={addFolder} onKeyDown={(e) => e.key === 'Escape' && cancelFolder()}>
          <FolderIcon />
          <input autoFocus className="grow" value={folderName} onChange={(e) => setFolderName(e.target.value)}
            placeholder="Folder name, e.g. Learning" maxLength={40} aria-label="New folder name" />
          <button className="btn btn-small btn-primary" disabled={!folderName.trim()}>Create</button>
          <button type="button" className="btn btn-small btn-ghost" onClick={cancelFolder}>Cancel</button>
        </form>
      )}

      {uncategorized.length > 0 && (
        <Link to="/channels?filter=none" className="callout">
          <span className="tile-head"><span>inbox</span><span>{uncategorized.length} new</span></span>
          <span className="callout-body">
            {plural(uncategorized.length, 'channel')} without a category
            <span className="callout-go">sort ↵</span>
          </span>
        </Link>
      )}

      {!categories.length && (
        <div className="empty-hint">
          <strong>Start with a category.</strong> Name it below (for example “Music” or “Learning”), then add channels to it
          from <Link to="/channels">Channels</Link>.
        </div>
      )}
      {categories.length > 1 && (
        <p className="muted small ux-hint">
          Drag cards to reorder them or to move them into a folder. On a phone, press and hold first.
        </p>
      )}

      <SortableContext items={loose.map((c) => dndId('home', 'cat', c.id))} strategy={rectSortingStrategy}>
        <DropZone area="home" folderId={null} label="the top level" className="cat-grid">
          {loose.map((c) => <SortableCategoryCard key={c.id} cat={c} active={active} area="home" container={null} />)}
          <NewCategoryCard />
        </DropZone>
      </SortableContext>

      <SortableContext items={groups.map((g) => dndId('home', 'folder', g.folder.id))} strategy={verticalListSortingStrategy}>
        {groups.map((g) => <FolderSection key={g.folder.id} group={g} active={active} />)}
      </SortableContext>
    </>
  );
}

/** A folder on Home: drag its heading to reorder folders; drop a category anywhere on it to move it in. */
function FolderSection({ group: { folder, categories: inside }, active }: { group: FolderGroup; active: Channel[] }) {
  const s = useSortableItem({ kind: 'folder', area: 'home', id: folder.id, label: `folder ${folder.name}` });
  return (
    <section ref={s.setNodeRef} style={s.style} className={`folder-section ${s.className}`}>
      <Link to={`/f/${folder.id}`} className="folder-head" {...s.handleProps}>
        <FolderIcon />
        <span className="grow">{folder.name}</span>
        <span className="muted small">{plural(inside.length, 'category', 'categories')} ›</span>
      </Link>
      <SortableContext items={inside.map((c) => dndId('home', 'cat', c.id))} strategy={rectSortingStrategy}>
        <div className="cat-grid">
          {inside.map((c) => <SortableCategoryCard key={c.id} cat={c} active={active} area="home" container={folder.id} />)}
          <NewCategoryCard folderId={folder.id} />
        </div>
      </SortableContext>
      {!inside.length && <p className="muted small folder-empty-hint">Empty folder. Drag a category here.</p>}
    </section>
  );
}
