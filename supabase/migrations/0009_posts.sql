-- Posting, phase 1: outfit posts (see the Posting Spec).
-- A post references 1–10 existing outfits; nothing about an outfit is copied.
-- Its label (OOTD vs Collection) is derived from the outfit count.

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'outfits' check (kind in ('outfits', 'recap', 'milestone')),
  caption text not null default '',
  visibility text not null default 'public' check (visibility in ('public', 'followers', 'private')),
  show_prices boolean not null default false,
  show_items boolean not null default false,
  event_id uuid,
  created_at timestamptz not null default now()
);
create index posts_user_id_idx on public.posts(user_id);
create index posts_created_at_idx on public.posts(created_at desc);

-- The outfits in a post, in order. Back photos belong to the post, so the
-- archive stays one photo per outfit.
create table public.post_outfits (
  post_id uuid not null references public.posts(id) on delete cascade,
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  position smallint not null,
  back_photo_path text,
  primary key (post_id, outfit_id)
);

-- #hashtags from the caption, lowercased, for search.
create table public.post_hashtags (
  post_id uuid not null references public.posts(id) on delete cascade,
  tag text not null,
  primary key (post_id, tag)
);
create index post_hashtags_tag_idx on public.post_hashtags(tag);

-- One poll per post: a prompt and 2–5 options.
create table public.polls (
  post_id uuid primary key references public.posts(id) on delete cascade,
  prompt text not null,
  closes_at timestamptz not null default (now() + interval '7 days')
);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.polls(post_id) on delete cascade,
  position smallint not null,
  label text not null
);

-- One vote per person per poll; changing a vote replaces it.
create table public.poll_votes (
  post_id uuid not null references public.polls(post_id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.posts enable row level security;
alter table public.post_outfits enable row level security;
alter table public.post_hashtags enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;

-- ---------- RLS ----------
-- Owners do anything with their posts; anyone signed in can read public ones.
-- (Followers-only reading arrives with follows.)
create policy "posts_read" on public.posts for select
  using (auth.uid() = user_id or visibility = 'public');
create policy "posts_owner_write" on public.posts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Children: readable when their post is; writable by the post's owner.
create policy "post_outfits_read" on public.post_outfits for select
  using (exists (select 1 from public.posts p where p.id = post_id and (p.user_id = auth.uid() or p.visibility = 'public')));
create policy "post_outfits_owner_write" on public.post_outfits for all
  using (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

create policy "post_hashtags_read" on public.post_hashtags for select
  using (exists (select 1 from public.posts p where p.id = post_id and (p.user_id = auth.uid() or p.visibility = 'public')));
create policy "post_hashtags_owner_write" on public.post_hashtags for all
  using (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

create policy "polls_read" on public.polls for select
  using (exists (select 1 from public.posts p where p.id = post_id and (p.user_id = auth.uid() or p.visibility = 'public')));
create policy "polls_owner_write" on public.polls for all
  using (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

create policy "poll_options_read" on public.poll_options for select
  using (exists (select 1 from public.posts p where p.id = post_id and (p.user_id = auth.uid() or p.visibility = 'public')));
create policy "poll_options_owner_write" on public.poll_options for all
  using (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

-- Votes: visible with the poll; anyone who can see an open poll votes as themselves.
create policy "poll_votes_read" on public.poll_votes for select
  using (exists (select 1 from public.posts p where p.id = post_id and (p.user_id = auth.uid() or p.visibility = 'public')));
create policy "poll_votes_cast" on public.poll_votes for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.polls pl join public.posts p on p.id = pl.post_id
      where pl.post_id = poll_votes.post_id and pl.closes_at > now()
        and (p.user_id = auth.uid() or p.visibility = 'public')
    )
  );
create policy "poll_votes_own_delete" on public.poll_votes for delete
  using (auth.uid() = user_id);
