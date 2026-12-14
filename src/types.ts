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

/** Muted "vintage ink" colors that suit the notepad design: brick, mustard, slate, sage, violet, rose, teal, warm grey. */
export const CATEGORY_COLORS = [
  '#b5544a', '#c49a3c', '#5b7fa6', '#6e9672', '#8a72a8', '#b8718c', '#4f8f93', '#8f8778',
];

/** The bright colors used before v2, mapped to their muted replacements so existing categories calm down too. */
const LEGACY_COLORS: Record<string, string> = {
  '#ff5a4e': '#b5544a', '#f5b83d': '#c49a3c', '#4fa3ff': '#5b7fa6', '#3ccf8e': '#6e9672',
  '#b17cff': '#8a72a8', '#ff7ab8': '#b8718c', '#2ec4d6': '#4f8f93', '#a3a3a3': '#8f8778',
};

/** The color to show for a stored category color. */
export function displayColor(color: string): string {
  return LEGACY_COLORS[color.toLowerCase()] ?? color;
}

/** Quick picks for the category emoji picker; any emoji can also be typed in. */
export const CATEGORY_EMOJIS = [
  '🎮', '🎵', '🎬', '📚', '🧪', '💻', '🤖', '🔧', '🍳', '🏋️', '⚽', '🏎️',
  '✈️', '🌍', '🐾', '🌱', '🎨', '📷', '😂', '🎙️', '📰', '💰', '🧠', '🚀',
  '🏠', '👶', '💄', '🛠️', '🎲', '🧘', '🎸', '⭐',
];
