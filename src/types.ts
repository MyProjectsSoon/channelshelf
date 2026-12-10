/** new = just detected, waiting for the category prompt. uncategorized = user chose "Later" (or initial import). */
export type ChannelStatus = 'new' | 'uncategorized' | 'categorized' | 'unsubscribed';

export interface Category {
  id: string;
  name: string;
  color: string;
  /** When set, shown instead of the color dot. Empty/null = use the color. */
  emoji?: string | null;
  /** Folder this category sits in (one level only). Empty/null = top level. */
  folderId?: string | null;
  order: number;
  createdAt: number;
}

/** A named group of categories. Folders can't contain folders. */
export interface Folder {
  id: string;
  name: string;
  order: number;
  createdAt: number;
}

export interface Channel {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  uploadsPlaylistId: string;
  categoryIds: string[];
  subscribedAt: string;
  firstSeenAt: number;
  status: ChannelStatus;
}

export interface SyncMeta {
  lastSyncAt: number;
  initialImportDone: boolean;
  initialImportAt: number;
}

export interface Subscription {
  channelId: string;
  title: string;
  description: string;
  thumbnail: string;
  subscribedAt: string;
}

export interface Video {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  channelId: string;
  channelTitle: string;
}

export const CATEGORY_COLORS = [
  '#ff5a4e', '#f5b83d', '#4fa3ff', '#3ccf8e', '#b17cff', '#ff7ab8', '#2ec4d6', '#a3a3a3',
];

/** Quick picks for the category emoji picker; any emoji can also be typed in. */
export const CATEGORY_EMOJIS = [
  '🎮', '🎵', '🎬', '📚', '🧪', '💻', '🤖', '🔧', '🍳', '🏋️', '⚽', '🏎️',
  '✈️', '🌍', '🐾', '🌱', '🎨', '📷', '😂', '🎙️', '📰', '💰', '🧠', '🚀',
  '🏠', '👶', '💄', '🛠️', '🎲', '🧘', '🎸', '⭐',
];
