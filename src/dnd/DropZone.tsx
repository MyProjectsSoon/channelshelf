import { createElement, type HTMLAttributes, type ReactNode } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { dndId, type Area, type DragData } from './model';

/** An area that accepts a category dropped "at the end", e.g. the top-level grid on Home. */
export function DropZone({
  area, folderId, label, as = 'div', className = '', children, ...rest
}: {
  area: Area;
  folderId: string | null;
  label: string;
  as?: 'div' | 'nav';
  children: ReactNode;
} & HTMLAttributes<HTMLElement>) {
  const id = folderId ?? 'root';
  const data: DragData = { kind: 'zone', area, id, container: folderId, label };
  const { setNodeRef, isOver, active } = useDroppable({ id: dndId(area, 'zone', id), data });
  const a = active?.data.current as DragData | undefined;
  // Only highlight when the category would actually change folder.
  const highlight = isOver && a?.kind === 'cat' && a.container !== folderId;
  return createElement(as, { ...rest, ref: setNodeRef, className: `${className}${highlight ? ' is-drop-target' : ''}` }, children);
}
