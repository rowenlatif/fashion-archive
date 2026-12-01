-- Logging flow v2 (Figma "LOGGING AN OUTFIT"):
--   1. items get a brand
--   2. categories become six broad buckets — finer detail (necklace, ring,
--      bag…) is left to filtering/tags later
--   3. a "Lounge" occasion is added

-- ---------- 1. brand ----------
alter table public.items add column if not exists brand text;

-- ---------- 2. categories ----------
-- Postgres can't drop enum values, so swap in a new type and map old rows:
-- footwear → shoes; bag / jewelry / other → accessory.
create type item_category_v2 as enum (
  'top', 'bottom', 'dress', 'shoes', 'outerwear', 'accessory'
);

alter table public.items
  alter column category type item_category_v2
  using (
    case category::text
      when 'footwear' then 'shoes'
      when 'bag' then 'accessory'
      when 'jewelry' then 'accessory'
      when 'other' then 'accessory'
      else category::text
    end
  )::item_category_v2;

drop type item_category;
alter type item_category_v2 rename to item_category;

-- ---------- 3. Lounge occasion ----------
-- Fixed id so the app can reference it (see src/data/event-types.ts).
insert into public.tags (id, user_id, kind, label)
select '024bcbf6-8f24-4115-8be1-01c1adeb3ff3', u.id, 'event_type', 'Lounge'
from auth.users u
where u.email = 'rowenlatif@gmail.com'
on conflict (user_id, kind, label) do nothing;
