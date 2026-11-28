-- VYBD store: initial schema
-- Follows docs/06-data-model.md.
--
-- Access model
--   * Shoppers' browsers use the publishable key and can only read the live
--     catalogue (designs, colours, images) and public site settings.
--   * Everything else (stock, orders, payments, admin) is read and written
--     only by the server using the secret key, which bypasses row level
--     security. No browser can read or change it.
--
-- Money is stored as integer paise (Rs 1 = 100), GST included.

begin;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------

create table public.designs (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name            text not null check (length(trim(name)) > 0),
  description     text not null default '',
  garment_type    text check (garment_type in ('zipper', 'pullover')),
  print_method    text check (print_method in ('dtf', 'embroidery', 'mixed')),
  version_a_label text not null default 'Version A',
  version_b_label text not null default 'Version B',
  price           integer check (price is null or price > 0),
  status          text not null default 'draft' check (status in ('draft', 'live', 'archived')),
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- a design cannot go live without a price and a garment type
  constraint live_design_is_complete check (
    status <> 'live' or (price is not null and garment_type is not null)
  )
);

create table public.design_colours (
  id         uuid primary key default gen_random_uuid(),
  design_id  uuid not null references public.designs (id) on delete cascade,
  name       text not null,
  hex        text not null check (hex ~ '^#[0-9a-fA-F]{6}$'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (design_id, name)
);

-- One row per sellable hoodie. Stock lives here.
create table public.variants (
  id         uuid primary key default gen_random_uuid(),
  design_id  uuid not null references public.designs (id) on delete restrict,
  colour_id  uuid not null references public.design_colours (id) on delete restrict,
  version    text not null check (version in ('a', 'b')),
  size       text not null check (size in ('S', 'M', 'L', 'XL', 'XXL')),
  sku        text not null unique,
  stock      integer not null default 0 check (stock >= 0),
  reserved   integer not null default 0 check (reserved >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (design_id, colour_id, version, size),
  constraint reserved_within_stock check (reserved <= stock)
);

create table public.design_images (
  id         uuid primary key default gen_random_uuid(),
  design_id  uuid not null references public.designs (id) on delete cascade,
  colour_id  uuid references public.design_colours (id) on delete cascade,
  version    text check (version in ('a', 'b')),
  slot       text not null check (slot in ('front', 'back', 'on_model', 'detail', 'connector', 'side_by_side')),
  url        text not null,
  alt        text not null check (length(trim(alt)) > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index design_images_design_idx on public.design_images (design_id, sort_order);

-- ---------------------------------------------------------------------------
-- Orders and payments
-- ---------------------------------------------------------------------------

create sequence public.order_number_seq start 10001;

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  number          text not null unique default ('VYBD-' || nextval('public.order_number_seq')),
  status          text not null default 'pending_payment' check (status in (
                    'pending_payment', 'expired', 'paid', 'packed', 'shipped',
                    'delivered', 'cancelled', 'refunded'
                  )),
  customer_name   text not null,
  phone           text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email           text not null,
  ship_line1      text not null,
  ship_line2      text not null default '',
  ship_city       text not null,
  ship_state      text not null,
  ship_pincode    text not null check (ship_pincode ~ '^[1-9][0-9]{5}$'),
  subtotal        integer not null check (subtotal >= 0),
  discount        integer not null default 0 check (discount >= 0),
  shipping_fee    integer not null default 0 check (shipping_fee >= 0),
  total           integer not null check (total >= 0),
  coupon_code     text,
  courier         text,
  tracking_number text,
  expires_at      timestamptz not null default (now() + interval '20 minutes'),
  paid_at         timestamptz,
  packed_at       timestamptz,
  shipped_at      timestamptz,
  delivered_at    timestamptz,
  cancelled_at    timestamptz,
  refunded_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint total_adds_up check (total = subtotal - discount + shipping_fee),
  constraint shipped_has_tracking check (status not in ('shipped', 'delivered') or tracking_number is not null)
);

create index orders_status_idx on public.orders (status, created_at desc);
create index orders_phone_idx on public.orders (phone);
create index orders_expiry_idx on public.orders (expires_at) where status = 'pending_payment';

-- One row per variant in the order; names, prices and SKUs are copied so old
-- orders still read correctly after a product is edited.
create table public.order_lines (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  variant_id    uuid not null references public.variants (id) on delete restrict,
  quantity      integer not null check (quantity between 1 and 5),
  unit_price    integer not null check (unit_price > 0),
  design_name   text not null,
  version_label text not null,
  size          text not null,
  colour_name   text not null,
  sku           text not null,
  created_at    timestamptz not null default now(),
  unique (order_id, variant_id)
);

create table public.payments (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders (id) on delete restrict,
  gateway            text not null default 'razorpay',
  gateway_order_id   text not null unique,
  gateway_payment_id text unique,
  amount             integer not null check (amount > 0),
  status             text not null default 'created' check (status in (
                       'created', 'captured', 'failed', 'refunded', 'partially_refunded'
                     )),
  method             text,
  refund_reference   text,
  raw_event          jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index payments_order_idx on public.payments (order_id);

-- Every gateway webhook, kept for audit; the unique id stops double processing.
create table public.webhook_events (
  id               uuid primary key default gen_random_uuid(),
  gateway_event_id text not null unique,
  type             text not null,
  payload          jsonb not null,
  received_at      timestamptz not null default now(),
  processed_at     timestamptz
);

-- ---------------------------------------------------------------------------
-- Coupons, settings, support, admin
-- ---------------------------------------------------------------------------

create table public.coupons (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code = upper(code) and code ~ '^[A-Z0-9]{3,20}$'),
  kind       text not null check (kind in ('percent', 'flat')),
  value      integer not null check (value > 0),
  min_order  integer not null default 0 check (min_order >= 0),
  starts_at  timestamptz,
  ends_at    timestamptz,
  max_uses   integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint percent_in_range check (kind <> 'percent' or value <= 90),
  constraint dates_in_order check (starts_at is null or ends_at is null or starts_at < ends_at)
);

alter table public.orders
  add constraint orders_coupon_fk foreign key (coupon_code) references public.coupons (code) on update cascade;

-- Single row of store-wide settings.
create table public.site_settings (
  id                      boolean primary key default true check (id),
  announcement            text not null default 'Drop 01 is live',
  shipping_fee            integer check (shipping_fee is null or shipping_fee >= 0),
  free_shipping_threshold integer check (free_shipping_threshold is null or free_shipping_threshold > 0),
  support_email           text,
  support_whatsapp        text,
  support_hours           text,
  social_links            jsonb not null default '{}'::jsonb,
  updated_at              timestamptz not null default now()
);

insert into public.site_settings (id) values (true);

create table public.support_messages (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  contact      text not null,
  order_number text,
  message      text not null check (length(message) between 1 and 4000),
  status       text not null default 'new' check (status in ('new', 'answered')),
  created_at   timestamptz not null default now()
);

-- Staff who can open the admin dashboard; linked to Supabase Auth users.
create table public.admin_users (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null unique,
  name       text not null default '',
  role       text not null default 'staff' check (role in ('owner', 'staff')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- Every stock change, with who and why.
create table public.stock_changes (
  id             uuid primary key default gen_random_uuid(),
  variant_id     uuid not null references public.variants (id) on delete cascade,
  stock_delta    integer not null default 0,
  reserved_delta integer not null default 0,
  reason         text not null check (reason in ('reserve', 'commit', 'release', 'admin_edit', 'return', 'exchange')),
  order_id       uuid references public.orders (id) on delete set null,
  admin_user_id  uuid references public.admin_users (id) on delete set null,
  note           text,
  created_at     timestamptz not null default now()
);

create index stock_changes_variant_idx on public.stock_changes (variant_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create trigger designs_updated_at       before update on public.designs       for each row execute function public.set_updated_at();
create trigger variants_updated_at      before update on public.variants      for each row execute function public.set_updated_at();
create trigger orders_updated_at        before update on public.orders        for each row execute function public.set_updated_at();
create trigger payments_updated_at      before update on public.payments      for each row execute function public.set_updated_at();
create trigger coupons_updated_at       before update on public.coupons       for each row execute function public.set_updated_at();
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Stock: reserve, commit and release a whole order at once (docs/06)
-- Rows are locked in variant id order so two checkouts cannot deadlock.
-- ---------------------------------------------------------------------------

create or replace function public.reserve_order_stock(p_order_id uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  l record;
begin
  for l in
    select ol.variant_id, ol.quantity
    from order_lines ol
    where ol.order_id = p_order_id
    order by ol.variant_id
  loop
    update variants
       set reserved = reserved + l.quantity
     where id = l.variant_id
       and stock - reserved >= l.quantity;
    if not found then
      raise exception 'out_of_stock' using detail = l.variant_id::text;
    end if;
    insert into stock_changes (variant_id, reserved_delta, reason, order_id)
    values (l.variant_id, l.quantity, 'reserve', p_order_id);
  end loop;
end;
$$;

create or replace function public.commit_order_stock(p_order_id uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  l record;
begin
  for l in
    select ol.variant_id, ol.quantity
    from order_lines ol
    where ol.order_id = p_order_id
    order by ol.variant_id
  loop
    update variants
       set stock = stock - l.quantity,
           reserved = reserved - l.quantity
     where id = l.variant_id;
    insert into stock_changes (variant_id, stock_delta, reserved_delta, reason, order_id)
    values (l.variant_id, -l.quantity, -l.quantity, 'commit', p_order_id);
  end loop;
end;
$$;

create or replace function public.release_order_stock(p_order_id uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  l record;
begin
  for l in
    select ol.variant_id, ol.quantity
    from order_lines ol
    where ol.order_id = p_order_id
    order by ol.variant_id
  loop
    update variants
       set reserved = greatest(reserved - l.quantity, 0)
     where id = l.variant_id;
    insert into stock_changes (variant_id, reserved_delta, reason, order_id)
    values (l.variant_id, -l.quantity, 'release', p_order_id);
  end loop;
end;
$$;

-- Only the server (secret key) may run the stock functions.
revoke all on function public.reserve_order_stock(uuid) from public, anon, authenticated;
revoke all on function public.commit_order_stock(uuid)  from public, anon, authenticated;
revoke all on function public.release_order_stock(uuid) from public, anon, authenticated;
grant execute on function public.reserve_order_stock(uuid) to service_role;
grant execute on function public.commit_order_stock(uuid)  to service_role;
grant execute on function public.release_order_stock(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Row level security
-- Enabled on every table. Only the live catalogue and site settings are
-- readable with the publishable key; nothing is writable from a browser.
-- ---------------------------------------------------------------------------

alter table public.designs          enable row level security;
alter table public.design_colours   enable row level security;
alter table public.variants         enable row level security;
alter table public.design_images    enable row level security;
alter table public.orders           enable row level security;
alter table public.order_lines      enable row level security;
alter table public.payments         enable row level security;
alter table public.webhook_events   enable row level security;
alter table public.coupons          enable row level security;
alter table public.site_settings    enable row level security;
alter table public.support_messages enable row level security;
alter table public.admin_users      enable row level security;
alter table public.stock_changes    enable row level security;

create policy "Live designs are public"
  on public.designs for select
  to anon, authenticated
  using (status = 'live');

create policy "Colours of live designs are public"
  on public.design_colours for select
  to anon, authenticated
  using (exists (select 1 from public.designs d where d.id = design_id and d.status = 'live'));

create policy "Images of live designs are public"
  on public.design_images for select
  to anon, authenticated
  using (exists (select 1 from public.designs d where d.id = design_id and d.status = 'live'));

create policy "Site settings are public"
  on public.site_settings for select
  to anon, authenticated
  using (true);

-- variants (exact stock), orders, payments, coupons, support, admin and logs
-- have no policies: only the server can reach them.

commit;
