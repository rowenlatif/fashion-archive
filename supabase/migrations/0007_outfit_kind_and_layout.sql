-- Freeform outfits: a collage of pieces arranged on a blank canvas instead of
-- a model photo. photo_path then holds a snapshot of the arrangement, so the
-- gallery shows it like any other outfit.
--   kind   — 'model' (full-body photo) or 'freeform' (collage)
--   layout — where each piece was dragged to in the editor, so editing
--            restores the arrangement: { canvasAspect?, offsets: { itemId: {x, y} } }
alter table public.outfits
  add column if not exists kind text not null default 'model'
    check (kind in ('model', 'freeform')),
  add column if not exists layout jsonb;
