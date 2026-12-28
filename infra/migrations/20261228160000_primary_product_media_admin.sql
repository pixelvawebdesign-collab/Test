BEGIN;

-- The existing primary bucket was inspected before this migration:
-- public bucket "product-media P", 5 MiB limit, JPEG/PNG/WebP/AVIF allow-list.
-- Keep its public-download behavior; only authorized catalog managers may mutate objects.
-- Generated catalog search columns invoke this immutable, side-effect-free helper
-- during authenticated admin inserts. It exposes no data and is not in the Data API schema.
GRANT EXECUTE ON FUNCTION app_private.normalize_persian_search(TEXT) TO authenticated;

INSERT INTO public.admin_permissions (code, description)
VALUES ('catalog.media.manage', 'Upload, review, reorder and delete physical product media.')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.admin_roles r
CROSS JOIN public.admin_permissions p
WHERE r.code IN ('catalog_manager', 'administrator', 'super_administrator')
  AND p.code = 'catalog.media.manage'
ON CONFLICT DO NOTHING;

ALTER TABLE public.product_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_media_verified_public ON public.product_media;
DROP POLICY IF EXISTS "Public can read media for published products" ON public.product_media;
DROP POLICY IF EXISTS product_media_catalog_admin_read ON public.product_media;
DROP POLICY IF EXISTS product_media_catalog_admin_insert ON public.product_media;
DROP POLICY IF EXISTS product_media_catalog_admin_update ON public.product_media;
DROP POLICY IF EXISTS product_media_catalog_admin_delete ON public.product_media;

CREATE POLICY product_media_verified_public
  ON public.product_media FOR SELECT TO anon, authenticated
  USING (
    verification_status = 'verified'
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_media.product_id
        AND p.publication_status = 'published'
    )
  );

CREATE POLICY product_media_catalog_admin_read
  ON public.product_media FOR SELECT TO authenticated
  USING (app_private.has_admin_permission('catalog.products.read'));

CREATE POLICY product_media_catalog_admin_insert
  ON public.product_media FOR INSERT TO authenticated
  WITH CHECK (app_private.has_admin_permission('catalog.media.manage'));

CREATE POLICY product_media_catalog_admin_update
  ON public.product_media FOR UPDATE TO authenticated
  USING (app_private.has_admin_permission('catalog.media.manage'))
  WITH CHECK (app_private.has_admin_permission('catalog.media.manage'));

CREATE POLICY product_media_catalog_admin_delete
  ON public.product_media FOR DELETE TO authenticated
  USING (app_private.has_admin_permission('catalog.media.manage'));

DROP POLICY IF EXISTS media_sources_catalog_admin_read ON public.media_sources;
DROP POLICY IF EXISTS media_sources_catalog_admin_insert ON public.media_sources;
DROP POLICY IF EXISTS media_sources_catalog_admin_update ON public.media_sources;
DROP POLICY IF EXISTS media_sources_catalog_admin_delete ON public.media_sources;

CREATE POLICY media_sources_catalog_admin_read
  ON public.media_sources FOR SELECT TO authenticated
  USING (app_private.has_admin_permission('catalog.products.read'));

CREATE POLICY media_sources_catalog_admin_insert
  ON public.media_sources FOR INSERT TO authenticated
  WITH CHECK (app_private.has_admin_permission('catalog.media.manage'));

CREATE POLICY media_sources_catalog_admin_update
  ON public.media_sources FOR UPDATE TO authenticated
  USING (app_private.has_admin_permission('catalog.media.manage'))
  WITH CHECK (app_private.has_admin_permission('catalog.media.manage'));

CREATE POLICY media_sources_catalog_admin_delete
  ON public.media_sources FOR DELETE TO authenticated
  USING (app_private.has_admin_permission('catalog.media.manage'));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_media TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_sources TO authenticated;

-- Public reads are allowed by the already-public bucket setting. Writes are
-- restricted to the dedicated catalog media permission; no upsert is granted.
DROP POLICY IF EXISTS nova_product_media_admin_upload ON storage.objects;
DROP POLICY IF EXISTS nova_product_media_admin_delete ON storage.objects;

CREATE POLICY nova_product_media_admin_upload
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-media P'
    AND app_private.has_admin_permission('catalog.media.manage')
    AND name ~ '^products/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'
  );

CREATE POLICY nova_product_media_admin_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-media P'
    AND app_private.has_admin_permission('catalog.media.manage')
    AND name ~ '^products/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'
  );

GRANT INSERT, DELETE ON storage.objects TO authenticated;

CREATE TABLE IF NOT EXISTS public.product_media_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  product_media_id UUID NOT NULL,
  product_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'verified', 'rejected', 'deleted')),
  before_data JSONB,
  after_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.product_media_audit_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_media_audit_events FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.product_media_audit_events TO authenticated;

DROP POLICY IF EXISTS product_media_audit_events_catalog_admin_read ON public.product_media_audit_events;
CREATE POLICY product_media_audit_events_catalog_admin_read
  ON public.product_media_audit_events FOR SELECT TO authenticated
  USING (app_private.has_admin_permission('catalog.products.read'));

CREATE OR REPLACE FUNCTION app_private.audit_product_media_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $function$
DECLARE
  v_old JSONB;
  v_new JSONB;
  v_media_id UUID;
  v_product_id UUID;
  v_action TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_new := to_jsonb(NEW);
    v_media_id := NEW.id;
    v_product_id := NEW.product_id;
    v_action := 'created';
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_media_id := NEW.id;
    v_product_id := NEW.product_id;
    v_action := CASE
      WHEN OLD.verification_status IS DISTINCT FROM NEW.verification_status AND NEW.verification_status = 'verified' THEN 'verified'
      WHEN OLD.verification_status IS DISTINCT FROM NEW.verification_status AND NEW.verification_status = 'rejected' THEN 'rejected'
      ELSE 'updated'
    END;
  ELSE
    v_old := to_jsonb(OLD);
    v_media_id := OLD.id;
    v_product_id := OLD.product_id;
    v_action := 'deleted';
  END IF;

  INSERT INTO public.product_media_audit_events(actor_id, product_media_id, product_id, action, before_data, after_data)
  VALUES (auth.uid(), v_media_id, v_product_id, v_action, v_old, v_new);

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.audit_product_media_change() FROM PUBLIC, anon, authenticated, service_role;
DROP TRIGGER IF EXISTS product_media_admin_audit ON public.product_media;
CREATE TRIGGER product_media_admin_audit
AFTER INSERT OR UPDATE OR DELETE ON public.product_media
FOR EACH ROW EXECUTE FUNCTION app_private.audit_product_media_change();

COMMIT;
