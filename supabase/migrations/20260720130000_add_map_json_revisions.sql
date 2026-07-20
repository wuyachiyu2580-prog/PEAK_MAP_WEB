-- Track JSON content revisions independently from preview images.

ALTER TABLE public.maps
  ADD COLUMN IF NOT EXISTS updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS revision integer;

-- Existing rows represent their initial JSON revision.
UPDATE public.maps
SET updated_at = COALESCE(created_at, now())
WHERE updated_at IS NULL;

UPDATE public.maps
SET revision = 1
WHERE revision IS NULL OR revision < 1;

ALTER TABLE public.maps
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL,
  ALTER COLUMN revision SET DEFAULT 1,
  ALTER COLUMN revision SET NOT NULL;

ALTER TABLE public.maps
  DROP CONSTRAINT IF EXISTS maps_revision_positive;

ALTER TABLE public.maps
  ADD CONSTRAINT maps_revision_positive CHECK (revision > 0);

CREATE INDEX IF NOT EXISTS idx_maps_updated_at
  ON public.maps(updated_at DESC);

CREATE OR REPLACE FUNCTION public.track_map_json_revision()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- A preview image or metadata edit is not a new downloadable JSON version.
  IF NEW.json_file_url IS DISTINCT FROM OLD.json_file_url THEN
    NEW.updated_at = now();
    NEW.revision = COALESCE(OLD.revision, 1) + 1;
  ELSE
    NEW.updated_at = OLD.updated_at;
    NEW.revision = COALESCE(OLD.revision, 1);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS maps_json_revision_trigger ON public.maps;

CREATE TRIGGER maps_json_revision_trigger
  BEFORE UPDATE ON public.maps
  FOR EACH ROW
  EXECUTE FUNCTION public.track_map_json_revision();
