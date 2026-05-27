/*
  # Update RLS policies to allow public uploads

  1. Changes
    - Allow public INSERT on maps table
    - Allow public UPDATE and DELETE (will be controlled by admin page password)
    - Keep public SELECT

  2. Notes
    - For this demo, we allow public uploads
    - Admin operations are protected by password in the frontend
    - In production, implement proper authentication
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Admin can insert maps" ON maps;
DROP POLICY IF EXISTS "Admin can update maps" ON maps;
DROP POLICY IF EXISTS "Admin can delete maps" ON maps;

-- Allow public insert for uploads
CREATE POLICY "Anyone can upload maps"
  ON maps FOR INSERT
  TO public
  WITH CHECK (true);

-- Allow public update
CREATE POLICY "Anyone can update maps"
  ON maps FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- Allow public delete
CREATE POLICY "Anyone can delete maps"
  ON maps FOR DELETE
  TO public
  USING (true);