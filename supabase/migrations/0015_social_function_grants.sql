-- The access helpers only answer "can I see this?" for the signed-in person;
-- policies need them callable by signed-in users, and nobody else.
revoke execute on function public.can_view(uuid, text) from public, anon;
revoke execute on function public.is_board_member(uuid) from public, anon;
revoke execute on function public.is_board_owner(uuid) from public, anon;
grant execute on function public.can_view(uuid, text) to authenticated;
grant execute on function public.is_board_member(uuid) to authenticated;
grant execute on function public.is_board_owner(uuid) to authenticated;
