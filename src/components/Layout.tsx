import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useData } from '../data/DataContext';
import { GearIcon, HomeIcon, ListIcon, SyncIcon } from './Icons';
import { CategoryPrompt } from './CategoryPrompt';

export function Layout() {
  const { ytToken, signIn, mode } = useAuth();
  const { syncing, syncNow, syncError, categories, uncategorized, channels } = useData();
  const count = (id: string) => Object.values(channels).filter((c) => c.status !== 'unsubscribed' && c.categoryIds.includes(id)).length;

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
          {categories.map((c) => (
            <NavLink key={c.id} to={`/c/${c.id}`}>
              <span className="dot" style={{ background: c.color }} /> <span className="grow">{c.name}</span>
              <span className="muted small">{count(c.id)}</span>
            </NavLink>
          ))}
          {!categories.length && <div className="muted small pad">No categories yet</div>}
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
