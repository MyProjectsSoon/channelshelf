import { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { Channel } from '../types';
import { useData } from '../data/DataContext';
import { CategoryChips } from './CategoryChips';
import { chipStyle } from './CategoryIcon';
import { dndId, type DragData } from '../dnd/model';

export function ChannelAvatar({ channel, size = 44 }: { channel: Channel; size?: number }) {
  return channel.thumbnail ? (
    <img className="avatar" src={channel.thumbnail} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" draggable={false} />
  ) : (
    <div className="avatar avatar-fallback" style={{ width: size, height: size }}>{channel.title[0]}</div>
  );
}

/**
 * A channel row; tap "Edit" to change its categories inline.
 * The row can also be dragged onto a category: the sidebar on desktop, a drop tray on phones (press and hold).
 * Keyboard users use "Edit", so the row itself isn't an extra tab stop.
 */
export function ChannelCard({ channel, startOpen = false }: { channel: Channel; startOpen?: boolean }) {
  const { categories, setChannelCategories } = useData();
  const [open, setOpen] = useState(startOpen);
  const cats = categories.filter((c) => channel.categoryIds.includes(c.id));
  const data: DragData = { kind: 'chan', area: 'chan', id: channel.id, label: channel.title };
  const drag = useDraggable({ id: dndId('chan', 'chan', channel.id), data, disabled: channel.status === 'unsubscribed' });

  return (
    <div className={`channel-card${drag.isDragging ? ' is-drag-source' : ''}`}>
      <div
        className="channel-row"
        ref={(el) => {
          drag.setNodeRef(el);
          drag.setActivatorNodeRef(el); // so Space on the Edit button doesn't start a drag
        }}
        {...drag.listeners}
        data-draggable=""
      >
        <a href={`https://www.youtube.com/channel/${channel.id}`} target="_blank" rel="noreferrer" draggable={false}>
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
