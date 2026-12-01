import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DraftPhoto } from '@/data/outfit-draft';
import type { OutfitKind, PieceOffset } from '@/types/domain';

// Unfinished outfits saved when leaving the logging flow midway. Stored on the
// device for now; a "Your Drafts" screen to resume them is still to come.
const STORAGE_KEY = 'outfit-drafts';

export type SavedDraft = {
  id: string;
  savedAt: string; // ISO timestamp
  kind: OutfitKind;
  // Null for freeform collages.
  photo: DraftPhoto | null;
  itemIds: string[];
  pieceOffsets: Record<string, PieceOffset>;
  canvasAspect: number | null;
  title: string;
  tagId: string | null;
  wornDate: string; // ISO date
};

export async function listDrafts(): Promise<SavedDraft[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as SavedDraft[]) : [];
}

export async function saveDraft(draft: Omit<SavedDraft, 'id' | 'savedAt'>): Promise<void> {
  const drafts = await listDrafts();
  const saved: SavedDraft = {
    ...draft,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([saved, ...drafts]));
}

// Unfinished posts saved when leaving the composer midway (on the device).
const POST_DRAFTS_KEY = 'post-drafts';

export type SavedPostDraft = {
  id: string;
  savedAt: string;
  outfits: { outfitId: string; backPhotoUri: string | null }[];
  caption: string;
  showItems: boolean;
  poll: { prompt: string; options: string[] } | null;
  visibility: string;
  showPrices: boolean;
};

export async function savePostDraft(draft: Omit<SavedPostDraft, 'id' | 'savedAt'>): Promise<void> {
  const raw = await AsyncStorage.getItem(POST_DRAFTS_KEY);
  const drafts = raw ? (JSON.parse(raw) as SavedPostDraft[]) : [];
  const saved: SavedPostDraft = {
    ...draft,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(POST_DRAFTS_KEY, JSON.stringify([saved, ...drafts]));
}
