-- VYBD store: coupons at checkout.
--   place_order now saves the order's coupon code.
--   A coupon's use is counted when an order using it is paid.
-- Orders that are never paid (expired, failed) do not use up a code.

begin;

create or replace function public.count_coupon_use() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.coupon_code is not null and new.status = 'paid' and old.status is distinct from 'paid' then
    update public.coupons set used_count = used_count + 1 where code = new.coupon_code;
  end if;
  return new;
end;
$$;

revoke all on function public.count_coupon_use() from public, anon, authenticated;

drop trigger if exists orders_count_coupon_use on public.orders;
create trigger orders_count_coupon_use after update of status on public.orders
  for each row execute function public.count_coupon_use();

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
    subtotal, discount, shipping_fee, total, coupon_code, expires_at
  ) values (
    p_order->>'customer_name', p_order->>'phone', p_order->>'email',
    p_order->>'ship_line1', coalesce(p_order->>'ship_line2', ''), p_order->>'ship_city',
    p_order->>'ship_state', p_order->>'ship_pincode',
    (p_order->>'subtotal')::integer, (p_order->>'discount')::integer,
    (p_order->>'shipping_fee')::integer, (p_order->>'total')::integer,
    nullif(p_order->>'coupon_code', ''),
    now() + interval '20 minutes'
  )
  returning orders.id into v_id;

  insert into order_lines (order_id, variant_id, quantity, unit_price, design_name, version_label, size, colour_name, sku)
  select v_id, (l->>'variant_id')::uuid, (l->>'quantity')::integer, (l->>'unit_price')::integer,
         l->>'design_name', l->>'version_label', l->>'size', l->>'colour_name', l->>'sku'
    from jsonb_array_elements(p_lines) l;

  perform reserve_order_stock(v_id);

  return query select o.id, o.number, o.access_key, o.expires_at from orders o where o.id = v_id;
end;
$$;

commit;
