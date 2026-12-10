import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';
import type { Category, Folder } from '../types';
import { notificationsEnabled, notificationsSupported, setNotificationsEnabled } from '../notify';
import { timeAgo } from '../components/VideoCard';
import { CategoryIcon, IconPicker } from '../components/CategoryIcon';
import { FolderIcon } from '../components/Icons';
import { getTheme, setTheme, THEMES, type ThemeId } from '../theme';

function CategoryRow({ cat, index, total, move }: { cat: Category; index: number; total: number; move(dir: -1 | 1): void }) {
  const { store, folders } = useData();
  const [name, setName] = useState(cat.name);
  const [pickerOpen, setPickerOpen] = useState(false);
  return (
    <div className="setting-cat">
      <div className="row">
        <button className="swatch icon-swatch" onClick={() => setPickerOpen((o) => !o)} aria-label="Change emoji or color" aria-expanded={pickerOpen}>
          <CategoryIcon cat={cat} />
        </button>
        <input
          className="grow"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== cat.name && store.updateCategory(cat.id, { name: name.trim() })}
          aria-label="Category name"
        />
        <button className="icon-btn" disabled={index === 0} onClick={() => move(-1)} aria-label="Move up">↑</button>
        <button className="icon-btn" disabled={index === total - 1} onClick={() => move(1)} aria-label="Move down">↓</button>
        <button
          className="btn btn-small btn-danger"
          onClick={() => confirm(`Delete "${cat.name}"? Channels stay subscribed; they just lose this category.`) && store.deleteCategory(cat.id)}
        >
          Delete
        </button>
      </div>
      {folders.length > 0 && (
        <label className="row folder-pick">
          <FolderIcon size={16} />
          <span className="muted small">Folder</span>
          <select
            value={folders.some((f) => f.id === cat.folderId) ? (cat.folderId as string) : ''}
            onChange={(e) => store.updateCategory(cat.id, { folderId: e.target.value || null })}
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
  const { store, categories } = useData();
  const [name, setName] = useState(folder.name);
  const inside = categories.filter((c) => c.folderId === folder.id).length;
  return (
    <div className="setting-cat">
      <div className="row">
        <span className="swatch icon-swatch" aria-hidden><FolderIcon size={16} /></span>
        <input
          className="grow"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== folder.name && store.updateFolder(folder.id, { name: name.trim() })}
          aria-label="Folder name"
        />
        <button className="icon-btn" disabled={index === 0} onClick={() => move(-1)} aria-label="Move up">↑</button>
        <button className="icon-btn" disabled={index === total - 1} onClick={() => move(1)} aria-label="Move down">↓</button>
        <button
          className="btn btn-small btn-danger"
          onClick={() =>
            confirm(`Delete folder "${folder.name}"?${inside ? ` Its ${inside} categor${inside === 1 ? 'y moves' : 'ies move'} back to the top level.` : ''}`) &&
            store.deleteFolder(folder.id)}
        >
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
        <p className="muted small">Folders group categories (one level). Each folder gets a combined feed.</p>
        {folders.map((f, i) => (
          <FolderRow key={f.id} folder={f} index={i} total={folders.length}
            move={(d) => store.reorderFolders(swap(folders.map((x) => x.id), i, d))} />
        ))}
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
        <p className="muted small">Tap the icon to choose an emoji or a color.</p>
        {categories.map((c, i) => (
          <CategoryRow key={c.id} cat={c} index={i} total={categories.length}
            move={(d) => store.reorderCategories(swap(categories.map((x) => x.id), i, d))} />
        ))}
        {!categories.length && <p className="muted">No categories yet. Create one from Home.</p>}
      </section>

      <section className="panel">
        <h2>New subscriptions</h2>
        <p className="muted">
          ChannelShelf checks your subscriptions when you open it and every 5 minutes while it's open.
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
