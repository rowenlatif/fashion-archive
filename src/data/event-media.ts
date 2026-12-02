import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ITEM_COLUMNS, toClothingItems, type ItemRow } from '@/data/items';
import { OUTFIT_COLUMNS, toOutfits, type OutfitRow } from '@/data/outfits';
import { resolveImageUrls, uploadImage } from '@/data/storage';
import { currentUserId } from '@/lib/current-user';
import { supabase } from '@/lib/supabase';
import type { ClothingItem, Outfit } from '@/types/domain';

// What people share to an event after going: the fit they wore, their haul
// (pieces picked up there), and photos for the album.

export type EventMedia =
  | { id: string; userId: string; kind: 'fit'; outfit: Outfit; at: Date }
  | { id: string; userId: string; kind: 'haul'; item: ClothingItem; at: Date }
  | { id: string; userId: string; kind: 'photo'; uri: string; at: Date; taggedIds: string[] };

type MediaRow = {
  id: string;
  user_id: string;
  kind: 'fit' | 'haul' | 'photo';
  photo_path: string | null;
  tagged_ids: string[] | null;
  created_at: string;
  outfits: OutfitRow | null;
  items: ItemRow | null;
};

async function fetchEventMedia(eventId: string): Promise<EventMedia[]> {
  const { data, error } = await supabase
    .from('event_media')
    .select(`id, user_id, kind, photo_path, tagged_ids, created_at, outfits(${OUTFIT_COLUMNS}), items(${ITEM_COLUMNS})`)
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = data as unknown as MediaRow[];
  const [outfits, items, photos] = await Promise.all([
    toOutfits(rows.map((r) => r.outfits).filter((o): o is OutfitRow => !!o)),
    toClothingItems(rows.map((r) => r.items).filter((i): i is ItemRow => !!i)),
    resolveImageUrls(
      'event-photos',
      rows.map((r) => r.photo_path).filter((p): p is string => !!p),
    ),
  ]);
  const outfitById = new Map(outfits.map((o) => [o.id, o]));
  const itemById = new Map(items.map((i) => [i.id, i]));
  return rows
    .map((r): EventMedia | null => {
      const base = { id: r.id, userId: r.user_id, at: new Date(r.created_at) };
      if (r.kind === 'fit' && r.outfits && outfitById.has(r.outfits.id))
        return { ...base, kind: 'fit', outfit: outfitById.get(r.outfits.id)! };
      if (r.kind === 'haul' && r.items && itemById.has(r.items.id))
        return { ...base, kind: 'haul', item: itemById.get(r.items.id)! };
      if (r.kind === 'photo' && r.photo_path && photos[r.photo_path])
        return { ...base, kind: 'photo', uri: photos[r.photo_path], taggedIds: r.tagged_ids ?? [] };
      return null;
    })
    .filter((m): m is EventMedia => !!m);
}

export function useEventMedia(eventId: string | undefined) {
  return useQuery({ queryKey: ['event-media', eventId], queryFn: () => fetchEventMedia(eventId!), enabled: !!eventId });
}

export type AddMediaInput =
  | { eventId: string; kind: 'fit'; outfitIds: string[] }
  | { eventId: string; kind: 'haul'; itemIds: string[] }
  | { eventId: string; kind: 'photo'; uris: string[]; taggedIds?: string[] };

export function useAddEventMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AddMediaInput) => {
      const me = await currentUserId();
      const rows =
        input.kind === 'fit'
          ? input.outfitIds.map((outfit_id) => ({ outfit_id }))
          : input.kind === 'haul'
            ? input.itemIds.map((item_id) => ({ item_id }))
            : await Promise.all(
                input.uris.map(async (uri) => ({
                  photo_path: await uploadImage('event-photos', me, uri),
                  tagged_ids: input.taggedIds ?? [],
                })),
              );
      if (rows.length === 0) return;
      const { error } = await supabase
        .from('event_media')
        .insert(rows.map((row) => ({ event_id: input.eventId, kind: input.kind, ...row })));
      if (error && error.code !== '23505') throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-media'] }),
  });
}

// Take your own fit, haul pieces or photos back off an event.
export function useRemoveEventMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ ids }: { ids: string[] }) => {
      const { error } = await supabase.from('event_media').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-media'] }),
  });
}

// Events you've already shared something to (so the "add your fit" nudge
// stops once you have).
export function useMySharedEventIds() {
  return useQuery({
    queryKey: ['event-media', 'mine'],
    queryFn: async () => {
      const me = await currentUserId();
      const { data, error } = await supabase.from('event_media').select('event_id').eq('user_id', me);
      if (error) throw error;
      return [...new Set((data ?? []).map((r) => r.event_id as string))];
    },
  });
}
