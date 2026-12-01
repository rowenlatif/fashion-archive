-- Remix is opt-in per post (off by default).
alter table public.posts add column if not exists allow_remix boolean not null default false;
