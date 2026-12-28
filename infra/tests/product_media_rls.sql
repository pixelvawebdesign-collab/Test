\set ON_ERROR_STOP on
BEGIN;

INSERT INTO auth.users(id, email)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'nova-media-admin@example.invalid'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'nova-media-customer@example.invalid')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles(id, display_name)
VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'NOVA Media Admin')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_admin_roles(user_id, role_id)
SELECT 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', id
FROM public.admin_roles
WHERE code = 'catalog_manager'
ON CONFLICT DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_admin_roles WHERE user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') THEN
    RAISE EXCEPTION 'catalog_manager role was not seeded';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
DO $$
BEGIN
  BEGIN
    INSERT INTO storage.objects(bucket_id, name)
    VALUES ('product-media P', 'products/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/cccccccc-cccc-4ccc-8ccc-cccccccccccc.png');
    RAISE EXCEPTION 'ordinary customer unexpectedly uploaded product media';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
INSERT INTO public.products(slug, name, brand, category, source_url)
VALUES ('nova-media-rls-test', 'محصول آزمایشی رسانه', 'NOVA Test', 'case', 'https://manufacturer.example/product')
RETURNING id \gset product_

INSERT INTO public.product_media(product_id, storage_key, source_url, alt_text, verification_status, sort_order)
VALUES (:'product_id', 'products/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/cccccccc-cccc-4ccc-8ccc-cccccccccccc.png',
        'https://manufacturer.example/image', 'تصویر آزمایشی', 'pending', 0)
RETURNING id \gset media_

INSERT INTO public.media_sources(product_media_id, source_type, source_url, source_name, license_name)
VALUES (:'media_id', 'manufacturer', 'https://manufacturer.example/image', 'Manufacturer', 'Written permission');

INSERT INTO storage.objects(bucket_id, name)
VALUES ('product-media P', 'products/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/cccccccc-cccc-4ccc-8ccc-cccccccccccc.png');

-- Pending media must remain hidden from public readers.
RESET ROLE;
SET LOCAL ROLE anon;
SET LOCAL request.jwt.claim.sub = '';
DO $$
DECLARE visible_count integer;
BEGIN
  SELECT count(*) INTO visible_count FROM public.product_media
  WHERE storage_key = 'products/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/cccccccc-cccc-4ccc-8ccc-cccccccccccc.png';
  IF visible_count <> 0 THEN RAISE EXCEPTION 'pending media was publicly visible'; END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

-- A catalog manager may review and verify the source-backed media.
UPDATE public.product_media SET verification_status = 'verified' WHERE id = :'media_id';
UPDATE public.media_sources SET verified_at = now() WHERE product_media_id = :'media_id';
UPDATE public.products SET publication_status = 'published' WHERE id = :'product_id';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.product_media_audit_events WHERE product_media_id IN (SELECT id FROM public.product_media WHERE storage_key = 'products/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/cccccccc-cccc-4ccc-8ccc-cccccccccccc.png') AND action IN ('created','verified')) THEN
    RAISE EXCEPTION 'product media audit events were not recorded';
  END IF;
END $$;
RESET ROLE;

-- Public readers see only verified media attached to published products.
SET LOCAL ROLE anon;
SET LOCAL request.jwt.claim.sub = '';
DO $$
DECLARE visible_count integer;
BEGIN
  SELECT count(*) INTO visible_count
  FROM public.product_media
  WHERE storage_key = 'products/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/cccccccc-cccc-4ccc-8ccc-cccccccccccc.png';
  IF visible_count <> 1 THEN
    RAISE EXCEPTION 'verified media for a published product was not publicly readable';
  END IF;
END $$;
RESET ROLE;

ROLLBACK;
