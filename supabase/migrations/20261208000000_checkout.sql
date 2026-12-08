-- VYBD store: checkout and payments (docs/07)
--
-- Every change that touches orders and stock together runs inside one
-- database function, so it either happens completely or not at all:
--   place_order      creates the order and its lines and reserves stock
--   mark_order_paid  records a captured payment and commits stock, once
--   expire_orders    expires unpaid orders past their time and frees stock
--   cancel_order     admin cancels a paid order and returns its stock
-- Only the server (secret key) can run them.

begin;

-- Secret key in the confirmation link, so an order number alone never shows
-- someone's name or address.
alter table public.orders
  add column if not exists access_key uuid not null default gen_random_uuid();

-- Set when something needs a person to look at the order, for example a
-- payment that arrived after the order expired.
alter table public.orders
  add column if not exists attention text;

create index if not exists orders_attention_idx on public.orders (created_at desc) where attention is not null;

-- ---------------------------------------------------------------------------
-- expire_orders: unpaid orders past expires_at become expired, stock freed
-- ---------------------------------------------------------------------------

create or replace function public.expire_orders()
returns integer
language plpgsql
set search_path = public
as $$
declare
  o record;
  n integer := 0;
begin
  for o in
    select id from orders
     where status = 'pending_payment' and expires_at < now()
     order by id
     for update skip locked
  loop
    update orders set status = 'expired' where id = o.id and status = 'pending_payment';
    if found then
      perform release_order_stock(o.id);
      update payments set status = 'failed' where order_id = o.id and status = 'created';
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- place_order: order + lines + reserved stock in one step.
-- Prices and totals are worked out by the server before this is called; the
-- total_adds_up constraint double-checks the sum.
-- Raises 'out_of_stock' (detail = variant id) when a size has sold out.
-- ---------------------------------------------------------------------------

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
    subtotal, discount, shipping_fee, total, expires_at
  ) values (
    p_order->>'customer_name', p_order->>'phone', p_order->>'email',
    p_order->>'ship_line1', coalesce(p_order->>'ship_line2', ''), p_order->>'ship_city',
    p_order->>'ship_state', p_order->>'ship_pincode',
    (p_order->>'subtotal')::integer, (p_order->>'discount')::integer,
    (p_order->>'shipping_fee')::integer, (p_order->>'total')::integer,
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

-- ---------------------------------------------------------------------------
-- mark_order_paid: called by the verified browser result and by the webhook.
-- Whichever arrives first does the work; the second finds it done.
-- Returns 'paid', 'already_paid', 'paid_late' (expired order, stock was still
-- there), 'late_no_stock' (expired order, sold out since: flagged for refund),
-- 'amount_mismatch' or 'not_found'.
-- ---------------------------------------------------------------------------

create or replace function public.mark_order_paid(
  p_gateway_order_id text,
  p_payment_id text,
  p_amount integer,
  p_method text,
  p_event jsonb default null
)
returns text
language plpgsql
set search_path = public
as $$
declare
  p record;
  o record;
begin
  select * into p from payments where gateway_order_id = p_gateway_order_id for update;
  if not found then
    return 'not_found';
  end if;
  select * into o from orders where id = p.order_id for update;

  if p_amount <> o.total then
    update orders set attention = 'Paid amount does not match the order total. Check in Razorpay.' where id = o.id;
    return 'amount_mismatch';
  end if;

  update payments
     set status = 'captured',
         gateway_payment_id = coalesce(gateway_payment_id, p_payment_id),
         method = coalesce(p_method, method),
         raw_event = coalesce(p_event, raw_event)
   where id = p.id;

  if o.status = 'pending_payment' then
    perform commit_order_stock(o.id);
    update orders set status = 'paid', paid_at = now() where id = o.id;
    return 'paid';
  end if;

  if o.status = 'expired' then
    begin
      perform reserve_order_stock(o.id);
      perform commit_order_stock(o.id);
      update orders set status = 'paid', paid_at = now(),
             attention = 'Paid after the order had expired. Stock was still available, so it was kept.'
       where id = o.id;
      return 'paid_late';
    exception when others then
      update orders set attention = 'Paid after the order expired and a size has sold out since. Refund in Razorpay or arrange stock.'
       where id = o.id;
      return 'late_no_stock';
    end;
  end if;

  return 'already_paid';
end;
$$;

-- ---------------------------------------------------------------------------
-- cancel_order: admin stops a paid order before it ships; its hoodies go back
-- into stock. Returns false if the order was not in a cancellable state.
-- ---------------------------------------------------------------------------

create or replace function public.cancel_order(p_order_id uuid, p_admin uuid)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  l record;
begin
  update orders set status = 'cancelled', cancelled_at = now()
   where id = p_order_id and status in ('paid', 'packed');
  if not found then
    return false;
  end if;
  for l in
    select variant_id, quantity from order_lines where order_id = p_order_id order by variant_id
  loop
    update variants set stock = stock + l.quantity where id = l.variant_id;
    insert into stock_changes (variant_id, stock_delta, reason, order_id, admin_user_id, note)
    values (l.variant_id, l.quantity, 'return', p_order_id, p_admin, 'Order cancelled');
  end loop;
  return true;
end;
$$;

-- Only the server may run these.
revoke all on function public.expire_orders()                                  from public, anon, authenticated;
revoke all on function public.cancel_order(uuid, uuid)                         from public, anon, authenticated;
revoke all on function public.place_order(jsonb, jsonb)                        from public, anon, authenticated;
revoke all on function public.mark_order_paid(text, text, integer, text, jsonb) from public, anon, authenticated;
grant execute on function public.expire_orders()                                  to service_role;
grant execute on function public.cancel_order(uuid, uuid)                         to service_role;
grant execute on function public.place_order(jsonb, jsonb)                        to service_role;
grant execute on function public.mark_order_paid(text, text, integer, text, jsonb) to service_role;

commit;
