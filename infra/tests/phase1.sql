\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE missing_tables text;
DECLARE unprotected_tables text;
BEGIN
  SELECT string_agg(expected.name, ', ')
  INTO missing_tables
  FROM unnest(ARRAY[
    'brands','categories','products','product_variants','product_attributes','product_specifications',
    'product_media','media_sources','device_models','accessory_compatibility','compatibility_evidence',
    'profiles','addresses','customer_preferences','carts','cart_items','inventory','inventory_movements',
    'stock_reservations','price_lists','product_prices','discounts','discount_redemptions',
    'shipping_zones','shipping_methods','shipping_rates','shipments','shipment_events',
    'orders','order_items','order_status_history','payments','payment_events','refunds',
    'admin_roles','admin_permissions','admin_role_permissions','user_admin_roles','audit_logs',
    'notification_templates','notification_events','notification_delivery_attempts'
  ]) AS expected(name)
  WHERE NOT EXISTS (
    SELECT 1 FROM information_schema.tables t
    WHERE t.table_schema = 'public' AND t.table_name = expected.name AND t.table_type = 'BASE TABLE'
  );

  IF missing_tables IS NOT NULL THEN
    RAISE EXCEPTION 'Missing expected NOVA tables: %', missing_tables;
  END IF;

  SELECT string_agg(c.relname, ', ')
  INTO unprotected_tables
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity;

  IF unprotected_tables IS NOT NULL THEN
    RAISE EXCEPTION 'RLS disabled on public tables: %', unprotected_tables;
  END IF;

  IF to_regclass('public.products_search_trgm_idx') IS NULL
     OR to_regclass('public.device_models_search_trgm_idx') IS NULL THEN
    RAISE EXCEPTION 'Persian partial-search trigram index missing';
  END IF;

  IF has_table_privilege('anon', 'public.product_prices', 'SELECT') THEN
    RAISE EXCEPTION 'Anonymous role must not read price-management tables directly';
  END IF;
END $$;

-- Cart policy must correlate the selected variant with the outer cart item.
DO $phase1_hardening$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'cart_items'
      AND policyname = 'cart_items_insert_own'
      AND with_check LIKE '%v.product_id = cart_items.product_id%'
  ) THEN
    RAISE EXCEPTION 'Cart insert policy does not correlate variant to outer product';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'cart_items'
      AND policyname = 'cart_items_update_own'
      AND with_check LIKE '%v.product_id = cart_items.product_id%'
  ) THEN
    RAISE EXCEPTION 'Cart update policy does not correlate variant to outer product';
  END IF;

  IF (SELECT count(*) FROM pg_indexes
      WHERE schemaname = 'public'
        AND indexname IN (
          'admin_role_permissions_permission_idx','cart_items_product_idx','cart_items_variant_idx',
          'cart_items_variant_product_idx','categories_parent_idx','discount_redemptions_discount_idx',
          'discount_redemptions_order_idx','discount_redemptions_user_idx','notification_delivery_template_idx',
          'order_items_product_idx','order_items_variant_idx','order_items_variant_product_idx',
          'order_status_history_order_idx','product_attributes_variant_idx',
          'product_attributes_variant_product_idx','product_prices_product_idx','product_prices_variant_idx',
          'products_category_idx','refunds_payment_idx','shipments_method_idx','shipping_rates_method_idx',
          'stock_reservations_cart_idx','stock_reservations_order_idx','stock_reservations_variant_idx',
          'user_admin_roles_granted_by_idx','user_admin_roles_role_idx'
        )) <> 26 THEN
    RAISE EXCEPTION 'Expected phase-1 foreign-key support indexes are incomplete';
  END IF;
END $phase1_hardening$;

-- Persian/Arabic character and digit normalization.
SELECT 1 / CASE
  WHEN app_private.normalize_persian_search('كیف‌ ١٢٣') = 'کیف 123' THEN 1
  ELSE 0
END;

-- Ephemeral fixtures are rolled back; no real catalog or customer data is seeded.
INSERT INTO auth.users(id) VALUES
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

INSERT INTO public.profiles(id, display_name) VALUES
  ('00000000-0000-4000-8000-000000000001', 'RLS test owner'),
  ('00000000-0000-4000-8000-000000000002', 'RLS test other')\nON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name;

INSERT INTO public.brands(slug, name) VALUES ('phase1-test-brand', 'Phase 1 Test Brand');
INSERT INTO public.categories(slug, name) VALUES ('phase1-test-category', 'Phase 1 Test Category');

INSERT INTO public.products(slug, name, brand, category, publication_status)
VALUES
  ('phase1-published-test', 'Published test fixture', 'Phase 1 Test Brand', 'Phase 1 Test Category', 'published'),
  ('phase1-draft-test', 'Draft test fixture', 'Phase 1 Test Brand', 'Phase 1 Test Category', 'draft');

INSERT INTO public.product_variants(product_id, sku, title)
SELECT id, 'phase1-published-sku', 'Default' FROM public.products WHERE slug = 'phase1-published-test';
INSERT INTO public.product_variants(product_id, sku, title)
SELECT id, 'phase1-draft-sku', 'Default' FROM public.products WHERE slug = 'phase1-draft-test';

INSERT INTO public.carts(user_id, status) VALUES
  ('00000000-0000-4000-8000-000000000001', 'active'),
  ('00000000-0000-4000-8000-000000000002', 'active');

INSERT INTO public.addresses(user_id, recipient_name, phone, province, city, street_address, postal_code)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'Test owner', '09120000001', 'Test', 'Test', 'Test street', '1234567890'),
  ('00000000-0000-4000-8000-000000000002', 'Other user', '09120000002', 'Test', 'Test', 'Other street', '1234567891');

SET LOCAL ROLE anon;
SELECT 1 / CASE WHEN count(*) = 1 THEN 1 ELSE 0 END
FROM public.products WHERE slug IN ('phase1-published-test', 'phase1-draft-test');
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
SELECT 1 / CASE WHEN count(*) = 1 THEN 1 ELSE 0 END
FROM public.profiles
WHERE id IN ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');
SELECT 1 / CASE WHEN count(*) = 1 THEN 1 ELSE 0 END
FROM public.addresses
WHERE user_id IN ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');

DO $$
DECLARE affected integer;
BEGIN
  BEGIN
    INSERT INTO public.cart_items(cart_id, product_id, variant_id, quantity)
    SELECT c.id, p.id, v.id, 1
    FROM public.carts c
    JOIN public.products p ON p.slug = 'phase1-draft-test'
    JOIN public.product_variants v ON v.product_id = p.id
    WHERE c.user_id = '00000000-0000-4000-8000-000000000001';
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected > 0 THEN
      RAISE EXCEPTION 'Draft products must not be added to customer carts';
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    INSERT INTO public.cart_items(cart_id, product_id, variant_id, quantity)
    SELECT c.id, p.id, v.id, 1
    FROM public.carts c
    JOIN public.products p ON p.slug = 'phase1-published-test'
    JOIN public.product_variants v ON v.product_id = p.id
    WHERE c.user_id = '00000000-0000-4000-8000-000000000002';
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected > 0 THEN
      RAISE EXCEPTION 'Customers must not write into another customer cart';
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;

INSERT INTO public.cart_items(cart_id, product_id, variant_id, quantity)
SELECT c.id, p.id, v.id, 1
FROM public.carts c
JOIN public.products p ON p.slug = 'phase1-published-test'
JOIN public.product_variants v ON v.product_id = p.id
WHERE c.user_id = '00000000-0000-4000-8000-000000000001';

SELECT 1 / CASE WHEN count(*) = 1 THEN 1 ELSE 0 END
FROM public.cart_items ci
JOIN public.carts c ON c.id = ci.cart_id
WHERE c.user_id = '00000000-0000-4000-8000-000000000001';

RESET ROLE;

ROLLBACK;
