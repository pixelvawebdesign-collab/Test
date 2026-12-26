BEGIN;

-- Public schema tables must be opt-in for the Data API.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Keep the platform's RLS auto-enable event trigger, but never expose its
-- SECURITY DEFINER event-trigger function as a callable Data API RPC.
-- This platform-managed event-trigger helper exists on some Supabase projects,
-- but not on fresh projects. Revoke browser execution only when present.
DO $migration$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated, service_role';
  END IF;
END
$migration$;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accessory_compatibility ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published products" ON public.products;
CREATE POLICY "Public can read published products"
  ON public.products FOR SELECT TO anon, authenticated
  USING (publication_status = 'published');

DROP POLICY IF EXISTS "Public can read media for published products" ON public.product_media;
CREATE POLICY "Public can read media for published products"
  ON public.product_media FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_media.product_id
        AND p.publication_status = 'published'
    )
  );

DROP POLICY IF EXISTS "Public can read device models" ON public.device_models;
CREATE POLICY "Public can read device models"
  ON public.device_models FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read verified compatibility for published products" ON public.accessory_compatibility;
CREATE POLICY "Public can read verified compatibility for published products"
  ON public.accessory_compatibility FOR SELECT TO anon, authenticated
  USING (
    status = 'verified'
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = accessory_compatibility.accessory_product_id
        AND p.publication_status = 'published'
    )
  );

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE ALL ON TABLE
  public.products,
  public.product_media,
  public.device_models,
  public.accessory_compatibility
FROM anon, authenticated, service_role;

GRANT SELECT ON TABLE
  public.products,
  public.product_media,
  public.device_models,
  public.accessory_compatibility
TO anon, authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.products,
  public.product_media,
  public.device_models,
  public.accessory_compatibility
TO service_role;

COMMIT;
