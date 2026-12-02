import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  costPerWear,
  itemImage,
  monthName,
  outfitImage,
  type CardLook,
  type MilestoneCard,
} from '@/data/card-types';
import { useOutfits } from '@/data/outfits';
import { usePosts } from '@/data/posts';
import { useSession } from '@/hooks/use-session';
import { supabase } from '@/lib/supabase';
import type { ClothingItem, Outfit } from '@/types/domain';

// Generated cards are suggested, never built from scratch: "Your November
// recap is ready. Post it?" Each suggestion has a stable key so it's only
// offered until it's posted or waved off.

export type CardSuggestion = {
  key: string;
  card: MilestoneCard;
  // The one-line ask shown with it.
  prompt: string;
  // A private nudge first; posting it is optional.
  nudge?: boolean;
};

// Recap: a month needs at least this many looks to be worth a card.
export const RECAP_MIN_LOOKS = 3;
const LOOK_MILESTONES = [10, 25, 50, 75, 100];
const REWEAR_MILESTONES = [5, 10, 25, 50, 100];
const STREAK_MILESTONES = [7, 14, 30, 60, 100];
// A streak is only suggested while it's fresh.
const STREAK_FRESH_DAYS = 7;
const FORGOTTEN_DAYS = 90;
const MAX_REWEAR = 3;
const STRIP_MAX = 6;
const WEEK = 7;

const DAY_MS = 86_400_000;

function toDay(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function previousMonth(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

// The highest milestone reached (beyond the list: every 100).
function reached(count: number, milestones: number[]): number | null {
  if (count >= 200) return Math.floor(count / 100) * 100;
  return [...milestones].reverse().find((m) => count >= m) ?? null;
}

function look(outfit: Outfit): CardLook {
  return { image: outfitImage(outfit), date: outfit.wornDate, title: outfit.title };
}

type Wear = { item: ClothingItem; outfits: Outfit[] };

// Each piece with the outfits it was worn in (oldest first).
function wearsOf(outfits: Outfit[]): Wear[] {
  const byId = new Map<string, Wear>();
  for (const outfit of outfits) {
    for (const item of outfit.items) {
      const wear = byId.get(item.id) ?? { item, outfits: [] };
      wear.outfits.push(outfit);
      byId.set(item.id, wear);
    }
  }
  return [...byId.values()];
}

// relaxed (dev only): loosens every threshold so each card type shows up even
// on a small archive.
export function computeSuggestions(outfits: Outfit[], relaxed = false, today = todayIso()): CardSuggestion[] {
  if (outfits.length === 0) return [];
  const sorted = [...outfits].sort((a, b) => a.wornDate.localeCompare(b.wornDate));
  const first = sorted[0];
  const latest = sorted[sorted.length - 1];
  const suggestions: CardSuggestion[] = [];

  // Recap — last month (relaxed: the latest month with looks).
  const month = relaxed ? latest.wornDate.slice(0, 7) : previousMonth(today);
  const monthOutfits = sorted.filter((o) => o.wornDate.startsWith(month));
  if (monthOutfits.length >= (relaxed ? 1 : RECAP_MIN_LOOKS)) {
    const wears = wearsOf(monthOutfits).sort((a, b) => b.outfits.length - a.outfits.length);
    suggestions.push({
      key: `recap:${month}`,
      prompt: `Your ${monthName(month)} recap is ready. Post it?`,
      card: {
        type: 'recap',
        month,
        looks: monthOutfits.length,
        pieces: wears.length,
        podium: wears.slice(0, 3).map((w) => ({ title: w.item.title, image: itemImage(w.item), wears: w.outfits.length })),
        strip: monthOutfits.slice(0, STRIP_MAX).map(outfitImage),
      },
    });
  }

  // Look N°.
  const lookNumber = relaxed ? sorted.length : reached(sorted.length, LOOK_MILESTONES);
  if (lookNumber) {
    suggestions.push({
      key: `look:${lookNumber}`,
      prompt: `Look N° ${lookNumber} is in the archive. Post the milestone?`,
      card: { type: 'look', number: lookNumber, look: look(sorted[lookNumber - 1]), since: first.wornDate },
    });
  }

  // Anniversary.
  const years = Math.floor((toDay(today) - toDay(first.wornDate)) / 365);
  const anniversary = relaxed ? Math.max(1, years) : years;
  if (anniversary >= 1 && sorted.length > 1) {
    suggestions.push({
      key: `anniversary:${anniversary}`,
      prompt: `${anniversary === 1 ? 'One year' : `${anniversary} years`} of archiving. Post it?`,
      card: {
        type: 'anniversary',
        years: anniversary,
        first: look(first),
        latest: { ...look(latest), number: sorted.length },
        looks: sorted.length,
      },
    });
  }

  // Streak — the most recent run of consecutive days.
  const days = [...new Set(sorted.map((o) => o.wornDate))];
  let runStart = days.length - 1;
  while (runStart > 0 && toDay(days[runStart]) - toDay(days[runStart - 1]) === 1) runStart--;
  const run = days.slice(runStart);
  const fresh = toDay(today) - toDay(run[run.length - 1]) <= STREAK_FRESH_DAYS;
  const streakTier = relaxed ? (run.length >= 2 ? run.length : null) : fresh ? reached(run.length, STREAK_MILESTONES) : null;
  if (streakTier) {
    const shown = run.slice(-WEEK);
    suggestions.push({
      key: `streak:${run[0]}:${streakTier}`,
      prompt: `You’ve logged ${run.length} days in a row. Post it?`,
      card: {
        type: 'streak',
        days: run.length,
        from: run[0],
        to: run[run.length - 1],
        strip: shown.map((d) => look(sorted.find((o) => o.wornDate === d)!)),
      },
    });
  }

  // Rewear (and cost per wear) — the most-worn pieces past a milestone.
  const wears = wearsOf(sorted).sort((a, b) => b.outfits.length - a.outfits.length);
  for (const wear of wears.slice(0, relaxed ? 1 : wears.length)) {
    if (suggestions.filter((s) => s.card.type === 'rewear').length >= MAX_REWEAR) break;
    const count = wear.outfits.length;
    const tier = relaxed ? (count >= 2 ? count : null) : reached(count, REWEAR_MILESTONES);
    if (!tier) continue;
    const { item } = wear;
    suggestions.push({
      key: `rewear:${item.id}:${tier}`,
      prompt:
        item.price !== null
          ? `Your ${item.title.toLowerCase()} is down to ${costPerWear(item.price, count)} a wear. Post it?`
          : `You’ve worn your ${item.title.toLowerCase()} ${count} times. Post it?`,
      card: {
        type: 'rewear',
        piece: { title: item.title, image: itemImage(item), brand: item.brand },
        wears: count,
        price: item.price,
        strip: [...wear.outfits].reverse().slice(0, STRIP_MAX).map(outfitImage),
      },
    });
  }
  // Relaxed: make sure a cost-per-wear card shows if any piece has a price.
  if (relaxed) {
    const priced = wears.find((w) => w.item.price !== null && !suggestions.some((s) => s.key.includes(w.item.id)));
    if (priced) {
      const { item } = priced;
      suggestions.push({
        key: `rewear:${item.id}:${priced.outfits.length}`,
        prompt: `Your ${item.title.toLowerCase()} is down to ${costPerWear(item.price!, priced.outfits.length)} a wear. Post it?`,
        card: {
          type: 'rewear',
          piece: { title: item.title, image: itemImage(item), brand: item.brand },
          wears: priced.outfits.length,
          price: item.price,
          strip: [...priced.outfits].reverse().slice(0, STRIP_MAX).map(outfitImage),
        },
      });
    }
  }

  // Forgotten — the piece longest since it was worn.
  const forgotten = wears
    .map((w) => ({ wear: w, lastWorn: w.outfits[w.outfits.length - 1].wornDate }))
    .map((w) => ({ ...w, days: toDay(today) - toDay(w.lastWorn) }))
    .sort((a, b) => b.days - a.days)[0];
  if (forgotten && (relaxed || forgotten.days >= FORGOTTEN_DAYS)) {
    const { item } = forgotten.wear;
    suggestions.push({
      key: `forgotten:${item.id}:${forgotten.lastWorn}`,
      nudge: true,
      prompt: `Your ${item.title.toLowerCase()} hasn’t been worn in ${forgotten.days} ${forgotten.days === 1 ? 'day' : 'days'}.`,
      card: { type: 'forgotten', piece: { title: item.title, image: itemImage(item) }, lastWorn: forgotten.lastWorn, days: forgotten.days },
    });
  }

  return suggestions;
}

async function fetchDismissed(): Promise<string[]> {
  const { data, error } = await supabase.from('dismissed_cards').select('card_key');
  if (error) throw error;
  return (data ?? []).map((r) => r.card_key as string);
}

// Suggestions not yet posted or waved off. relaxed (dev only) shows every
// card type and ignores "Not now".
export function useCardSuggestions(relaxed = false) {
  const { session } = useSession();
  const { data: outfits = [], isLoading } = useOutfits();
  const { data: posts = [] } = usePosts();
  const { data: dismissed = [] } = useQuery({ queryKey: ['dismissed-cards'], queryFn: fetchDismissed });
  const userId = session?.user.id;

  const suggestions = useMemo(() => {
    const posted = new Set(posts.filter((p) => p.userId === userId && p.cardKey).map((p) => p.cardKey));
    const hidden = new Set(relaxed ? [] : dismissed);
    return computeSuggestions(outfits, relaxed).filter((s) => !posted.has(s.key) && !hidden.has(s.key));
  }, [outfits, posts, dismissed, relaxed, userId]);

  return { suggestions, isLoading };
}

// "Not now": stop offering this card.
export function useDismissCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (key: string) => {
      const { error } = await supabase.from('dismissed_cards').upsert({ card_key: key }, { ignoreDuplicates: true });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['dismissed-cards'] }),
  });
}
