import type { CSSProperties } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { dndId, type DragData } from './model';

/**
 * Wraps useSortable for our items. Returns props to spread on the element that moves, plus flags:
 * - `dropInto`: something from elsewhere is hovering (a channel over a category, a category over a folder)
 * - `dropBefore`: a category from another folder is hovering this category; it will land here
 * The element keeps its own role (usually a link): only the drag description is added for screen readers.
 */
export function useSortableItem(data: DragData, opts: { disabled?: boolean } = {}) {
  const s = useSortable({ id: dndId(data.area, data.kind, data.id), data, disabled: opts.disabled });
  const a = s.active?.data.current as DragData | undefined;
  const isOver = s.isOver && !!a && !s.isDragging;
  const dropInto = isOver && !!a && (a.kind === 'chan' || (a.kind === 'cat' && data.kind === 'folder'));
  const dropBefore = isOver && !!a && a.kind === 'cat' && data.kind === 'cat' && a.container !== data.container;

  const style: CSSProperties = { transform: CSS.Translate.toString(s.transform), transition: s.transition };
  const className = [s.isDragging && 'is-drag-source', dropInto && 'is-drop-target', dropBefore && 'is-drop-before']
    .filter(Boolean)
    .join(' ');

  return {
    setNodeRef: s.setNodeRef,
    setActivatorNodeRef: s.setActivatorNodeRef,
    style,
    className,
    /** Spread on the element the user grabs. */
    handleProps: {
      ...s.listeners,
      'aria-describedby': s.attributes['aria-describedby'],
      'aria-roledescription': 'draggable',
      'data-draggable': '',
      draggable: false,
    },
    /** Full attributes (role=button, tabIndex) for a dedicated grip button. */
    gripProps: { ...s.attributes, ...s.listeners, 'data-draggable': '' },
    isDragging: s.isDragging,
    activeData: a,
    isOver,
  };
}
