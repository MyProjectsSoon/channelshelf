import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { groupCategories } from '../data/folders';
import { CategoryCard, NewCategoryCard, plural } from '../components/CategoryCard';
import { FolderIcon } from '../components/Icons';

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

  return (
    <>
      <div className="page-head row">
        <div className="grow">
          <h1>Your categories</h1>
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
        <form className="row new-folder" onSubmit={addFolder}>
          <FolderIcon />
          <input autoFocus className="grow" value={folderName} onChange={(e) => setFolderName(e.target.value)}
            placeholder="Folder name, e.g. Learning" maxLength={40} aria-label="New folder name" />
          <button className="btn btn-small btn-primary" disabled={!folderName.trim()}>Create</button>
          <button type="button" className="btn btn-small btn-ghost" onClick={() => { setAddingFolder(false); setFolderName(''); }}>Cancel</button>
        </form>
      )}

      {uncategorized.length > 0 && (
        <Link to="/channels?filter=none" className="callout">
          <div>
            <strong>{plural(uncategorized.length, 'channel')} without a category</strong>
            <div className="muted small">Tap to sort them</div>
          </div>
          <span className="btn btn-small btn-primary">Sort now</span>
        </Link>
      )}

      <div className="cat-grid">
        {loose.map((c) => <CategoryCard key={c.id} cat={c} active={active} />)}
        <NewCategoryCard />
      </div>

      {groups.map(({ folder, categories: inside }) => (
        <section key={folder.id} className="folder-section">
          <Link to={`/f/${folder.id}`} className="folder-head">
            <FolderIcon />
            <span className="grow">{folder.name}</span>
            <span className="muted small">{plural(inside.length, 'category', 'categories')} ›</span>
          </Link>
          <div className="cat-grid">
            {inside.map((c) => <CategoryCard key={c.id} cat={c} active={active} />)}
            <NewCategoryCard folderId={folder.id} />
          </div>
        </section>
      ))}
    </>
  );
}
