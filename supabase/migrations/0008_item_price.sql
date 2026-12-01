-- Optional price paid for an item (in the user's currency; shown as $ for now).
alter table public.items add column if not exists price numeric(10, 2)
  check (price is null or price >= 0);
