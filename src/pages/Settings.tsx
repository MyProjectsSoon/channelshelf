import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';
import { CATEGORY_COLORS, type Category } from '../types';
import { notificationsEnabled, notificationsSupported, setNotificationsEnabled } from '../notify';
import { timeAgo } from '../components/VideoCard';

function CategoryRow({ cat, index, total, move }: { cat: Category; index: number; total: number; move(dir: -1 | 1): void }) {
  const { store } = useData();
  const [name, setName] = useState(cat.name);
  const [colorOpen, setColorOpen] = useState(false);
  return (
    <div className="setting-cat">
      <div className="row">
        <button className="swatch" style={{ background: cat.color }} onClick={() => setColorOpen((o) => !o)} aria-label="Change color" />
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
      {colorOpen && (
        <div className="swatches">
          {CATEGORY_COLORS.map((c) => (
            <button key={c} className={`swatch${c === cat.color ? ' on' : ''}`} style={{ background: c }} aria-label={`Color ${c}`}
              onClick={() => { store.updateCategory(cat.id, { color: c }); setColorOpen(false); }} />
          ))}
        </div>
      )}
    </div>
  );
}

export function Settings() {
  const { user, signOut, mode } = useAuth();
  const { categories, store, meta, syncNow, syncing, demo } = useData();
  const [notify, setNotify] = useState(notificationsEnabled());
  const [demoMsg, setDemoMsg] = useState('');

  const move = (i: number, dir: -1 | 1) => {
    const ids = categories.map((c) => c.id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    store.reorderCategories(ids);
  };

  return (
    <>
      <div className="page-head"><h1>Settings</h1></div>

      <section className="panel">
        <h2>Categories</h2>
        {categories.map((c, i) => (
          <CategoryRow key={c.id} cat={c} index={i} total={categories.length} move={(d) => move(i, d)} />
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
