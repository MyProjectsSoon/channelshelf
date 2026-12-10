import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { CATEGORY_COLORS, type Category, type Channel } from '../types';
import { CategoryIcon, chipStyle } from './CategoryIcon';
import { PlusIcon } from './Icons';

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export function CategoryCard({ cat, active }: { cat: Category; active: Channel[] }) {
  const list = active.filter((ch) => ch.categoryIds.includes(cat.id));
  return (
    <Link to={`/c/${cat.id}`} className={`cat-card${cat.emoji ? ' cat-card-emoji' : ''}`} style={chipStyle(cat)}>
      {cat.emoji && <CategoryIcon cat={cat} size="lg" />}
      <div className="cat-name">{cat.name}</div>
      <div className="muted small">{plural(list.length, 'channel')}</div>
      <div className="avatar-stack">
        {list.slice(0, 5).map((ch) => (
          <img key={ch.id} src={ch.thumbnail} alt="" referrerPolicy="no-referrer" />
        ))}
        {list.length > 5 && <span className="more">+{list.length - 5}</span>}
      </div>
    </Link>
  );
}

/** Dashed card with a name field that creates a category (inside a folder when folderId is given). */
export function NewCategoryCard({ folderId = null }: { folderId?: string | null }) {
  const { store, categories } = useData();
  const [name, setName] = useState('');
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await store.addCategory(name.trim(), CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length], folderId);
    setName('');
  };
  return (
    <form className="cat-card cat-new" onSubmit={add}>
      <PlusIcon />
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category" maxLength={40} aria-label="New category name" />
      {name.trim() && <button className="btn btn-small btn-primary">Create</button>}
    </form>
  );
}
