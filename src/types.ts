/** new = just detected, waiting for the category prompt. uncategorized = user chose "Later" (or initial import). */
export type ChannelStatus = 'new' | 'uncategorized' | 'categorized' | 'unsubscribed';

export interface Category {
  id: string;
  name: string;
  color: string;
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
