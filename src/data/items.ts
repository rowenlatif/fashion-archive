import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { resolveImageUrls, uploadImage } from '@/data/storage';
import { currentUserId } from '@/lib/current-user';
import { supabase } from '@/lib/supabase';
import type { ClothingItem, ImageSourceKind, ItemCategory, Visibility } from '@/types/domain';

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
  visibility?: Visibility;
  product_url?: string | null;
};

export const ITEM_COLUMNS =
  'id, title, category, brand, color, price, image_path, cutout_image_path, visibility, product_url';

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
    imagePath: row.cutout_image_path ?? row.image_path,
    cutoutImageUrl: row.cutout_image_path ? (urls[row.cutout_image_path] ?? null) : null,
    visibility: row.visibility,
    productUrl: row.product_url ?? null,
  }));
}

// One person's pieces (default: yours). Someone else's come back limited to
// what they've chosen to show you.
async function fetchItems(userId?: string): Promise<ClothingItem[]> {
  const { data, error } = await supabase
    .from('items')
    .select(ITEM_COLUMNS)
    .eq('user_id', userId ?? (await currentUserId()))
    .order('created_at', { ascending: false });
  if (error) throw error;
  return toClothingItems(data as ItemRow[]);
}

export function useItems() {
  return useQuery({ queryKey: ['items'], queryFn: () => fetchItems() });
}

export function useItemsOf(userId: string | undefined) {
  return useQuery({ queryKey: ['items', 'of', userId], queryFn: () => fetchItems(userId), enabled: !!userId });
}

export type ItemFields = {
  title: string;
  category: ItemCategory;
  brand: string;
  color: string;
  price: number | null;
  visibility: Visibility;
  // Brands only: where it's sold (https://…); null clears it.
  productUrl?: string | null;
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
      visibility: input.visibility,
      product_url: input.productUrl ?? null,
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
      visibility: fields.visibility,
      ...(fields.productUrl !== undefined ? { product_url: fields.productUrl } : {}),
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

export type ItemDetail = {
  item: ClothingItem;
  ownerId: string;
  // Days it was worn (outfits it's in that you can see), newest first.
  wornOn: string[];
};

async function fetchItem(id: string): Promise<ItemDetail | null> {
  const { data, error } = await supabase
    .from('items')
    .select(`${ITEM_COLUMNS}, user_id, created_at, outfit_items(outfits(worn_date))`)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as ItemRow & {
    user_id: string;
    outfit_items: { outfits: { worn_date: string } | null }[];
  };
  const [item] = await toClothingItems([row]);
  const wornOn = row.outfit_items
    .map((oi) => oi.outfits?.worn_date)
    .filter((d): d is string => !!d)
    .sort((a, b) => b.localeCompare(a));
  return { item, ownerId: row.user_id, wornOn };
}

// One piece, with when it's been worn (its tag page).
export function useItem(id: string | undefined) {
  return useQuery({ queryKey: ['items', 'one', id], queryFn: () => fetchItem(id!), enabled: !!id });
}
