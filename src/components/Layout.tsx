import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';
import { useState } from 'react';
import { groupCategories } from '../data/folders';
import { ChevronIcon, FolderIcon, GearIcon, HomeIcon, ListIcon, SyncIcon } from './Icons';
import { CategoryPrompt } from './CategoryPrompt';
import { CategoryIcon } from './CategoryIcon';

/** Sidebar folders the user collapsed, remembered per device. */
const CLOSED_KEY = 'channelshelf-closed-folders';

export function Layout() {
  const { ytToken, signIn, mode } = useAuth();
  const { syncing, syncNow, syncError, categories, folders, uncategorized, channels } = useData();
  const count = (id: string) => Object.values(channels).filter((c) => c.status !== 'unsubscribed' && c.categoryIds.includes(id)).length;
  const { loose, groups } = groupCategories(categories, folders);
  const [closed, setClosed] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CLOSED_KEY) ?? '[]');
    } catch {
      return [];
    }
  });
  const toggleFolder = (id: string) => {
    const next = closed.includes(id) ? closed.filter((x) => x !== id) : [...closed, id];
    setClosed(next);
    try {
      localStorage.setItem(CLOSED_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img src="/icon.svg" alt="" width={28} height={28} /> ChannelShelf
        </div>
        <nav className="side-nav">
          <NavLink to="/" end><HomeIcon /> Home</NavLink>
          <NavLink to="/channels"><ListIcon /> All channels{uncategorized.length > 0 && <span className="badge">{uncategorized.length}</span>}</NavLink>
          <NavLink to="/settings"><GearIcon /> Settings</NavLink>
        </nav>
        <div className="side-heading">Categories</div>
        <nav className="side-cats">
          {loose.map((c) => (
            <NavLink key={c.id} to={`/c/${c.id}`}>
              <CategoryIcon cat={c} /> <span className="grow">{c.name}</span>
              <span className="muted small">{count(c.id)}</span>
            </NavLink>
          ))}
          {groups.map(({ folder, categories: inside }) => {
            const open = !closed.includes(folder.id);
            return (
              <div key={folder.id} className="side-folder">
                <div className="side-folder-row">
                  <button className="side-toggle" onClick={() => toggleFolder(folder.id)} aria-expanded={open}
                    aria-label={`${open ? 'Collapse' : 'Expand'} ${folder.name}`}>
                    <ChevronIcon open={open} />
                  </button>
                  <NavLink to={`/f/${folder.id}`} className="grow">
                    <FolderIcon size={18} /> <span className="grow">{folder.name}</span>
                    <span className="muted small">{inside.length}</span>
                  </NavLink>
                </div>
                {open && inside.map((c) => (
                  <NavLink key={c.id} to={`/c/${c.id}`} className="side-nested">
                    <CategoryIcon cat={c} /> <span className="grow">{c.name}</span>
                    <span className="muted small">{count(c.id)}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
          {!categories.length && !folders.length && <div className="muted small pad">No categories yet</div>}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="brand mobile-only">
            <img src="/icon.svg" alt="" width={26} height={26} /> ChannelShelf
          </div>
          {mode === 'demo' && <span className="tag">Demo</span>}
          <div className="grow" />
          <button className="icon-btn" onClick={syncNow} disabled={syncing || !ytToken} aria-label="Check for new subscriptions" title="Check for new subscriptions">
            <SyncIcon spinning={syncing} />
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
