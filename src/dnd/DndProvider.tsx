import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type Collision,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { useData } from '../data/DataContext';
import { useOrganize } from '../data/useOrganize';
import { moveId } from '../data/organize';
import { accepts, dndId, dropAction, dropPriority, type DragData } from './model';
import { CategoryIcon, chipStyle } from '../components/CategoryIcon';
import { ChannelAvatar } from '../components/ChannelCard';
import { FolderIcon } from '../components/Icons';

const dataOf = (x: { data: { current?: unknown } } | null | undefined) => x?.data.current as DragData | undefined;

/** Extra px around each target, so the 12px gaps in the category grid don't count as "nowhere". */
const PAD = 7;

/**
 * Pointer: the most specific accepted target under the pointer (item, then folder, then zone; innermost first).
 * Keyboard: the closest accepted item in the same area.
 */
const collisionDetection: CollisionDetection = (args) => {
  const a = dataOf(args.active);
  if (!a) return closestCenter(args);
  const accepted = args.droppableContainers.filter((c) => {
    const d = dataOf(c);
    return c.id === args.active.id || (d ? accepts(a, d) : false);
  });
  if (!args.pointerCoordinates) {
    return closestCenter({
      ...args,
      droppableContainers: accepted.filter((c) => dataOf(c)?.area === a.area && dataOf(c)?.kind !== 'zone'),
    });
  }
  const { x, y } = args.pointerCoordinates;
  const hits = accepted
    .map((c) => ({ c, r: args.droppableRects.get(c.id) }))
    .filter(({ r }) => r && r.width > 0 && r.height > 0 && x >= r.left - PAD && x <= r.right + PAD && y >= r.top - PAD && y <= r.bottom + PAD)
    .sort((p, q) => {
      const byKind = dropPriority(dataOf(p.c)!.kind) - dropPriority(dataOf(q.c)!.kind);
      return byKind || p.r!.width * p.r!.height - q.r!.width * q.r!.height;
    });
  if (hits.length) return hits.map(({ c }): Collision => ({ id: c.id, data: { droppableContainer: c } }));
  if (a.kind === 'folder') {
    return closestCenter({ ...args, droppableContainers: accepted.filter((c) => dataOf(c)?.area === a.area) });
  }
  return [];
};

/**
 * Arrow keys jump between accepted targets in the same area (never to the sidebar or to zones).
 * Left/Right go along the row and wrap to the next/previous row; Up/Down go to the nearest row above/below.
 * The dragged preview is centered on the target, so the keyboard collision check picks exactly that target.
 */
const keyboardCoordinates: KeyboardCoordinateGetter = (event, { context }) => {
  const { active, droppableContainers, droppableRects, collisionRect } = context;
  const a = active?.data.current as DragData | undefined;
  const dirs = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  if (!dirs.includes(event.code)) return undefined;
  event.preventDefault();
  if (!a || !active || !collisionRect) return undefined;

  // Start from the target we're over (at first, the item itself), not from the smaller preview.
  const here = context.over ? droppableRects.get(context.over.id) : droppableRects.get(active.id);
  const cur = here
    ? { x: here.left + here.width / 2, y: here.top + here.height / 2 }
    : { x: collisionRect.left + collisionRect.width / 2, y: collisionRect.top + collisionRect.height / 2 };
  const items: { cx: number; cy: number; top: number; left: number; h: number }[] = [];
  droppableContainers.forEach((entry, id) => {
    const d = dataOf(entry);
    const r = droppableRects.get(id);
    if (!d || !r || !r.width || !r.height || d.kind === 'zone' || d.area !== a.area) return;
    if (id !== active.id && !accepts(a, d)) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (Math.abs(cx - cur.x) < 1 && Math.abs(cy - cur.y) < 1) return; // where we are now
    items.push({ cx, cy, top: r.top, left: r.left, h: r.height });
  });
  const sameRow = (i: (typeof items)[number]) => Math.abs(i.cy - cur.y) < i.h / 2;
  const by = <T,>(list: T[], key: (t: T) => number) => [...list].sort((p, q) => key(p) - key(q))[0];

  let target: (typeof items)[number] | undefined;
  switch (event.code) {
    case 'ArrowRight':
      target = by(items.filter((i) => sameRow(i) && i.cx > cur.x), (i) => i.cx) ??
        by(items.filter((i) => !sameRow(i) && i.cy > cur.y), (i) => i.top * 1e4 + i.left);
      break;
    case 'ArrowLeft':
      target = by(items.filter((i) => sameRow(i) && i.cx < cur.x), (i) => -i.cx) ??
        by(items.filter((i) => !sameRow(i) && i.cy < cur.y), (i) => -(i.top * 1e4 + i.left));
      break;
    case 'ArrowDown':
      target = by(items.filter((i) => !sameRow(i) && i.cy > cur.y), (i) => i.top * 1e4 + Math.abs(i.cx - cur.x));
      break;
    case 'ArrowUp':
      target = by(items.filter((i) => !sameRow(i) && i.cy < cur.y), (i) => -i.top * 1e4 + Math.abs(i.cx - cur.x));
      break;
  }
  if (!target) return undefined;
  return { x: target.cx - collisionRect.width / 2, y: target.cy - collisionRect.height / 2 };
};

const label = (x: { data: { current?: unknown } } | null) => dataOf(x)?.label ?? 'item';
const announcements: Announcements = {
  onDragStart: ({ active }) => `Picked up ${label(active)}.`,
  onDragOver: ({ active, over }) => (over ? `${label(active)} is over ${label(over)}.` : `${label(active)} is not over a drop target.`),
  onDragEnd: ({ active, over }) => (over ? `Dropped ${label(active)} on ${label(over)}.` : `Dropped ${label(active)}.`),
  onDragCancel: ({ active }) => `Cancelled. ${label(active)} was not moved.`,
};
const screenReaderInstructions = {
  draggable:
    'To move this item, press Space. Use the arrow keys to move it, Space to drop it, or Escape to cancel. ' +
    'On a touch screen, press and hold, then drag.',
};

function useWide() {
  const q = '(min-width: 768px)';
  const [wide, setWide] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

/**
 * One drag-and-drop context for the whole signed-in app, so things can be dragged between the page and the
 * sidebar. Mouse drags start after moving 6px; touch drags start after a 250 ms press (normal swipes still
 * scroll); keyboard drags start with Space on a focused item.
 */
export function DndProvider({ children }: { children: ReactNode }) {
  const { categories, folders, channels, store } = useData();
  const organize = useOrganize();
  const [active, setActive] = useState<DragData | null>(null);
  const wide = useWide();
  const suppressClick = useRef(0);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  // Most draggables are links. A drag that ends over its own link would otherwise follow it.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (Date.now() < suppressClick.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-dragging', !!active);
  }, [active]);

  const onDragStart = useCallback((e: DragStartEvent) => {
    setActive(dataOf(e.active) ?? null);
    suppressClick.current = Number.MAX_SAFE_INTEGER;
    navigator.vibrate?.(10);
  }, []);

  const finish = useCallback(() => {
    setActive(null);
    suppressClick.current = Date.now() + 250;
  }, []);

  const onDragEnd = useCallback(
    (e: DragEndEvent) => {
      finish();
      const a = dataOf(e.active);
      if (!a) return;
      const action = dropAction(a, dataOf(e.over) ?? null);
      switch (action.type) {
        case 'addChannel':
          organize.addChannelToCategory(action.channelId, action.categoryId);
          break;
        case 'placeCategory':
          organize.placeCategory(action.categoryId, { overId: action.overId, folderId: action.folderId });
          break;
        case 'reorderCategories': {
          const ids = categories.map((c) => c.id);
          const next = moveId(ids, action.categoryId, action.overId);
          if (next !== ids) store.reorderCategories(next);
          break;
        }
        case 'reorderFolders': {
          const ids = folders.map((f) => f.id);
          const next = moveId(ids, action.folderId, action.overId);
          if (next !== ids) store.reorderFolders(next);
          break;
        }
      }
    },
    [finish, organize, categories, folders, store],
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      // The phone drop tray is fixed at the bottom edge; scrolling the list under it would only get in the way.
      autoScroll={!(active?.kind === 'chan' && !wide)}
      accessibility={{ announcements, screenReaderInstructions }}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={finish}
    >
      {children}
      {active?.kind === 'chan' && !wide && <DropTray />}
      <DragOverlay dropAnimation={null} zIndex={70}>
        {active ? renderPreview(active) : null}
      </DragOverlay>
    </DndContext>
  );

  function renderPreview(data: DragData) {
    if (data.kind === 'cat') {
      const cat = categories.find((c) => c.id === data.id);
      return (
        <div className="drag-pill" style={cat ? chipStyle(cat) : undefined}>
          {cat && <CategoryIcon cat={cat} />} {data.label}
        </div>
      );
    }
    if (data.kind === 'folder') {
      return <div className="drag-pill"><FolderIcon size={16} /> {data.label}</div>;
    }
    const ch = channels[data.id];
    return (
      <div className="drag-pill">
        {ch && <ChannelAvatar channel={ch} size={24} />} {data.label}
        <span className="muted small">{wide ? '→ drop on a category' : ''}</span>
      </div>
    );
  }
}

/** On phones the sidebar is hidden, so dragging a channel shows the categories at the bottom as drop targets. */
function DropTray() {
  const { categories } = useData();
  return (
    <div className="drop-tray" aria-hidden>
      <div className="drop-tray-title">Drop on a category</div>
      <div className="drop-tray-list">
        {categories.map((c) => <TrayTarget key={c.id} id={c.id} />)}
        {!categories.length && <div className="muted small">No categories yet. Create one on Home.</div>}
      </div>
    </div>
  );
}

function TrayTarget({ id }: { id: string }) {
  const { categories } = useData();
  const cat = categories.find((c) => c.id === id)!;
  const data: DragData = { kind: 'cat', area: 'tray', id, label: cat.name };
  const { setNodeRef, isOver } = useDroppable({ id: dndId('tray', 'cat', id), data });
  return (
    <div ref={setNodeRef} className={`chip tray-chip${isOver ? ' is-drop-target' : ''}`} style={chipStyle(cat)}>
      <CategoryIcon cat={cat} /> {cat.name}
    </div>
  );
}
