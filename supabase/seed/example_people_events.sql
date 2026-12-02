-- Example data (dev): invented people and brands, New York events, RSVPs, and
-- fits / hauls / album photos on the Miu Miu pop-up — so the events screens
-- can be seen full. Accounts use @example.invalid emails and no password.
-- Fits and hauls reuse the first tester's photos; album photos are
-- placeholder images from picsum.photos.

-- People and brands.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email, '', now(), now(), now(), '{"provider":"email","providers":[]}', '{}'
from (values
  ('00000000-0000-4000-8000-00000000a001', 'sam@example.invalid'),
  ('00000000-0000-4000-8000-00000000a002', 'lena@example.invalid'),
  ('00000000-0000-4000-8000-00000000a003', 'maya@example.invalid'),
  ('00000000-0000-4000-8000-00000000a004', 'theo@example.invalid'),
  ('00000000-0000-4000-8000-00000000a005', 'ines@example.invalid'),
  ('00000000-0000-4000-8000-00000000a006', 'june@example.invalid'),
  ('00000000-0000-4000-8000-00000000b002', 'ateliernoir@example.invalid'),
  ('00000000-0000-4000-8000-00000000b003', 'maisonverre@example.invalid')
) as v(id, email)
on conflict (id) do nothing;

insert into public.profiles (id) select id from auth.users where email like '%@example.invalid' on conflict (id) do nothing;

update public.profiles p set handle = v.handle, first_name = v.name, city = v.city, bio = v.bio,
  kind = v.kind, verified = v.kind = 'brand', website = v.site
from (values
  ('00000000-0000-4000-8000-00000000a001', 'samokafor', 'Sam', 'New York', 'Mostly black, sometimes more black.', 'person', null),
  ('00000000-0000-4000-8000-00000000a002', 'lenapark', 'Lena', 'New York', 'Vintage, always.', 'person', null),
  ('00000000-0000-4000-8000-00000000a003', 'mayachen', 'Maya', 'Brooklyn', 'Archive hunter.', 'person', null),
  ('00000000-0000-4000-8000-00000000a004', 'theoruiz', 'Theo', 'New York', null, 'person', null),
  ('00000000-0000-4000-8000-00000000a005', 'inesduval', 'Ines', 'Paris', 'Paris / New York.', 'person', null),
  ('00000000-0000-4000-8000-00000000a006', 'juneito', 'June', 'New York', null, 'person', null),
  ('00000000-0000-4000-8000-00000000b002', 'ateliernoir', 'Atelier Noir', 'New York', 'Tailoring and archive sales.', 'brand', 'https://example.com'),
  ('00000000-0000-4000-8000-00000000b003', 'maisonverre', 'Maison Verre', 'New York', 'Glass jewelry, small batches.', 'brand', 'https://example.com')
) as v(id, handle, name, city, bio, kind, site)
where p.id = v.id::uuid;

-- Sam, Lena and Maya are mutuals with the first tester.
insert into public.follows (follower_id, followee_id)
select f.a::uuid, u.id from auth.users u,
  (values ('00000000-0000-4000-8000-00000000a001'), ('00000000-0000-4000-8000-00000000a002'), ('00000000-0000-4000-8000-00000000a003')) as f(a)
where u.email not like '%@example.invalid'
on conflict do nothing;
insert into public.follows (follower_id, followee_id)
select u.id, f.a::uuid from auth.users u,
  (values ('00000000-0000-4000-8000-00000000a001'), ('00000000-0000-4000-8000-00000000a002'), ('00000000-0000-4000-8000-00000000a003')) as f(a)
where u.email not like '%@example.invalid'
on conflict do nothing;

-- More events in New York.
insert into public.events (id, host_id, title, starts_at, ends_at, place, city, url, description, dress_code) values
  ('00000000-0000-4000-8000-00000000e004', '00000000-0000-4000-8000-00000000b002', 'Archive Sample Sale',
   '2026-12-06 11:00-05', '2026-12-07 18:00-05', 'The Bowery', 'New York', 'https://example.com',
   'Two days of past-season tailoring and archive pieces.', 'Comfortable shoes'),
  ('00000000-0000-4000-8000-00000000e005', '00000000-0000-4000-8000-00000000b003', 'Winter Trunk Show',
   '2026-12-10 18:30-05', null, 'Franklin Street, Tribeca', 'New York', 'https://example.com',
   'The winter glass collection, one night only.', 'Something that catches the light'),
  ('00000000-0000-4000-8000-00000000e006', '00000000-0000-4000-8000-00000000b002', 'Vintage Swap Night',
   '2026-12-18 19:00-05', null, 'Wythe Avenue', 'New York', 'https://example.com',
   'Bring three pieces, leave with three pieces.', 'Wear something you would swap')
on conflict (id) do nothing;

-- RSVPs (staggered times, for the activity list).
insert into public.event_rsvps (event_id, user_id, status, updated_at) values
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a001', 'going', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a002', 'going', now() - interval '9 hours'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a003', 'going', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a004', 'going', now() - interval '2 days'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a005', 'going', now() - interval '2 days'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a006', 'maybe', now() - interval '3 days'),
  ('00000000-0000-4000-8000-00000000e004', '00000000-0000-4000-8000-00000000a002', 'going', now() - interval '5 hours'),
  ('00000000-0000-4000-8000-00000000e004', '00000000-0000-4000-8000-00000000a003', 'going', now() - interval '6 hours'),
  ('00000000-0000-4000-8000-00000000e004', '00000000-0000-4000-8000-00000000a004', 'going', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000e004', '00000000-0000-4000-8000-00000000a006', 'going', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000e005', '00000000-0000-4000-8000-00000000a005', 'going', now() - interval '4 hours'),
  ('00000000-0000-4000-8000-00000000e005', '00000000-0000-4000-8000-00000000a006', 'going', now() - interval '8 hours'),
  ('00000000-0000-4000-8000-00000000e006', '00000000-0000-4000-8000-00000000a001', 'going', now() - interval '2 hours')
on conflict (event_id, user_id) do nothing;

-- Fits and hauls on the pop-up: example outfits and pieces owned by the
-- example people, pointing at the first tester's images.
insert into public.outfits (id, user_id, title, photo_path, worn_date)
select v.id::uuid, v.owner::uuid, v.title, o.photo_path, '2026-12-12'
from (values
  ('00000000-0000-4000-8000-0000000f0001', '00000000-0000-4000-8000-00000000a001', 'Pop-up'),
  ('00000000-0000-4000-8000-0000000f0002', '00000000-0000-4000-8000-00000000a002', 'Pop-up'),
  ('00000000-0000-4000-8000-0000000f0003', '00000000-0000-4000-8000-00000000a003', 'Pop-up')
) as v(id, owner, title)
cross join lateral (select photo_path from public.outfits where user_id not in (select id from auth.users where email like '%@example.invalid') order by created_at limit 1) o
on conflict (id) do nothing;

insert into public.items (id, user_id, title, category, color, image_path, cutout_image_path, price)
select v.id::uuid, v.owner::uuid, i.title, i.category, i.color, i.image_path, i.cutout_image_path, v.price
from (values
  ('00000000-0000-4000-8000-0000000c0001', '00000000-0000-4000-8000-00000000a001', 0, 180),
  ('00000000-0000-4000-8000-0000000c0002', '00000000-0000-4000-8000-00000000a001', 1, 95),
  ('00000000-0000-4000-8000-0000000c0003', '00000000-0000-4000-8000-00000000a002', 2, 240),
  ('00000000-0000-4000-8000-0000000c0004', '00000000-0000-4000-8000-00000000a002', 3, 60),
  ('00000000-0000-4000-8000-0000000c0005', '00000000-0000-4000-8000-00000000a002', 4, 120)
) as v(id, owner, n, price)
cross join lateral (
  select title, category, color, image_path, cutout_image_path from public.items
  where user_id not in (select id from auth.users where email like '%@example.invalid') and image_path like '%.png'
  order by created_at offset v.n limit 1
) i
on conflict (id) do nothing;

insert into public.event_media (event_id, user_id, kind, outfit_id, item_id, photo_path, created_at) values
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a001', 'fit', '00000000-0000-4000-8000-0000000f0001', null, null, now() - interval '50 minutes'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a002', 'fit', '00000000-0000-4000-8000-0000000f0002', null, null, now() - interval '2 hours'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a003', 'fit', '00000000-0000-4000-8000-0000000f0003', null, null, now() - interval '4 hours'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a001', 'haul', null, '00000000-0000-4000-8000-0000000c0001', null, now() - interval '40 minutes'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a001', 'haul', null, '00000000-0000-4000-8000-0000000c0002', null, now() - interval '40 minutes'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a002', 'haul', null, '00000000-0000-4000-8000-0000000c0003', null, now() - interval '90 minutes'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a002', 'haul', null, '00000000-0000-4000-8000-0000000c0004', null, now() - interval '90 minutes'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a002', 'haul', null, '00000000-0000-4000-8000-0000000c0005', null, now() - interval '90 minutes'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a003', 'photo', null, null, 'https://picsum.photos/seed/archive-popup-1/900/700', now() - interval '30 minutes'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a004', 'photo', null, null, 'https://picsum.photos/seed/archive-popup-2/600/600', now() - interval '1 hour'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a005', 'photo', null, null, 'https://picsum.photos/seed/archive-popup-3/600/600', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000a001', 'photo', null, null, 'https://picsum.photos/seed/archive-popup-4/600/600', now() - interval '5 hours');
