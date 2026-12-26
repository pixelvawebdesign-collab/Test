-- NOVA phase 1 hardening: correlate cart-item product checks and index FK paths.
-- This migration is additive and safe for an empty staging database.
BEGIN;

DROP POLICY IF EXISTS cart_items_insert_own ON public.cart_items;
CREATE POLICY cart_items_insert_own ON public.cart_items FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id
        AND c.user_id = (SELECT auth.uid())
        AND c.status = 'active'
    )
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = cart_items.product_id
        AND p.publication_status = 'published'
    )
    AND EXISTS (
      SELECT 1 FROM public.product_variants v
      WHERE v.id = cart_items.variant_id
        AND v.product_id = cart_items.product_id
        AND v.is_active
    )
  );

DROP POLICY IF EXISTS cart_items_update_own ON public.cart_items;
CREATE POLICY cart_items_update_own ON public.cart_items FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id
        AND c.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id
        AND c.user_id = (SELECT auth.uid())
        AND c.status = 'active'
    )
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = cart_items.product_id
        AND p.publication_status = 'published'
    )
    AND EXISTS (
      SELECT 1 FROM public.product_variants v
      WHERE v.id = cart_items.variant_id
        AND v.product_id = cart_items.product_id
        AND v.is_active
    )
  );

-- Index foreign-key columns used by joins, ownership checks and cascades.
CREATE INDEX IF NOT EXISTS admin_role_permissions_permission_idx ON public.admin_role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS cart_items_product_idx ON public.cart_items(product_id);
CREATE INDEX IF NOT EXISTS cart_items_variant_idx ON public.cart_items(variant_id);
CREATE INDEX IF NOT EXISTS cart_items_variant_product_idx ON public.cart_items(variant_id, product_id);
CREATE INDEX IF NOT EXISTS categories_parent_idx ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS discount_redemptions_discount_idx ON public.discount_redemptions(discount_id);
CREATE INDEX IF NOT EXISTS discount_redemptions_order_idx ON public.discount_redemptions(order_id);
CREATE INDEX IF NOT EXISTS discount_redemptions_user_idx ON public.discount_redemptions(user_id);
CREATE INDEX IF NOT EXISTS notification_delivery_template_idx ON public.notification_delivery_attempts(template_id);
CREATE INDEX IF NOT EXISTS order_items_product_idx ON public.order_items(product_id);
CREATE INDEX IF NOT EXISTS order_items_variant_idx ON public.order_items(variant_id);
CREATE INDEX IF NOT EXISTS order_items_variant_product_idx ON public.order_items(variant_id, product_id);
CREATE INDEX IF NOT EXISTS order_status_history_order_idx ON public.order_status_history(order_id);
CREATE INDEX IF NOT EXISTS product_attributes_variant_idx ON public.product_attributes(variant_id);
CREATE INDEX IF NOT EXISTS product_attributes_variant_product_idx ON public.product_attributes(variant_id, product_id);
CREATE INDEX IF NOT EXISTS product_prices_product_idx ON public.product_prices(product_id);
CREATE INDEX IF NOT EXISTS product_prices_variant_idx ON public.product_prices(variant_id);
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products(category_id);
CREATE INDEX IF NOT EXISTS refunds_payment_idx ON public.refunds(payment_id);
CREATE INDEX IF NOT EXISTS shipments_method_idx ON public.shipments(method_id);
CREATE INDEX IF NOT EXISTS shipping_rates_method_idx ON public.shipping_rates(method_id);
CREATE INDEX IF NOT EXISTS stock_reservations_cart_idx ON public.stock_reservations(cart_id);
CREATE INDEX IF NOT EXISTS stock_reservations_order_idx ON public.stock_reservations(order_id);
CREATE INDEX IF NOT EXISTS stock_reservations_variant_idx ON public.stock_reservations(variant_id);
CREATE INDEX IF NOT EXISTS user_admin_roles_granted_by_idx ON public.user_admin_roles(granted_by);
CREATE INDEX IF NOT EXISTS user_admin_roles_role_idx ON public.user_admin_roles(role_id);

COMMIT;
