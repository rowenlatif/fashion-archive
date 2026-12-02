-- Example brand account (dev): verified Miu Miu, following the first tester.
-- It has no password, so nobody can sign in as it.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values ('00000000-0000-4000-8000-00000000b001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'miumiu@example.invalid', '', now(), now(), now(), '{"provider":"email","providers":[]}', '{}')
on conflict (id) do nothing;
insert into public.profiles (id) values ('00000000-0000-4000-8000-00000000b001') on conflict (id) do nothing;
update public.profiles set handle = 'miumiu', first_name = 'Miu Miu', kind = 'brand', verified = true,
  city = 'Paris', bio = 'Official account of Miu Miu.', website = 'https://www.miumiu.com'
where id = '00000000-0000-4000-8000-00000000b001';
insert into public.follows (follower_id, followee_id)
select '00000000-0000-4000-8000-00000000b001', id from auth.users where email not like '%@example.invalid'
on conflict do nothing;

-- Example events hosted by Miu Miu (one recent, two upcoming).
insert into public.events (id, host_id, title, starts_at, ends_at, place, city, url, description) values
  ('00000000-0000-4000-8000-00000000e001', '00000000-0000-4000-8000-00000000b001', 'Holiday Window Unveiling',
   '2026-11-20 18:00+01', '2026-11-20 21:00+01', 'Avenue Montaigne', 'Paris', 'https://www.miumiu.com',
   'The holiday windows go up, with drinks and a DJ.'),
  ('00000000-0000-4000-8000-00000000e002', '00000000-0000-4000-8000-00000000b001', 'Miu Miu Club Pop-Up',
   '2026-12-12 12:00-05', '2026-12-14 19:00-05', 'Prince Street, SoHo', 'New York', 'https://www.miumiu.com',
   'A three-day pop-up with the winter collection and archive pieces.'),
  ('00000000-0000-4000-8000-00000000e003', '00000000-0000-4000-8000-00000000b001', 'Fall/Winter 2027 Show',
   '2027-03-03 15:00+01', null, 'Palais d''Iéna', 'Paris', 'https://www.miumiu.com',
   'The Fall/Winter 2027 collection, livestreamed.')
on conflict (id) do nothing;

update public.events set dress_code = 'Something sparkly' where id = '00000000-0000-4000-8000-00000000e001';
update public.events set dress_code = 'Archive Miu Miu, or your best school-uniform take' where id = '00000000-0000-4000-8000-00000000e002';
update public.events set dress_code = 'All black' where id = '00000000-0000-4000-8000-00000000e003';
insert into public.event_rsvps (event_id, user_id, status) values ('00000000-0000-4000-8000-00000000e002','00000000-0000-4000-8000-00000000b001','going') on conflict do nothing;
