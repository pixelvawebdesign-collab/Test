-- Phase 4: serialize checkout price/stock validation and reserve stock for 15 minutes.
-- Expired reservations are released lazily at the next checkout; payment lifecycle automation follows in phase 5.
BEGIN;

CREATE OR REPLACE FUNCTION app_private.checkout_cart_impl(
  p_address_id uuid,
  p_idempotency_key text
)
RETURNS TABLE(order_id uuid, order_number text, status text, total_toman bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_address public.addresses%ROWTYPE;
  v_cart public.carts%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_order_id uuid;
  v_order_number text;
  v_subtotal bigint := 0;
  v_shipping bigint;
  v_free_shipping_threshold bigint;
  v_total bigint;
  v_price bigint;
  v_available integer;
  v_item record;
  v_email text;
  v_zone_id uuid;
  v_reservation record;
  v_customer_snapshot jsonb;
  v_address_snapshot jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000';
  END IF;

  IF p_idempotency_key IS NULL OR p_idempotency_key !~ '^[A-Za-z0-9._:-]{16,128}$' THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY' USING ERRCODE = '22023';
  END IF;

  SELECT o.id, o.order_number, o.status, o.total_toman
    INTO order_id, order_number, status, total_toman
  FROM public.orders o
  WHERE o.customer_id = v_user_id AND o.idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN NEXT;
    RETURN;
  END IF;

  FOR v_reservation IN
    SELECT sr.id, sr.variant_id, sr.quantity
    FROM public.stock_reservations sr
    WHERE sr.status = 'active' AND sr.expires_at <= now()
    FOR UPDATE
  LOOP
    UPDATE public.inventory
    SET quantity_reserved = GREATEST(0, quantity_reserved - v_reservation.quantity),
        updated_at = now()
    WHERE variant_id = v_reservation.variant_id;
    UPDATE public.stock_reservations
    SET status = 'expired', updated_at = now()
    WHERE id = v_reservation.id;
  END LOOP;

  SELECT * INTO v_address
  FROM public.addresses
  WHERE id = p_address_id AND user_id = v_user_id
  FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ADDRESS_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_cart
  FROM public.carts c
  WHERE c.user_id = v_user_id AND c.status = 'active'
  FOR UPDATE OF c;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.cart_items WHERE cart_id = v_cart.id) THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id;
  SELECT email INTO v_email FROM auth.users WHERE id = v_user_id;
  v_customer_snapshot := jsonb_build_object(
    'user_id', v_user_id,
    'email', v_email,
    'display_name', v_profile.display_name,
    'phone_e164', v_profile.phone_e164
  );
  v_address_snapshot := jsonb_build_object(
    'recipient_name', v_address.recipient_name,
    'phone', v_address.phone,
    'province', v_address.province,
    'city', v_address.city,
    'street_address', v_address.street_address,
    'postal_code', v_address.postal_code,
    'delivery_instructions', v_address.delivery_instructions
  );

  FOR v_item IN
    SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
           p.name, p.slug, p.brand, p.category, p.sku AS product_sku,
           v.title AS variant_title, v.sku AS variant_sku
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id AND p.publication_status = 'published'
    JOIN public.product_variants v ON v.id = ci.variant_id
      AND v.product_id = ci.product_id AND v.is_active
    WHERE ci.cart_id = v_cart.id
    ORDER BY ci.created_at, ci.id
  LOOP
    SELECT pp.amount_toman INTO v_price
    FROM public.product_prices pp
    JOIN public.price_lists pl ON pl.id = pp.price_list_id AND pl.is_active
    WHERE (pp.variant_id = v_item.variant_id OR pp.product_id = v_item.product_id)
      AND (pl.starts_at IS NULL OR pl.starts_at <= now())
      AND (pl.ends_at IS NULL OR pl.ends_at > now())
      AND (pp.starts_at IS NULL OR pp.starts_at <= now())
      AND (pp.ends_at IS NULL OR pp.ends_at > now())
    ORDER BY (pp.variant_id IS NOT NULL) DESC,
      COALESCE(pp.starts_at, pl.starts_at, '-infinity'::timestamptz) DESC,
      pp.created_at DESC
    LIMIT 1
    FOR SHARE OF pp, pl;

    IF v_price IS NULL OR v_price <= 0 THEN
      RAISE EXCEPTION 'PRICE_UNAVAILABLE' USING ERRCODE = 'P0001';
    END IF;

    SELECT (i.quantity_on_hand - i.quantity_reserved)
      INTO v_available
    FROM public.inventory i
    WHERE i.variant_id = v_item.variant_id
    FOR UPDATE;

    IF v_available IS NULL OR v_available < v_item.quantity THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK' USING ERRCODE = 'P0001';
    END IF;

    v_subtotal := v_subtotal + (v_price * v_item.quantity);
  END LOOP;

  SELECT z.id, r.base_cost_toman, r.free_shipping_threshold_toman
    INTO v_zone_id, v_shipping, v_free_shipping_threshold
  FROM public.shipping_zones z
  JOIN public.shipping_rates r ON r.zone_id = z.id
  JOIN public.shipping_methods m ON m.id = r.method_id AND m.is_active
  WHERE z.is_active
    AND (z.province IS NULL OR z.province = v_address.province)
    AND (z.city IS NULL OR z.city = v_address.city)
  ORDER BY (z.city IS NOT NULL) DESC, (z.province IS NOT NULL) DESC, r.base_cost_toman ASC
  LIMIT 1
  FOR SHARE OF z, r, m;

  IF v_shipping IS NULL THEN
    RAISE EXCEPTION 'SHIPPING_UNAVAILABLE' USING ERRCODE = 'P0001';
  END IF;

  IF v_free_shipping_threshold IS NOT NULL AND v_subtotal >= v_free_shipping_threshold THEN
    v_shipping := 0;
  END IF;

  v_total := v_subtotal + v_shipping;
  v_order_number := 'NOVA-' || to_char(now() AT TIME ZONE 'UTC', 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  INSERT INTO public.orders (
    order_number, customer_id, status, customer_snapshot, address_snapshot,
    subtotal_toman, discount_toman, shipping_toman, total_toman, currency, idempotency_key
  ) VALUES (
    v_order_number, v_user_id, 'pending_payment', v_customer_snapshot, v_address_snapshot,
    v_subtotal, 0, v_shipping, v_total, 'IRR_TOMAN', p_idempotency_key
  ) RETURNING id INTO v_order_id;

  FOR v_item IN
    SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
           p.name, p.slug, p.brand, p.category, p.sku AS product_sku,
           v.title AS variant_title, v.sku AS variant_sku
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id AND p.publication_status = 'published'
    JOIN public.product_variants v ON v.id = ci.variant_id
      AND v.product_id = ci.product_id AND v.is_active
    WHERE ci.cart_id = v_cart.id
    ORDER BY ci.created_at, ci.id
  LOOP
    SELECT pp.amount_toman INTO v_price
    FROM public.product_prices pp
    JOIN public.price_lists pl ON pl.id = pp.price_list_id AND pl.is_active
    WHERE (pp.variant_id = v_item.variant_id OR pp.product_id = v_item.product_id)
      AND (pl.starts_at IS NULL OR pl.starts_at <= now())
      AND (pl.ends_at IS NULL OR pl.ends_at > now())
      AND (pp.starts_at IS NULL OR pp.starts_at <= now())
      AND (pp.ends_at IS NULL OR pp.ends_at > now())
    ORDER BY (pp.variant_id IS NOT NULL) DESC,
      COALESCE(pp.starts_at, pl.starts_at, '-infinity'::timestamptz) DESC,
      pp.created_at DESC
    LIMIT 1;

    UPDATE public.inventory
    SET quantity_reserved = quantity_reserved + v_item.quantity, updated_at = now()
    WHERE variant_id = v_item.variant_id;

    INSERT INTO public.stock_reservations(cart_id, variant_id, order_id, quantity, status, expires_at)
    VALUES (v_cart.id, v_item.variant_id, v_order_id, v_item.quantity, 'active', now() + interval '15 minutes');

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, sku_snapshot, product_snapshot,
      quantity, unit_price_toman, discount_toman, line_total_toman, currency
    ) VALUES (
      v_order_id, v_item.product_id, v_item.variant_id,
      COALESCE(v_item.variant_sku, v_item.product_sku, v_item.slug),
      jsonb_build_object(
        'name', v_item.name, 'slug', v_item.slug, 'brand', v_item.brand,
        'category', v_item.category, 'variant', v_item.variant_title
      ),
      v_item.quantity, v_price, 0, v_price * v_item.quantity, 'IRR_TOMAN'
    );
  END LOOP;

  INSERT INTO public.order_status_history(order_id, from_status, to_status, actor_id, note)
  VALUES (v_order_id, NULL, 'pending_payment', v_user_id, 'Order created by customer checkout');

  UPDATE public.carts SET status = 'converted', updated_at = now() WHERE id = v_cart.id;
  DELETE FROM public.cart_items WHERE cart_id = v_cart.id;

  order_id := v_order_id;
  order_number := v_order_number;
  status := 'pending_payment';
  total_toman := v_total;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION app_private.checkout_cart_impl(uuid, text) FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA app_private TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.checkout_cart_impl(uuid, text) TO authenticated;

COMMIT;
