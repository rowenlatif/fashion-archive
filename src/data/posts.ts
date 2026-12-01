import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { OUTFIT_COLUMNS, toOutfits, type OutfitRow } from '@/data/outfits';
import { resolveImageUrls, uploadImage } from '@/data/storage';
import { supabase } from '@/lib/supabase';
import type { Outfit } from '@/types/domain';

export type PostVisibility = 'public' | 'followers' | 'private';

export const VISIBILITY_LABELS: Record<PostVisibility, string> = {
  public: 'Public',
  followers: 'Followers',
  private: 'Only me',
};

export const MAX_POST_OUTFITS = 10;
export const MAX_HASHTAGS = 10;
export const POLL_PROMPT_MAX = 80;
export const POLL_OPTION_MAX = 25;
export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 5;
// How long a poll can stay open; the poster picks one (default 7).
export const POLL_DURATIONS_DAYS = [1, 3, 7, 14] as const;
export const DEFAULT_POLL_DAYS = 7;

export type PostOutfit = { outfit: Outfit; backPhotoUrl: string | null; backPhotoPath: string | null };

export type PollResults = {
  prompt: string;
  closesAt: string;
  closed: boolean;
  options: { id: string; label: string; votes: number }[];
  totalVotes: number;
  myVoteId: string | null;
};

export type Post = {
  id: string;
  userId: string;
  caption: string;
  visibility: PostVisibility;
  showPrices: boolean;
  showItems: boolean;
  allowRemix: boolean;
  createdAt: string;
  outfits: PostOutfit[];
  hashtags: string[];
  poll: PollResults | null;
};

// "OOTD" for one outfit, "Collection" for two or more (Posting Spec).
export function postLabel(post: Pick<Post, 'outfits'>): 'OOTD' | 'Collection' {
  return post.outfits.length > 1 ? 'Collection' : 'OOTD';
}

// A tag as stored: no "#", letters/numbers/underscores only, lowercased.
export function normalizeTag(raw: string): string {
  return raw.replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '').toLowerCase();
}

// #tags typed in a caption: unique, at most MAX_HASHTAGS.
export function extractHashtags(caption: string): string[] {
  const tags = [...caption.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1].toLowerCase());
  return [...new Set(tags)].slice(0, MAX_HASHTAGS);
}

// The tags field plus any #tags written in the caption, deduplicated.
export function mergeTags(tags: string[], caption: string): string[] {
  return [...new Set([...tags.map(normalizeTag).filter(Boolean), ...extractHashtags(caption)])].slice(0, MAX_HASHTAGS);
}

type PostRow = {
  id: string;
  user_id: string;
  caption: string;
  visibility: PostVisibility;
  show_prices: boolean;
  show_items: boolean;
  allow_remix: boolean;
  created_at: string;
  post_outfits: { position: number; back_photo_path: string | null; outfits: OutfitRow | null }[];
  post_hashtags: { tag: string }[];
  polls: {
    prompt: string;
    closes_at: string;
    poll_options: { id: string; position: number; label: string }[];
    poll_votes: { option_id: string; user_id: string }[];
  } | null;
};

const POST_COLUMNS = `
  id, user_id, caption, visibility, show_prices, show_items, allow_remix, created_at,
  post_outfits(position, back_photo_path, outfits(${OUTFIT_COLUMNS})),
  post_hashtags(tag),
  polls(prompt, closes_at, poll_options(id, position, label), poll_votes(option_id, user_id))
`;

async function currentUserId(): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  return user.id;
}

async function toPosts(rows: PostRow[], userId: string): Promise<Post[]> {
  // Every outfit and back photo across every post, resolved in two batches.
  const ordered = rows.map((row) => [...row.post_outfits].sort((a, b) => a.position - b.position));
  const outfitRows = ordered.flat().map((po) => po.outfits).filter((o): o is OutfitRow => !!o);
  const backPaths = ordered.flat().map((po) => po.back_photo_path).filter((p): p is string => !!p);
  const [outfits, backUrls] = await Promise.all([toOutfits(outfitRows), resolveImageUrls('outfit-photos', backPaths)]);
  const outfitById = new Map(outfits.map((o) => [o.id, o]));

  return rows.map((row, i) => {
    const poll = row.polls;
    const counts = new Map<string, number>();
    for (const vote of poll?.poll_votes ?? []) counts.set(vote.option_id, (counts.get(vote.option_id) ?? 0) + 1);

    return {
      id: row.id,
      userId: row.user_id,
      caption: row.caption,
      visibility: row.visibility,
      showPrices: row.show_prices,
      showItems: row.show_items,
      allowRemix: row.allow_remix,
      createdAt: row.created_at,
      outfits: ordered[i]
        .map((po) => {
          const outfit = po.outfits && outfitById.get(po.outfits.id);
          return outfit
            ? {
                outfit,
                backPhotoUrl: po.back_photo_path ? (backUrls[po.back_photo_path] ?? null) : null,
                backPhotoPath: po.back_photo_path,
              }
            : null;
        })
        .filter((po): po is PostOutfit => !!po),
      hashtags: row.post_hashtags.map((h) => h.tag),
      poll: poll
        ? {
            prompt: poll.prompt,
            closesAt: poll.closes_at,
            closed: new Date(poll.closes_at).getTime() <= Date.now(),
            options: [...poll.poll_options]
              .sort((a, b) => a.position - b.position)
              .map((o) => ({ id: o.id, label: o.label, votes: counts.get(o.id) ?? 0 })),
            totalVotes: poll.poll_votes.length,
            myVoteId: poll.poll_votes.find((v) => v.user_id === userId)?.option_id ?? null,
          }
        : null,
    };
  });
}

async function fetchPosts(): Promise<Post[]> {
  const userId = await currentUserId();
  const { data, error } = await supabase.from('posts').select(POST_COLUMNS).order('created_at', { ascending: false });
  if (error) throw error;
  return toPosts(data as unknown as PostRow[], userId);
}

export function usePosts() {
  return useQuery({ queryKey: ['posts'], queryFn: fetchPosts });
}

async function fetchPost(id: string): Promise<Post | null> {
  const userId = await currentUserId();
  const { data, error } = await supabase.from('posts').select(POST_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [post] = await toPosts([data as unknown as PostRow], userId);
  return post;
}

export function usePost(id: string | undefined) {
  return useQuery({ queryKey: ['post', id], queryFn: () => fetchPost(id!), enabled: !!id });
}

export type PostInput = {
  // backPhotoPath: an already-uploaded back photo (editing); backPhotoUri: a
  // new local photo to upload. At most one is set.
  outfits: { outfitId: string; backPhotoUri: string | null; backPhotoPath?: string | null }[];
  caption: string;
  tags: string[];
  showItems: boolean;
  showPrices: boolean;
  allowRemix: boolean;
  visibility: PostVisibility;
  poll: { prompt: string; options: string[]; durationDays: number } | null;
};
export type CreatePostInput = PostInput;

function closesAt(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

async function uploadBackPhotos(userId: string, outfits: PostInput['outfits']): Promise<(string | null)[]> {
  return Promise.all(
    outfits.map((o) =>
      o.backPhotoUri ? uploadImage('outfit-photos', userId, o.backPhotoUri) : (o.backPhotoPath ?? null),
    ),
  );
}

async function insertPostOutfits(postId: string, outfits: PostInput['outfits'], backPaths: (string | null)[]) {
  const { error } = await supabase.from('post_outfits').insert(
    outfits.map((o, i) => ({ post_id: postId, outfit_id: o.outfitId, position: i, back_photo_path: backPaths[i] })),
  );
  if (error) throw error;
}

async function insertTags(postId: string, input: PostInput) {
  const tags = mergeTags(input.tags, input.caption);
  if (tags.length === 0) return;
  const { error } = await supabase.from('post_hashtags').insert(tags.map((tag) => ({ post_id: postId, tag })));
  if (error) throw error;
}

async function insertPoll(postId: string, poll: NonNullable<PostInput['poll']>) {
  const { error: pollError } = await supabase
    .from('polls')
    .insert({ post_id: postId, prompt: poll.prompt.trim(), closes_at: closesAt(poll.durationDays) });
  if (pollError) throw pollError;
  const { error: optionsError } = await supabase
    .from('poll_options')
    .insert(poll.options.map((label, position) => ({ post_id: postId, position, label: label.trim() })));
  if (optionsError) throw optionsError;
}

async function createPost(input: CreatePostInput): Promise<string> {
  const userId = await currentUserId();

  // Upload back photos first so a failed upload leaves no half-made post.
  const backPaths = await uploadBackPhotos(userId, input.outfits);

  const { data: post, error } = await supabase
    .from('posts')
    .insert({
      user_id: userId,
      caption: input.caption.trim(),
      visibility: input.visibility,
      show_items: input.showItems,
      show_prices: input.showPrices,
      allow_remix: input.allowRemix,
    })
    .select('id')
    .single();
  if (error) throw error;
  const postId = post.id as string;

  try {
    await insertPostOutfits(postId, input.outfits, backPaths);
    await insertTags(postId, input);
    if (input.poll) await insertPoll(postId, input.poll);
  } catch (e) {
    // Don't leave a post without its outfits behind.
    await supabase.from('posts').delete().eq('id', postId);
    throw e;
  }

  return postId;
}

export type UpdatePostInput = PostInput & {
  id: string;
  // The poll already has votes: only its end date can change.
  pollLocked: boolean;
};

// Edits a post: details, outfits (and their order), tags and poll.
async function updatePost(input: UpdatePostInput): Promise<void> {
  const userId = await currentUserId();
  const backPaths = await uploadBackPhotos(userId, input.outfits);

  const { error } = await supabase
    .from('posts')
    .update({
      caption: input.caption.trim(),
      visibility: input.visibility,
      show_items: input.showItems,
      show_prices: input.showPrices,
      allow_remix: input.allowRemix,
    })
    .eq('id', input.id);
  if (error) throw error;

  // Outfits and tags are replaced wholesale (the link rows hold nothing else).
  const { error: clearOutfits } = await supabase.from('post_outfits').delete().eq('post_id', input.id);
  if (clearOutfits) throw clearOutfits;
  await insertPostOutfits(input.id, input.outfits, backPaths);

  const { error: clearTags } = await supabase.from('post_hashtags').delete().eq('post_id', input.id);
  if (clearTags) throw clearTags;
  await insertTags(input.id, input);

  if (!input.poll) {
    await supabase.from('polls').delete().eq('post_id', input.id);
  } else if (input.pollLocked) {
    const { error: pollError } = await supabase
      .from('polls')
      .update({ closes_at: closesAt(input.poll.durationDays) })
      .eq('post_id', input.id);
    if (pollError) throw pollError;
  } else {
    // No votes yet: rebuild the poll as edited.
    await supabase.from('polls').delete().eq('post_id', input.id);
    await insertPoll(input.id, input.poll);
  }
}

export function useUpdatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updatePost,
    onSuccess: (_data, input) => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['post', input.id] });
    },
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPost,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['posts'] }),
  });
}

// Casts (or changes) the current user's vote.
async function vote({ postId, optionId }: { postId: string; optionId: string }): Promise<void> {
  const userId = await currentUserId();
  await supabase.from('poll_votes').delete().eq('post_id', postId).eq('user_id', userId);
  const { error } = await supabase.from('poll_votes').insert({ post_id: postId, option_id: optionId, user_id: userId });
  if (error) throw error;
}

export function useVote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: vote,
    onSuccess: (_data, { postId }) => {
      queryClient.invalidateQueries({ queryKey: ['post', postId] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}

async function deletePost(id: string): Promise<void> {
  const { data } = await supabase.from('post_outfits').select('back_photo_path').eq('post_id', id);
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw error;
  // Best effort: remove the post's back photos.
  const paths = (data ?? []).map((r) => r.back_photo_path as string | null).filter((p): p is string => !!p);
  if (paths.length > 0) await supabase.storage.from('outfit-photos').remove(paths);
}

export function useDeletePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePost,
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.removeQueries({ queryKey: ['post', id] });
    },
  });
}
