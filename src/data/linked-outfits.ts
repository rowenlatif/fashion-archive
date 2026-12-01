import type { Outfit } from '@/types/domain';

// Other outfits that include `itemId`, best matches first: those sharing the
// most pieces with `current` (the same combo) lead, then most recent.
export function rankLinkedOutfits(current: Outfit, all: Outfit[], itemId: string): Outfit[] {
  const currentIds = new Set(current.items.map((item) => item.id));
  return all
    .filter((outfit) => outfit.id !== current.id && outfit.items.some((item) => item.id === itemId))
    .map((outfit) => ({ outfit, shared: outfit.items.filter((item) => currentIds.has(item.id)).length }))
    .sort((a, b) => b.shared - a.shared || b.outfit.wornDate.localeCompare(a.outfit.wornDate))
    .map(({ outfit }) => outfit);
}
