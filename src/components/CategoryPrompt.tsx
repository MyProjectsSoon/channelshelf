import { useEffect, useState } from 'react';
import { useData } from '../data/DataContext';
import { notificationsSupported, setNotificationsEnabled } from '../notify';
import { ChannelAvatar } from './ChannelCard';
import { CategoryChips } from './CategoryChips';

/** Modal (bottom sheet on phones) asking which categories a newly found subscription belongs in. */
export function CategoryPrompt() {
  const { promptQueue, setChannelCategories, store, categories } = useData();
  const channel = promptQueue[0];
  const [selected, setSelected] = useState<string[]>([]);
  const [askNotify, setAskNotify] = useState(
    () => notificationsSupported() && Notification.permission === 'default',
  );

  useEffect(() => setSelected([]), [channel?.id]);

  useEffect(() => {
    if (!channel) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && later();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!channel) return null;

  function later() {
    store.patchChannels([{ id: channel.id, patch: { status: 'uncategorized' } }]);
  }

  return (
    <div className="sheet-backdrop" role="presentation">
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="prompt-title">
        <div className="sheet-handle" />
        <div className="eyebrow">
          New subscription{promptQueue.length > 1 ? ` · 1 of ${promptQueue.length}` : ''}
        </div>
        <div className="prompt-channel">
          <ChannelAvatar channel={channel} size={56} />
          <div>
            <h2 id="prompt-title">{channel.title}</h2>
            {channel.description && <p className="muted clamp-2">{channel.description}</p>}
          </div>
        </div>
        <p className="prompt-q">
          {categories.length ? 'Which categories should it go in?' : 'Create your first category for it:'}
        </p>
        <CategoryChips selected={selected} onChange={setSelected} allowCreate />
        {askNotify && (
          <button
            className="link small"
            onClick={async () => {
              await setNotificationsEnabled(true);
              setAskNotify(false);
            }}
          >
            Notify me about new subscriptions when the app is in the background
          </button>
        )}
        <div className="sheet-actions">
          <button className="btn btn-ghost" onClick={later}>Later</button>
          <button
            className="btn btn-primary"
            disabled={!selected.length}
            onClick={() => setChannelCategories(channel.id, selected)}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
