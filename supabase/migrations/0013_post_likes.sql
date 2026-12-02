-- Hearts on posts: one per person per post.
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_likes_user_idx on public.post_likes(user_id);
alter table public.post_likes enable row level security;

-- Anyone who can see the post can see its hearts.
create policy "post_likes_read" on public.post_likes for select
  using (exists (select 1 from public.posts p where p.id = post_id and (p.user_id = (select auth.uid()) or p.visibility = 'public')));
create policy "post_likes_add" on public.post_likes for insert
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.posts p where p.id = post_id and (p.user_id = (select auth.uid()) or p.visibility = 'public'))
  );
create policy "post_likes_remove" on public.post_likes for delete
  using ((select auth.uid()) = user_id);
