-- VYBD store: shopper accounts (docs/12, D23)
--   customer_profiles  name, mobile and delivery address, asked for when an
--                      account is created and used to fill in checkout
--   customer_bags      the bag, saved to the account so it follows the
--                      shopper to any browser or phone
-- Both are read and written only by the server for the signed-in shopper.
--
-- The bag holds identity only (design, colour, version, size, quantity), the same as
-- the browser bag. Prices are always read fresh from the catalogue.
-- Read and written only by the server for the signed-in shopper.

begin;

create table if not exists public.customer_bags (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  lines      jsonb not null default '[]'::jsonb check (jsonb_typeof(lines) = 'array'),
  updated_at timestamptz not null default now()
);

drop trigger if exists customer_bags_updated_at on public.customer_bags;
create trigger customer_bags_updated_at before update on public.customer_bags
  for each row execute function public.set_updated_at();

alter table public.customer_bags enable row level security;
-- No policies: only the server (secret key) can read or write bags.
grant all on public.customer_bags to service_role;

create table if not exists public.customer_profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (length(trim(name)) >= 2),
  phone      text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1      text not null,
  line2      text not null default '',
  city       text not null,
  state      text not null,
  pincode    text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists customer_profiles_updated_at on public.customer_profiles;
create trigger customer_profiles_updated_at before update on public.customer_profiles
  for each row execute function public.set_updated_at();

alter table public.customer_profiles enable row level security;
-- No policies: only the server (secret key) can read or write profiles.
grant all on public.customer_profiles to service_role;

commit;
