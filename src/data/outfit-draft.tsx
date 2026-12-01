import { createContext, useContext, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import type { ClothingItem, ItemCategory, Outfit } from '@/types/domain';

export type DraftPhoto = { uri: string; width: number; height: number };

type OutfitDraft = {
  photo: DraftPhoto | null;
  setPhoto: (photo: DraftPhoto) => void;

  // Items added to the outfit, in the order they were added.
  items: ClothingItem[];
  // Replaces every item of one category — what "Add (n) selected" commits.
  setCategoryItems: (category: ItemCategory, items: ClothingItem[]) => void;
  replaceItem: (item: ClothingItem) => void;
  removeItem: (id: string) => void;

  // Items created during this logging session. Only these can be edited or
  // deleted from the list (older closet items may be linked to other outfits).
  createdItemIds: ReadonlySet<string>;
  markCreated: (id: string) => void;

  title: string;
  setTitle: (title: string) => void;
  tagId: string | null;
  setTagId: (tagId: string | null) => void;
  date: Date;
  setDate: (date: Date) => void;

  // Set when editing an already-posted outfit rather than logging a new one.
  editingOutfitId: string | null;
  loadForEdit: (outfit: Outfit, photo: DraftPhoto, tagId: string | null) => void;

  // Set right before leaving on purpose (after posting) so the
  // "save or delete?" exit sheet doesn't interrupt.
  isFinished: () => boolean;
  markFinished: () => void;
};

const OutfitDraftContext = createContext<OutfitDraft | null>(null);

// Lives in the log-outfit stack's layout, so the draft survives moving between
// steps and is discarded when the flow is closed.
export function OutfitDraftProvider({ children }: PropsWithChildren) {
  const [photo, setPhoto] = useState<DraftPhoto | null>(null);
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [createdItemIds, setCreatedItemIds] = useState<ReadonlySet<string>>(new Set());
  const [title, setTitle] = useState('');
  const [tagId, setTagId] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date());
  const finished = useRef(false);
  const [editingOutfitId, setEditingOutfitId] = useState<string | null>(null);

  const value = useMemo<OutfitDraft>(
    () => ({
      photo,
      setPhoto,
      items,
      setCategoryItems: (category, next) =>
        setItems((current) => {
          const others = current.filter((item) => item.category !== category);
          // Keep previously added items in their original order; append new ones.
          const kept = current.filter((item) => item.category === category && next.some((n) => n.id === item.id));
          const added = next.filter((n) => !kept.some((item) => item.id === n.id));
          return [...others, ...kept, ...added];
        }),
      replaceItem: (updated) =>
        setItems((current) => current.map((item) => (item.id === updated.id ? updated : item))),
      removeItem: (id) => setItems((current) => current.filter((item) => item.id !== id)),
      createdItemIds,
      markCreated: (id) => setCreatedItemIds((current) => new Set(current).add(id)),
      title,
      setTitle,
      tagId,
      setTagId,
      date,
      setDate,
      editingOutfitId,
      loadForEdit: (outfit, outfitPhoto, outfitTagId) => {
        setEditingOutfitId(outfit.id);
        setPhoto(outfitPhoto);
        setItems(outfit.items);
        setTitle(outfit.title ?? '');
        setTagId(outfitTagId);
        const [y, m, d] = outfit.wornDate.split('-').map(Number);
        setDate(new Date(y, m - 1, d));
      },
      isFinished: () => finished.current,
      markFinished: () => {
        finished.current = true;
      },
    }),
    [photo, items, createdItemIds, title, tagId, date, editingOutfitId],
  );

  return <OutfitDraftContext.Provider value={value}>{children}</OutfitDraftContext.Provider>;
}

export function useOutfitDraft(): OutfitDraft {
  const draft = useContext(OutfitDraftContext);
  if (!draft) throw new Error('useOutfitDraft must be used inside the log-outfit flow');
  return draft;
}

// The minimum for an outfit to be postable: a dress, or a top with a bottom.
export function hasBasicPieces(items: ClothingItem[]): boolean {
  const has = (category: ItemCategory) => items.some((item) => item.category === category);
  return has('dress') || (has('top') && has('bottom'));
}
