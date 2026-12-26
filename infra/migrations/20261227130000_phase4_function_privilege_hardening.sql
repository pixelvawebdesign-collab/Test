-- Phase 4 security follow-up: keep privileged checkout implementation outside the exposed API schema.
BEGIN;

ALTER FUNCTION public.set_default_address(uuid) SECURITY INVOKER;
ALTER FUNCTION public.set_default_address(uuid) SET search_path = pg_catalog, public, auth;

ALTER FUNCTION public.checkout_cart(uuid, text) SET SCHEMA app_private;
ALTER FUNCTION app_private.checkout_cart(uuid, text) RENAME TO checkout_cart_impl;

REVOKE ALL ON FUNCTION app_private.checkout_cart_impl(uuid, text) FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA app_private TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.checkout_cart_impl(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.checkout_cart(
  p_address_id uuid,
  p_idempotency_key text
)
RETURNS TABLE(order_id uuid, order_number text, status text, total_toman bigint)
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog, public, app_private
AS $$
  SELECT * FROM app_private.checkout_cart_impl(p_address_id, p_idempotency_key);
$$;

REVOKE ALL ON FUNCTION public.checkout_cart(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkout_cart(uuid, text) TO authenticated;

COMMIT;
