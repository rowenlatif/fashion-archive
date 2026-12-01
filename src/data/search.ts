import { formatOutfitDate } from '@/data/outfits';
import type { ArchiveEvent, Profile, SocialPost } from '@/data/sample-social';
import { CATEGORY_LABELS, type ClothingItem, type Outfit } from '@/types/domain';

export type BrandResult = { name: string; pieceCount: number; image: string | null };

// One search hit of any kind.
export type Match =
  | { kind: 'outfit'; key: string; score: number; outfit: Outfit }
  | { kind: 'piece'; key: string; score: number; piece: ClothingItem }
  | { kind: 'brand'; key: string; score: number; brand: BrandResult }
  | { kind: 'post'; key: string; score: number; post: SocialPost; author?: Profile }
  | { kind: 'profile'; key: string; score: number; profile: Profile }
  | { kind: 'event'; key: string; score: number; event: ArchiveEvent };

export type MatchKind = Match['kind'];

export type SearchSources = {
  outfits: Outfit[];
  pieces: ClothingItem[];
  posts: SocialPost[];
  profiles: Profile[];
  events: ArchiveEvent[];
};

export type SearchResults = {
  // Every hit, best first, across all kinds.
  ranked: Match[];
  // The same hits grouped by kind (each best first).
  byKind: Record<MatchKind, Match[]>;
};

// Case- and accent-insensitive.
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

// How well `text` matches `query`: 3 = starts with it, 2 = a word starts with
// it, 1 = contains it, 0 = no match.
function scoreText(text: string | null | undefined, query: string): number {
  if (!text) return 0;
  const value = normalize(text);
  if (value.startsWith(query)) return 3;
  if (value.split(/[\s\-&./+',·#]+/).some((word) => word.startsWith(query))) return 2;
  return value.includes(query) ? 1 : 0;
}

// Best score across fields; fields after the first count for a little less,
// so a hit on an outfit's title outranks a hit on one of its pieces.
function scoreFields(query: string, [primary, ...rest]: (string | null | undefined)[]): number {
  const secondary = Math.max(0, ...rest.map((field) => scoreText(field, query)));
  return Math.max(scoreText(primary, query), secondary * 0.8);
}

const EMPTY: SearchResults = {
  ranked: [],
  byKind: { outfit: [], piece: [], brand: [], post: [], profile: [], event: [] },
};

// Spotify-style search: outfits (title, occasion, date, their pieces), pieces
// (title, brand, category, colour), brands, posts (caption and #tags),
// profiles (name, @handle) and events (title, place, tags). "#tag" or "@handle"
// prefixes are allowed.
export function searchArchive(rawQuery: string, sources: SearchSources): SearchResults {
  const query = normalize(rawQuery).replace(/^[#@]/, '');
  if (!query) return EMPTY;

  const matches: Match[] = [];
  const add = (match: Match) => {
    if (match.score > 0) matches.push(match);
  };

  for (const outfit of sources.outfits) {
    add({
      kind: 'outfit',
      key: `outfit-${outfit.id}`,
      outfit,
      score: scoreFields(query, [
        outfit.title,
        ...outfit.tags,
        formatOutfitDate(outfit.wornDate),
        ...outfit.items.map((item) => item.title),
        ...outfit.items.map((item) => item.brand),
      ]),
    });
  }

  const brands = new Map<string, BrandResult>();
  for (const piece of sources.pieces) {
    add({
      kind: 'piece',
      key: `piece-${piece.id}`,
      piece,
      score: scoreFields(query, [
        piece.title,
        piece.brand,
        CATEGORY_LABELS[piece.category].plural,
        CATEGORY_LABELS[piece.category].singular,
        piece.color,
      ]),
    });
    if (piece.brand) {
      const brandKey = normalize(piece.brand);
      const existing = brands.get(brandKey);
      if (existing) existing.pieceCount += 1;
      else brands.set(brandKey, { name: piece.brand, pieceCount: 1, image: piece.cutoutImageUrl ?? piece.imageUrl });
    }
  }
  for (const brand of brands.values()) {
    add({ kind: 'brand', key: `brand-${brand.name}`, brand, score: scoreText(brand.name, query) });
  }

  for (const profile of sources.profiles) {
    add({ kind: 'profile', key: `profile-${profile.id}`, profile, score: scoreFields(query, [profile.name, profile.handle, profile.bio]) });
  }
  for (const post of sources.posts) {
    const author = sources.profiles.find((p) => p.id === post.authorId);
    add({
      kind: 'post',
      key: `post-${post.id}`,
      post,
      author,
      // A tag hit counts as fully as a caption hit.
      score: Math.max(scoreText(post.caption, query), ...post.tags.map((tag) => scoreText(tag, query)), scoreText(author?.name, query) * 0.6),
    });
  }
  for (const event of sources.events) {
    add({ kind: 'event', key: `event-${event.id}`, event, score: scoreFields(query, [event.title, event.location, ...event.tags]) });
  }

  // Best first; on a tie, your own archive before other people's content.
  const order: MatchKind[] = ['outfit', 'piece', 'brand', 'post', 'profile', 'event'];
  const ranked = [...matches].sort((a, b) => b.score - a.score || order.indexOf(a.kind) - order.indexOf(b.kind));

  const byKind = { outfit: [], piece: [], brand: [], post: [], profile: [], event: [] } as Record<MatchKind, Match[]>;
  for (const match of ranked) byKind[match.kind].push(match);

  return { ranked, byKind };
}
