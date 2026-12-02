import { CATEGORY_LABELS, type ClothingItem, type ItemCategory, type Outfit } from '@/types/domain';

// Closet filters on a profile. Pieces filter by category, color, brand and
// price; outfits by occasion, color (any piece in it) and month. Each is one
// choice or none.

export type PriceBand = 'under25' | '25to50' | '50to100' | 'over100';

export const PRICE_BANDS: { value: PriceBand; label: string; min: number; max: number }[] = [
  { value: 'under25', label: 'Under $25', min: 0, max: 25 },
  { value: '25to50', label: '$25–50', min: 25, max: 50 },
  { value: '50to100', label: '$50–100', min: 50, max: 100 },
  { value: 'over100', label: '$100+', min: 100, max: Infinity },
];

export type ClosetFilters = {
  category: ItemCategory | null;
  color: string | null;
  brand: string | null;
  price: PriceBand | null;
  occasion: string | null;
  // "2026-11"
  month: string | null;
};

export const NO_FILTERS: ClosetFilters = {
  category: null,
  color: null,
  brand: null,
  price: null,
  occasion: null,
  month: null,
};

export type ClosetShow = 'outfits' | 'items';

const ITEM_KEYS: (keyof ClosetFilters)[] = ['category', 'color', 'brand', 'price'];
const OUTFIT_KEYS: (keyof ClosetFilters)[] = ['occasion', 'color', 'month'];

// How many filters are on for what's showing (the badge by the filter icon).
export function activeFilterCount(filters: ClosetFilters, show: ClosetShow): number {
  return (show === 'items' ? ITEM_KEYS : OUTFIT_KEYS).filter((key) => filters[key] !== null).length;
}

// Clears only what applies to what's showing.
export function clearFilters(filters: ClosetFilters, show: ClosetShow): ClosetFilters {
  const keys = show === 'items' ? ITEM_KEYS : OUTFIT_KEYS;
  return { ...filters, ...Object.fromEntries(keys.map((key) => [key, null])) };
}

function inBand(price: number | null, band: PriceBand): boolean {
  const range = PRICE_BANDS.find((b) => b.value === band)!;
  return price !== null && price >= range.min && price < range.max;
}

export function filterItems(items: ClothingItem[], f: ClosetFilters): ClothingItem[] {
  return items.filter(
    (i) =>
      (!f.category || i.category === f.category) &&
      (!f.color || i.color === f.color) &&
      (!f.brand || i.brand === f.brand) &&
      (!f.price || inBand(i.price, f.price)),
  );
}

export function filterOutfits(outfits: Outfit[], f: ClosetFilters): Outfit[] {
  return outfits.filter(
    (o) =>
      (!f.occasion || o.tags.includes(f.occasion)) &&
      (!f.color || o.items.some((i) => i.color === f.color)) &&
      (!f.month || o.wornDate.startsWith(f.month)),
  );
}

// The choices worth offering: only what's actually in this closet.
export function filterOptions(items: ClothingItem[], outfits: Outfit[]) {
  const unique = <T>(values: (T | null | undefined)[]) => [...new Set(values.filter((v): v is T => v != null))];
  return {
    categories: (Object.keys(CATEGORY_LABELS) as ItemCategory[]).filter((c) => items.some((i) => i.category === c)),
    itemColors: unique(items.map((i) => i.color)),
    outfitColors: unique(outfits.flatMap((o) => o.items.map((i) => i.color))),
    brands: unique(items.map((i) => i.brand)).sort((a, b) => a.localeCompare(b)),
    prices: PRICE_BANDS.filter((band) => items.some((i) => inBand(i.price, band.value))),
    occasions: unique(outfits.flatMap((o) => o.tags)),
    months: unique(outfits.map((o) => o.wornDate.slice(0, 7)))
      .sort()
      .reverse(),
  };
}
