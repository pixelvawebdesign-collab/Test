-- Keep the exposed RPC invoker-only. Its narrow private helper performs the role check.
CREATE OR REPLACE FUNCTION public.is_digital_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public, auth, app_private
AS $$
  SELECT auth.uid() IS NOT NULL AND app_private.is_digital_admin();
$$;

REVOKE ALL ON FUNCTION public.is_digital_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_digital_admin() TO authenticated;
