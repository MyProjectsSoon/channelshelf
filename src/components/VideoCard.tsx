import type { Video } from '../types';

export function timeAgo(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const units: [number, string][] = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [secs, name] of units) {
    const n = Math.floor(s / secs);
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

export function VideoCard({ video }: { video: Video }) {
  return (
    <a className="video-card" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">
      <div className="video-thumb">
        <img src={video.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
      </div>
      <div className="video-meta">
        <div className="video-title">{video.title}</div>
        <div className="muted small">
          {video.channelTitle} · {timeAgo(video.publishedAt)}
        </div>
      </div>
    </a>
  );
}
