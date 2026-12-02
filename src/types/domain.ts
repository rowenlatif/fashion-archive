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

// Who sees a piece, outfit, post or board besides you.
export type Visibility = 'public' | 'followers' | 'private';

export type ClothingItem = {
  id: string;
  title: string;
  category: ItemCategory;
  brand: string | null;
  color: string;
  // Optional price paid, in dollars.
  price: number | null;
  imageUrl: string;
  // Storage path of the image shown (cutout if there is one) — set when read
  // from the archive; generated cards keep it to re-sign later.
  imagePath?: string;
  // Phase 2 (background-removed variant) — unused in Phase 1.
  cutoutImageUrl: string | null;
  // Who sees it on your profile's Closet (private until you choose).
  visibility?: Visibility;
  // Brands: where the piece is sold.
  productUrl?: string | null;
};

// Where a piece was dragged to in the editor, relative to its default spot —
// fractions of the canvas/photo height, so it survives size changes.
export type PieceOffset = { x: number; y: number };

// 'model': pieces float beside a full-body photo. 'freeform': a collage of
// pieces on a blank canvas (photoUrl is then a snapshot of the arrangement).
export type OutfitKind = 'model' | 'freeform';

// Freeform canvas dressing: a background color and pattern, stickers, and an
// optional strip showing the outfit's colors.
export type CanvasPattern = 'none' | 'grid' | 'dots' | 'lines';
export type CanvasColor = 'white' | 'cream' | 'blush' | 'sky' | 'sage' | 'butter' | 'ink';
export type StickerKind =
  | 'heart'
  | 'star'
  | 'sparkle'
  | 'flower'
  | 'smile'
  | 'ootd'
  | 'new-in'
  | 'obsessed'
  | 'xo'
  | 'vintage';
// x / y: the sticker's center, as fractions of the canvas width / height.
export type CanvasSticker = { id: string; kind: StickerKind; x: number; y: number };
export type CanvasStyle = {
  color: CanvasColor;
  pattern: CanvasPattern;
  stickers: CanvasSticker[];
  showPalette: boolean;
};

export type OutfitLayout = {
  // Freeform only: the canvas's width / height when arranged.
  canvasAspect?: number;
  offsets: Record<string, PieceOffset>;
  // Freeform only: background, stickers, palette.
  canvas?: CanvasStyle;
};

export type Outfit = {
  id: string;
  title: string | null;
  wornDate: string; // ISO date (YYYY-MM-DD)
  photoUrl: string;
  // Storage path behind photoUrl (see ClothingItem.imagePath).
  photoPath?: string;
  tags: string[];
  items: ClothingItem[];
  kind: OutfitKind;
  layout: OutfitLayout | null;
  // Phase 2 (AI-generated composite) — unused in Phase 1.
  compositeImageUrl: string | null;
  visibility?: Visibility;
};
