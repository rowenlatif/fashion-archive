-- People and brands tagged in an event's album photos.
alter table public.event_media add column if not exists tagged_ids uuid[] not null default '{}';
