/*
  # Update storage policies for public uploads

  1. Changes
    - Allow public uploads to both buckets
    - Keep public read access
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can upload map JSON files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload map images" ON storage.objects;

-- Public write access for map-json
CREATE POLICY "Anyone can upload map JSON files"
  ON storage.objects FOR INSERT
  TO public
  WITH CHECK (bucket_id = 'map-json');

-- Public write access for map-images
CREATE POLICY "Anyone can upload map images"
  ON storage.objects FOR INSERT
  TO public
  WITH CHECK (bucket_id = 'map-images');