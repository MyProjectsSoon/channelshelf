import { useEffect, useState } from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';
import { useOrganize } from '../data/useOrganize';
import type { Category, Folder } from '../types';
import { notificationsEnabled, notificationsSupported, setNotificationsEnabled } from '../notify';
import { timeAgo } from '../components/VideoCard';
import { CategoryIcon, IconPicker } from '../components/CategoryIcon';
import { FolderIcon, GripIcon } from '../components/Icons';
import { getTheme, setTheme, THEMES, type ThemeId } from '../theme';
import { dndId } from '../dnd/model';
import { useSortableItem } from '../dnd/useSortableItem';

/** Name field that saves on blur/Enter and follows renames made elsewhere (e.g. inline on the category page). */
function NameInput({ value, label, onSave }: { value: string; label: string; onSave(name: string): void }) {
  const [name, setName] = useState(value);
  useEffect(() => setName(value), [value]);
  return (
    <input
      className="grow"
      value={name}
      maxLength={40}
      onChange={(e) => setName(e.target.value)}
      onBlur={() => (name.trim() && name.trim() !== value ? onSave(name.trim()) : setName(value))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') {
          setName(value);
          e.currentTarget.blur();
        }
      }}
      aria-label={label}
    />
  );
}

function CategoryRow({ cat, index, total, move }: { cat: Category; index: number; total: number; move(dir: -1 | 1): void }) {
  const { store, folders } = useData();
  const organize = useOrganize();
  const [pickerOpen, setPickerOpen] = useState(false);
  const s = useSortableItem({ kind: 'cat', area: 'set', id: cat.id, label: cat.name });
  return (
    <div ref={s.setNodeRef} style={s.style} className={`setting-cat ${s.className}`}>
      <div className="row">
        <button type="button" className="drag-handle" {...s.gripProps} aria-label={`Drag to reorder ${cat.name}`} title="Drag to reorder">
          <GripIcon />
        </button>
        <button className="swatch icon-swatch" onClick={() => setPickerOpen((o) => !o)} aria-label="Change emoji or color" aria-expanded={pickerOpen}>
          <CategoryIcon cat={cat} />
        </button>
        <NameInput value={cat.name} label="Category name" onSave={(name) => store.updateCategory(cat.id, { name })} />
        <button className="icon-btn reorder-btn" disabled={index === 0} onClick={() => move(-1)} aria-label={`Move ${cat.name} up`}>↑</button>
        <button className="icon-btn reorder-btn" disabled={index === total - 1} onClick={() => move(1)} aria-label={`Move ${cat.name} down`}>↓</button>
        <button className="btn btn-small btn-danger" onClick={() => organize.deleteCategory(cat.id)} title="Delete (you can undo)">
          Delete
        </button>
      </div>
      {folders.length > 0 && (
        <label className="row folder-pick">
          <FolderIcon size={16} />
          <span className="muted small">Folder</span>
          <select
            value={folders.some((f) => f.id === cat.folderId) ? (cat.folderId as string) : ''}
            onChange={(e) => organize.placeCategory(cat.id, { overId: null, folderId: e.target.value || null })}
            aria-label={`Folder for ${cat.name}`}
          >
            <option value="">None (top level)</option>
            {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
      )}
      {pickerOpen && (
        <IconPicker cat={cat} onPick={(patch) => { store.updateCategory(cat.id, patch); setPickerOpen(false); }} />
      )}
    </div>
  );
}

function FolderRow({ folder, index, total, move }: { folder: Folder; index: number; total: number; move(dir: -1 | 1): void }) {
  const { store } = useData();
  const organize = useOrganize();
  const s = useSortableItem({ kind: 'folder', area: 'set', id: folder.id, label: `folder ${folder.name}` });
  return (
    <div ref={s.setNodeRef} style={s.style} className={`setting-cat ${s.className}`}>
      <div className="row">
        <button type="button" className="drag-handle" {...s.gripProps} aria-label={`Drag to reorder ${folder.name}`} title="Drag to reorder">
          <GripIcon />
        </button>
        <span className="swatch icon-swatch" aria-hidden><FolderIcon size={16} /></span>
        <NameInput value={folder.name} label="Folder name" onSave={(name) => store.updateFolder(folder.id, { name })} />
        <button className="icon-btn reorder-btn" disabled={index === 0} onClick={() => move(-1)} aria-label={`Move ${folder.name} up`}>↑</button>
        <button className="icon-btn reorder-btn" disabled={index === total - 1} onClick={() => move(1)} aria-label={`Move ${folder.name} down`}>↓</button>
        <button className="btn btn-small btn-danger" onClick={() => organize.deleteFolder(folder.id)} title="Delete (its categories move to the top level; you can undo)">
          Delete
        </button>
      </div>
    </div>
  );
}

function swap(ids: string[], i: number, dir: -1 | 1) {
  const next = [...ids];
  [next[i], next[i + dir]] = [next[i + dir], next[i]];
  return next;
}

export function Settings() {
  const { user, signOut, mode } = useAuth();
  const { categories, folders, store, meta, syncNow, syncing, demo } = useData();
  const [notify, setNotify] = useState(notificationsEnabled());
  const [demoMsg, setDemoMsg] = useState('');
  const [theme, setThemeState] = useState<ThemeId>(getTheme);
  const [folderName, setFolderName] = useState('');

  const pickTheme = (t: ThemeId) => {
    setTheme(t);
    setThemeState(t);
  };

  return (
    <>
      <div className="page-head"><h1>Settings</h1></div>

      <section className="panel">
        <h2>Appearance</h2>
        <div className="theme-grid" role="radiogroup" aria-label="Display mode">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" aria-checked={theme === t.id} className={`theme-opt${theme === t.id ? ' on' : ''}`}
              data-preview={t.id} onClick={() => pickTheme(t.id)}>
              <span className="theme-swatch" aria-hidden />
              <span className="theme-label">{t.label}</span>
              <span className="muted small">{t.hint}</span>
            </button>
          ))}
        </div>
        <p className="muted small">Saved on this device only, so your phone and PC can use different modes.</p>
      </section>

      <section className="panel">
        <h2>Folders</h2>
        <p className="muted small">Folders group categories (one level). Each folder gets a combined feed. Drag the handle (or press Space on it, then the arrow keys) to reorder.</p>
        <SortableContext items={folders.map((f) => dndId('set', 'folder', f.id))} strategy={verticalListSortingStrategy}>
          {folders.map((f, i) => (
            <FolderRow key={f.id} folder={f} index={i} total={folders.length}
              move={(d) => store.reorderFolders(swap(folders.map((x) => x.id), i, d))} />
          ))}
        </SortableContext>
        <form className="row new-folder" onSubmit={async (e) => {
          e.preventDefault();
          if (!folderName.trim()) return;
          await store.addFolder(folderName.trim());
          setFolderName('');
        }}>
          <input className="grow" value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="New folder name" maxLength={40} aria-label="New folder name" />
          <button className="btn btn-small" disabled={!folderName.trim()}>Add folder</button>
        </form>
      </section>

      <section className="panel">
        <h2>Categories</h2>
        <p className="muted small">Tap the icon to choose an emoji or a color. Deleting can be undone from the message that appears.</p>
        <SortableContext items={categories.map((c) => dndId('set', 'cat', c.id))} strategy={verticalListSortingStrategy}>
          {categories.map((c, i) => (
            <CategoryRow key={c.id} cat={c} index={i} total={categories.length}
              move={(d) => store.reorderCategories(swap(categories.map((x) => x.id), i, d))} />
          ))}
        </SortableContext>
        {!categories.length && <p className="muted">No categories yet. Create one from Home.</p>}
      </section>

      <section className="panel">
        <h2>New subscriptions</h2>
        <p className="muted">
          YouTube Shelf checks your subscriptions when you open it and every 5 minutes while it's open.
          {meta?.lastSyncAt ? ` Last checked ${timeAgo(new Date(meta.lastSyncAt).toISOString())}.` : ''}
        </p>
        <div className="row wrap">
          <button className="btn" onClick={syncNow} disabled={syncing}>{syncing ? 'Checking…' : 'Check now'}</button>
          {demo && (
            <button className="btn" onClick={async () => {
              const t = demo.simulateSubscribe();
              setDemoMsg(t ? `Subscribed to "${t}" on fake YouTube` : 'No more demo channels');
              await syncNow();
            }}>Simulate a new subscription</button>
          )}
        </div>
        {demoMsg && <p className="muted small">{demoMsg}</p>}
        <label className="toggle">
          <input
            type="checkbox"
            checked={notify}
            disabled={!notificationsSupported()}
            onChange={async (e) => setNotify(await setNotificationsEnabled(e.target.checked))}
          />
          <span>Notify me when the app is in the background</span>
        </label>
        {notificationsSupported() && Notification.permission === 'denied' && (
          <p className="muted small">Notifications are blocked for this site. Allow them in your browser's site settings.</p>
        )}
      </section>

      <section className="panel">
        <h2>Keyboard shortcuts</h2>
        <dl className="shortcuts">
          <dt><kbd className="kbd">/</kbd></dt><dd>Search channels</dd>
          <dt><kbd className="kbd">Esc</kbd></dt><dd>Close or cancel (prompt, rename, search, drag)</dd>
          <dt><kbd className="kbd">Ctrl</kbd> + <kbd className="kbd">Z</kbd></dt><dd>Undo the last delete or move while its message is showing</dd>
          <dt><kbd className="kbd">Space</kbd></dt><dd>On a category or folder: pick it up, move it with the arrow keys, then Space again to drop</dd>
          <dt>Double-click</dt><dd>A category or folder title to rename it</dd>
        </dl>
      </section>

      <section className="panel">
        <h2>Account</h2>
        <div className="row">
          {user?.photo && <img className="avatar" src={user.photo} alt="" width={36} height={36} referrerPolicy="no-referrer" />}
          <div className="grow">{user?.name}{mode === 'demo' && <span className="muted"> (demo, saved in this browser only)</span>}</div>
          <button className="btn" onClick={signOut}>Sign out</button>
        </div>
      </section>
    </>
  );
}
