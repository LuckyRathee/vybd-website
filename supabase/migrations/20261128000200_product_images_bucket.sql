-- VYBD store: storage bucket for product photos
--
-- Public bucket: anyone can view a product photo by its URL (the shop needs
-- that). There are no upload, update or delete policies, so only the server
-- (secret key) can change files. Uploads go through the admin dashboard,
-- which checks staff access first.
--
-- Limits: 5 MB per file; JPG, PNG and WebP only.
-- Safe to run more than once.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
