-- VYBD store: table privileges for the Supabase API roles
--
-- Newer Supabase projects do not grant table access to the API roles
-- automatically. Grant exactly what the access model in the initial schema
-- describes:
--   * anon / authenticated (publishable key): read-only on the catalogue and
--     site settings. Row level security still limits rows to live designs.
--   * service_role (secret key, server only): full access. It bypasses row
--     level security by design.

begin;

grant usage on schema public to anon, authenticated, service_role;

-- Public, read-only catalogue (rows filtered by the RLS policies)
grant select on public.designs        to anon, authenticated;
grant select on public.design_colours to anon, authenticated;
grant select on public.design_images  to anon, authenticated;
grant select on public.site_settings  to anon, authenticated;

-- Server only
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Tables and sequences created later get server access automatically;
-- public access is always granted explicitly, never by default.
alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;

commit;
