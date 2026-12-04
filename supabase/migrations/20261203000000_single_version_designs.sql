-- VYBD store: designs without matching versions, and rack cut-out photos
--
-- Some designs come as two matching versions (A and B); others are a single
-- hoodie. Single-version designs only ever have version 'a' stock rows and
-- photos. Set when a design is created; existing designs keep two versions.
--
-- Safe to run more than once.

alter table public.designs
  add column if not exists has_versions boolean not null default true;

comment on column public.designs.has_versions is
  'True when the design is sold as two matching versions (A and B); false for a single hoodie.';

-- Rack cut-outs: transparent photos of a hoodie on its hanger, used by the
-- clothing rack on the home page.
alter table public.design_images drop constraint if exists design_images_slot_check;
alter table public.design_images
  add constraint design_images_slot_check
  check (slot in ('front', 'back', 'on_model', 'detail', 'connector', 'side_by_side', 'cutout'));
