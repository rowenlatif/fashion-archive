-- Profiles, follows, pinned posts, closet visibility and boards.
--
-- Until now every table was owner-only. This opens reading up along one rule,
-- can_view(owner, visibility): you see your own things, anything public, and
-- followers-only things of people you follow. Writes stay owner-only.

-- ---------- profiles ----------
alter table public.profiles add column if not exists handle text;
alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add constraint profiles_handle_format check (handle ~ '^[a-z0-9_.]{2,30}$');
alter table public.profiles add constraint profiles_first_name_length check (char_length(first_name) <= 40);
alter table public.profiles add constraint profiles_bio_length check (char_length(bio) <= 150);
alter table public.profiles add constraint profiles_city_length check (char_length(city) <= 40);
create unique index if not exists profiles_handle_idx on public.profiles(handle);

-- Every account gets a profile (some predate the sign-up trigger).
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;
-- Default handle: the email's local part, made valid; first name from sign-up metadata.
update public.profiles p set
  handle = coalesce(p.handle, left(regexp_replace(lower(split_part(u.email, '@', 1)), '[^a-z0-9_.]', '', 'g'), 30)),
  first_name = coalesce(p.first_name, u.raw_user_meta_data ->> 'first_name')
from auth.users u where u.id = p.id;

drop policy if exists "profiles_owner" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated using (true);
create policy "profiles_owner_insert" on public.profiles for insert with check ((select auth.uid()) = id);
create policy "profiles_owner_update" on public.profiles for update
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- ---------- follows ----------
create table if not exists public.follows (
  follower_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  followee_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on public.follows(followee_id);
alter table public.follows enable row level security;
create policy "follows_read" on public.follows for select to authenticated using (true);
create policy "follows_add" on public.follows for insert with check ((select auth.uid()) = follower_id);
create policy "follows_remove" on public.follows for delete using ((select auth.uid()) = follower_id);

-- Can the signed-in person see something of owner's with this visibility?
create or replace function public.can_view(owner uuid, vis text)
returns boolean language sql stable security definer set search_path = '' as $$
  select owner = (select auth.uid())
    or vis = 'public'
    or (vis = 'followers' and exists (
      select 1 from public.follows f where f.follower_id = (select auth.uid()) and f.followee_id = owner
    ));
$$;
revoke execute on function public.can_view(uuid, text) from anon;

-- ---------- posts: followers-only posts become readable; pinning ----------
alter table public.posts add column if not exists pinned_at timestamptz;

create policy "posts_read_followers" on public.posts for select
  using (public.can_view(user_id, visibility));
create policy "post_outfits_read_followers" on public.post_outfits for select
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_view(p.user_id, p.visibility)));
create policy "post_hashtags_read_followers" on public.post_hashtags for select
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_view(p.user_id, p.visibility)));
create policy "polls_read_followers" on public.polls for select
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_view(p.user_id, p.visibility)));
create policy "poll_options_read_followers" on public.poll_options for select
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_view(p.user_id, p.visibility)));
create policy "poll_votes_read_followers" on public.poll_votes for select
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_view(p.user_id, p.visibility)));
create policy "post_likes_read_followers" on public.post_likes for select
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_view(p.user_id, p.visibility)));

-- ---------- boards (Saved, curated, collaborative) ----------
create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  kind text not null default 'board' check (kind in ('board', 'saved')),
  visibility text not null default 'private' check (visibility in ('public', 'followers', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists boards_one_saved_idx on public.boards(owner_id) where kind = 'saved';
create index if not exists boards_owner_idx on public.boards(owner_id);
create trigger boards_set_updated_at before update on public.boards
  for each row execute function public.set_updated_at();

create table if not exists public.board_members (
  board_id uuid not null references public.boards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  added_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (board_id, user_id)
);
create index if not exists board_members_user_idx on public.board_members(user_id);

create table if not exists public.board_entries (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  added_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id uuid references public.items(id) on delete cascade,
  outfit_id uuid references public.outfits(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(item_id, outfit_id, post_id) = 1)
);
create unique index if not exists board_entries_unique_idx
  on public.board_entries(board_id, coalesce(item_id, outfit_id, post_id));
create index if not exists board_entries_item_idx on public.board_entries(item_id);
create index if not exists board_entries_outfit_idx on public.board_entries(outfit_id);
create index if not exists board_entries_post_idx on public.board_entries(post_id);

-- Owner or invited collaborator.
create or replace function public.is_board_member(board uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.boards b where b.id = board and b.owner_id = (select auth.uid()))
    or exists (select 1 from public.board_members m where m.board_id = board and m.user_id = (select auth.uid()));
$$;
revoke execute on function public.is_board_member(uuid) from anon;

create or replace function public.is_board_owner(board uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.boards b where b.id = board and b.owner_id = (select auth.uid()));
$$;
revoke execute on function public.is_board_owner(uuid) from anon;

alter table public.boards enable row level security;
alter table public.board_members enable row level security;
alter table public.board_entries enable row level security;

create policy "boards_read" on public.boards for select
  using (public.is_board_member(id) or (kind <> 'saved' and public.can_view(owner_id, visibility)));
create policy "boards_owner_insert" on public.boards for insert with check ((select auth.uid()) = owner_id);
create policy "boards_owner_update" on public.boards for update
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "boards_owner_delete" on public.boards for delete using ((select auth.uid()) = owner_id);

create policy "board_members_read" on public.board_members for select
  using (exists (select 1 from public.boards b where b.id = board_id));
-- Only the owner invites; the owner removes anyone, a collaborator can leave.
create policy "board_members_invite" on public.board_members for insert
  with check (public.is_board_owner(board_id) and added_by = (select auth.uid()));
create policy "board_members_remove" on public.board_members for delete
  using (public.is_board_owner(board_id) or user_id = (select auth.uid()));

create policy "board_entries_read" on public.board_entries for select
  using (exists (select 1 from public.boards b where b.id = board_id));
create policy "board_entries_add" on public.board_entries for insert
  with check (public.is_board_member(board_id) and added_by = (select auth.uid()));
create policy "board_entries_remove" on public.board_entries for delete
  using (added_by = (select auth.uid()) or public.is_board_owner(board_id));

-- ---------- closet visibility ----------
-- Private until you choose to show a piece or outfit on your profile.
alter table public.items add column if not exists visibility text not null default 'private'
  check (visibility in ('public', 'followers', 'private'));
alter table public.outfits add column if not exists visibility text not null default 'private'
  check (visibility in ('public', 'followers', 'private'));

-- Outfits: by their own visibility, or when they're in a post or board you can see.
create policy "outfits_read" on public.outfits for select
  using (
    public.can_view(user_id, visibility)
    or exists (select 1 from public.post_outfits po where po.outfit_id = outfits.id)
    or exists (select 1 from public.board_entries e where e.outfit_id = outfits.id)
  );
create policy "outfit_items_read" on public.outfit_items for select
  using (exists (select 1 from public.outfits o where o.id = outfit_id));
create policy "outfit_tags_read" on public.outfit_tags for select
  using (exists (select 1 from public.outfits o where o.id = outfit_id));
create policy "tags_read" on public.tags for select
  using (exists (select 1 from public.outfit_tags ot where ot.tag_id = tags.id));
-- Items: by their own visibility, or as part of an outfit or board you can see.
create policy "items_read" on public.items for select
  using (
    public.can_view(user_id, visibility)
    or exists (select 1 from public.outfit_items oi where oi.item_id = items.id)
    or exists (select 1 from public.board_entries e where e.item_id = items.id)
  );

-- Images follow the rows that point at them.
create policy "outfit_photos_shared_select" on storage.objects for select to authenticated
  using (
    bucket_id = 'outfit-photos' and (
      exists (select 1 from public.outfits o where o.photo_path = name or o.composite_image_path = name)
      or exists (select 1 from public.post_outfits po where po.back_photo_path = name)
    )
  );
create policy "item_images_shared_select" on storage.objects for select to authenticated
  using (
    bucket_id = 'item-images'
    and exists (select 1 from public.items i where i.image_path = name or i.cutout_image_path = name)
  );
create index if not exists outfits_photo_path_idx on public.outfits(photo_path);
create index if not exists items_image_path_idx on public.items(image_path);

-- ---------- avatars (public bucket: profile pictures are meant to be seen) ----------
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
create policy "avatars_owner_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_owner_update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
