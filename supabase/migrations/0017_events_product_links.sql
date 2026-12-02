-- Brands link pieces to where they're sold, and host events.

alter table public.items add column if not exists product_url text
  check (product_url is null or product_url ~ '^https://');

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  starts_at timestamptz not null,
  ends_at timestamptz,
  place text check (char_length(place) <= 80),
  city text check (char_length(city) <= 40),
  url text check (url is null or url ~ '^https://'),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index if not exists events_starts_idx on public.events(starts_at);
create index if not exists events_host_idx on public.events(host_id);
alter table public.events enable row level security;
create policy "events_read" on public.events for select to authenticated using (true);
create policy "events_host_insert" on public.events for insert with check ((select auth.uid()) = host_id);
create policy "events_host_update" on public.events for update
  using ((select auth.uid()) = host_id) with check ((select auth.uid()) = host_id);
create policy "events_host_delete" on public.events for delete using ((select auth.uid()) = host_id);
