-- Speed: the closet read policies checked each other through RLS (items →
-- outfit_items → outfits → post_outfits → posts → …), which compounds with
-- every embed in a feed query until it times out. The same rules, decided
-- once per row by SECURITY DEFINER helpers that read the tables directly.
-- Who can see what is unchanged.

create or replace function public.outfit_readable(outfit uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.outfits o
    where o.id = outfit and (
      o.user_id = (select auth.uid())
      or public.can_view(o.user_id, o.visibility)
      or exists (
        select 1 from public.post_outfits po join public.posts p on p.id = po.post_id
        where po.outfit_id = o.id and public.can_view(p.user_id, p.visibility)
      )
      or exists (
        select 1 from public.board_entries e join public.boards b on b.id = e.board_id
        where e.outfit_id = o.id
          and (public.is_board_member(b.id) or (b.kind <> 'saved' and public.can_view(b.owner_id, b.visibility)))
      )
      or exists (select 1 from public.event_media m where m.outfit_id = o.id)
    )
  );
$$;

create or replace function public.item_readable(item uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.items i
    where i.id = item and (
      i.user_id = (select auth.uid())
      or public.can_view(i.user_id, i.visibility)
      or exists (
        select 1 from public.outfit_items oi where oi.item_id = i.id and public.outfit_readable(oi.outfit_id)
      )
      or exists (
        select 1 from public.board_entries e join public.boards b on b.id = e.board_id
        where e.item_id = i.id
          and (public.is_board_member(b.id) or (b.kind <> 'saved' and public.can_view(b.owner_id, b.visibility)))
      )
      or exists (select 1 from public.event_media m where m.item_id = i.id)
    )
  );
$$;

revoke execute on function public.outfit_readable(uuid) from public, anon;
revoke execute on function public.item_readable(uuid) from public, anon;
grant execute on function public.outfit_readable(uuid) to authenticated;
grant execute on function public.item_readable(uuid) to authenticated;

drop policy if exists "outfits_read" on public.outfits;
drop policy if exists "outfits_read_events" on public.outfits;
create policy "outfits_read" on public.outfits for select using (public.outfit_readable(id));

drop policy if exists "items_read" on public.items;
drop policy if exists "items_read_events" on public.items;
create policy "items_read" on public.items for select using (public.item_readable(id));

drop policy if exists "outfit_items_read" on public.outfit_items;
create policy "outfit_items_read" on public.outfit_items for select using (public.outfit_readable(outfit_id));

drop policy if exists "outfit_tags_read" on public.outfit_tags;
create policy "outfit_tags_read" on public.outfit_tags for select using (public.outfit_readable(outfit_id));
