-- Optional name for a Collection post (an OOTD uses its outfit's title).
alter table public.posts add column if not exists title text check (title is null or char_length(title) <= 60);
