import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { CATEGORY_COLORS } from '../types';
import { PlusIcon } from '../components/Icons';

export function Home() {
  const { categories, channels, uncategorized, store, ready, meta, loadError } = useData();
  const [name, setName] = useState('');
  const active = Object.values(channels).filter((c) => c.status !== 'unsubscribed');

  if (loadError) return <div className="empty">{loadError}</div>;
  if (!ready) return <div className="empty">Loading…</div>;
  if (!meta?.initialImportDone) return <div className="empty">Importing your subscriptions…</div>;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await store.addCategory(name.trim(), CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length]);
    setName('');
  };

  return (
    <>
      <div className="page-head">
        <h1>Your categories</h1>
        <p className="muted">{active.length} channels · {categories.length} categories</p>
      </div>

      {uncategorized.length > 0 && (
        <Link to="/channels?filter=none" className="callout">
          <div>
            <strong>{uncategorized.length} channel{uncategorized.length > 1 ? 's' : ''} without a category</strong>
            <div className="muted small">Tap to sort them</div>
          </div>
          <span className="btn btn-small btn-primary">Sort now</span>
        </Link>
      )}

      <div className="cat-grid">
        {categories.map((c) => {
          const list = active.filter((ch) => ch.categoryIds.includes(c.id));
          return (
            <Link key={c.id} to={`/c/${c.id}`} className="cat-card" style={{ ['--chip' as string]: c.color }}>
              <div className="cat-name">{c.name}</div>
              <div className="muted small">{list.length} channel{list.length === 1 ? '' : 's'}</div>
              <div className="avatar-stack">
                {list.slice(0, 5).map((ch) => (
                  <img key={ch.id} src={ch.thumbnail} alt="" referrerPolicy="no-referrer" />
                ))}
                {list.length > 5 && <span className="more">+{list.length - 5}</span>}
              </div>
            </Link>
          );
        })}
        <form className="cat-card cat-new" onSubmit={add}>
          <PlusIcon />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category" maxLength={40} aria-label="New category name" />
          {name.trim() && <button className="btn btn-small btn-primary">Create</button>}
        </form>
      </div>
    </>
  );
}
