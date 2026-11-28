-- VYBD store: starting catalogue
-- Mirrors src/data/designs.ts. Every design starts as a draft: the database
-- will not let a design go live until it has a price and a garment type
-- (docs/08, publishing rules). Stock rows are added once quantities are known
-- (docs/12, Q13).
--
-- Safe to run more than once.

begin;

insert into public.designs (slug, name, description, garment_type, version_a_label, version_b_label, status, sort_order)
values
  ('phoenix-rise', 'Phoenix Rise',
   'A red phoenix spreads across the chest, with its wings carried onto the sleeves.',
   'pullover', 'Version A', 'Version B', 'draft', 1),
  ('floral-twin', 'Floral Twin',
   'A blossom branch runs across the front and down the sleeves, on an off-white zip hoodie.',
   'zipper', 'Version A', 'Version B', 'draft', 2),
  ('butterfly', 'Butterfly',
   'A single butterfly wing in fine brushed lines, with small star details.',
   'pullover', 'Version A', 'Version B', 'draft', 3),
  ('heartlink', 'Heartlink',
   'A thorn-drawn heart across the front.',
   null, 'Version A', 'Version B', 'draft', 4)
on conflict (slug) do nothing;

insert into public.design_colours (design_id, name, hex)
select d.id, c.name, c.hex
from public.designs d
join (values
  ('phoenix-rise', 'Black',     '#0e0e0e'),
  ('floral-twin',  'Off-white', '#efe7d8'),
  ('butterfly',    'Black',     '#0e0e0e'),
  ('heartlink',    'Black',     '#0e0e0e')
) as c (slug, name, hex) on c.slug = d.slug
on conflict (design_id, name) do nothing;

commit;
