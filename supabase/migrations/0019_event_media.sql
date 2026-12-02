-- Event covers, and what attendees share afterwards: the fit they wore, a
-- haul (pieces they picked up), and photos for the event's album.

alter table public.events add column if not exists cover_url text
  check (cover_url is null or cover_url ~ '^https://');

create table if not exists public.event_media (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('fit', 'haul', 'photo')),
  outfit_id uuid references public.outfits(id) on delete cascade,
  item_id uuid references public.items(id) on delete cascade,
  photo_path text,
  created_at timestamptz not null default now(),
  check (
    (kind = 'fit' and outfit_id is not null and item_id is null and photo_path is null)
    or (kind = 'haul' and item_id is not null and outfit_id is null and photo_path is null)
    or (kind = 'photo' and photo_path is not null and outfit_id is null and item_id is null)
  )
);
create index if not exists event_media_event_idx on public.event_media(event_id, created_at desc);
create unique index if not exists event_media_once_idx
  on public.event_media(event_id, coalesce(outfit_id, item_id)) where kind in ('fit', 'haul');
alter table public.event_media enable row level security;

create policy "event_media_read" on public.event_media for select to authenticated using (true);
-- Only people who said they're going can add to an event, and only their own things.
create policy "event_media_add" on public.event_media for insert
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.event_rsvps r
      where r.event_id = event_media.event_id and r.user_id = (select auth.uid()) and r.status = 'going'
    )
    and (outfit_id is null or exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = (select auth.uid())))
    and (item_id is null or exists (select 1 from public.items i where i.id = item_id and i.user_id = (select auth.uid())))
  );
create policy "event_media_remove" on public.event_media for delete using ((select auth.uid()) = user_id);

-- Fits and hauls shared to an event can be seen by anyone who can see the event.
create policy "outfits_read_events" on public.outfits for select
  using (exists (select 1 from public.event_media m where m.outfit_id = outfits.id));
create policy "items_read_events" on public.items for select
  using (exists (select 1 from public.event_media m where m.item_id = items.id));

-- Album photos.
insert into storage.buckets (id, name, public) values ('event-photos', 'event-photos', false) on conflict (id) do nothing;
create policy "event_photos_owner_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "event_photos_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'event-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "event_photos_read" on storage.objects for select to authenticated
  using (
    bucket_id = 'event-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
      or exists (select 1 from public.event_media m where m.photo_path = name))
  );
