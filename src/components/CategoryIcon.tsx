import { useState, type CSSProperties } from 'react';
import { CATEGORY_COLORS, CATEGORY_EMOJIS, displayColor, type Category } from '../types';

/** The color used for a category's chips and tints. Emoji categories use the neutral accent. */
export function chipStyle(cat: Category): CSSProperties {
  return { ['--chip' as string]: cat.emoji ? 'var(--accent)' : displayColor(cat.color) };
}

/** A category's emoji if it has one, otherwise its color dot. */
export function CategoryIcon({ cat, size = 'md' }: { cat: Category; size?: 'md' | 'lg' }) {
  if (cat.emoji) return <span className={`cat-emoji${size === 'lg' ? ' cat-emoji-lg' : ''}`} aria-hidden>{cat.emoji}</span>;
  return <span className={`dot${size === 'lg' ? ' dot-lg' : ''}`} style={{ background: displayColor(cat.color) }} />;
}

/** Keeps the first emoji (grapheme) of what was typed or pasted. */
function firstGrapheme(text: string): string {
  const t = text.trim();
  if (!t) return '';
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) for (const s of new Seg(undefined, { granularity: 'grapheme' }).segment(t)) return s.segment;
  return Array.from(t)[0];
}

/** Picker for a category's look: either an emoji or a color. */
export function IconPicker({ cat, onPick }: { cat: Category; onPick(patch: Pick<Category, 'color' | 'emoji'>): void }) {
  const [mode, setMode] = useState<'emoji' | 'color'>(cat.emoji ? 'emoji' : 'color');
  const [typed, setTyped] = useState('');
  return (
    <div className="icon-picker">
      <div className="segmented">
        <button type="button" className={mode === 'color' ? 'on' : ''} onClick={() => setMode('color')}>Color</button>
        <button type="button" className={mode === 'emoji' ? 'on' : ''} onClick={() => setMode('emoji')}>Emoji</button>
      </div>
      {mode === 'color' ? (
        <div className="swatches">
          {CATEGORY_COLORS.map((c) => (
            <button key={c} type="button" className={`swatch${!cat.emoji && c === displayColor(cat.color) ? ' on' : ''}`} style={{ background: c }}
              aria-label={`Color ${c}`} onClick={() => onPick({ color: c, emoji: null })} />
          ))}
        </div>
      ) : (
        <>
          <div className="emoji-grid">
            {CATEGORY_EMOJIS.map((e) => (
              <button key={e} type="button" className={`emoji-btn${cat.emoji === e ? ' on' : ''}`} aria-label={`Emoji ${e}`}
                onClick={() => onPick({ color: cat.color, emoji: e })}>{e}</button>
            ))}
          </div>
          <form className="row emoji-custom" onSubmit={(ev) => {
            ev.preventDefault();
            const e = firstGrapheme(typed);
            if (e) onPick({ color: cat.color, emoji: e });
            setTyped('');
          }}>
            <input value={typed} onChange={(ev) => setTyped(ev.target.value)} placeholder="Or type/paste any emoji" aria-label="Custom emoji" />
            <button type="submit" className="btn btn-small" disabled={!typed.trim()}>Use</button>
          </form>
        </>
      )}
    </div>
  );
}
