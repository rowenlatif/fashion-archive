-- Example brands and events (dev), replacing the invented Atelier Noir and
-- Maison Verre. Covers for these ship with the app (assets/images/events,
-- matched by event id in src/data/example-covers.ts) until brands upload
-- their own. Accounts use @example.invalid emails and no password.

delete from auth.users where id in ('00000000-0000-4000-8000-00000000b002', '00000000-0000-4000-8000-00000000b003');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email, '', now(), now(), now(), '{"provider":"email","providers":[]}', '{}'
from (values
  ('00000000-0000-4000-8000-00000000b004', 'sandyliang@example.invalid'),
  ('00000000-0000-4000-8000-00000000b005', 'dior@example.invalid'),
  ('00000000-0000-4000-8000-00000000b006', 'samoondoh@example.invalid'),
  ('00000000-0000-4000-8000-00000000b007', 'designbysi@example.invalid')
) as v(id, email)
on conflict (id) do nothing;
insert into public.profiles (id) select id from auth.users where email like '%@example.invalid' on conflict (id) do nothing;

update public.profiles p set handle = v.handle, first_name = v.name, city = v.city, bio = v.bio,
  kind = 'brand', verified = true, website = v.site
from (values
  ('00000000-0000-4000-8000-00000000b004', 'sandyliang', 'Sandy Liang', 'New York', 'Bows, fleece and Orchard Street.', 'https://sandyliang.info'),
  ('00000000-0000-4000-8000-00000000b005', 'dior', 'Dior', 'Paris', 'Couture since 1947.', 'https://www.dior.com'),
  ('00000000-0000-4000-8000-00000000b006', 'samoondoh', 'Samo Ondoh', 'New York', 'Coats, mostly. Very good coats.', 'https://samoondoh.com'),
  ('00000000-0000-4000-8000-00000000b007', 'designbysi', 'Design by Si', 'Copenhagen', 'Gingham, polka dots and pleats.', 'https://designbysi.com')
) as v(id, handle, name, city, bio, site)
where p.id = v.id::uuid;
update public.profiles set bio = 'Playful, a little rebellious, always a skirt.' where id = '00000000-0000-4000-8000-00000000b001';

-- Better copy on the existing Miu Miu events.
update public.events set title = 'Miu Miu Club', description = 'Three days on Prince Street: the winter collection, a photo booth that only shoots Polaroids, and archive bags you can try on.', dress_code = 'Knee socks and ballet flats, obviously' where id = '00000000-0000-4000-8000-00000000e002';
update public.events set description = 'The holiday windows go up on Avenue Montaigne. Champagne, a string quartet, and the first look at the gifting edit.', dress_code = 'Something that sparkles' where id = '00000000-0000-4000-8000-00000000e001';
update public.events set description = 'Fall/Winter 2027, shown in Paris and streamed to the club.', dress_code = 'Black, with one surprise' where id = '00000000-0000-4000-8000-00000000e003';

insert into public.events (id, host_id, title, starts_at, ends_at, place, city, url, description, dress_code) values
  ('00000000-0000-4000-8000-00000000e007', '00000000-0000-4000-8000-00000000b001', 'Your Life Is Layered',
   '2026-12-09 19:00-05', null, 'Madison Avenue', 'New York', 'https://www.miumiu.com',
   'An evening of silk, satin and lace — the new lingerie, styled over and under everything.', 'Show a little slip'),
  ('00000000-0000-4000-8000-00000000e008', '00000000-0000-4000-8000-00000000b001', 'Style That Sticks',
   '2026-12-15 13:00-05', '2026-12-15 17:00-05', 'Prince Street', 'New York', 'https://www.miumiu.com',
   'A bag-sketching afternoon. Draw your dream Arcadie, and the best sketch goes home with the real one.', 'Bring a pen you love'),
  ('00000000-0000-4000-8000-00000000e009', '00000000-0000-4000-8000-00000000b007', 'The Archive Sale',
   '2026-12-06 10:00-05', '2026-12-07 15:00-05', 'Grand Street', 'New York', 'https://designbysi.com',
   'Two days, one wardrobe: past-season gingham, polka dots and the trousers everyone asked about.', 'Comfortable shoes, empty tote'),
  ('00000000-0000-4000-8000-00000000e010', '00000000-0000-4000-8000-00000000b004', 'The Cottage Sets',
   '2026-12-13 12:00-05', '2026-12-13 16:00-05', 'Orchard Street', 'New York', 'https://sandyliang.info',
   'A winter garden party for the Cottage Sets — gingham, ruffles and hot cider in the back room.', 'Ruffles welcome'),
  ('00000000-0000-4000-8000-00000000e011', '00000000-0000-4000-8000-00000000b006', 'The Coat Rack',
   '2026-12-17 11:00-05', '2026-12-18 19:00-05', 'Crosby Street', 'New York', 'https://samoondoh.com',
   'Sample coats, one rack, first come first served. Faux fur, leopard and the camel one.', 'Wear your warmest'),
  ('00000000-0000-4000-8000-00000000e012', '00000000-0000-4000-8000-00000000b005', 'Holiday Atelier',
   '2026-12-20 18:00-05', null, '57th Street', 'New York', 'https://www.dior.com',
   'Monogramming, gift wrapping and a first look at the Cruise collection upstairs.', 'Festive, tailored')
on conflict (id) do nothing;

insert into public.event_rsvps (event_id, user_id, status, updated_at) values
  ('00000000-0000-4000-8000-00000000e007', '00000000-0000-4000-8000-00000000a002', 'going', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-00000000e007', '00000000-0000-4000-8000-00000000a005', 'going', now() - interval '7 hours'),
  ('00000000-0000-4000-8000-00000000e007', '00000000-0000-4000-8000-00000000a006', 'maybe', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000e008', '00000000-0000-4000-8000-00000000a003', 'going', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-00000000e009', '00000000-0000-4000-8000-00000000a001', 'going', now() - interval '1 hour'),
  ('00000000-0000-4000-8000-00000000e009', '00000000-0000-4000-8000-00000000a002', 'going', now() - interval '5 hours'),
  ('00000000-0000-4000-8000-00000000e009', '00000000-0000-4000-8000-00000000a003', 'going', now() - interval '6 hours'),
  ('00000000-0000-4000-8000-00000000e009', '00000000-0000-4000-8000-00000000a004', 'going', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000e010', '00000000-0000-4000-8000-00000000a002', 'going', now() - interval '4 hours'),
  ('00000000-0000-4000-8000-00000000e010', '00000000-0000-4000-8000-00000000a003', 'going', now() - interval '9 hours'),
  ('00000000-0000-4000-8000-00000000e010', '00000000-0000-4000-8000-00000000a006', 'going', now() - interval '1 day'),
  ('00000000-0000-4000-8000-00000000e011', '00000000-0000-4000-8000-00000000a001', 'going', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-00000000e011', '00000000-0000-4000-8000-00000000a004', 'maybe', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-00000000e012', '00000000-0000-4000-8000-00000000a005', 'going', now() - interval '8 hours')
on conflict (event_id, user_id) do nothing;

-- One fully filled-in past event: "Style That Sticks" (Nov 22). The example
-- fits, hauls and album move here from the upcoming Miu Miu Club, and the
-- first tester is marked as having gone (so the "add your fit" nudge shows).
update public.events set starts_at = '2026-11-22 13:00-05', ends_at = '2026-11-22 17:00-05',
  description = 'A bag-sketching afternoon on Prince Street. Everyone drew their dream Arcadie; the best sketch went home with the real one.'
where id = '00000000-0000-4000-8000-00000000e008';
update public.event_media set event_id = '00000000-0000-4000-8000-00000000e008'
where event_id = '00000000-0000-4000-8000-00000000e002';
insert into public.event_rsvps (event_id, user_id, status, updated_at)
select '00000000-0000-4000-8000-00000000e008', id::uuid, status, now() - interval '12 days'
from (values
  ('00000000-0000-4000-8000-00000000a001', 'going'), ('00000000-0000-4000-8000-00000000a002', 'going'),
  ('00000000-0000-4000-8000-00000000a004', 'going'), ('00000000-0000-4000-8000-00000000a005', 'going'),
  ('00000000-0000-4000-8000-00000000a006', 'maybe')
) as v(id, status)
on conflict (event_id, user_id) do nothing;
insert into public.event_rsvps (event_id, user_id, status)
select '00000000-0000-4000-8000-00000000e008', id, 'going' from auth.users where email not like '%@example.invalid'
on conflict (event_id, user_id) do update set status = excluded.status;

-- Ticket colors, as each brand might pick them.
update public.events set ticket_color = v.color from (values
  ('00000000-0000-4000-8000-00000000e001', 'blush'), ('00000000-0000-4000-8000-00000000e002', 'sage'),
  ('00000000-0000-4000-8000-00000000e003', 'lilac'), ('00000000-0000-4000-8000-00000000e007', 'sky'),
  ('00000000-0000-4000-8000-00000000e008', 'butter'), ('00000000-0000-4000-8000-00000000e009', 'peach'),
  ('00000000-0000-4000-8000-00000000e010', 'blush'), ('00000000-0000-4000-8000-00000000e011', 'lilac'),
  ('00000000-0000-4000-8000-00000000e012', 'sky')
) as v(id, color) where events.id = v.id::uuid;
