-- 0019's "shared to an event" read policies on items/outfits checked
-- event_media inline, which, stacked with the other read policies (items →
-- outfit_items → outfits → …), made every closet query time out. The same
-- check through a SECURITY DEFINER helper skips the stacked policy work.
drop policy if exists "items_read_events" on public.items;
drop policy if exists "outfits_read_events" on public.outfits;

create or replace function public.shared_to_event(outfit uuid, item uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.event_media m
    where (outfit is not null and m.outfit_id = outfit) or (item is not null and m.item_id = item)
  );
$$;
revoke execute on function public.shared_to_event(uuid, uuid) from public, anon;
grant execute on function public.shared_to_event(uuid, uuid) to authenticated;

create policy "outfits_read_events" on public.outfits for select using (public.shared_to_event(id, null));
create policy "items_read_events" on public.items for select using (public.shared_to_event(null, id));
