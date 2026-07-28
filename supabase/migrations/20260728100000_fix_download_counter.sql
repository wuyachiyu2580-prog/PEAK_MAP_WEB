-- Allow the public download endpoint to increment counters through a guarded RPC.

CREATE OR REPLACE FUNCTION public.increment_downloads(map_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.maps AS m
  SET downloads = COALESCE(downloads, 0) + 1
  WHERE m.id = $1;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_downloads(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_downloads(uuid) TO anon, authenticated;
