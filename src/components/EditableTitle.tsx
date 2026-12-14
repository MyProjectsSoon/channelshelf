import { useState } from 'react';
import { PencilIcon } from './Icons';

/**
 * A page heading that can be renamed in place: double-click it, tap it on a touch screen, or use the
 * pencil button. Enter or leaving the field saves; Escape cancels.
 */
export function EditableTitle({ value, onSave, what }: { value: string; onSave(next: string): void; what: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const start = () => {
    setDraft(value);
    setEditing(true);
  };
  const commit = () => {
    const next = draft.trim();
    setEditing(false);
    if (next && next !== value) onSave(next);
  };

  if (editing) {
    return (
      <form
        className="title-edit"
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <input
          className="title-input"
          autoFocus
          value={draft}
          maxLength={40}
          aria-label={`Rename ${what}`}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              setEditing(false);
            }
          }}
        />
      </form>
    );
  }

  return (
    <div className="title-row">
      <h1
        className="editable-title"
        title="Double-click to rename"
        onDoubleClick={start}
        onPointerUp={(e) => e.pointerType === 'touch' && start()}
      >
        {value}
      </h1>
      <button type="button" className="icon-btn rename-btn" onClick={start} aria-label={`Rename ${what}`} title="Rename">
        <PencilIcon />
      </button>
    </div>
  );
}
