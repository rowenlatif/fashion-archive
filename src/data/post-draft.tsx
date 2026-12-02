import { createContext, useContext, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import {
  DEFAULT_POLL_DAYS,
  MAX_HASHTAGS,
  MAX_POST_OUTFITS,
  normalizeTag,
  POLL_DURATIONS_DAYS,
  POLL_MIN_OPTIONS,
  type Post,
  type PostVisibility,
} from '@/data/posts';
import type { Outfit } from '@/types/domain';

// backPhotoUri: what to show (a local file or, when editing, a signed URL).
// backPhotoPath: set when it's the post's already-uploaded back photo.
export type DraftPostOutfit = { outfit: Outfit; backPhotoUri: string | null; backPhotoPath: string | null };
export type DraftPoll = { prompt: string; options: string[]; durationDays: number };

// Defaults the composer starts from. Settings for these arrive later; the
// spec's defaults are Public and prices hidden.
export const DEFAULT_VISIBILITY: PostVisibility = 'public';
export const DEFAULT_SHOW_PRICES = false;

type PostDraft = {
  outfits: DraftPostOutfit[];
  // Replaces the picked outfits, keeping back photos already added.
  setOutfits: (outfits: Outfit[]) => void;
  removeOutfit: (id: string) => void;
  reorderOutfits: (ids: string[]) => void;
  setBackPhoto: (id: string, uri: string | null) => void;

  // Collection name (optional).
  title: string;
  setTitle: (title: string) => void;
  caption: string;
  setCaption: (caption: string) => void;
  tags: string[];
  addTag: (raw: string) => void;
  removeTag: (tag: string) => void;
  showItems: boolean;
  setShowItems: (show: boolean) => void;
  // Lets others remix the outfit (off by default).
  allowRemix: boolean;
  setAllowRemix: (allow: boolean) => void;

  poll: DraftPoll | null;
  setPoll: (poll: DraftPoll | null) => void;
  // Editing a poll that already has votes: only its end date can change.
  pollLocked: boolean;

  visibility: PostVisibility;
  setVisibility: (visibility: PostVisibility) => void;
  showPrices: boolean;
  setShowPrices: (show: boolean) => void;

  // Set when editing an existing post.
  editingPostId: string | null;
  loadForEdit: (post: Post) => void;

  // Set right before leaving on purpose (after posting).
  isFinished: () => boolean;
  markFinished: () => void;
};

const PostDraftContext = createContext<PostDraft | null>(null);

export const EMPTY_POLL: DraftPoll = {
  prompt: '',
  options: Array.from({ length: POLL_MIN_OPTIONS }, () => ''),
  durationDays: DEFAULT_POLL_DAYS,
};

// The preset closest to how long an existing poll has left.
function nearestDuration(closesAt: string): number {
  const daysLeft = Math.max(1, Math.round((new Date(closesAt).getTime() - Date.now()) / 86_400_000));
  return POLL_DURATIONS_DAYS.reduce((best, d) => (Math.abs(d - daysLeft) < Math.abs(best - daysLeft) ? d : best));
}

// Lives in the create-post stack's layout; discarded when the composer closes.
export function PostDraftProvider({ children }: PropsWithChildren) {
  const [outfits, setOutfitList] = useState<DraftPostOutfit[]>([]);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [showItems, setShowItems] = useState(false);
  const [allowRemix, setAllowRemix] = useState(false);
  const [poll, setPoll] = useState<DraftPoll | null>(null);
  const [pollLocked, setPollLocked] = useState(false);
  const [visibility, setVisibility] = useState<PostVisibility>(DEFAULT_VISIBILITY);
  const [showPrices, setShowPrices] = useState(DEFAULT_SHOW_PRICES);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const finished = useRef(false);

  const value = useMemo<PostDraft>(
    () => ({
      outfits,
      setOutfits: (picked) =>
        setOutfitList((current) =>
          picked.slice(0, MAX_POST_OUTFITS).map((outfit) => {
            const existing = current.find((c) => c.outfit.id === outfit.id);
            return { outfit, backPhotoUri: existing?.backPhotoUri ?? null, backPhotoPath: existing?.backPhotoPath ?? null };
          }),
        ),
      removeOutfit: (id) => setOutfitList((current) => current.filter((c) => c.outfit.id !== id)),
      reorderOutfits: (ids) =>
        setOutfitList((current) =>
          ids.map((id) => current.find((c) => c.outfit.id === id)).filter((c) => c !== undefined),
        ),
      setBackPhoto: (id, uri) =>
        setOutfitList((current) =>
          current.map((c) => (c.outfit.id === id ? { ...c, backPhotoUri: uri, backPhotoPath: null } : c)),
        ),
      title,
      setTitle,
      caption,
      setCaption,
      tags,
      addTag: (raw) => {
        const tag = normalizeTag(raw);
        if (!tag) return;
        setTags((current) => (current.includes(tag) || current.length >= MAX_HASHTAGS ? current : [...current, tag]));
      },
      removeTag: (tag) => setTags((current) => current.filter((t) => t !== tag)),
      showItems,
      setShowItems,
      allowRemix,
      setAllowRemix,
      poll,
      setPoll,
      pollLocked,
      visibility,
      setVisibility,
      showPrices,
      setShowPrices,
      editingPostId,
      loadForEdit: (post) => {
        setEditingPostId(post.id);
        setOutfitList(
          post.outfits.map((po) => ({ outfit: po.outfit, backPhotoUri: po.backPhotoUrl, backPhotoPath: po.backPhotoPath })),
        );
        setTitle(post.title ?? '');
        setCaption(post.caption);
        setTags(post.hashtags);
        setShowItems(post.showItems);
        setAllowRemix(post.allowRemix);
        setVisibility(post.visibility);
        setShowPrices(post.showPrices);
        setPoll(
          post.poll
            ? {
                prompt: post.poll.prompt,
                options: post.poll.options.map((o) => o.label),
                durationDays: nearestDuration(post.poll.closesAt),
              }
            : null,
        );
        setPollLocked(!!post.poll && post.poll.totalVotes > 0);
      },
      isFinished: () => finished.current,
      markFinished: () => {
        finished.current = true;
      },
    }),
    [outfits, title, caption, tags, showItems, allowRemix, poll, pollLocked, visibility, showPrices, editingPostId],
  );

  return <PostDraftContext.Provider value={value}>{children}</PostDraftContext.Provider>;
}

export function usePostDraft(): PostDraft {
  const draft = useContext(PostDraftContext);
  if (!draft) throw new Error('usePostDraft must be used inside the create-post flow');
  return draft;
}
