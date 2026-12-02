-- Brand profiles: a verified account for a label (shown with a seal, a
-- website link, and pieces/lookbooks in place of a personal closet).
alter table public.profiles add column if not exists kind text not null default 'person'
  check (kind in ('person', 'brand'));
alter table public.profiles add column if not exists verified boolean not null default false;
alter table public.profiles add column if not exists website text
  check (website is null or website ~ '^https://');
-- Only the platform verifies accounts and marks brands: people can't set these
-- on their own profile (or give them to themselves when the row is made).
create or replace function public.protect_profile_status()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.kind := 'person';
      new.verified := false;
    elsif new.kind is distinct from old.kind or new.verified is distinct from old.verified then
      raise exception 'Only Archive can verify accounts.';
    end if;
  end if;
  return new;
end;
$$;
create trigger profiles_protect_status before insert or update on public.profiles
  for each row execute function public.protect_profile_status();
