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
  // Optional price paid, in dollars.
  price: number | null;
  imageUrl: string;
  // Phase 2 (background-removed variant) — unused in Phase 1.
  cutoutImageUrl: string | null;
};

// Where a piece was dragged to in the editor, relative to its default spot —
// fractions of the canvas/photo height, so it survives size changes.
export type PieceOffset = { x: number; y: number };

// 'model': pieces float beside a full-body photo. 'freeform': a collage of
// pieces on a blank canvas (photoUrl is then a snapshot of the arrangement).
export type OutfitKind = 'model' | 'freeform';

export type OutfitLayout = {
  // Freeform only: the canvas's width / height when arranged.
  canvasAspect?: number;
  offsets: Record<string, PieceOffset>;
};

export type Outfit = {
  id: string;
  title: string | null;
  wornDate: string; // ISO date (YYYY-MM-DD)
  photoUrl: string;
  tags: string[];
  items: ClothingItem[];
  kind: OutfitKind;
  layout: OutfitLayout | null;
  // Phase 2 (AI-generated composite) — unused in Phase 1.
  compositeImageUrl: string | null;
};
