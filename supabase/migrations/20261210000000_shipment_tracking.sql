-- VYBD store: shipment details and tracking updates.
--   orders.tracking_url        the courier's tracking page for this parcel
--   orders.expected_delivery   the date staff expect it to arrive
--   order_updates              notes staff add while the parcel moves
--                              ("Reached Mumbai hub", "Out for delivery"),
--                              shown to the shopper on the tracking page
-- Read and written only by the server.

begin;

alter table public.orders
  add column if not exists tracking_url text check (tracking_url is null or tracking_url ~ '^https://'),
  add column if not exists expected_delivery date;

create table if not exists public.order_updates (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  message    text not null check (length(trim(message)) between 1 and 300),
  location   text not null default '' check (length(location) <= 80),
  created_by uuid references public.admin_users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists order_updates_order_idx on public.order_updates (order_id, created_at desc);

alter table public.order_updates enable row level security;
-- No policies: only the server (secret key) can read or write updates.
grant all on public.order_updates to service_role;

commit;
