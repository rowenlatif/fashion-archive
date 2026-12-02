-- The host picks their ticket's color from a set of pastels.
alter table public.events add column if not exists ticket_color text not null default 'blush'
  check (ticket_color in ('blush', 'butter', 'sky', 'sage', 'lilac', 'peach'));
