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

-- Preserve the existing bucket identifier to avoid breaking any earlier references.
-- Public bucket reads are intentional for storefront media; writes stay admin-only.
DO $storage$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'product-media P',
      'product-media P',
      TRUE,
      52428800,
      ARRAY[
        'image/jpeg', 'image/png', 'image/webp', 'image/avif',
        'model/gltf-binary', 'model/gltf+json'
      ]::text[]
    )
    ON CONFLICT (id) DO UPDATE SET
      public = TRUE,
      file_size_limit = 52428800,
      allowed_mime_types = EXCLUDED.allowed_mime_types;
  END IF;

  IF to_regclass('storage.objects') IS NOT NULL THEN
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    GRANT SELECT, INSERT, DELETE ON TABLE storage.objects TO authenticated;

    EXECUTE 'DROP POLICY IF EXISTS nova_product_asset_admin_select ON storage.objects';
    EXECUTE $policy$
      CREATE POLICY nova_product_asset_admin_select
        ON storage.objects FOR SELECT TO authenticated
        USING (
          bucket_id = 'product-media P'
          AND (storage.foldername(name))[1] = 'products'
          AND (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          AND (storage.foldername(name))[3] IN ('images', 'models')
          AND app_private.has_admin_permission('catalog.products.read')
        )
    $policy$;

    EXECUTE 'DROP POLICY IF EXISTS nova_product_asset_admin_insert ON storage.objects';
    EXECUTE $policy$
      CREATE POLICY nova_product_asset_admin_insert
        ON storage.objects FOR INSERT TO authenticated
        WITH CHECK (
          bucket_id = 'product-media P'
          AND (storage.foldername(name))[1] = 'products'
          AND (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          AND (storage.foldername(name))[3] IN ('images', 'models')
          AND app_private.has_admin_permission('catalog.products.manage')
          AND EXISTS (
            SELECT 1 FROM public.products p
            WHERE p.id::text = (storage.foldername(name))[2]
          )
        )
    $policy$;

    EXECUTE 'DROP POLICY IF EXISTS nova_product_asset_admin_delete ON storage.objects';
    EXECUTE $policy$
      CREATE POLICY nova_product_asset_admin_delete
        ON storage.objects FOR DELETE TO authenticated
        USING (
          bucket_id = 'product-media P'
          AND (storage.foldername(name))[1] = 'products'
          AND (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
          AND (storage.foldername(name))[3] IN ('images', 'models')
          AND app_private.has_admin_permission('catalog.products.manage')
        )
    $policy$;
  END IF;
END;
$storage$;

COMMIT;
