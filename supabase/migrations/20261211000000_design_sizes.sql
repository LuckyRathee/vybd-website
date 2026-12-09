-- VYBD store: sizes chosen per design in the admin.
--   designs.sizes   the sizes this design is sold in, in display order
-- Sizes can be any of XS to 5XL. Turning a size off hides it from the shop;
-- its stock row stays so past orders still read correctly.

begin;

alter table public.variants drop constraint if exists variants_size_check;
alter table public.variants
  add constraint variants_size_check check (size in ('XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'));

alter table public.designs
  add column if not exists sizes text[] not null default array['S', 'M', 'L', 'XL', 'XXL'];

alter table public.designs drop constraint if exists designs_sizes_check;
alter table public.designs
  add constraint designs_sizes_check check (
    cardinality(sizes) between 1 and 9
    and sizes <@ array['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL']
  );

commit;
