import { useState } from 'react';
import type { Channel } from '../types';
import { useData } from '../data/DataContext';
import { CategoryChips } from './CategoryChips';
import { chipStyle } from './CategoryIcon';

export function ChannelAvatar({ channel, size = 44 }: { channel: Channel; size?: number }) {
  return channel.thumbnail ? (
    <img className="avatar" src={channel.thumbnail} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" />
  ) : (
    <div className="avatar avatar-fallback" style={{ width: size, height: size }}>{channel.title[0]}</div>
  );
}

/** A channel row; tap "Edit" to change its categories inline. */
export function ChannelCard({ channel, startOpen = false }: { channel: Channel; startOpen?: boolean }) {
  const { categories, setChannelCategories } = useData();
  const [open, setOpen] = useState(startOpen);
  const cats = categories.filter((c) => channel.categoryIds.includes(c.id));

  return (
    <div className="channel-card">
      <div className="channel-row">
        <a href={`https://www.youtube.com/channel/${channel.id}`} target="_blank" rel="noreferrer">
          <ChannelAvatar channel={channel} />
        </a>
        <div className="channel-info">
          <div className="channel-title">
            {channel.title}
            {channel.status === 'unsubscribed' && <span className="tag">Unsubscribed</span>}
          </div>
          <div className="channel-cats">
            {cats.length ? (
              cats.map((c) => (
                <span key={c.id} className={`mini-tag${c.emoji ? ' mini-tag-emoji' : ''}`} style={chipStyle(c)}>
                  {c.emoji && `${c.emoji} `}{c.name}
                </span>
              ))
            ) : (
              <span className="muted">No category</span>
            )}
          </div>
        </div>
        <button className="btn btn-ghost btn-small" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Done' : 'Edit'}
        </button>
      </div>
      {open && (
        <div className="channel-edit">
          <CategoryChips
            size="sm"
            allowCreate
            selected={channel.categoryIds}
            onChange={(ids) => setChannelCategories(channel.id, ids)}
          />
        </div>
      )}
    </div>
  );
}
