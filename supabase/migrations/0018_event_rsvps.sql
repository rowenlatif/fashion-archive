-- RSVPs (going / maybe / can't go) and a dress code for each event.
alter table public.events add column if not exists dress_code text check (char_length(dress_code) <= 80);

create table if not exists public.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null check (status in ('going', 'maybe', 'not')),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index if not exists event_rsvps_user_idx on public.event_rsvps(user_id);
alter table public.event_rsvps enable row level security;
-- Guest lists are visible (that's how you see where friends are going).
create policy "event_rsvps_read" on public.event_rsvps for select to authenticated using (true);
create policy "event_rsvps_own_insert" on public.event_rsvps for insert with check ((select auth.uid()) = user_id);
create policy "event_rsvps_own_update" on public.event_rsvps for update
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "event_rsvps_own_delete" on public.event_rsvps for delete using ((select auth.uid()) = user_id);
