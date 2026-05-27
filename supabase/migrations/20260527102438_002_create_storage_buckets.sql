/*
  # Create storage buckets for map files

  1. Storage Buckets
    - `map-json` - for JSON map files
    - `map-images` - for map cover images

  2. Security
    - Public read access for both buckets
    - Upload only for authenticated users
*/

-- Insert storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('map-json', 'map-json', true, 2097152, ARRAY['application/json', 'text/plain']),
  ('map-images', 'map-images', true, 1048576, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

-- Public read access for map-json
CREATE POLICY "Anyone can read map JSON files"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'map-json');

-- Authenticated write access for map-json
CREATE POLICY "Authenticated users can upload map JSON files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'map-json');

-- Public read access for map-images
CREATE POLICY "Anyone can read map images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'map-images');

-- Authenticated write access for map-images
CREATE POLICY "Authenticated users can upload map images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'map-images');