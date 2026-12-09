-- VYBD store: one order, two delivery addresses.
--   orders.ship2_*          optional second address (all set, or all empty)
--   orders.parcel2_*        courier and tracking for the second parcel
--   order_lines.parcel      1 = main address, 2 = second address
-- place_order saves both. Built on the version in 20261211000100 (keeps coupon_code).

begin;

alter table public.orders
  add column if not exists ship2_name     text,
  add column if not exists ship2_phone    text,
  add column if not exists ship2_line1    text,
  add column if not exists ship2_line2    text,
  add column if not exists ship2_city     text,
  add column if not exists ship2_state    text,
  add column if not exists ship2_pincode  text,
  add column if not exists parcel2_courier         text,
  add column if not exists parcel2_tracking_number text,
  add column if not exists parcel2_tracking_url    text check (parcel2_tracking_url is null or parcel2_tracking_url ~ '^https://');

alter table public.orders drop constraint if exists orders_ship2_complete;
alter table public.orders
  add constraint orders_ship2_complete check (
    (ship2_name is null and ship2_phone is null and ship2_line1 is null and ship2_city is null
      and ship2_state is null and ship2_pincode is null)
    or (length(trim(ship2_name)) >= 2 and ship2_phone ~ '^[6-9][0-9]{9}$' and length(trim(ship2_line1)) >= 5
      and length(trim(ship2_city)) >= 2 and ship2_state is not null and ship2_pincode ~ '^[1-9][0-9]{5}$')
  );

alter table public.order_lines
  add column if not exists parcel smallint not null default 1 check (parcel in (1, 2));

create or replace function public.place_order(p_order jsonb, p_lines jsonb)
returns table (id uuid, number text, access_key uuid, expires_at timestamptz)
language plpgsql
set search_path = public
as $$
#variable_conflict use_column
declare
  v_id uuid;
begin
  perform expire_orders();

  insert into orders (
    customer_name, phone, email, ship_line1, ship_line2, ship_city, ship_state, ship_pincode,
    subtotal, discount, shipping_fee, total, coupon_code,
    ship2_name, ship2_phone, ship2_line1, ship2_line2, ship2_city, ship2_state, ship2_pincode,
    expires_at
  ) values (
    p_order->>'customer_name', p_order->>'phone', p_order->>'email',
    p_order->>'ship_line1', coalesce(p_order->>'ship_line2', ''), p_order->>'ship_city',
    p_order->>'ship_state', p_order->>'ship_pincode',
    (p_order->>'subtotal')::integer, (p_order->>'discount')::integer,
    (p_order->>'shipping_fee')::integer, (p_order->>'total')::integer,
    nullif(p_order->>'coupon_code', ''),
    nullif(p_order->>'ship2_name', ''), nullif(p_order->>'ship2_phone', ''), nullif(p_order->>'ship2_line1', ''),
    case when nullif(p_order->>'ship2_name', '') is null then null else coalesce(p_order->>'ship2_line2', '') end,
    nullif(p_order->>'ship2_city', ''), nullif(p_order->>'ship2_state', ''), nullif(p_order->>'ship2_pincode', ''),
    now() + interval '20 minutes'
  )
  returning orders.id into v_id;

  insert into order_lines (order_id, variant_id, quantity, unit_price, design_name, version_label, size, colour_name, sku, parcel)
  select v_id, (l->>'variant_id')::uuid, (l->>'quantity')::integer, (l->>'unit_price')::integer,
         l->>'design_name', l->>'version_label', l->>'size', l->>'colour_name', l->>'sku',
         coalesce((l->>'parcel')::smallint, 1)
    from jsonb_array_elements(p_lines) l;

  perform reserve_order_stock(v_id);

  return query select o.id, o.number, o.access_key, o.expires_at from orders o where o.id = v_id;
end;
$$;

commit;
