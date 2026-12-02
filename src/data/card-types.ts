import { resolveImageUrls } from '@/data/storage';
import type { ClothingItem, Outfit } from '@/types/domain';

// Generated cards: recaps and milestones the app suggests from the archive.
// A posted card is a snapshot (posts.card) — numbers and picks are frozen
// when posted; only image URLs are re-signed on read.

export type CardBucket = 'outfit-photos' | 'item-images';
// path is what's stored; uri is filled in for display (and stripped on save).
export type CardImage = { bucket: CardBucket; path: string; uri?: string };
export type CardPiece = { title: string; image: CardImage };
export type CardLook = { image: CardImage; date: string; title?: string | null };

export type MilestoneCard =
  // A month in the archive: looks logged, the three most-worn pieces.
  | { type: 'recap'; month: string; looks: number; pieces: number; podium: (CardPiece & { wears: number })[]; strip: CardImage[] }
  // A piece reaching a wear count — with cost per wear when it has a price.
  | { type: 'rewear'; piece: CardPiece & { brand: string | null }; wears: number; price: number | null; strip: CardImage[] }
  // Look N° 10 / 25 / 50 / 100…
  | { type: 'look'; number: number; look: CardLook; since: string }
  // Years of archiving: the first look beside the latest.
  | { type: 'anniversary'; years: number; first: CardLook; latest: CardLook & { number: number }; looks: number }
  // Days logged in a row.
  | { type: 'streak'; days: number; from: string; to: string; strip: CardLook[] }
  // A piece not worn in a while — a private nudge, optional to post.
  | { type: 'forgotten'; piece: CardPiece; lastWorn: string; days: number };

export type CardType = MilestoneCard['type'];
// posts.kind for a generated card.
export type CardPostKind = 'recap' | 'milestone';

export function cardPostKind(card: MilestoneCard): CardPostKind {
  return card.type === 'recap' ? 'recap' : 'milestone';
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// "2026-11" → "November".
export function monthName(month: string): string {
  return MONTH_NAMES[Number(month.slice(5, 7)) - 1] ?? month;
}

function yearsLabel(years: number): string {
  return years === 1 ? 'One Year' : `${years} Years`;
}

// The title a card post goes by (feed tile, post header).
export function cardTitle(card: MilestoneCard): string {
  switch (card.type) {
    case 'recap':
      return `${monthName(card.month)} Recap`;
    case 'rewear':
      return `Worn ${card.wears} Times`;
    case 'look':
      return `Look N° ${card.number}`;
    case 'anniversary':
      return `${yearsLabel(card.years)} of Archiving`;
    case 'streak':
      return `${card.days} Days in a Row`;
    case 'forgotten':
      return 'Rediscovered';
  }
}

// The small kind label on the feed tile.
export function cardKindLabel(card: MilestoneCard): string {
  switch (card.type) {
    case 'recap':
      return 'Recap';
    case 'rewear':
      return card.price !== null ? 'Cost per wear' : 'Rotation';
    case 'forgotten':
      return 'Rediscover';
    default:
      return 'Milestone';
  }
}

export function costPerWear(price: number, wears: number): string {
  return formatDollars(price / Math.max(wears, 1));
}

export function formatDollars(value: number): string {
  return `$${value % 1 === 0 ? value : value.toFixed(2)}`;
}

export function outfitImage(outfit: Outfit): CardImage {
  return { bucket: 'outfit-photos', path: outfit.photoPath ?? outfit.photoUrl, uri: outfit.photoUrl };
}

export function itemImage(item: ClothingItem): CardImage {
  return { bucket: 'item-images', path: item.imagePath ?? item.imageUrl, uri: item.cutoutImageUrl ?? item.imageUrl };
}

function isCardImage(value: unknown): value is CardImage {
  return (
    typeof value === 'object' &&
    value !== null &&
    'bucket' in value &&
    'path' in value &&
    typeof (value as CardImage).path === 'string'
  );
}

// Every image in a card, wherever it sits.
function collectImages(value: unknown, into: CardImage[]) {
  if (isCardImage(value)) into.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectImages(v, into));
  else if (typeof value === 'object' && value !== null) Object.values(value).forEach((v) => collectImages(v, into));
}

function mapImages(value: unknown, fn: (image: CardImage) => CardImage): unknown {
  if (isCardImage(value)) return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapImages(v, fn));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapImages(v, fn)]));
  }
  return value;
}

// What gets stored: the card without its (short-lived) signed URLs.
export function cardForStorage(card: MilestoneCard): MilestoneCard {
  return mapImages(card, ({ bucket, path }) => ({ bucket, path })) as MilestoneCard;
}

// Signs every image in the given cards, two batched requests at most.
export async function resolveCardImages(cards: (MilestoneCard | null)[]): Promise<(MilestoneCard | null)[]> {
  const images: CardImage[] = [];
  cards.forEach((card) => collectImages(card, images));
  if (images.length === 0) return cards;
  const paths = (bucket: CardBucket) => images.filter((i) => i.bucket === bucket).map((i) => i.path);
  const [outfitUrls, itemUrls] = await Promise.all([
    paths('outfit-photos').length ? resolveImageUrls('outfit-photos', paths('outfit-photos')) : {},
    paths('item-images').length ? resolveImageUrls('item-images', paths('item-images')) : {},
  ]);
  const urls: Record<CardBucket, Record<string, string>> = { 'outfit-photos': outfitUrls, 'item-images': itemUrls };
  return cards.map((card) =>
    card ? (mapImages(card, (image) => ({ ...image, uri: urls[image.bucket][image.path] })) as MilestoneCard) : null,
  );
}
