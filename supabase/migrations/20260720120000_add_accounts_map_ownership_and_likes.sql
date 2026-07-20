-- Add optional account ownership and guarded likes without changing existing map rows.

ALTER TABLE maps
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS likes integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_maps_owner_id ON maps(owner_id);

CREATE TABLE IF NOT EXISTS map_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT map_likes_actor_check CHECK ((user_id IS NOT NULL) <> (guest_id IS NOT NULL)
));

-- The server-side admin client uses the service_role key. Explicit grants keep
-- this migration compatible with projects where custom tables lack its table privileges.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.maps, public.map_likes TO service_role;

CREATE UNIQUE INDEX IF NOT EXISTS idx_map_likes_user
  ON map_likes(map_id, user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_map_likes_guest
  ON map_likes(map_id, guest_id) WHERE guest_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.sync_map_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE maps SET likes = COALESCE(likes, 0) + 1 WHERE id = NEW.map_id;
  ELSE
    UPDATE maps SET likes = GREATEST(COALESCE(likes, 0) - 1, 0) WHERE id = OLD.map_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS map_likes_count_trigger ON map_likes;
CREATE TRIGGER map_likes_count_trigger
  AFTER INSERT OR DELETE ON map_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_map_likes_count();

ALTER TABLE map_likes ENABLE ROW LEVEL SECURITY;

-- Like mutations are handled by the server API so guest identity and rate limits
-- are applied consistently. There is intentionally no public write policy.

DROP POLICY IF EXISTS "Anyone can update maps" ON maps;
DROP POLICY IF EXISTS "Anyone can delete maps" ON maps;
DROP POLICY IF EXISTS "Anyone can upload maps" ON maps;
DROP POLICY IF EXISTS "Guests and users can upload maps" ON maps;
DROP POLICY IF EXISTS "Users can update their own maps" ON maps;
DROP POLICY IF EXISTS "Users can delete their own maps" ON maps;

CREATE POLICY "Guests and users can upload maps"
  ON maps FOR INSERT
  TO public
  WITH CHECK (owner_id IS NULL OR owner_id = auth.uid());

CREATE POLICY "Users can update their own maps"
  ON maps FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can delete their own maps"
  ON maps FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());
