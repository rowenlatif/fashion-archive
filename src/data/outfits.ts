import type { ImageSource } from 'expo-image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { toClothingItems, type ItemRow } from '@/data/items';
import { resolveImageUrl, resolveImageUrls, uploadImage } from '@/data/storage';
import { currentUserId } from '@/lib/current-user';
import { supabase } from '@/lib/supabase';
import type { ClothingItem, Outfit, OutfitKind, OutfitLayout, Visibility } from '@/types/domain';

export type OutfitRow = {
  id: string;
  title: string | null;
  worn_date: string;
  photo_path: string;
  composite_image_path: string | null;
  kind: OutfitKind;
  layout: OutfitLayout | null;
  visibility?: Visibility;
  outfit_tags: { tags: { label: string } | null }[];
  outfit_items: { items: ItemRow | null }[];
};

export const OUTFIT_COLUMNS = `
  id, title, worn_date, photo_path, composite_image_path, kind, layout, visibility,
  outfit_tags(tags(label)),
  outfit_items(items(id, title, category, brand, color, price, image_path, cutout_image_path, product_url))
`;

function itemRowsOf(row: OutfitRow): ItemRow[] {
  return row.outfit_items.map((oi) => oi.items).filter((item): item is ItemRow => !!item);
}

function tagsOf(row: OutfitRow): string[] {
  return row.outfit_tags.map((ot) => ot.tags?.label).filter((label): label is string => !!label);
}

// Single-outfit mapping — used for the detail fetch, where there's only one
// outfit's photo/items to resolve, so batching across outfits doesn't apply.
async function mapOutfitRow(row: OutfitRow): Promise<Outfit> {
  const [items, photoUrl, compositeImageUrl] = await Promise.all([
    toClothingItems(itemRowsOf(row)),
    resolveImageUrl('outfit-photos', row.photo_path),
    row.composite_image_path ? resolveImageUrl('outfit-photos', row.composite_image_path) : null,
  ]);
  return {
    id: row.id,
    title: row.title,
    wornDate: row.worn_date,
    photoUrl,
    photoPath: row.photo_path,
    compositeImageUrl,
    tags: tagsOf(row),
    items,
    kind: row.kind,
    layout: row.layout,
    visibility: row.visibility,
  };
}

// One person's outfits (default: yours). Someone else's come back limited to
// what they've chosen to show you.
async function fetchOutfits(userId?: string): Promise<Outfit[]> {
  const { data, error } = await supabase
    .from('outfits')
    .select(OUTFIT_COLUMNS)
    .eq('user_id', userId ?? (await currentUserId()))
    .order('worn_date', { ascending: false });
  if (error) throw error;
  return toOutfits(data as unknown as OutfitRow[]);
}

// Maps outfit rows (selected with OUTFIT_COLUMNS) to Outfits — shared with
// posts, which embed their outfits the same way.
export async function toOutfits(rows: OutfitRow[]): Promise<Outfit[]> {
  // Batched across every outfit's photo/composite in one signing request,
  // rather than per-outfit round trips.
  const photoPaths = new Set<string>();
  for (const row of rows) {
    photoPaths.add(row.photo_path);
    if (row.composite_image_path) photoPaths.add(row.composite_image_path);
  }
  const [photoUrls, itemsByOutfit] = await Promise.all([
    resolveImageUrls('outfit-photos', [...photoPaths]),
    Promise.all(rows.map((row) => toClothingItems(itemRowsOf(row)))),
  ]);

  return rows.map((row, i) => ({
    id: row.id,
    title: row.title,
    wornDate: row.worn_date,
    photoUrl: photoUrls[row.photo_path],
    photoPath: row.photo_path,
    compositeImageUrl: row.composite_image_path ? (photoUrls[row.composite_image_path] ?? null) : null,
    tags: tagsOf(row),
    items: itemsByOutfit[i],
    kind: row.kind,
    layout: row.layout,
    visibility: row.visibility,
  }));
}

export function useOutfits() {
  return useQuery({ queryKey: ['outfits'], queryFn: () => fetchOutfits() });
}

export function useOutfitsOf(userId: string | undefined) {
  return useQuery({ queryKey: ['outfits', 'of', userId], queryFn: () => fetchOutfits(userId), enabled: !!userId });
}


async function fetchOutfit(id: string): Promise<Outfit | null> {
  const { data, error } = await supabase.from('outfits').select(OUTFIT_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? mapOutfitRow(data as unknown as OutfitRow) : null;
}

export function useOutfit(id: string | undefined) {
  return useQuery({
    queryKey: ['outfit', id],
    queryFn: () => fetchOutfit(id!),
    enabled: !!id,
  });
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "Sat, Feb 7 2026" — sentence case, per the Figma linked-outfit cards.
export function formatOutfitDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()} ${date.getFullYear()}`;
}

export function useMostWornItems(outfits: Outfit[] | undefined, limit = 2) {
  return useMemo(() => {
    if (!outfits) return [];
    const counts = new Map<string, { item: ClothingItem; count: number }>();
    for (const outfit of outfits) {
      for (const item of outfit.items) {
        const entry = counts.get(item.id);
        if (entry) entry.count += 1;
        else counts.set(item.id, { item, count: 1 });
      }
    }
    return [...counts.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
      .map(({ item, count }) => ({
        title: 'Most Worn This Month',
        subtitle: `${item.title} • ${count} Day${count === 1 ? '' : 's'}`,
        image: { uri: item.imageUrl } as ImageSource,
      }));
  }, [outfits, limit]);
}

export type CreateOutfitInput = {
  // The model photo, or for freeform a snapshot of the arranged collage.
  photoUri: string;
  wornDate: string; // ISO date, YYYY-MM-DD
  title: string;
  tagId: string;
  itemIds: string[];
  kind: OutfitKind;
  layout: OutfitLayout;
  visibility: Visibility;
};

async function createOutfit(input: CreateOutfitInput): Promise<Outfit> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');

  const photoPath = await uploadImage('outfit-photos', user.id, input.photoUri);

  const { data: outfitRow, error } = await supabase
    .from('outfits')
    .insert({
      user_id: user.id,
      title: input.title,
      photo_path: photoPath,
      worn_date: input.wornDate,
      kind: input.kind,
      layout: input.layout,
      visibility: input.visibility,
    })
    .select('id')
    .single();
  if (error) throw error;

  const outfitId = outfitRow.id as string;

  if (input.itemIds.length > 0) {
    const { error: itemsError } = await supabase
      .from('outfit_items')
      .insert(input.itemIds.map((itemId) => ({ outfit_id: outfitId, item_id: itemId })));
    if (itemsError) throw itemsError;
  }

  const { error: tagError } = await supabase
    .from('outfit_tags')
    .insert({ outfit_id: outfitId, tag_id: input.tagId });
  if (tagError) throw tagError;

  const outfit = await fetchOutfit(outfitId);
  if (!outfit) throw new Error('Failed to load newly created outfit');
  return outfit;
}

export function useCreateOutfit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOutfit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
    },
  });
}

export type UpdateOutfitInput = {
  id: string;
  wornDate: string; // ISO date, YYYY-MM-DD
  title: string;
  tagId: string;
  itemIds: string[];
  layout: OutfitLayout;
  visibility: Visibility;
  // Freeform only: a fresh snapshot of the re-arranged collage. Model photos
  // aren't changed when editing.
  photoUri?: string;
};

// Edits an existing outfit's details, pieces and arrangement.
async function updateOutfit(input: UpdateOutfitInput): Promise<void> {
  const changes: Record<string, unknown> = {
    title: input.title,
    worn_date: input.wornDate,
    layout: input.layout,
    visibility: input.visibility,
    updated_at: new Date().toISOString(),
  };

  let oldPhotoPath: string | null = null;
  if (input.photoUri) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not signed in');
    const { data: current } = await supabase.from('outfits').select('photo_path').eq('id', input.id).single();
    oldPhotoPath = (current?.photo_path as string | undefined) ?? null;
    changes.photo_path = await uploadImage('outfit-photos', user.id, input.photoUri);
  }

  const { error } = await supabase.from('outfits').update(changes).eq('id', input.id);
  if (error) throw error;
  // Best effort: drop the replaced snapshot.
  if (oldPhotoPath) await supabase.storage.from('outfit-photos').remove([oldPhotoPath]);

  // Replace the item and tag links wholesale — simpler than diffing, and the
  // link tables hold nothing but the pairs themselves.
  const { error: clearItems } = await supabase.from('outfit_items').delete().eq('outfit_id', input.id);
  if (clearItems) throw clearItems;
  if (input.itemIds.length > 0) {
    const { error: itemsError } = await supabase
      .from('outfit_items')
      .insert(input.itemIds.map((itemId) => ({ outfit_id: input.id, item_id: itemId })));
    if (itemsError) throw itemsError;
  }

  const { error: clearTags } = await supabase.from('outfit_tags').delete().eq('outfit_id', input.id);
  if (clearTags) throw clearTags;
  const { error: tagError } = await supabase.from('outfit_tags').insert({ outfit_id: input.id, tag_id: input.tagId });
  if (tagError) throw tagError;
}

export function useUpdateOutfit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateOutfit,
    onSuccess: (_data, input) => {
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
      queryClient.invalidateQueries({ queryKey: ['outfit', input.id] });
    },
  });
}

// Deletes an outfit (its item/tag links cascade) and its photo. The pieces
// themselves stay in the wardrobe.
async function deleteOutfit(id: string): Promise<void> {
  const { data, error: readError } = await supabase.from('outfits').select('photo_path').eq('id', id).single();
  if (readError) throw readError;

  const { error } = await supabase.from('outfits').delete().eq('id', id);
  if (error) throw error;

  // Best effort: a leftover file is harmless, so don't fail the delete over it.
  await supabase.storage.from('outfit-photos').remove([data.photo_path as string]);
}

export function useDeleteOutfit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteOutfit,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
      queryClient.removeQueries({ queryKey: ['outfit', id] });
    },
  });
}
