-- VYBD store: shipments booked through Shiprocket.
--
--   site_settings.shiprocket_pickup     the pickup location's nickname in Shiprocket
--                                       (Settings -> Pickup Addresses). Empty = Shiprocket off.
--   site_settings.parcel_weight_g       weight of one packed hoodie, in grams
--   site_settings.box_*_cm              the box a parcel goes in
--
--   orders.sr_*                         Shiprocket's ids for parcel 1:
--     sr_order_id, sr_shipment_id       set once the order exists in Shiprocket
--     sr_stage                          how far booking got: created -> awb -> pickup
--     sr_status                         the latest courier status from Shiprocket's webhook
--     sr_label_url                      the shipping label to print
--   orders.parcel2_sr_*                 the same for the second parcel
--   orders.sr_started_at                set while a booking runs, so two clicks can't book twice
--
-- Read and written only by the server.

begin;

alter table public.site_settings
  add column if not exists shiprocket_pickup text check (shiprocket_pickup is null or length(trim(shiprocket_pickup)) between 1 and 60),
  add column if not exists parcel_weight_g integer not null default 700 check (parcel_weight_g between 50 and 20000),
  add column if not exists box_length_cm   integer not null default 35  check (box_length_cm between 1 and 200),
  add column if not exists box_breadth_cm  integer not null default 28  check (box_breadth_cm between 1 and 200),
  add column if not exists box_height_cm   integer not null default 8   check (box_height_cm between 1 and 200);

alter table public.orders
  add column if not exists sr_order_id           bigint,
  add column if not exists sr_shipment_id        bigint,
  add column if not exists sr_stage              text check (sr_stage in ('created', 'awb', 'pickup')),
  add column if not exists sr_status             text,
  add column if not exists sr_label_url          text check (sr_label_url is null or sr_label_url ~ '^https://'),
  add column if not exists parcel2_sr_order_id    bigint,
  add column if not exists parcel2_sr_shipment_id bigint,
  add column if not exists parcel2_sr_stage       text check (parcel2_sr_stage in ('created', 'awb', 'pickup')),
  add column if not exists parcel2_sr_status      text,
  add column if not exists parcel2_sr_label_url   text check (parcel2_sr_label_url is null or parcel2_sr_label_url ~ '^https://'),
  add column if not exists sr_started_at          timestamptz;

-- The webhook finds an order by its tracking number.
create index if not exists orders_tracking_number_idx on public.orders (tracking_number) where tracking_number is not null;
create index if not exists orders_parcel2_tracking_idx on public.orders (parcel2_tracking_number) where parcel2_tracking_number is not null;

commit;
