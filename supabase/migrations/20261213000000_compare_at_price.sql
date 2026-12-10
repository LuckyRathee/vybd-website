-- VYBD store: an original price shown crossed out next to the selling price.
-- Display only: orders are always charged designs.price.

begin;

alter table public.designs
  add column if not exists compare_at_price integer;

alter table public.designs drop constraint if exists designs_compare_at_price_check;
alter table public.designs
  add constraint designs_compare_at_price_check check (
    compare_at_price is null or (compare_at_price > 0 and (price is null or compare_at_price > price))
  );

commit;
