import { useMemo, useRef } from 'react';
import { useData } from './DataContext';
import { useToast } from '../components/Toast';
import { placeCategory, snapshotCategory, snapshotFolder, withCategory } from './organize';
import { CATEGORY_COLORS } from '../types';

/**
 * Organizing actions with immediate effect and an Undo toast. The store applies changes locally first
 * (localStorage in the demo, Firestore's local cache otherwise), so the UI updates before the server answers.
 */
export function useOrganize() {
  const data = useData();
  const { toast } = useToast();
  const ref = useRef(data);
  ref.current = data;

  return useMemo(() => {
    const fail = (what: string) => (e: unknown) =>
      toast({ message: `Couldn't ${what}: ${(e as Error)?.message ?? e}`, tone: 'error' });

    return {
      deleteCategory(id: string) {
        const { categories, channels, store } = ref.current;
        const cat = categories.find((c) => c.id === id);
        if (!cat) return;
        const snap = snapshotCategory(cat, channels);
        store.deleteCategory(id).catch(fail('delete the category'));
        const n = snap.members.length;
        toast({
          message: `Deleted "${cat.name}"${n ? ` (removed from ${n} channel${n === 1 ? '' : 's'})` : ''}`,
          action: {
            label: 'Undo',
            run: async () => {
              await ref.current.store.restoreCategory(snap);
              toast({ message: `Restored "${cat.name}"` });
            },
          },
        });
      },

      deleteFolder(id: string) {
        const { folders, categories, store } = ref.current;
        const folder = folders.find((f) => f.id === id);
        if (!folder) return;
        const snap = snapshotFolder(folder, categories);
        store.deleteFolder(id).catch(fail('delete the folder'));
        const n = snap.categoryIds.length;
        toast({
          message: `Deleted folder "${folder.name}"${n ? `; ${n} categor${n === 1 ? 'y' : 'ies'} moved to the top level` : ''}`,
          action: {
            label: 'Undo',
            run: async () => {
              await ref.current.store.restoreFolder(snap);
              toast({ message: `Restored "${folder.name}"` });
            },
          },
        });
      },

      /** Adds a channel to one more category (used by drag and drop). */
      addChannelToCategory(channelId: string, categoryId: string) {
        const { channels, categories, store } = ref.current;
        const ch = channels[channelId];
        const cat = categories.find((c) => c.id === categoryId);
        if (!ch || !cat) return;
        if (ch.categoryIds.includes(categoryId)) {
          toast({ message: `"${ch.title}" is already in ${cat.name}` });
          return;
        }
        const before = { categoryIds: ch.categoryIds, status: ch.status };
        ref.current.setChannelCategories(channelId, withCategory(ch.categoryIds, categoryId)).catch(fail('add the channel'));
        toast({
          message: `Added "${ch.title}" to ${cat.name}`,
          action: { label: 'Undo', run: () => store.patchChannels([{ id: channelId, patch: before }]) },
        });
      },

      /** Moves a category in the folder layout; announces folder changes with an Undo. */
      placeCategory(categoryId: string, target: { overId: string | null; folderId: string | null }) {
        const { categories, folders, store } = ref.current;
        const cat = categories.find((c) => c.id === categoryId);
        if (!cat) return;
        const p = placeCategory(categories, folders.map((f) => f.id), categoryId, target);
        if (!p.changed) return;
        const oldIds = categories.map((c) => c.id);
        const known = folders.some((f) => f.id === cat.folderId);
        const oldFolder = known ? (cat.folderId as string) : null;
        store.moveCategory(categoryId, p.folderId, p.orderedIds).catch(fail('move the category'));
        if (p.folderId !== oldFolder) {
          const where = p.folderId ? folders.find((f) => f.id === p.folderId)?.name ?? 'folder' : 'the top level';
          toast({
            message: `Moved "${cat.name}" to ${where}`,
            action: { label: 'Undo', run: () => store.moveCategory(categoryId, oldFolder, oldIds) },
          });
        }
      },

      /** Creates a category, or returns the id of an existing one with the same name. */
      async createCategory(name: string, folderId: string | null = null): Promise<string | null> {
        const { categories, store } = ref.current;
        const trimmed = name.trim();
        if (!trimmed) return null;
        const existing = categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
        if (existing) {
          toast({ message: `"${existing.name}" already exists` });
          return existing.id;
        }
        return store.addCategory(trimmed, CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length], folderId);
      },
    };
  }, [toast]);
}
