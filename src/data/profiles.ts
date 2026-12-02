import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { currentUserId } from '@/lib/current-user';
import { supabase } from '@/lib/supabase';

export type Profile = {
  id: string;
  handle: string;
  firstName: string | null;
  bio: string | null;
  city: string | null;
  avatarUrl: string | null;
  // A label's account: verified, with a website, pieces and lookbooks.
  kind: ProfileKind;
  verified: boolean;
  website: string | null;
};

export type ProfileKind = 'person' | 'brand';

export const HANDLE_PATTERN = /^[a-z0-9_.]{2,30}$/;
export const FIRST_NAME_MAX = 40;
export const BIO_MAX = 150;
export const CITY_MAX = 40;

type ProfileRow = {
  id: string;
  handle: string | null;
  first_name: string | null;
  bio: string | null;
  city: string | null;
  avatar_path: string | null;
  kind: ProfileKind;
  verified: boolean;
  website: string | null;
};

const PROFILE_COLUMNS = 'id, handle, first_name, bio, city, avatar_path, kind, verified, website';

// Avatars live in a public bucket, so their URL never expires.
function avatarUrl(path: string | null): string | null {
  return path ? supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : null;
}

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    handle: row.handle ?? 'someone',
    firstName: row.first_name,
    bio: row.bio,
    city: row.city,
    avatarUrl: avatarUrl(row.avatar_path),
    kind: row.kind ?? 'person',
    verified: !!row.verified,
    website: row.website,
  };
}

// The name shown in a profile header: first name, else the handle.
export function displayName(profile: Profile): string {
  return profile.firstName || profile.handle;
}

async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? toProfile(data as ProfileRow) : null;
}

export function useProfile(id: string | undefined) {
  return useQuery({ queryKey: ['profile', id], queryFn: () => fetchProfile(id!), enabled: !!id });
}

export function useMyProfile() {
  return useQuery({ queryKey: ['profile', 'me'], queryFn: async () => fetchProfile(await currentUserId()) });
}

// Several profiles at once (post authors, follower lists, collaborators).
export async function fetchProfiles(ids: string[]): Promise<Record<string, Profile>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return {};
  const { data, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).in('id', unique);
  if (error) throw error;
  return Object.fromEntries((data as ProfileRow[]).map((row) => [row.id, toProfile(row)]));
}

// People by handle or first name, for inviting to a board.
export function useProfileSearch(query: string) {
  const term = query.trim().replace(/^@/, '').toLowerCase();
  return useQuery({
    queryKey: ['profile-search', term],
    enabled: term.length >= 2,
    queryFn: async () => {
      const pattern = `%${term.replace(/[%_]/g, '')}%`;
      const { data, error } = await supabase
        .from('profiles')
        .select(PROFILE_COLUMNS)
        .or(`handle.ilike.${pattern},first_name.ilike.${pattern}`)
        .limit(20);
      if (error) throw error;
      return (data as ProfileRow[]).map(toProfile);
    },
  });
}

export type ProfileInput = {
  handle: string;
  firstName: string;
  bio: string;
  city: string;
  // A new local photo to upload; undefined keeps the current one.
  avatarUri?: string;
};

async function uploadAvatar(userId: string, uri: string): Promise<string> {
  const response = await fetch(uri);
  const body = await response.arrayBuffer();
  const path = `${userId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, body, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return path;
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ProfileInput) => {
      const id = await currentUserId();
      const avatar_path = input.avatarUri ? await uploadAvatar(id, input.avatarUri) : undefined;
      const { error } = await supabase
        .from('profiles')
        .update({
          handle: input.handle.trim().toLowerCase(),
          first_name: input.firstName.trim() || null,
          bio: input.bio.trim() || null,
          city: input.city.trim() || null,
          ...(avatar_path ? { avatar_path } : {}),
        })
        .eq('id', id);
      if (error) {
        if (error.code === '23505') throw new Error('That handle is taken.');
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}

// ---------- follows ----------

export type FollowCounts = { followers: number; following: number; followedByMe: boolean };

async function fetchFollowCounts(id: string): Promise<FollowCounts> {
  const me = await currentUserId();
  const [followers, following, mine] = await Promise.all([
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('followee_id', id),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', id),
    supabase.from('follows').select('followee_id').eq('follower_id', me).eq('followee_id', id).maybeSingle(),
  ]);
  if (followers.error) throw followers.error;
  if (following.error) throw following.error;
  return { followers: followers.count ?? 0, following: following.count ?? 0, followedByMe: !!mine.data };
}

export function useFollowCounts(id: string | undefined) {
  return useQuery({ queryKey: ['follows', 'counts', id], queryFn: () => fetchFollowCounts(id!), enabled: !!id });
}

export type Connection = 'followers' | 'following';

// Who follows someone, or who they follow.
export function useConnections(id: string | undefined, which: Connection) {
  return useQuery({
    queryKey: ['follows', which, id],
    enabled: !!id,
    queryFn: async () => {
      const [mine, theirs] = which === 'followers' ? ['followee_id', 'follower_id'] : ['follower_id', 'followee_id'];
      const { data, error } = await supabase
        .from('follows')
        .select(theirs)
        .eq(mine, id!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const ids = (data as unknown as Record<string, string>[]).map((row) => row[theirs]);
      const profiles = await fetchProfiles(ids);
      return ids.map((pid) => profiles[pid]).filter((p): p is Profile => !!p);
    },
  });
}

export function useToggleFollow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, follow }: { id: string; follow: boolean }) => {
      const { error } = follow
        ? await supabase.from('follows').upsert({ followee_id: id }, { ignoreDuplicates: true })
        : await supabase
            .from('follows')
            .delete()
            .eq('follower_id', await currentUserId())
            .eq('followee_id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follows'] });
      // Followers-only things may have appeared or gone.
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['outfits', 'of'] });
      queryClient.invalidateQueries({ queryKey: ['items', 'of'] });
      queryClient.invalidateQueries({ queryKey: ['boards'] });
    },
  });
}
