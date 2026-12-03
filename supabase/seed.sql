-- VYBD store: starting catalogue (final launch list, 2026-12-03)
-- Mirrors src/data/designs.ts. Every design starts as a draft without a
-- price: the admin sets prices, stock and photos and then puts it live.
-- Run after all migrations. Safe to run more than once.

begin;

insert into public.designs (slug, name, description, garment_type, has_versions, status, sort_order)
values
  ('phoenix-rise', 'Phoenix Rise',
   'A red phoenix spreads across the chest, with its wings carried onto the sleeves.',
   'pullover', true, 'draft', 1),
  ('floral-twin', 'Floral Twin',
   'A blossom branch runs across the front and down the sleeves, on an off-white zip hoodie.',
   'zipper', true, 'draft', 2),
  ('heartlink', 'Heartlink',
   'A thorn-drawn heart across the back, with thorn lines down the sleeves.',
   null, true, 'draft', 3),
  ('butterfly', 'Butterfly',
   'Half a butterfly on each version, painted in blue on one and violet on the other, with small star details.',
   'pullover', true, 'draft', 4),
  ('lunar-butterfly', 'Lunar Butterfly',
   'A purple and silver butterfly wing on the front, with silver lines down the sleeves.',
   'pullover', false, 'draft', 5),
  ('vybd-varsity', 'VYBD Varsity',
   'A navy zip hoodie with a collegiate VYBD crest and laurel on the chest, and white stripes on the sleeves.',
   'zipper', false, 'draft', 6),
  ('graffiti-play', 'Graffiti Play',
   'A zip hoodie with hand-painted VYBD lettering on the chest and doodles down the sleeves.',
   'zipper', false, 'draft', 7)
on conflict (slug) do nothing;

insert into public.design_colours (design_id, name, hex, sort_order)
select d.id, c.name, c.hex, c.sort_order
from public.designs d
join (values
  ('phoenix-rise',    'Black',     '#0e0e0e', 0),
  ('floral-twin',     'Off-white', '#efe7d8', 0),
  ('heartlink',       'Maroon',    '#5a1622', 0),
  ('butterfly',       'Black',     '#0e0e0e', 0),
  ('lunar-butterfly', 'Black',     '#0e0e0e', 0),
  ('vybd-varsity',    'Navy',      '#1d2a48', 0),
  ('graffiti-play',   'Black',     '#0e0e0e', 0),
  ('graffiti-play',   'Pink',      '#e7b6c9', 1),
  ('graffiti-play',   'Cream',     '#efe2c4', 2)
) as c (slug, name, hex, sort_order) on c.slug = d.slug
on conflict (design_id, name) do nothing;

commit;

-- Stock rows (10 per size for every version and colour) are created from the
-- admin with "Create stock rows", then edited in the stock grid.
