import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { resolveImageUrls, uploadImage } from '@/data/storage';
import { supabase } from '@/lib/supabase';
import type { ClothingItem, ImageSourceKind, ItemCategory } from '@/types/domain';

export type ItemRow = {
  id: string;
  title: string;
  category: ItemCategory;
  brand: string | null;
  color: string;
  // Postgres numeric — may arrive as a string.
  price: number | string | null;
  image_path: string;
  cutout_image_path: string | null;
};

const ITEM_COLUMNS = 'id, title, category, brand, color, price, image_path, cutout_image_path';

// Resolves every row's image_path/cutout_image_path to signed URLs in one
// batched request, rather than one round trip per item.
export async function toClothingItems(rows: ItemRow[]): Promise<ClothingItem[]> {
  const paths = new Set<string>();
  for (const row of rows) {
    paths.add(row.image_path);
    if (row.cutout_image_path) paths.add(row.cutout_image_path);
  }
  const urls = await resolveImageUrls('item-images', [...paths]);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    brand: row.brand,
    color: row.color,
    price: row.price === null ? null : Number(row.price),
    imageUrl: urls[row.image_path],
    cutoutImageUrl: row.cutout_image_path ? (urls[row.cutout_image_path] ?? null) : null,
  }));
}

async function fetchItems(): Promise<ClothingItem[]> {
  const { data, error } = await supabase
    .from('items')
    .select(ITEM_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return toClothingItems(data as ItemRow[]);
}

export function useItems() {
  return useQuery({ queryKey: ['items'], queryFn: fetchItems });
}

export type ItemFields = {
  title: string;
  category: ItemCategory;
  brand: string;
  color: string;
  price: number | null;
};

export type CreateItemInput = ItemFields & {
  image: { kind: ImageSourceKind; uri: string };
};

async function requireUserId(): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  return user.id;
}

async function createItem(input: CreateItemInput): Promise<ClothingItem> {
  const userId = await requireUserId();

  const imagePath =
    input.image.kind === 'link' ? input.image.uri : await uploadImage('item-images', userId, input.image.uri);

  const { data, error } = await supabase
    .from('items')
    .insert({
      user_id: userId,
      title: input.title,
      category: input.category,
      brand: input.brand || null,
      color: input.color,
      price: input.price,
      image_path: imagePath,
      image_source: input.image.kind,
    })
    .select(ITEM_COLUMNS)
    .single();
  if (error) throw error;

  const [item] = await toClothingItems([data as ItemRow]);
  return item;
}

export type UpdateItemInput = ItemFields & { id: string };

async function updateItem({ id, ...fields }: UpdateItemInput): Promise<ClothingItem> {
  const { data, error } = await supabase
    .from('items')
    .update({
      title: fields.title,
      category: fields.category,
      brand: fields.brand || null,
      color: fields.color,
      price: fields.price,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(ITEM_COLUMNS)
    .single();
  if (error) throw error;

  const [item] = await toClothingItems([data as ItemRow]);
  return item;
}

async function deleteItem(id: string): Promise<void> {
  const { error } = await supabase.from('items').delete().eq('id', id);
  if (error) throw error;
}

function useItemMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
    },
  });
}

export function useCreateItem() {
  return useItemMutation(createItem);
}

// Edit/delete are only offered for items created during the current logging
// session — changing a long-standing closet item could break the outfits
// already linked to it.
export function useUpdateItem() {
  return useItemMutation(updateItem);
}

export function useDeleteItem() {
  return useItemMutation(deleteItem);
}
