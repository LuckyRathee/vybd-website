-- VYBD store: safer payment recording (audit batch 1, findings 01, 02 and 03).
--
--   payment_review    new order state: paid after its hold expired, and a size sold
--                     out since. Someone decides: keep it (stock found) or refund it.
--   mark_order_paid   locks the order before the payment (same order as
--                     expire_orders), never overwrites a refund, flags a second
--                     payment for the same checkout, and only treats "out of stock"
--                     as a stock problem; any other error rolls back so the
--                     webhook retries.
--   resolve_payment_review   keeps a review order when its stock is available again.
--   record_refund     order and payment change together or not at all.
--
-- The self-test at the end runs every case on throwaway rows and undoes them.
-- If any check fails, this whole migration is cancelled and nothing changes.

begin;

-- ---------------------------------------------------------------------------
-- New order state
-- ---------------------------------------------------------------------------

do $$
declare
  c text;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.orders'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) like '%pending_payment%'
  loop
    execute format('alter table public.orders drop constraint %I', c);
  end loop;
end $$;

alter table public.orders add constraint orders_status_check check (status in (
  'pending_payment', 'expired', 'payment_review', 'paid', 'packed', 'shipped',
  'delivered', 'cancelled', 'refunded'
));

-- ---------------------------------------------------------------------------
-- mark_order_paid. Returns:
--   paid, paid_late        stock committed, order paid
--   late_no_stock          order moved to payment_review
--   in_review              already waiting for a decision
--   already_paid           nothing to do
--   already_processed      payment or order already refunded/cancelled: left alone
--   duplicate_payment      a different payment for the same checkout: flagged
--   amount_mismatch, not_found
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
  v_order_id uuid;
  p record;
  o record;
begin
  select order_id into v_order_id from payments where gateway_order_id = p_gateway_order_id;
  if not found then
    return 'not_found';
  end if;
  -- Order first, then payment: the same order expire_orders uses, so they can't deadlock.
  select * into o from orders where id = v_order_id for update;
  select * into p from payments where gateway_order_id = p_gateway_order_id for update;

  if p_amount <> o.total or p_amount <> p.amount then
    update orders set attention = 'Paid amount does not match the order total. Check in Razorpay.' where id = o.id;
    return 'amount_mismatch';
  end if;

  -- A refund (full or partial) or a cancelled order is never undone by a late event.
  if p.status in ('refunded', 'partially_refunded') or o.status in ('refunded', 'cancelled') then
    return 'already_processed';
  end if;

  -- A second, different payment for the same checkout: keep the first, flag the second.
  if p.status = 'captured' and p.gateway_payment_id is not null and p.gateway_payment_id <> p_payment_id then
    update orders
       set attention = 'A second payment (' || p_payment_id || ') arrived for this order. Refund that one in Razorpay.'
     where id = o.id;
    return 'duplicate_payment';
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
    exception when raise_exception then
      -- Only "a size sold out" is handled here; anything else rolls back so the caller retries.
      if sqlerrm <> 'out_of_stock' then
        raise;
      end if;
    end;
    update orders
       set status = 'payment_review',
           attention = 'Paid after the order expired, and a size has sold out since. Add stock and keep the order, or refund it in Razorpay and record the refund here.'
     where id = o.id;
    return 'late_no_stock';
  end if;

  if o.status = 'payment_review' then
    return 'in_review';
  end if;

  return 'already_paid';
end;
$$;

-- ---------------------------------------------------------------------------
-- resolve_payment_review: keep a review order once its sizes are in stock.
-- Returns 'paid', 'out_of_stock' or 'wrong_status'.
-- ---------------------------------------------------------------------------

create or replace function public.resolve_payment_review(p_order_id uuid)
returns text
language plpgsql
set search_path = public
as $$
declare
  o record;
begin
  select * into o from orders where id = p_order_id for update;
  if not found or o.status <> 'payment_review' then
    return 'wrong_status';
  end if;
  begin
    perform reserve_order_stock(o.id);
    perform commit_order_stock(o.id);
  exception when raise_exception then
    if sqlerrm <> 'out_of_stock' then
      raise;
    end if;
    return 'out_of_stock';
  end;
  update orders set status = 'paid', paid_at = now(), attention = null where id = o.id;
  return 'paid';
end;
$$;

-- ---------------------------------------------------------------------------
-- record_refund: after refunding in Razorpay, record it locally in one step.
-- p_refunded_total is the payment's total refunded so far, read from Razorpay.
-- Full refund: payment refunded, order refunded. Partial: payment partially
-- refunded, order keeps its status and gets a note.
-- Returns 'refunded', 'partial', 'wrong_status', 'no_payment' or 'bad_amount'.
-- ---------------------------------------------------------------------------

create or replace function public.record_refund(p_order_id uuid, p_reference text, p_refunded_total integer)
returns text
language plpgsql
set search_path = public
as $$
declare
  o record;
  p record;
  n integer;
begin
  select * into o from orders where id = p_order_id for update;
  if not found or o.status not in ('paid', 'packed', 'delivered', 'cancelled', 'payment_review') then
    return 'wrong_status';
  end if;

  select count(*) into n from payments where order_id = o.id and status in ('captured', 'partially_refunded');
  if n <> 1 then
    return 'no_payment';
  end if;
  select * into p from payments where order_id = o.id and status in ('captured', 'partially_refunded') for update;

  if p_refunded_total is null or p_refunded_total <= 0 or p_refunded_total > p.amount then
    return 'bad_amount';
  end if;

  update payments
     set status = case when p_refunded_total >= p.amount then 'refunded' else 'partially_refunded' end,
         refund_reference = case
           when refund_reference is null or refund_reference = p_reference then p_reference
           else refund_reference || ', ' || p_reference
         end
   where id = p.id;

  if p_refunded_total >= p.amount then
    update orders set status = 'refunded', refunded_at = now(), attention = null where id = o.id;
    return 'refunded';
  end if;

  update orders
     set attention = 'Partly refunded: ₹' || (p_refunded_total / 100) || ' of ₹' || (p.amount / 100) || ' (' || p_reference || ').'
   where id = o.id;
  return 'partial';
end;
$$;

revoke all on function public.mark_order_paid(text, text, integer, text, jsonb) from public, anon, authenticated;
revoke all on function public.resolve_payment_review(uuid)                      from public, anon, authenticated;
revoke all on function public.record_refund(uuid, text, integer)                from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, text, integer, text, jsonb) to service_role;
grant execute on function public.resolve_payment_review(uuid)                      to service_role;
grant execute on function public.record_refund(uuid, text, integer)                to service_role;

-- ---------------------------------------------------------------------------
-- Self-test on throwaway rows. Everything below is undone at the end; a failed
-- check cancels the whole migration.
-- ---------------------------------------------------------------------------

do $$
declare
  d uuid; c uuid; v uuid;
  o1 uuid; o2 uuid; o3 uuid;
  r text;
  s integer;
  st text;
  ps text;
begin
  begin
    insert into designs (slug, name) values ('zz-selftest-' || substr(gen_random_uuid()::text, 1, 8), 'Self test') returning id into d;
    insert into design_colours (design_id, name, hex) values (d, 'Black', '#000000') returning id into c;
    insert into variants (design_id, colour_id, version, size, sku, stock)
      values (d, c, 'a', 'M', 'ZZ-SELFTEST-' || substr(gen_random_uuid()::text, 1, 8), 1) returning id into v;

    -- Three orders for the same single unit, each with a Razorpay order of ₹1,000.
    insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, total, status, expires_at)
    values ('Test', '9000000000', 't@example.com', 'x', 'x', 'x', '110001', 100000, 100000, 'pending_payment', now() + interval '10 minutes')
    returning id into o1;
    insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, total, status, expires_at)
    values ('Test', '9000000000', 't@example.com', 'x', 'x', 'x', '110001', 100000, 100000, 'expired', now() - interval '1 minute')
    returning id into o2;
    insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, total, status, expires_at)
    values ('Test', '9000000000', 't@example.com', 'x', 'x', 'x', '110001', 100000, 100000, 'expired', now() - interval '1 minute')
    returning id into o3;
    insert into order_lines (order_id, variant_id, quantity, unit_price, design_name, version_label, size, colour_name, sku)
    select o, v, 1, 100000, 'Self test', '', 'M', 'Black', 'ZZ' from unnest(array[o1, o2, o3]) o;
    insert into payments (order_id, gateway_order_id, amount) values
      (o1, 'zz_selftest_' || o1, 100000), (o2, 'zz_selftest_' || o2, 100000), (o3, 'zz_selftest_' || o3, 100000);

    -- o1 holds the unit, then pays normally.
    perform reserve_order_stock(o1);
    r := mark_order_paid('zz_selftest_' || o1, 'pay_1', 100000, 'upi');
    if r <> 'paid' then raise exception 'selftest: normal payment gave %', r; end if;
    select stock into s from variants where id = v;
    if s <> 0 then raise exception 'selftest: stock after sale is %', s; end if;

    -- Finding 02: a second, different payment for the same checkout is flagged, not applied.
    r := mark_order_paid('zz_selftest_' || o1, 'pay_1b', 100000, 'upi');
    if r <> 'duplicate_payment' then raise exception 'selftest: second payment gave %', r; end if;

    -- Finding 01: o2 is paid late, after its unit sold. It goes to review, twice safely.
    r := mark_order_paid('zz_selftest_' || o2, 'pay_2', 100000, 'upi');
    if r <> 'late_no_stock' then raise exception 'selftest: late payment gave %', r; end if;
    select status into st from orders where id = o2;
    if st <> 'payment_review' then raise exception 'selftest: late order status is %', st; end if;
    r := mark_order_paid('zz_selftest_' || o2, 'pay_2', 100000, 'upi');
    if r <> 'in_review' then raise exception 'selftest: repeated late payment gave %', r; end if;
    select stock into s from variants where id = v;
    if s <> 0 then raise exception 'selftest: stock went to % during review', s; end if;

    -- Review with no stock cannot be kept.
    r := resolve_payment_review(o2);
    if r <> 'out_of_stock' then raise exception 'selftest: keep without stock gave %', r; end if;

    -- Finding 03: the refund records order and payment together.
    r := record_refund(o2, 'rfnd_test', 100000);
    if r <> 'refunded' then raise exception 'selftest: refund gave %', r; end if;
    select o.status, p.status into st, ps from orders o join payments p on p.order_id = o.id where o.id = o2;
    if st <> 'refunded' or ps <> 'refunded' then raise exception 'selftest: after refund order %, payment %', st, ps; end if;

    -- Finding 02: a delayed capture event after the refund changes nothing.
    r := mark_order_paid('zz_selftest_' || o2, 'pay_2', 100000, 'upi');
    if r <> 'already_processed' then raise exception 'selftest: capture after refund gave %', r; end if;
    select p.status into ps from payments p where p.order_id = o2;
    if ps <> 'refunded' then raise exception 'selftest: refund overwritten to %', ps; end if;

    -- o3: paid late too, then stock is added and the order is kept.
    r := mark_order_paid('zz_selftest_' || o3, 'pay_3', 100000, 'upi');
    if r <> 'late_no_stock' then raise exception 'selftest: second late payment gave %', r; end if;
    update variants set stock = 1 where id = v;
    r := resolve_payment_review(o3);
    if r <> 'paid' then raise exception 'selftest: keep with stock gave %', r; end if;
    select stock into s from variants where id = v;
    if s <> 0 then raise exception 'selftest: stock after keeping is %', s; end if;

    -- A partial refund keeps the order and marks the payment.
    r := record_refund(o3, 'rfnd_part', 40000);
    if r <> 'partial' then raise exception 'selftest: partial refund gave %', r; end if;
    select o.status, p.status into st, ps from orders o join payments p on p.order_id = o.id where o.id = o3;
    if st <> 'paid' or ps <> 'partially_refunded' then raise exception 'selftest: after partial refund order %, payment %', st, ps; end if;
    r := mark_order_paid('zz_selftest_' || o3, 'pay_3', 100000, 'upi');
    if r <> 'already_processed' then raise exception 'selftest: capture after partial refund gave %', r; end if;

    -- A wrong amount is refused.
    r := record_refund(o1, 'rfnd_x', 200000);
    if r <> 'bad_amount' then raise exception 'selftest: oversized refund gave %', r; end if;

    raise exception 'selftest_passed';
  exception when others then
    if sqlerrm <> 'selftest_passed' then
      raise;
    end if;
  end;
end $$;

commit;
