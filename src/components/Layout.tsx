import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';
import { groupCategories } from '../data/folders';
import { useOrganize } from '../data/useOrganize';
import { ChevronIcon, FolderIcon, GearIcon, HomeIcon, ListIcon, PlusIcon, SyncIcon } from './Icons';
import { CategoryPrompt } from './CategoryPrompt';
import { CategoryIcon } from './CategoryIcon';
import { DndProvider } from '../dnd/DndProvider';
import { DropZone } from '../dnd/DropZone';
import { dndId } from '../dnd/model';
import { useSortableItem } from '../dnd/useSortableItem';
import { isTyping } from '../keys';
import type { Category, Folder } from '../types';

/** Sidebar folders the user collapsed, remembered per device. */
const CLOSED_KEY = 'channelshelf-closed-folders';

export function Layout() {
  return (
    <DndProvider>
      <Shell />
    </DndProvider>
  );
}

/** Global keys: "/" jumps to the channel search. */
function useShortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (e.key === '/') {
        e.preventDefault();
        const search = document.getElementById('channel-search');
        if (search) search.focus();
        else navigate('/channels', { state: { focusSearch: true } });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
}

/** Re-render every `ms` so "sync 3m" stays current. */
function useTick(ms: number) {
  const [, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

/** Folder name as a workspace label: lower case, spaces as dashes, short. */
export function workspaceName(name: string) {
  const s = name.trim().toLowerCase().replace(/\s+/g, '-');
  return s.length > 14 ? `${s.slice(0, 13)}…` : s;
}

/** "sync 2m" style age of the last sync. */
export function sinceLabel(at: number | undefined, now = Date.now()) {
  if (!at) return 'sync';
  const m = Math.floor((now - at) / 60_000);
  if (m < 1) return 'synced';
  if (m < 60) return `sync ${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `sync ${h}h` : `sync ${Math.floor(h / 24)}d`;
}

function Shell() {
  const { ytToken, signIn, mode } = useAuth();
  const { syncing, syncNow, syncError, uncategorized, folders, meta } = useData();
  const sortedFolders = [...folders].sort((a, b) => a.order - b.order);
  useShortcuts();
  useTick(30_000);

  return (
    <div className="shell">
      <Sidebar />

      <div className="main">
        <header className="topbar">
          <nav className="workspaces grow" aria-label="Workspaces">
            <NavLink to="/" end>1:home</NavLink>
            {sortedFolders.map((f, i) => (
              <NavLink key={f.id} to={`/f/${f.id}`}>{i + 2}:{workspaceName(f.name)}</NavLink>
            ))}
          </nav>
          {mode === 'demo' && <span className="tag">demo</span>}
          <button className={`sync-status${ytToken ? '' : ' off'}`} onClick={syncNow} disabled={syncing || !ytToken}
            aria-label="Check for new subscriptions" title="Check for new subscriptions">
            {syncing ? <><SyncIcon spinning /> sync…</> : ytToken ? <>● {sinceLabel(meta?.lastSyncAt)}</> : <>○ offline</>}
          </button>
        </header>
        {!ytToken && (
          <div className="banner">
            <span>YouTube access expired, so new subscriptions can't be detected.</span>
            <button className="btn btn-small btn-primary" onClick={signIn}>Reconnect</button>
          </div>
        )}
        {syncError && <div className="banner banner-error">Sync failed: {syncError}</div>}
        <main className="content">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav">
        <NavLink to="/" end><HomeIcon /><span>Home</span></NavLink>
        <NavLink to="/channels">
          <span className="icon-wrap"><ListIcon />{uncategorized.length > 0 && <span className="badge badge-dot">{uncategorized.length}</span>}</span>
          <span>Channels</span>
        </NavLink>
        <NavLink to="/settings"><GearIcon /><span>Settings</span></NavLink>
      </nav>

      <CategoryPrompt />
    </div>
  );
}

function Sidebar() {
  const { categories, folders, uncategorized, channels } = useData();
  const { createCategory } = useOrganize();
  const count = (id: string) => Object.values(channels).filter((c) => c.status !== 'unsubscribed' && c.categoryIds.includes(id)).length;
  const { loose, groups } = groupCategories(categories, folders);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [closed, setClosed] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CLOSED_KEY) ?? '[]');
    } catch {
      return [];
    }
  });
  const setOpen = (id: string, open: boolean) => {
    const next = open ? closed.filter((x) => x !== id) : [...new Set([...closed, id])];
    setClosed(next);
    try {
      localStorage.setItem(CLOSED_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createCategory(name);
    setName('');
    setAdding(false);
  };

  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="/icon.svg" alt="" width={28} height={28} /> YouTube Shelf
      </div>
      <nav className="side-nav">
        <NavLink to="/" end><HomeIcon /> Home</NavLink>
        <NavLink to="/channels"><ListIcon /> All channels{uncategorized.length > 0 && <span className="badge">{uncategorized.length}</span>}</NavLink>
        <NavLink to="/settings"><GearIcon /> Settings</NavLink>
      </nav>
      <div className="side-heading side-heading-row">
        <span className="grow">Categories</span>
        <button type="button" className="side-add" onClick={() => setAdding((a) => !a)} aria-expanded={adding}
          aria-label="New category" title="New category">
          <PlusIcon />
        </button>
      </div>
      {adding && (
        <form className="side-new" onSubmit={create}>
          <input autoFocus value={name} maxLength={40} placeholder="Category name" aria-label="New category name"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setAdding(false);
                setName('');
              }
            }}
            onBlur={() => !name.trim() && setAdding(false)} />
        </form>
      )}
      <DropZone as="nav" area="side" folderId={null} label="the top level" className="side-cats">
        <SortableContext items={loose.map((c) => dndId('side', 'cat', c.id))} strategy={verticalListSortingStrategy}>
          {loose.map((c) => <SideCategory key={c.id} cat={c} container={null} count={count(c.id)} />)}
        </SortableContext>
        <SortableContext items={groups.map((g) => dndId('side', 'folder', g.folder.id))} strategy={verticalListSortingStrategy}>
          {groups.map(({ folder, categories: inside }) => (
            <SideFolder key={folder.id} folder={folder} inside={inside} open={!closed.includes(folder.id)}
              setOpen={(o) => setOpen(folder.id, o)} count={count} />
          ))}
        </SortableContext>
        {!categories.length && !folders.length && (
          <div className="muted small pad">
            No categories yet.{' '}
            <button type="button" className="link small" onClick={() => setAdding(true)}>Create one</button>
          </div>
        )}
      </DropZone>
      {categories.length > 0 && (
        <p className="muted small side-tip">Tip: drag a channel from All channels onto a category to add it.</p>
      )}
    </aside>
  );
}

function SideCategory({ cat, container, count }: { cat: Category; container: string | null; count: number }) {
  const s = useSortableItem({ kind: 'cat', area: 'side', id: cat.id, container, label: cat.name });
  return (
    <NavLink ref={s.setNodeRef} to={`/c/${cat.id}`} style={s.style}
      className={({ isActive }) => [container ? 'side-nested' : '', isActive ? 'active' : '', s.className].filter(Boolean).join(' ')}
      {...s.handleProps}>
      <CategoryIcon cat={cat} /> <span className="grow">{cat.name}</span>
      <span className="muted small">{count}</span>
    </NavLink>
  );
}

function SideFolder({ folder, inside, open, setOpen, count }: {
  folder: Folder; inside: Category[]; open: boolean; setOpen(open: boolean): void; count(id: string): number;
}) {
  const s = useSortableItem({ kind: 'folder', area: 'side', id: folder.id, label: `folder ${folder.name}` });
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;
  // Spring-loaded folder: hovering a closed folder while dragging a category or channel opens it.
  const hovering = s.isOver && !open && (s.activeData?.kind === 'cat' || s.activeData?.kind === 'chan');
  useEffect(() => {
    if (!hovering) return;
    const t = setTimeout(() => setOpenRef.current(true), 600);
    return () => clearTimeout(t);
  }, [hovering]);

  return (
    <div ref={s.setNodeRef} style={s.style} className={`side-folder ${s.className}`}>
      <div className="side-folder-row">
        <button className="side-toggle" onClick={() => setOpen(!open)} aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${folder.name}`}>
          <ChevronIcon open={open} />
        </button>
        <NavLink to={`/f/${folder.id}`} className="grow" {...s.handleProps}>
          <FolderIcon size={18} /> <span className="grow">{folder.name}</span>
          <span className="muted small">{inside.length}</span>
        </NavLink>
      </div>
      {open && (
        <SortableContext items={inside.map((c) => dndId('side', 'cat', c.id))} strategy={verticalListSortingStrategy}>
          {inside.map((c) => <SideCategory key={c.id} cat={c} container={folder.id} count={count(c.id)} />)}
        </SortableContext>
      )}
    </div>
  );
}
