-- Consolidate overlapping digital SELECT policies without weakening customer isolation.
BEGIN;

DROP POLICY IF EXISTS digital_products_admin_all ON public.digital_products;
DROP POLICY IF EXISTS digital_products_public_read ON public.digital_products;

CREATE POLICY digital_products_public_read ON public.digital_products
  FOR SELECT TO anon
  USING (is_active AND is_published AND resale_approved);

CREATE POLICY digital_products_authenticated_read ON public.digital_products
  FOR SELECT TO authenticated
  USING (
    app_private.is_digital_admin()
    OR (is_active AND is_published AND resale_approved)
  );

CREATE POLICY digital_products_admin_insert ON public.digital_products
  FOR INSERT TO authenticated
  WITH CHECK (app_private.is_digital_admin());

CREATE POLICY digital_products_admin_update ON public.digital_products
  FOR UPDATE TO authenticated
  USING (app_private.is_digital_admin())
  WITH CHECK (app_private.is_digital_admin());

CREATE POLICY digital_products_admin_delete ON public.digital_products
  FOR DELETE TO authenticated
  USING (app_private.is_digital_admin());

DROP POLICY IF EXISTS digital_orders_customer_read ON public.digital_orders;
DROP POLICY IF EXISTS digital_orders_admin_read ON public.digital_orders;
CREATE POLICY digital_orders_customer_admin_read ON public.digital_orders
  FOR SELECT TO authenticated
  USING (customer_id = (SELECT auth.uid()) OR app_private.is_digital_admin());

DROP POLICY IF EXISTS digital_deliveries_customer_read ON public.digital_order_deliveries;
DROP POLICY IF EXISTS digital_deliveries_admin_read ON public.digital_order_deliveries;
CREATE POLICY digital_deliveries_customer_admin_read ON public.digital_order_deliveries
  FOR SELECT TO authenticated
  USING (
    app_private.is_digital_admin()
    OR EXISTS (
      SELECT 1 FROM public.digital_orders o
      WHERE o.id = digital_order_id
        AND o.customer_id = (SELECT auth.uid())
        AND o.status = 'delivered'
    )
  );

COMMIT;
