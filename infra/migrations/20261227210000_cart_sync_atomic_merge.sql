-- Atomic account-cart writes and idempotent guest-cart migration.
-- Guest entries are resolved by published product slug plus exact variant SKU/title.
-- Unmatched entries are reported to the client and must remain in local storage.
BEGIN;

CREATE TABLE IF NOT EXISTS public.cart_merge_operations (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idempotency_key text NOT NULL CHECK (idempotency_key ~ '^[A-Za-z0-9._:-]{16,128}$'),
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS cart_merge_operations_created_at_idx
  ON public.cart_merge_operations(created_at);
ALTER TABLE public.cart_merge_operations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cart_merge_operations FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.cart_merge_operations TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.cart_merge_operations TO authenticated;
DROP POLICY IF EXISTS cart_merge_operations_select_own ON public.cart_merge_operations;
CREATE POLICY cart_merge_operations_select_own ON public.cart_merge_operations
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS cart_merge_operations_insert_own ON public.cart_merge_operations;
CREATE POLICY cart_merge_operations_insert_own ON public.cart_merge_operations
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS cart_merge_operations_update_own ON public.cart_merge_operations;
CREATE POLICY cart_merge_operations_update_own ON public.cart_merge_operations
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.add_cart_item(
  p_product_id uuid,
  p_variant_id uuid,
  p_quantity integer
)
RETURNS SETOF public.cart_items
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 99 THEN RAISE EXCEPTION 'INVALID_QUANTITY'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.products p
    JOIN public.product_variants v ON v.product_id = p.id
    WHERE p.id = p_product_id AND p.publication_status = 'published'
      AND v.id = p_variant_id AND v.is_active
  ) THEN RAISE EXCEPTION 'PRODUCT_VARIANT_UNAVAILABLE'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));
  SELECT c.id INTO v_cart_id FROM public.carts c
    WHERE c.user_id = v_user_id AND c.status = 'active' FOR UPDATE;
  IF v_cart_id IS NULL THEN
    INSERT INTO public.carts(user_id, status) VALUES (v_user_id, 'active') RETURNING id INTO v_cart_id;
  END IF;

  RETURN QUERY
    INSERT INTO public.cart_items(cart_id, product_id, variant_id, quantity)
    VALUES (v_cart_id, p_product_id, p_variant_id, p_quantity)
    ON CONFLICT (cart_id, variant_id)
    DO UPDATE SET quantity = LEAST(99, cart_items.quantity + EXCLUDED.quantity), updated_at = now()
    RETURNING *;
END;
$$;
REVOKE ALL ON FUNCTION public.add_cart_item(uuid, uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_cart_item(uuid, uuid, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.merge_guest_cart(
  p_items jsonb,
  p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_existing jsonb;
  v_cart_id uuid;
  v_item jsonb;
  v_product_id uuid;
  v_variant_id uuid;
  v_quantity integer;
  v_key text;
  v_label text;
  v_slug text;
  v_results jsonb := '[]'::jsonb;
  v_merged integer := 0;
  v_rejected integer := 0;
  v_index integer := 0;
  v_variant_matches integer := 0;
  v_inserted integer;
  v_result jsonb;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  IF p_idempotency_key IS NULL OR p_idempotency_key !~ '^[A-Za-z0-9._:-]{16,128}$' THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'INVALID_CART_ITEMS';
  END IF;

  INSERT INTO public.cart_merge_operations(user_id, idempotency_key)
  VALUES (v_user_id, p_idempotency_key)
  ON CONFLICT (user_id, idempotency_key) DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN
    SELECT o.result INTO v_existing FROM public.cart_merge_operations o
      WHERE o.user_id = v_user_id AND o.idempotency_key = p_idempotency_key;
    IF v_existing IS NOT NULL THEN RETURN v_existing; END IF;
    RAISE EXCEPTION 'MERGE_ALREADY_PROCESSING';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_index := v_index + 1;
    v_slug := v_item->>'slug';
    v_key := nullif(v_item->>'variant_sku', '');
    v_label := nullif(v_item->>'variant_label', '');
    v_quantity := CASE
      WHEN length(coalesce(v_item->>'quantity', '')) <= 2 AND coalesce(v_item->>'quantity', '') ~ '^\d+$'
      THEN (v_item->>'quantity')::integer ELSE 0 END;
    v_product_id := NULL;
    v_variant_id := NULL;

    IF v_slug IS NOT NULL
       AND v_slug ~ '^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$'
       AND v_quantity BETWEEN 1 AND 99 THEN
      SELECT p.id INTO v_product_id FROM public.products p
        WHERE p.slug = v_slug AND p.publication_status = 'published' LIMIT 1;
    END IF;

    IF v_product_id IS NOT NULL THEN
      IF v_key IS NOT NULL THEN
        SELECT v.id INTO v_variant_id FROM public.product_variants v
          WHERE v.product_id = v_product_id AND v.is_active AND v.sku = v_key LIMIT 1;
      END IF;
      IF v_variant_id IS NULL AND v_label IS NOT NULL THEN
        SELECT count(*), (array_agg(v.id ORDER BY v.created_at ASC))[1]
          INTO v_variant_matches, v_variant_id
          FROM public.product_variants v
          WHERE v.product_id = v_product_id AND v.is_active
            AND lower(btrim(v.title)) = lower(btrim(v_label));
        IF v_variant_matches <> 1 THEN v_variant_id := NULL; END IF;
      END IF;
      IF v_variant_id IS NULL AND v_key IS NULL AND v_label IS NULL THEN
        SELECT v.id INTO v_variant_id FROM public.product_variants v
          WHERE v.product_id = v_product_id AND v.is_active
          ORDER BY v.created_at ASC LIMIT 1;
        IF (SELECT count(*) FROM public.product_variants v
            WHERE v.product_id = v_product_id AND v.is_active) <> 1 THEN
          v_variant_id := NULL;
        END IF;
      END IF;
    END IF;

    IF v_product_id IS NOT NULL AND v_variant_id IS NOT NULL THEN
      IF v_cart_id IS NULL THEN
        SELECT c.id INTO v_cart_id FROM public.carts c
          WHERE c.user_id = v_user_id AND c.status = 'active' FOR UPDATE;
        IF v_cart_id IS NULL THEN
          INSERT INTO public.carts(user_id, status) VALUES (v_user_id, 'active') RETURNING id INTO v_cart_id;
        END IF;
      END IF;
      INSERT INTO public.cart_items(cart_id, product_id, variant_id, quantity)
      VALUES (v_cart_id, v_product_id, v_variant_id, v_quantity)
      ON CONFLICT (cart_id, variant_id)
      DO UPDATE SET quantity = LEAST(99, cart_items.quantity + EXCLUDED.quantity), updated_at = now();
      v_merged := v_merged + 1;
      v_results := v_results || jsonb_build_array(jsonb_build_object('index', v_index - 1, 'status', 'merged'));
    ELSE
      v_rejected := v_rejected + 1;
      v_results := v_results || jsonb_build_array(jsonb_build_object(
        'index', v_index - 1,
        'status', 'rejected',
        'reason', CASE
          WHEN v_quantity NOT BETWEEN 1 AND 99 THEN 'invalid_quantity'
          WHEN v_product_id IS NULL THEN 'product_unavailable'
          ELSE 'variant_unmatched'
        END
      ));
    END IF;
  END LOOP;

  v_result := jsonb_build_object('merged_count', v_merged, 'rejected_count', v_rejected, 'results', v_results);
  UPDATE public.cart_merge_operations SET result = v_result
    WHERE user_id = v_user_id AND idempotency_key = p_idempotency_key;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.merge_guest_cart(jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merge_guest_cart(jsonb, text) TO authenticated;

COMMIT;
