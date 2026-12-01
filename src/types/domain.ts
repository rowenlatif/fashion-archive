// Six broad buckets — finer detail (necklace, ring, bag…) is for filtering.
export type ItemCategory = 'top' | 'bottom' | 'dress' | 'shoes' | 'outerwear' | 'accessory';

export const ITEM_CATEGORIES: ItemCategory[] = ['top', 'bottom', 'dress', 'shoes', 'outerwear', 'accessory'];

export const CATEGORY_LABELS: Record<ItemCategory, { singular: string; plural: string }> = {
  top: { singular: 'Top', plural: 'Tops' },
  bottom: { singular: 'Bottom', plural: 'Bottoms' },
  dress: { singular: 'Dress', plural: 'Dresses' },
  shoes: { singular: 'Shoes', plural: 'Shoes' },
  outerwear: { singular: 'Outerwear', plural: 'Outerwear' },
  accessory: { singular: 'Accessory', plural: 'Accessories' },
};

export function isItemCategory(value: unknown): value is ItemCategory {
  return typeof value === 'string' && (ITEM_CATEGORIES as string[]).includes(value);
}

export type ImageSourceKind = 'upload' | 'camera' | 'link';

export type ClothingItem = {
  id: string;
  title: string;
  category: ItemCategory;
  brand: string | null;
  color: string;
  imageUrl: string;
  // Phase 2 (background-removed variant) — unused in Phase 1.
  cutoutImageUrl: string | null;
};

export type Outfit = {
  id: string;
  title: string | null;
  wornDate: string; // ISO date (YYYY-MM-DD)
  photoUrl: string;
  tags: string[];
  items: ClothingItem[];
  // Phase 2 (AI-generated composite) — unused in Phase 1.
  compositeImageUrl: string | null;
};
