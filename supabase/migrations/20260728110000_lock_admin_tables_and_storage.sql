-- Keep public read access, but route administrative writes through the
-- server-side service-role client.

DROP POLICY IF EXISTS "Anyone can insert mod versions" ON public.mod_versions;
DROP POLICY IF EXISTS "Anyone can update mod versions" ON public.mod_versions;
DROP POLICY IF EXISTS "Anyone can delete mod versions" ON public.mod_versions;

DROP POLICY IF EXISTS "Anyone can update site config" ON public.site_config;
DROP POLICY IF EXISTS "Anyone can insert site config" ON public.site_config;

-- The application stores new uploads in Cloudflare R2. Remove the old public
-- Supabase Storage upload policies so unused buckets cannot be abused.
DROP POLICY IF EXISTS "Anyone can upload map JSON files" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload map images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload map JSON files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload map images" ON storage.objects;

GRANT SELECT ON TABLE public.mod_versions, public.site_config TO anon, authenticated;
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.mod_versions, public.site_config
  TO service_role;
