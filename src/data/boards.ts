import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ITEM_COLUMNS, toClothingItems, type ItemRow } from '@/data/items';
import { OUTFIT_COLUMNS, toOutfits, type OutfitRow } from '@/data/outfits';
import { POST_COLUMNS, toPosts, type Post, type PostRow } from '@/data/posts';
import { fetchProfiles, type Profile } from '@/data/profiles';
import { resolveImageUrls } from '@/data/storage';
import { currentUserId } from '@/lib/current-user';
import { supabase } from '@/lib/supabase';
import type { ClothingItem, Outfit, Visibility } from '@/types/domain';

// Boards: Saved (everyone's private default) and curated boards that mix
// pieces, outfits and posts — yours or ones you saved from other people. A
// board can be shared with collaborators, who add to it too.

export type BoardKind = 'board' | 'saved';
export const BOARD_TITLE_MAX = 60;
export const SAVED_TITLE = 'Saved';

export type BoardSummary = {
  id: string;
  ownerId: string;
  title: string;
  kind: BoardKind;
  visibility: Visibility;
  count: number;
  // Up to four images for the board's cover.
  covers: string[];
  // You were invited (it's someone else's board).
  collaborating: boolean;
};

export type BoardEntry =
  | { id: string; addedBy: string; kind: 'item'; item: ClothingItem }
  | { id: string; addedBy: string; kind: 'outfit'; outfit: Outfit }
  | { id: string; addedBy: string; kind: 'post'; post: Post };

export type Board = Omit<BoardSummary, 'covers' | 'count'> & {
  entries: BoardEntry[];
  owner: Profile | null;
  members: Profile[];
};

export type EntryTarget = { itemId: string } | { outfitId: string } | { postId: string };

const COVER_COUNT = 4;

type BoardRow = {
  id: string;
  owner_id: string;
  title: string;
  kind: BoardKind;
  visibility: Visibility;
  board_entries: {
    created_at: string;
    items: { image_path: string; cutout_image_path: string | null } | null;
    outfits: { photo_path: string } | null;
    posts: { post_outfits: { position: number; outfits: { photo_path: string } | null }[] } | null;
  }[];
};

const BOARD_SUMMARY_COLUMNS = `
  id, owner_id, title, kind, visibility,
  board_entries(created_at, items(image_path, cutout_image_path), outfits(photo_path),
    posts(post_outfits(position, outfits(photo_path))))
`;

// Boards on someone's profile: the ones they own you can see, and — on your
// own profile — boards you collaborate on. Saved first.
async function fetchBoards(userId: string): Promise<BoardSummary[]> {
  const me = await currentUserId();
  const memberOf =
    userId === me
      ? ((await supabase.from('board_members').select('board_id').eq('user_id', me)).data ?? []).map(
          (r) => r.board_id as string,
        )
      : [];
  const filter = memberOf.length ? `owner_id.eq.${userId},id.in.(${memberOf.join(',')})` : `owner_id.eq.${userId}`;
  const { data, error } = await supabase
    .from('boards')
    .select(BOARD_SUMMARY_COLUMNS)
    .or(filter)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  const rows = data as unknown as BoardRow[];

  // Newest entries make the cover.
  const coverPaths = rows.map((row) =>
    [...row.board_entries]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, COVER_COUNT)
      .map((e) => {
        if (e.items) return { bucket: 'item-images', path: e.items.cutout_image_path ?? e.items.image_path };
        if (e.outfits) return { bucket: 'outfit-photos', path: e.outfits.photo_path };
        const first = e.posts && [...e.posts.post_outfits].sort((a, b) => a.position - b.position)[0];
        return first?.outfits ? { bucket: 'outfit-photos', path: first.outfits.photo_path } : null;
      })
      .filter((c): c is { bucket: string; path: string } => !!c),
  );
  const all = coverPaths.flat();
  const [itemUrls, outfitUrls] = await Promise.all([
    resolveImageUrls(
      'item-images',
      all.filter((c) => c.bucket === 'item-images').map((c) => c.path),
    ),
    resolveImageUrls(
      'outfit-photos',
      all.filter((c) => c.bucket === 'outfit-photos').map((c) => c.path),
    ),
  ]);

  const boards = rows.map((row, i) => ({
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    kind: row.kind,
    visibility: row.visibility,
    count: row.board_entries.length,
    covers: coverPaths[i]
      .map((c) => (c.bucket === 'item-images' ? itemUrls[c.path] : outfitUrls[c.path]))
      .filter(Boolean),
    collaborating: row.owner_id !== me,
  }));
  return boards.sort((a, b) => Number(b.kind === 'saved') - Number(a.kind === 'saved'));
}

export function useBoards(userId: string | undefined) {
  return useQuery({ queryKey: ['boards', 'of', userId], queryFn: () => fetchBoards(userId!), enabled: !!userId });
}

type EntryRow = {
  id: string;
  added_by: string;
  created_at: string;
  items: ItemRow | null;
  outfits: OutfitRow | null;
  post_id: string | null;
};

async function fetchBoard(id: string): Promise<Board | null> {
  const me = await currentUserId();
  const { data, error } = await supabase
    .from('boards')
    .select(
      `id, owner_id, title, kind, visibility,
       board_members(user_id),
       board_entries(id, added_by, created_at, post_id, items(${ITEM_COLUMNS}), outfits(${OUTFIT_COLUMNS}))`,
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as Omit<BoardRow, 'board_entries'> & {
    board_members: { user_id: string }[];
    board_entries: EntryRow[];
  };

  const entries = [...row.board_entries].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const postIds = entries.map((e) => e.post_id).filter((p): p is string => !!p);
  const [items, outfits, posts, people] = await Promise.all([
    toClothingItems(entries.map((e) => e.items).filter((i): i is ItemRow => !!i)),
    toOutfits(entries.map((e) => e.outfits).filter((o): o is OutfitRow => !!o)),
    postIds.length
      ? supabase
          .from('posts')
          .select(POST_COLUMNS)
          .in('id', postIds)
          .then(({ data: postRows, error: postError }) => {
            if (postError) throw postError;
            return toPosts(postRows as unknown as PostRow[], me);
          })
      : Promise.resolve([] as Post[]),
    fetchProfiles([row.owner_id, ...row.board_members.map((m) => m.user_id)]),
  ]);
  const itemById = new Map(items.map((i) => [i.id, i]));
  const outfitById = new Map(outfits.map((o) => [o.id, o]));
  const postById = new Map(posts.map((p) => [p.id, p]));

  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    kind: row.kind,
    visibility: row.visibility,
    collaborating: row.owner_id !== me,
    owner: people[row.owner_id] ?? null,
    members: row.board_members.map((m) => people[m.user_id]).filter((p): p is Profile => !!p),
    entries: entries
      .map((e): BoardEntry | null => {
        if (e.items && itemById.has(e.items.id))
          return { id: e.id, addedBy: e.added_by, kind: 'item', item: itemById.get(e.items.id)! };
        if (e.outfits && outfitById.has(e.outfits.id))
          return { id: e.id, addedBy: e.added_by, kind: 'outfit', outfit: outfitById.get(e.outfits.id)! };
        if (e.post_id && postById.has(e.post_id))
          return { id: e.id, addedBy: e.added_by, kind: 'post', post: postById.get(e.post_id)! };
        return null;
      })
      .filter((e): e is BoardEntry => !!e),
  };
}

export function useBoard(id: string | undefined) {
  return useQuery({ queryKey: ['boards', 'detail', id], queryFn: () => fetchBoard(id!), enabled: !!id });
}

function invalidateBoards(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries({ queryKey: ['boards'] });
}

export function useCreateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ title, visibility = 'private' }: { title: string; visibility?: Visibility }) => {
      const { data, error } = await supabase
        .from('boards')
        .insert({ title: title.trim().slice(0, BOARD_TITLE_MAX), visibility })
        .select('id')
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}

export function useUpdateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...fields }: { id: string; title?: string; visibility?: Visibility }) => {
      const { error } = await supabase.from('boards').update(fields).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}

export function useDeleteBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('boards').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}

// Your Saved board, made the first time you save something.
async function savedBoardId(): Promise<string> {
  const me = await currentUserId();
  const { data } = await supabase.from('boards').select('id').eq('owner_id', me).eq('kind', 'saved').maybeSingle();
  if (data) return data.id as string;
  const { data: created, error } = await supabase
    .from('boards')
    .insert({ title: SAVED_TITLE, kind: 'saved', visibility: 'private' })
    .select('id')
    .single();
  if (error) throw error;
  return created.id as string;
}

// All three columns, two of them null — so rows of different kinds can be
// inserted together.
function entryColumns(target: EntryTarget): {
  item_id: string | null;
  outfit_id: string | null;
  post_id: string | null;
} {
  return {
    item_id: 'itemId' in target ? target.itemId : null,
    outfit_id: 'outfitId' in target ? target.outfitId : null,
    post_id: 'postId' in target ? target.postId : null,
  };
}

// Add to a board (no board: Saved). Saving twice is a no-op.
export function useAddToBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ boardId, target }: { boardId?: string; target: EntryTarget }) => {
      const board_id = boardId ?? (await savedBoardId());
      const { error } = await supabase.from('board_entries').insert({ board_id, ...entryColumns(target) });
      if (error && error.code !== '23505') throw error;
      // Bumps the board to the top of its owner's list.
      await supabase.from('boards').update({ updated_at: new Date().toISOString() }).eq('id', board_id);
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}

export function useRemoveEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entryId: string) => {
      const { error } = await supabase.from('board_entries').delete().eq('id', entryId);
      if (error) throw error;
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}

export function useAddCollaborator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ boardId, userId }: { boardId: string; userId: string }) => {
      const { error } = await supabase.from('board_members').insert({ board_id: boardId, user_id: userId });
      if (error && error.code !== '23505') throw error;
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}

// The owner removes a collaborator, or a collaborator leaves.
export function useRemoveCollaborator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ boardId, userId }: { boardId: string; userId: string }) => {
      const { error } = await supabase.from('board_members').delete().eq('board_id', boardId).eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}

// Add several of your outfits and pieces at once ("Add fit" on a board).
// Ones already on it are skipped.
export function useAddManyToBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ boardId, targets }: { boardId: string; targets: EntryTarget[] }) => {
      if (targets.length === 0) return;
      const rows = targets.map((target) => ({ board_id: boardId, ...entryColumns(target) }));
      const { error } = await supabase.from('board_entries').insert(rows);
      if (error?.code === '23505') {
        // Something was already on it: add the rest one at a time.
        for (const row of rows) {
          const { error: one } = await supabase.from('board_entries').insert(row);
          if (one && one.code !== '23505') throw one;
        }
      } else if (error) {
        throw error;
      }
      await supabase.from('boards').update({ updated_at: new Date().toISOString() }).eq('id', boardId);
    },
    onSuccess: () => invalidateBoards(queryClient),
  });
}
