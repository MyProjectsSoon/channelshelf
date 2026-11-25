import { useState } from 'react';
import { useData } from '../data/DataContext';
import { CATEGORY_COLORS } from '../types';
import { CheckIcon, PlusIcon } from './Icons';

interface Props {
  selected: string[];
  onChange(ids: string[]): void;
  allowCreate?: boolean;
  size?: 'sm' | 'md';
}

/** Multi-select category chips, optionally with an inline "new category" field. */
export function CategoryChips({ selected, onChange, allowCreate, size = 'md' }: Props) {
  const { categories, store } = useData();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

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

  return (
    <div className={`chips chips-${size}`}>
      {categories.map((c) => {
        const on = selected.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            className={`chip${on ? ' on' : ''}`}
            style={{ ['--chip' as string]: c.color }}
            aria-pressed={on}
            onClick={() => toggle(c.id)}
          >
            {on ? <CheckIcon /> : <span className="dot" />}
            {c.name}
          </button>
        );
      })}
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
