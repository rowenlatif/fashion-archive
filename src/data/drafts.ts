import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DraftPhoto } from '@/data/outfit-draft';

// Unfinished outfits saved when leaving the logging flow midway. Stored on the
// device for now; a "Your Drafts" screen to resume them is still to come.
const STORAGE_KEY = 'outfit-drafts';

export type SavedDraft = {
  id: string;
  savedAt: string; // ISO timestamp
  photo: DraftPhoto;
  itemIds: string[];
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
