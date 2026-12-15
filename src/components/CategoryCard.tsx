import { forwardRef, useState, type AnchorHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Channel } from '../types';
import { CategoryIcon, chipStyle } from './CategoryIcon';
import { PlusIcon } from './Icons';
import { useOrganize } from '../data/useOrganize';
import { useSortableItem } from '../dnd/useSortableItem';
import type { Area } from '../dnd/model';

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

type CardProps = { cat: Category; active: Channel[] } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>;

export const CategoryCard = forwardRef<HTMLAnchorElement, CardProps>(function CategoryCard(
  { cat, active, className, style, ...rest },
  ref,
) {
  const list = active.filter((ch) => ch.categoryIds.includes(cat.id)).sort((a, b) => a.title.localeCompare(b.title));
  const shown = list.slice(0, 4);
  return (
    <Link
      ref={ref}
      to={`/c/${cat.id}`}
      className={`cat-card${cat.emoji ? ' cat-card-emoji' : ''}${className ? ` ${className}` : ''}`}
      style={{ ...chipStyle(cat), ...style }}
      aria-label={`${cat.name}, ${plural(list.length, 'channel')}`}
      {...rest}
    >
      <div className="tile-head">
        <span className="cat-name"><CategoryIcon cat={cat} /><span>{cat.name.toLowerCase()}/</span></span>
        <span className="count">{list.length}</span>
      </div>
      <div className="cat-list">
        {shown.length ? (
          <ul>
            {shown.map((ch) => (
              <li key={ch.id}>
                <img src={ch.thumbnail} alt="" referrerPolicy="no-referrer" draggable={false} />
                <span>{ch.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="none">empty</span>
        )}
        {list.length > shown.length && <span className="more">+{list.length - shown.length} more</span>}
      </div>
    </Link>
  );
});

/** A category card that can be dragged (reorder, or move into/out of a folder). `container` = folder it's shown in. */
export function SortableCategoryCard({ cat, active, area, container }: { cat: Category; active: Channel[]; area: Area; container: string | null }) {
  const s = useSortableItem({ kind: 'cat', area, id: cat.id, container, label: cat.name });
  return (
    <CategoryCard ref={s.setNodeRef} cat={cat} active={active} style={s.style} className={s.className} {...s.handleProps} />
  );
}

/** Dashed card with a name field that creates a category (inside a folder when folderId is given). */
export function NewCategoryCard({ folderId = null, autoFocus = false }: { folderId?: string | null; autoFocus?: boolean }) {
  const { createCategory } = useOrganize();
  const [name, setName] = useState('');
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createCategory(name, folderId);
    setName('');
  };
  return (
    <form className="cat-card cat-new" onSubmit={add}>
      <PlusIcon />
      <input
        value={name}
        autoFocus={autoFocus}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setName('');
            e.currentTarget.blur();
          }
        }}
        placeholder="New category"
        maxLength={40}
        aria-label="New category name"
      />
      {name.trim() && <button className="btn btn-small btn-primary">Create</button>}
    </form>
  );
}
