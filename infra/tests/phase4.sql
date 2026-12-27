\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
  public_wrapper_definer boolean;
  private_impl_definer boolean;
  add_cart_definer boolean;
  merge_cart_definer boolean;
BEGIN
  SELECT prosecdef INTO public_wrapper_definer
  FROM pg_proc WHERE oid = 'public.checkout_cart(uuid,text)'::regprocedure;
  SELECT prosecdef INTO private_impl_definer
  FROM pg_proc WHERE oid = 'app_private.checkout_cart_impl(uuid,text)'::regprocedure;
  SELECT prosecdef INTO add_cart_definer
  FROM pg_proc WHERE oid = 'public.add_cart_item(uuid,uuid,integer)'::regprocedure;
  SELECT prosecdef INTO merge_cart_definer
  FROM pg_proc WHERE oid = 'public.merge_guest_cart(jsonb,text)'::regprocedure;

  IF public_wrapper_definer IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Public checkout RPC must be SECURITY INVOKER';
  END IF;
  IF private_impl_definer IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Private checkout implementation must be SECURITY DEFINER';
  END IF;
  IF add_cart_definer IS DISTINCT FROM false OR merge_cart_definer IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Cart RPCs must remain SECURITY INVOKER';
  END IF;
  IF has_function_privilege('anon', 'public.add_cart_item(uuid,uuid,integer)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.merge_guest_cart(jsonb,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous role must not execute cart mutation functions';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'cart_merge_operations' AND c.relrowsecurity
  ) THEN
    RAISE EXCEPTION 'Cart merge idempotency table must have RLS enabled';
  END IF;
  IF has_function_privilege('anon', 'public.checkout_cart(uuid,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.set_default_address(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous role must not execute account mutation functions';
  END IF;
  IF has_table_privilege('authenticated', 'public.orders', 'INSERT')
     OR has_table_privilege('authenticated', 'public.order_items', 'INSERT')
     OR has_table_privilege('authenticated', 'public.stock_reservations', 'INSERT') THEN
    RAISE EXCEPTION 'Customer role must not write orders or inventory reservations directly';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'auth' AND c.relname = 'users'
      AND t.tgname = 'on_auth_user_created' AND NOT t.tgisinternal
  ) THEN
    RAISE EXCEPTION 'Auth user profile provisioning trigger is missing';
  END IF;
END $$;

INSERT INTO auth.users(id, email) VALUES
  ('00000000-0000-4000-8000-000000000101', 'phase4-owner@example.test'),
  ('00000000-0000-4000-8000-000000000102', 'phase4-other@example.test');

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = '00000000-0000-4000-8000-000000000101')
     OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = '00000000-0000-4000-8000-000000000102') THEN
    RAISE EXCEPTION 'Auth signup did not provision customer profiles';
  END IF;
END $$;

INSERT INTO public.brands(slug, name) VALUES ('phase4-brand', 'Phase 4 Test Brand');
INSERT INTO public.categories(slug, name) VALUES ('phase4-category', 'Phase 4 Test Category');
INSERT INTO public.products(slug, sku, name, brand, category, publication_status)
VALUES ('phase4-checkout-product', 'PHASE4-SKU', 'Phase 4 Checkout Product', 'Phase 4 Test Brand', 'Phase 4 Test Category', 'published');

INSERT INTO public.product_variants(product_id, sku, title)
SELECT id, 'PHASE4-VARIANT', 'Default' FROM public.products WHERE slug = 'phase4-checkout-product';
-- Duplicate title proves the merge refuses ambiguous variant labels.
INSERT INTO public.product_variants(product_id, sku, title)
SELECT id, 'PHASE4-VARIANT-ALT', 'Default' FROM public.products WHERE slug = 'phase4-checkout-product';

INSERT INTO public.inventory(variant_id, quantity_on_hand, quantity_reserved)
SELECT id, 5, 0 FROM public.product_variants WHERE sku = 'PHASE4-VARIANT';

INSERT INTO public.price_lists(name, is_active) VALUES ('Phase 4 test prices', true);
INSERT INTO public.product_prices(price_list_id, product_id, amount_toman)
SELECT pl.id, p.id, 120000
FROM public.price_lists pl CROSS JOIN public.products p
WHERE pl.name = 'Phase 4 test prices' AND p.slug = 'phase4-checkout-product';

INSERT INTO public.shipping_zones(name, province, city, is_active)
VALUES ('Phase 4 test zone', 'Test Province', 'Test City', true);
INSERT INTO public.shipping_methods(code, name, is_active)
VALUES ('phase4-test-shipping', 'Phase 4 Test Shipping', true);
INSERT INTO public.shipping_rates(zone_id, method_id, base_cost_toman)
SELECT z.id, m.id, 15000
FROM public.shipping_zones z CROSS JOIN public.shipping_methods m
WHERE z.name = 'Phase 4 test zone' AND m.code = 'phase4-test-shipping';

INSERT INTO public.addresses(user_id, recipient_name, phone, province, city, street_address, postal_code, is_default)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'Phase Four Owner', '09120000101', 'Test Province', 'Test City', 'Test Address 1', '1234567801', false),
  ('00000000-0000-4000-8000-000000000101', 'Phase Four Owner', '09120000101', 'Test Province', 'Test City', 'Test Address 2', '1234567802', false),
  ('00000000-0000-4000-8000-000000000102', 'Phase Four Other', '09120000102', 'Test Province', 'Test City', 'Other Address', '1234567803', false);

INSERT INTO public.carts(user_id, status)
VALUES ('00000000-0000-4000-8000-000000000101', 'active');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);

SELECT public.set_default_address(id)
FROM public.addresses
WHERE user_id = '00000000-0000-4000-8000-000000000101'
  AND street_address = 'Test Address 2';

SELECT 1 / CASE
  WHEN (SELECT count(*) FROM public.addresses WHERE user_id = '00000000-0000-4000-8000-000000000101' AND is_default) = 1
   AND (SELECT street_address FROM public.addresses WHERE user_id = '00000000-0000-4000-8000-000000000101' AND is_default) = 'Test Address 2'
  THEN 1 ELSE 0 END;

DO $cart_test$
DECLARE
  first_result jsonb;
  replay_result jsonb;
  final_quantity integer;
BEGIN
  -- Two concurrent-safe atomic additions must combine on the same cart line.
  PERFORM * FROM public.add_cart_item(
    (SELECT id FROM public.products WHERE slug = 'phase4-checkout-product'),
    (SELECT id FROM public.product_variants WHERE sku = 'PHASE4-VARIANT'),
    1
  );
  PERFORM * FROM public.add_cart_item(
    (SELECT id FROM public.products WHERE slug = 'phase4-checkout-product'),
    (SELECT id FROM public.product_variants WHERE sku = 'PHASE4-VARIANT'),
    1
  );

  first_result := public.merge_guest_cart(
    '[
      {"slug":"phase4-checkout-product","variant_sku":"PHASE4-VARIANT","variant_label":"Default","quantity":1},
      {"slug":"missing-phase4-product","variant_label":"Default","quantity":1},
      {"slug":"phase4-checkout-product","variant_label":"Default","quantity":1}
    ]'::jsonb,
    'phase4-guest-cart-merge-0001'
  );
  replay_result := public.merge_guest_cart(
    '[
      {"slug":"phase4-checkout-product","variant_sku":"PHASE4-VARIANT","variant_label":"Default","quantity":1},
      {"slug":"missing-phase4-product","variant_label":"Default","quantity":1},
      {"slug":"phase4-checkout-product","variant_label":"Default","quantity":1}
    ]'::jsonb,
    'phase4-guest-cart-merge-0001'
  );

  SELECT ci.quantity INTO final_quantity
  FROM public.cart_items ci
  JOIN public.carts ca ON ca.id = ci.cart_id
  JOIN public.product_variants pv ON pv.id = ci.variant_id
  WHERE ca.user_id = auth.uid() AND pv.sku = 'PHASE4-VARIANT';

  IF first_result->>'merged_count' <> '1' OR first_result->>'rejected_count' <> '2' THEN
    RAISE EXCEPTION 'Guest cart merge did not report exact, unavailable and ambiguous variants correctly: %', first_result;
  END IF;
  IF replay_result IS DISTINCT FROM first_result THEN
    RAISE EXCEPTION 'Guest cart merge idempotency replay changed its result';
  END IF;
  IF final_quantity <> 3 THEN
    RAISE EXCEPTION 'Atomic add + guest merge quantity expected 3, got %', final_quantity;
  END IF;
END $cart_test$;

DO $phase4_checkout$
DECLARE
  result record;
  repeated record;
  selected_address uuid;
BEGIN
  SELECT id INTO selected_address
  FROM public.addresses
  WHERE user_id = auth.uid() AND street_address = 'Test Address 2';

  SELECT * INTO result
  FROM public.checkout_cart(selected_address, 'phase4-test-000001');

  IF result.status <> 'pending_payment' OR result.total_toman <> 375000 THEN
    RAISE EXCEPTION 'Checkout returned incorrect status or authoritative total: %', row_to_json(result);
  END IF;

  SELECT * INTO repeated
  FROM public.checkout_cart(selected_address, 'phase4-test-000001');

  IF repeated.order_id <> result.order_id THEN
    RAISE EXCEPTION 'Checkout idempotency did not return the original order';
  END IF;

  BEGIN
    PERFORM * FROM public.checkout_cart(
      (SELECT id FROM public.addresses WHERE user_id = '00000000-0000-4000-8000-000000000102' LIMIT 1),
      'phase4-cross-user-address-0001'
    );
    RAISE EXCEPTION 'Checkout must reject another customer address';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%ADDRESS_NOT_FOUND%' THEN RAISE; END IF;
  END;
END $phase4_checkout$;

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);

DO $phase4_cart_rls$
BEGIN
  IF (SELECT count(*) FROM public.cart_merge_operations) <> 0 THEN
    RAISE EXCEPTION 'A second customer can read another customer cart merge operation';
  END IF;
  IF (SELECT count(*) FROM public.cart_items) <> 0 THEN
    RAISE EXCEPTION 'A second customer can read another customer cart item';
  END IF;
END $phase4_cart_rls$;

RESET ROLE;

UPDATE public.stock_reservations
SET expires_at = now() - interval '1 minute'
WHERE order_id = (SELECT id FROM public.orders WHERE idempotency_key = 'phase4-test-000001');

INSERT INTO public.carts(user_id, status)
VALUES ('00000000-0000-4000-8000-000000000102', 'active');

INSERT INTO public.cart_items(cart_id, product_id, variant_id, quantity)
SELECT c.id, p.id, v.id, 1
FROM public.carts c
JOIN public.products p ON p.slug = 'phase4-checkout-product'
JOIN public.product_variants v ON v.product_id = p.id AND v.sku = 'PHASE4-VARIANT'
WHERE c.user_id = '00000000-0000-4000-8000-000000000102';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);

DO $$
DECLARE
  selected_address uuid;
  result record;
BEGIN
  SELECT id INTO selected_address
  FROM public.addresses
  WHERE user_id = auth.uid();

  SELECT * INTO result
  FROM public.checkout_cart(selected_address, 'phase4-test-000002');

  IF result.status <> 'pending_payment' OR result.total_toman <> 135000 THEN
    RAISE EXCEPTION 'Second checkout returned incorrect result: %', row_to_json(result);
  END IF;
END $$;

RESET ROLE;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.stock_reservations WHERE order_id = (SELECT id FROM public.orders WHERE idempotency_key = 'phase4-test-000001') AND status = 'expired') <> 1 THEN
    RAISE EXCEPTION 'Expired reservation was not released';
  END IF;
  IF (SELECT quantity_reserved FROM public.inventory WHERE variant_id = (SELECT id FROM public.product_variants WHERE sku = 'PHASE4-VARIANT')) <> 1 THEN
    RAISE EXCEPTION 'Expired stock was not returned before the next reservation';
  END IF;
END $$;

RESET ROLE;

DO $$
DECLARE
  v_order_id uuid;
BEGIN
  SELECT id INTO v_order_id
  FROM public.orders
  WHERE idempotency_key = 'phase4-test-000001'
    AND customer_id = '00000000-0000-4000-8000-000000000101';

  IF v_order_id IS NULL THEN RAISE EXCEPTION 'Order was not persisted'; END IF;
  IF (SELECT count(*) FROM public.order_items WHERE order_id = v_order_id) <> 1 THEN
    RAISE EXCEPTION 'Order item snapshot missing';
  END IF;
  IF (SELECT count(*) FROM public.stock_reservations WHERE order_id = v_order_id AND status = 'expired' AND quantity = 3) <> 1 THEN
    RAISE EXCEPTION 'Inventory reservation was not created';
  END IF;
  IF (SELECT quantity_reserved FROM public.inventory WHERE variant_id = (SELECT id FROM public.product_variants WHERE sku = 'PHASE4-VARIANT')) <> 1 THEN
    RAISE EXCEPTION 'Expired reservation was not released before the second checkout';
  END IF;
  IF (SELECT status FROM public.carts WHERE user_id = '00000000-0000-4000-8000-000000000101') <> 'converted' THEN
    RAISE EXCEPTION 'Cart was not converted after checkout';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.cart_items ci
    JOIN public.carts c ON c.id = ci.cart_id
    WHERE c.user_id = '00000000-0000-4000-8000-000000000101'
  ) THEN
    RAISE EXCEPTION 'Converted cart items were not cleared';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
SELECT 1 / CASE WHEN count(*) = 0 THEN 1 ELSE 0 END
FROM public.orders
WHERE customer_id = '00000000-0000-4000-8000-000000000101';
RESET ROLE;

ROLLBACK;
