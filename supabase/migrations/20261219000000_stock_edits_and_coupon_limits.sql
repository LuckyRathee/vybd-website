-- VYBD store: safe stock edits and coupon limits (audit batch 2, findings 04 and 07).
--
--   apply_stock_edits   the admin stock grid saves in one step. Each size changes only
--                       if it still has the stock the form showed; otherwise nothing is
--                       saved and the admin is told which size changed. The stock log
--                       is written in the same step.
--   coupon limit        when an order with a coupon is created, checkouts for that coupon
--                       take turns, and its paid uses plus other shoppers' checkouts still
--                       waiting for payment must stay under its limit. Two shoppers can no
--                       longer both get the last use; a shopper retrying their own unpaid
--                       checkout is not blocked by it.
--
-- The self-test at the end runs every case on throwaway rows and undoes them.
-- If any check fails, this whole migration is cancelled and nothing changes.

begin;

-- ---------------------------------------------------------------------------
-- apply_stock_edits(design, admin, changes)
-- changes: [{"id": variant id, "from": stock shown in the form, "to": new stock}]
-- Raises 'stock_conflict' (detail = SKU) if a size changed since the form loaded,
-- or 'stock_below_held' (detail = SKU) if the new stock is below units held for
-- unpaid orders. Returns the number of sizes changed.
-- ---------------------------------------------------------------------------

create or replace function public.apply_stock_edits(p_design_id uuid, p_admin uuid, p_changes jsonb)
returns integer
language plpgsql
set search_path = public
as $$
declare
  ch record;
  v record;
  n integer := 0;
begin
  for ch in
    select (c->>'id')::uuid as id, (c->>'from')::integer as old_stock, (c->>'to')::integer as new_stock
      from jsonb_array_elements(p_changes) c
     order by (c->>'id')::uuid
  loop
    select * into v from variants where id = ch.id and design_id = p_design_id for update;
    if not found then
      raise exception 'stock_conflict' using detail = 'unknown size';
    end if;
    if v.stock <> ch.old_stock then
      raise exception 'stock_conflict' using detail = v.sku;
    end if;
    if ch.new_stock < 0 or ch.new_stock < v.reserved then
      raise exception 'stock_below_held' using detail = v.sku;
    end if;
    if ch.new_stock <> v.stock then
      update variants set stock = ch.new_stock where id = v.id;
      insert into stock_changes (variant_id, stock_delta, reason, admin_user_id)
      values (v.id, ch.new_stock - v.stock, 'admin_edit', p_admin);
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;

revoke all on function public.apply_stock_edits(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.apply_stock_edits(uuid, uuid, jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- Coupon limit, checked as each order is created (inside place_order).
-- Raises 'coupon_unavailable' or 'coupon_used_up'.
-- ---------------------------------------------------------------------------

create or replace function public.check_coupon_capacity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  c record;
  held integer;
begin
  if new.coupon_code is null then
    return new;
  end if;
  -- Checkouts for the same code take turns until this order is saved, so the next one counts it.
  -- (A lock of its own, not the coupon row, so it never waits on a payment being recorded.)
  perform pg_advisory_xact_lock(hashtext('vybd.coupon:' || new.coupon_code));
  select * into c from coupons where code = new.coupon_code;
  if not found or not c.active
     or (c.starts_at is not null and c.starts_at > now())
     or (c.ends_at is not null and c.ends_at <= now()) then
    raise exception 'coupon_unavailable';
  end if;
  if c.max_uses is not null then
    select count(*) into held
      from orders
     where coupon_code = c.code
       and ((status = 'pending_payment' and expires_at > now() and phone <> new.phone)
            or status = 'payment_review');
    if c.used_count + held >= c.max_uses then
      raise exception 'coupon_used_up';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.check_coupon_capacity() from public, anon, authenticated;

drop trigger if exists orders_check_coupon on public.orders;
create trigger orders_check_coupon before insert on public.orders
  for each row execute function public.check_coupon_capacity();

-- ---------------------------------------------------------------------------
-- Self-test on throwaway rows, all undone at the end.
-- ---------------------------------------------------------------------------

do $$
declare
  d uuid; c uuid; v1 uuid; v2 uuid; sku2 text;
  v_code text := 'ZZT' || lpad((floor(random() * 1e9))::bigint::text, 9, '0');
  n integer;
  s integer;
  o1 uuid;
  failed boolean;
begin
  begin
    insert into designs (slug, name) values ('zz-selftest-' || substr(gen_random_uuid()::text, 1, 8), 'Self test') returning id into d;
    insert into design_colours (design_id, name, hex) values (d, 'Black', '#000000') returning id into c;
    insert into variants (design_id, colour_id, version, size, sku, stock)
      values (d, c, 'a', 'M', 'ZZ-ST-M-' || substr(gen_random_uuid()::text, 1, 8), 5) returning id into v1;
    insert into variants (design_id, colour_id, version, size, sku, stock)
      values (d, c, 'a', 'L', 'ZZ-ST-L-' || substr(gen_random_uuid()::text, 1, 8), 5) returning id, sku into v2, sku2;

    -- Finding 04: a size sells (5 → 4) while the form still shows 5.
    update variants set stock = 4 where id = v1;
    -- Editing only the other size saves, and the sold unit stays sold.
    n := apply_stock_edits(d, null, jsonb_build_array(jsonb_build_object('id', v2, 'from', 5, 'to', 8)));
    if n <> 1 then raise exception 'selftest: stock edit changed % sizes', n; end if;
    select stock into s from variants where id = v1;
    if s <> 4 then raise exception 'selftest: sold unit came back (stock %)', s; end if;

    -- Editing the stale size is refused, and nothing in that batch is saved.
    failed := false;
    begin
      perform apply_stock_edits(d, null, jsonb_build_array(
        jsonb_build_object('id', v2, 'from', 8, 'to', 9),
        jsonb_build_object('id', v1, 'from', 5, 'to', 7)));
    exception when raise_exception then
      if sqlerrm <> 'stock_conflict' then raise; end if;
      failed := true;
    end;
    if not failed then raise exception 'selftest: stale edit was not refused'; end if;
    select stock into s from variants where id = v2;
    if s <> 8 then raise exception 'selftest: refused batch still changed stock to %', s; end if;

    -- Finding 07: a coupon with one use left.
    insert into coupons (code, kind, value, max_uses) values (v_code, 'flat', 10000, 1);
    insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, discount, total, coupon_code, expires_at)
    values ('Test', '9000000000', 't@example.com', 'x', 'x', 'x', '110001', 100000, 10000, 90000, v_code, now() + interval '20 minutes')
    returning id into o1;

    -- The same shopper retrying while their first checkout is unpaid is not blocked.
    insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, discount, total, coupon_code, expires_at)
    values ('Test', '9000000000', 't@example.com', 'x', 'x', 'x', '110001', 100000, 10000, 90000, v_code, now() + interval '20 minutes');

    -- Another shopper while the first checkout is still waiting for payment is refused.
    failed := false;
    begin
      insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, discount, total, coupon_code, expires_at)
      values ('Other', '9111111111', 't@example.com', 'x', 'x', 'x', '110001', 100000, 10000, 90000, v_code, now() + interval '20 minutes');
    exception when raise_exception then
      if sqlerrm <> 'coupon_used_up' then raise; end if;
      failed := true;
    end;
    if not failed then raise exception 'selftest: coupon used twice'; end if;

    -- Once the first shopper's checkouts expire unpaid, the use is free again.
    update orders set status = 'expired' where coupon_code = v_code;
    insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, discount, total, coupon_code, expires_at)
    values ('Other', '9111111111', 't@example.com', 'x', 'x', 'x', '110001', 100000, 10000, 90000, v_code, now() + interval '20 minutes');

    -- A paused coupon is refused.
    update coupons set active = false, max_uses = null where coupons.code = v_code;
    failed := false;
    begin
      insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, discount, total, coupon_code, expires_at)
      values ('Test', '9000000000', 't@example.com', 'x', 'x', 'x', '110001', 100000, 10000, 90000, v_code, now() + interval '20 minutes');
    exception when raise_exception then
      if sqlerrm <> 'coupon_unavailable' then raise; end if;
      failed := true;
    end;
    if not failed then raise exception 'selftest: paused coupon accepted'; end if;

    -- Orders without a coupon are untouched by the check.
    insert into orders (customer_name, phone, email, ship_line1, ship_city, ship_state, ship_pincode, subtotal, discount, total, expires_at)
    values ('Test', '9000000000', 't@example.com', 'x', 'x', 'x', '110001', 100000, 0, 100000, now() + interval '20 minutes');

    raise exception 'selftest_passed';
  exception when others then
    if sqlerrm <> 'selftest_passed' then
      raise;
    end if;
  end;
end $$;

commit;
