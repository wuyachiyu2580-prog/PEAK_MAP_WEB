/*
  # Create maps table for map gallery

  1. New Tables
    - `maps`
      - `id` (uuid, primary key)
      - `name` (text, map name)
      - `author` (text, map author)
      - `mod_version` (text, MOD version)
      - `description` (text, map description)
      - `json_file_url` (text, JSON file URL)
      - `image_url` (text, optional cover image URL)
      - `downloads` (integer, download count)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `maps` table
    - Public SELECT policy (anyone can view maps)
    - Admin INSERT, UPDATE, DELETE policy (using admin password verification via edge function)
*/

CREATE TABLE IF NOT EXISTS maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  author text NOT NULL,
  mod_version text NOT NULL,
  description text DEFAULT '',
  json_file_url text NOT NULL,
  image_url text DEFAULT '',
  downloads integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE maps ENABLE ROW LEVEL SECURITY;

-- Allow public read access
CREATE POLICY "Anyone can view maps"
  ON maps FOR SELECT
  TO public
  USING (true);

-- Allow insert for authenticated users (admin)
CREATE POLICY "Admin can insert maps"
  ON maps FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow update for authenticated users (admin)
CREATE POLICY "Admin can update maps"
  ON maps FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow delete for authenticated users (admin)
CREATE POLICY "Admin can delete maps"
  ON maps FOR DELETE
  TO authenticated
  USING (true);

-- Create index for better search performance
CREATE INDEX IF NOT EXISTS idx_maps_name ON maps(name);
CREATE INDEX IF NOT EXISTS idx_maps_author ON maps(author);
CREATE INDEX IF NOT EXISTS idx_maps_mod_version ON maps(mod_version);
CREATE INDEX IF NOT EXISTS idx_maps_created_at ON maps(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_maps_downloads ON maps(downloads DESC);