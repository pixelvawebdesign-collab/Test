\set ON_ERROR_STOP on
BEGIN;

INSERT INTO auth.users(id, email) VALUES
  ('00000000-0000-4000-8000-000000000401', 'assets-customer@example.test'),
  ('00000000-0000-4000-8000-000000000402', 'assets-manager@example.test');

INSERT INTO public.user_admin_roles(user_id, role_id)
SELECT '00000000-0000-4000-8000-000000000402', id
FROM public.admin_roles WHERE code = 'catalog_manager';

INSERT INTO public.products(slug, name, brand, category, publication_status)
VALUES ('product-assets-rls-test', 'Product Assets RLS Test', 'NOVA', 'accessories', 'published');

INSERT INTO public.product_media(product_id, storage_key, alt_text, verification_status, sort_order)
SELECT id, 'products/' || id::text || '/images/pending.png', 'Pending image', 'pending', 0
FROM public.products WHERE slug = 'product-assets-rls-test';
INSERT INTO public.product_media(product_id, storage_key, alt_text, verification_status, sort_order)
SELECT id, 'products/' || id::text || '/images/verified.png', 'Verified image', 'verified', 1
FROM public.products WHERE slug = 'product-assets-rls-test';

INSERT INTO public.product_3d_models(
  product_id, storage_key, source_url, license, accuracy, model_format, verification_status, file_size_bytes
)
SELECT id, 'products/' || id::text || '/models/pending.glb',
  'https://models.example/source', 'CC BY 4.0', 'exact', 'glb', 'pending', 1024
FROM public.products WHERE slug = 'product-assets-rls-test';

INSERT INTO public.product_3d_models(
  product_id, external_url, source_url, license, accuracy, model_format, verification_status
)
SELECT id, 'https://cdn.example/verified.glb', 'https://models.example/source',
  'CC BY 4.0', 'exact', 'glb', 'verified'
FROM public.products WHERE slug = 'product-assets-rls-test'
ON CONFLICT (product_id) DO UPDATE SET
  storage_key = NULL,
  external_url = EXCLUDED.external_url,
  verification_status = 'verified';

SET LOCAL ROLE anon;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.product_media WHERE alt_text IN ('Pending image', 'Verified image')) <> 1 THEN
    RAISE EXCEPTION 'Public users must only read verified media for published products';
  END IF;
  IF (SELECT count(*) FROM public.product_3d_models) <> 1 THEN
    RAISE EXCEPTION 'Public users must only read verified 3D models for published products';
  END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000401', true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.product_media WHERE alt_text IN ('Pending image', 'Verified image')) <> 1 THEN
    RAISE EXCEPTION 'Ordinary customers must not read pending product images';
  END IF;
  IF (SELECT count(*) FROM public.product_3d_models) <> 1 THEN
    RAISE EXCEPTION 'Ordinary customers must not read pending 3D models';
  END IF;
  BEGIN
    INSERT INTO storage.objects(bucket_id, name, owner_id)
    SELECT 'product-media P', 'products/' || id::text || '/images/customer.png',
      '00000000-0000-4000-8000-000000000401'
    FROM public.products WHERE slug = 'product-assets-rls-test';
    RAISE EXCEPTION 'Non-admin users must not upload product assets';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000402', true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.product_media WHERE alt_text IN ('Pending image', 'Verified image')) <> 2 THEN
    RAISE EXCEPTION 'Catalog managers must be able to review pending and verified images';
  END IF;
  IF (SELECT count(*) FROM public.product_3d_models) <> 1 THEN
    RAISE EXCEPTION 'Catalog managers must be able to read the pending 3D model record';
  END IF;
END $$;

DO $debug$
DECLARE v_product_id uuid;
DECLARE v_folders text[];
BEGIN
  SELECT id INTO v_product_id FROM public.products WHERE slug = 'product-assets-rls-test';
  v_folders := storage.foldername('products/' || v_product_id::text || '/models/manager.glb');
  IF NOT app_private.has_admin_permission('catalog.products.manage') THEN
    RAISE EXCEPTION 'Catalog manager fixture is missing catalog.products.manage';
  END IF;
  IF v_folders <> ARRAY['products', v_product_id::text, 'models']::text[] THEN
    RAISE EXCEPTION 'Unexpected Storage foldername result: %', v_folders;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.products WHERE id = v_product_id) THEN
    RAISE EXCEPTION 'Catalog manager cannot see the owning product';
  END IF;
  IF NOT (
    'product-media P' = 'product-media P'
    AND (v_folders)[1] = 'products'
    AND (v_folders)[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}
END
$debug$;
INSERT INTO storage.objects(bucket_id, name, owner_id)
SELECT 'product-media P', 'products/' || id::text || '/models/manager.glb',
  '00000000-0000-4000-8000-000000000402'
FROM public.products WHERE slug = 'product-assets-rls-test';

UPDATE public.product_media
SET verification_status = 'verified'
WHERE alt_text = 'Pending image';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id = 'product-media P' AND name LIKE 'products/%/models/manager.glb'
  ) THEN
    RAISE EXCEPTION 'Catalog managers must be able to upload into scoped product folders';
  END IF;
  IF (SELECT verification_status FROM public.product_media WHERE alt_text = 'Pending image') <> 'verified' THEN
    RAISE EXCEPTION 'Catalog managers must be able to approve product images';
  END IF;
END $$;
RESET ROLE;

ROLLBACK;

    AND (v_folders)[3] IN ('images', 'models')
    AND app_private.has_admin_permission('catalog.products.manage')
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id::text = (v_folders)[2])
  ) THEN
    RAISE EXCEPTION 'Storage upload policy expression evaluates to false: folder=%, uuid_check=%, product_check=%', v_folders, ((v_folders)[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}
END
$debug$;
INSERT INTO storage.objects(bucket_id, name, owner_id)
SELECT 'product-media P', 'products/' || id::text || '/models/manager.glb',
  '00000000-0000-4000-8000-000000000402'
FROM public.products WHERE slug = 'product-assets-rls-test';

UPDATE public.product_media
SET verification_status = 'verified'
WHERE alt_text = 'Pending image';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id = 'product-media P' AND name LIKE 'products/%/models/manager.glb'
  ) THEN
    RAISE EXCEPTION 'Catalog managers must be able to upload into scoped product folders';
  END IF;
  IF (SELECT verification_status FROM public.product_media WHERE alt_text = 'Pending image') <> 'verified' THEN
    RAISE EXCEPTION 'Catalog managers must be able to approve product images';
  END IF;
END $$;
RESET ROLE;

ROLLBACK;
), EXISTS (SELECT 1 FROM public.products p WHERE p.id::text = (v_folders)[2]);
  END IF;
  RAISE NOTICE 'Storage upload policy: manager permission %, folders %, bucket %, grants %', app_private.has_admin_permission('catalog.products.manage'), v_folders, EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'product-media P'), has_table_privilege(current_user, 'storage.objects', 'INSERT');
  RAISE NOTICE 'Storage INSERT policies: %', (SELECT string_agg(policyname || ': ' || coalesce(with_check, ''), ' | ') FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND cmd = 'INSERT');
END
$debug$;
INSERT INTO storage.objects(bucket_id, name, owner_id)
SELECT 'product-media P', 'products/' || id::text || '/models/manager.glb',
  '00000000-0000-4000-8000-000000000402'
FROM public.products WHERE slug = 'product-assets-rls-test';

UPDATE public.product_media
SET verification_status = 'verified'
WHERE alt_text = 'Pending image';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id = 'product-media P' AND name LIKE 'products/%/models/manager.glb'
  ) THEN
    RAISE EXCEPTION 'Catalog managers must be able to upload into scoped product folders';
  END IF;
  IF (SELECT verification_status FROM public.product_media WHERE alt_text = 'Pending image') <> 'verified' THEN
    RAISE EXCEPTION 'Catalog managers must be able to approve product images';
  END IF;
END $$;
RESET ROLE;

ROLLBACK;
