BEGIN;

CREATE TABLE IF NOT EXISTS public.product_3d_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  storage_key TEXT,
  external_url TEXT,
  source_url TEXT NOT NULL,
  license TEXT NOT NULL,
  accuracy TEXT NOT NULL DEFAULT 'exact' CHECK (accuracy IN ('exact', 'illustrative')),
  model_format TEXT NOT NULL CHECK (model_format IN ('glb', 'gltf')),
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  file_size_bytes BIGINT CHECK (file_size_bytes IS NULL OR (file_size_bytes > 0 AND file_size_bytes <= 52428800)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT product_3d_models_asset_location_check CHECK (
    (storage_key IS NOT NULL AND external_url IS NULL)
    OR (storage_key IS NULL AND external_url IS NOT NULL)
  ),
  CONSTRAINT product_3d_models_storage_key_check CHECK (
    storage_key IS NULL OR (
      storage_key ~ '^products/[0-9a-fA-F-]{36}/models/[A-Za-z0-9._-]{1,180}$'
      AND storage_key NOT LIKE '%..%'
    )
  ),
  CONSTRAINT product_3d_models_external_url_check CHECK (
    external_url IS NULL OR (external_url ~ '^https://' AND length(external_url) <= 2048)
  ),
  CONSTRAINT product_3d_models_source_url_check CHECK (
    source_url ~ '^https://' AND length(source_url) <= 2048
  ),
  CONSTRAINT product_3d_models_license_check CHECK (
    length(btrim(license)) BETWEEN 2 AND 200
  )
);

CREATE INDEX IF NOT EXISTS product_3d_models_status_idx
  ON public.product_3d_models (verification_status, product_id);

ALTER TABLE public.product_3d_models ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.product_3d_models FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public.product_3d_models TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.product_3d_models TO authenticated;

DROP POLICY IF EXISTS product_3d_models_verified_public ON public.product_3d_models;
CREATE POLICY product_3d_models_verified_public
  ON public.product_3d_models
  FOR SELECT TO anon, authenticated
  USING (
    verification_status = 'verified'
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_3d_models.product_id
        AND p.publication_status = 'published'
    )
  );

DROP POLICY IF EXISTS product_3d_models_admin_select ON public.product_3d_models;
CREATE POLICY product_3d_models_admin_select
  ON public.product_3d_models
  FOR SELECT TO authenticated
  USING (app_private.has_admin_permission('catalog.products.read'));

DROP POLICY IF EXISTS product_3d_models_admin_insert ON public.product_3d_models;
CREATE POLICY product_3d_models_admin_insert
  ON public.product_3d_models
  FOR INSERT TO authenticated
  WITH CHECK (app_private.has_admin_permission('catalog.products.manage'));

DROP POLICY IF EXISTS product_3d_models_admin_update ON public.product_3d_models;
CREATE POLICY product_3d_models_admin_update
  ON public.product_3d_models
  FOR UPDATE TO authenticated
  USING (app_private.has_admin_permission('catalog.products.manage'))
  WITH CHECK (app_private.has_admin_permission('catalog.products.manage'));

DROP POLICY IF EXISTS product_3d_models_admin_delete ON public.product_3d_models;
CREATE POLICY product_3d_models_admin_delete
  ON public.product_3d_models
  FOR DELETE TO authenticated
  USING (app_private.has_admin_permission('catalog.products.manage'));

DROP POLICY IF EXISTS product_media_catalog_admin_select ON public.product_media;
CREATE POLICY product_media_catalog_admin_select
  ON public.product_media
  FOR SELECT TO authenticated
  USING (app_private.has_admin_permission('catalog.products.read'));

DROP POLICY IF EXISTS product_media_catalog_admin_insert ON public.product_media;
CREATE POLICY product_media_catalog_admin_insert
  ON public.product_media
  FOR INSERT TO authenticated
  WITH CHECK (app_private.has_admin_permission('catalog.products.manage'));

DROP POLICY IF EXISTS product_media_catalog_admin_update ON public.product_media;
CREATE POLICY product_media_catalog_admin_update
  ON public.product_media
  FOR UPDATE TO authenticated
  USING (app_private.has_admin_permission('catalog.products.manage'))
  WITH CHECK (app_private.has_admin_permission('catalog.products.manage'));

DROP POLICY IF EXISTS product_media_catalog_admin_delete ON public.product_media;
CREATE POLICY product_media_catalog_admin_delete
  ON public.product_media
  FOR DELETE TO authenticated
  USING (app_private.has_admin_permission('catalog.products.manage'));

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.product_media TO authenticated;

COMMIT;
