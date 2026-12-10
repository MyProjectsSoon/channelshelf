import { useState } from 'react';
import { useData } from '../data/DataContext';
import { groupCategories } from '../data/folders';
import { CATEGORY_COLORS, type Category } from '../types';
import { CheckIcon, FolderIcon, PlusIcon } from './Icons';
import { CategoryIcon, chipStyle } from './CategoryIcon';

interface Props {
  selected: string[];
  onChange(ids: string[]): void;
  allowCreate?: boolean;
  size?: 'sm' | 'md';
}

/** Multi-select category chips grouped by folder, optionally with an inline "new category" field. */
export function CategoryChips({ selected, onChange, allowCreate, size = 'md' }: Props) {
  const { categories, folders, store } = useData();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const { loose, groups } = groupCategories(categories, folders);

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const existing = categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    const id = existing?.id ?? (await store.addCategory(trimmed, CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length]));
    if (!selected.includes(id)) onChange([...selected, id]);
    setName('');
    setAdding(false);
  };

  const chip = (c: Category) => {
    const on = selected.includes(c.id);
    return (
      <button key={c.id} type="button" className={`chip${on ? ' on' : ''}`} style={chipStyle(c)} aria-pressed={on} onClick={() => toggle(c.id)}>
        {on && !c.emoji ? <CheckIcon /> : <CategoryIcon cat={c} />}
        {c.name}
        {on && c.emoji && <CheckIcon />}
      </button>
    );
  };

  return (
    <div className={`chips chips-${size}`}>
      {loose.map(chip)}
      {groups.filter((g) => g.categories.length).map((g) => (
        <div key={g.folder.id} className="chips-group">
          <div className="chips-group-label"><FolderIcon size={14} /> {g.folder.name}</div>
          <div className="chips">{g.categories.map(chip)}</div>
        </div>
      ))}
      {allowCreate &&
        (adding ? (
          <form
            className="chip-new"
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
          >
            <input
              autoFocus
              value={name}
              maxLength={40}
              placeholder="Category name"
              onChange={(e) => setName(e.target.value)}
              onBlur={() => !name && setAdding(false)}
            />
            <button type="submit" className="btn btn-small">Add</button>
          </form>
        ) : (
          <button type="button" className="chip chip-add" onClick={() => setAdding(true)}>
            <PlusIcon /> New category
          </button>
        ))}
    </div>
  );
}
