-- Generated cards (recaps and milestones). The app suggests them from the
-- archive; posting one stores a snapshot of the card, so its numbers never
-- drift. card_key identifies the suggestion (e.g. 'recap:2026-11') so it is
-- only offered once.
alter table public.posts add column if not exists card jsonb;
alter table public.posts add column if not exists card_key text;
create unique index if not exists posts_user_card_key_idx on public.posts(user_id, card_key) where card_key is not null;

-- Suggestions the user waved off ("Not now").
create table if not exists public.dismissed_cards (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  card_key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, card_key)
);
alter table public.dismissed_cards enable row level security;
create policy "dismissed_cards_own" on public.dismissed_cards for all
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
