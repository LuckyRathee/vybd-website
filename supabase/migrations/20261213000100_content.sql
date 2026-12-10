-- VYBD store: pages and blog posts written in the admin.
--   site_pages   editable copy for fixed pages (first: 'about')
--   posts        blog articles, draft or published
-- Text is Markdown. Server-only access (secret key), like the rest of the store.

begin;

create table if not exists public.site_pages (
  slug             text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  title            text not null check (length(trim(title)) between 2 and 80),
  intro            text not null default '' check (length(intro) <= 300),
  body             text not null default '' check (length(body) <= 40000),
  meta_description text not null default '' check (length(meta_description) <= 170),
  updated_by       uuid references public.admin_users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.posts (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  title            text not null check (length(trim(title)) between 2 and 120),
  excerpt          text not null default '' check (length(excerpt) <= 300),
  body             text not null default '' check (length(body) <= 60000),
  cover_url        text check (cover_url is null or cover_url ~ '^https://'),
  cover_alt        text not null default '' check (length(cover_alt) <= 200),
  meta_description text not null default '' check (length(meta_description) <= 170),
  author_name      text not null default 'VYBD' check (length(author_name) <= 60),
  status           text not null default 'draft' check (status in ('draft', 'published')),
  published_at     timestamptz,
  updated_by       uuid references public.admin_users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint published_has_date check (status = 'draft' or published_at is not null)
);

create index if not exists posts_published_idx on public.posts (status, published_at desc);

drop trigger if exists site_pages_updated_at on public.site_pages;
create trigger site_pages_updated_at before update on public.site_pages
  for each row execute function public.set_updated_at();
drop trigger if exists posts_updated_at on public.posts;
create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

alter table public.site_pages enable row level security;
alter table public.posts      enable row level security;
grant all on public.site_pages, public.posts to service_role;

commit;
