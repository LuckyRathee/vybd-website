-- VYBD store: colour palettes read from product photos
--
-- Each product page takes its colours from its own hoodie. When a front or
-- cut-out photo is uploaded, the server reads the artwork colours and stores
-- them here; the shop builds the page theme from them. Staff can adjust a
-- palette in the admin, which marks it as manual so a later upload of another
-- photo does not overwrite it.
--
-- Shape: { "base": "#hex", "glow": ["#hex", "#hex"], "accent": "#hex", "manual": false }
--
-- Safe to run more than once.

alter table public.design_images
  add column if not exists palette jsonb;

comment on column public.design_images.palette is
  'Colours read from the photo (garment base, two artwork glows, readable accent). Used for the product page theme.';
