\set ON_ERROR_STOP on
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies p
    CROSS JOIN LATERAL unnest(p.roles) AS role_name
    WHERE p.schemaname = 'public'
      AND p.tablename IN ('digital_products','digital_orders','digital_order_deliveries')
      AND p.cmd = 'SELECT'
      AND p.permissive = 'PERMISSIVE'
      AND role_name::text = 'authenticated'
    GROUP BY p.tablename, role_name
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Overlapping permissive SELECT policies remain on digital commerce tables';
  END IF;
END $$;

INSERT INTO auth.users(id, email) VALUES
  ('00000000-0000-4000-8000-000000000201', 'digital-owner@example.test'),
  ('00000000-0000-4000-8000-000000000202', 'digital-other@example.test'),
  ('00000000-0000-4000-8000-000000000203', 'digital-manager@example.test');

INSERT INTO public.user_admin_roles(user_id, role_id)
SELECT '00000000-0000-4000-8000-000000000203', id
FROM public.admin_roles WHERE code = 'catalog_manager';

INSERT INTO public.digital_products(slug,title,category,display_price_toman,stock_available,stock_label,resale_approved,is_published,is_active)
VALUES
 ('rls-digital-public','RLS Public Product','software',120000,true,'موجود',true,true,true),
 ('rls-digital-draft','RLS Draft Product','software',NULL,false,'ناموجود',false,false,true);

INSERT INTO public.digital_orders(
 order_number,customer_id,digital_product_id,quantity,unit_price_toman,total_toman,status,idempotency_key
)
SELECT 'DIGITAL-RLS-OWNER','00000000-0000-4000-8000-000000000201',id,1,120000,120000,'delivered','digital-rls-owner'
FROM public.digital_products WHERE slug='rls-digital-public';

INSERT INTO public.digital_orders(
 order_number,customer_id,digital_product_id,quantity,unit_price_toman,total_toman,status,idempotency_key
)
SELECT 'DIGITAL-RLS-OTHER','00000000-0000-4000-8000-000000000202',id,1,120000,120000,'delivered','digital-rls-other'
FROM public.digital_products WHERE slug='rls-digital-public';

INSERT INTO public.digital_order_deliveries(digital_order_id,encrypted_payload,delivered_at)
SELECT id,'test-encrypted-payload',now()
FROM public.digital_orders WHERE order_number IN ('DIGITAL-RLS-OWNER','DIGITAL-RLS-OTHER');

SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$
BEGIN
 IF (SELECT count(*) FROM public.digital_products WHERE slug LIKE 'rls-digital-%') <> 1 THEN
   RAISE EXCEPTION 'Anonymous users must only read published, approved digital products';
 END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000201',true);
DO $$
BEGIN
 IF (SELECT count(*) FROM public.digital_products WHERE slug LIKE 'rls-digital-%') <> 1 THEN
   RAISE EXCEPTION 'Customers must not read unpublished digital products';
 END IF;
 IF (SELECT count(*) FROM public.digital_orders WHERE order_number LIKE 'DIGITAL-RLS-%') <> 1 THEN
   RAISE EXCEPTION 'Customers must only read their own digital orders';
 END IF;
 IF (SELECT count(*) FROM public.digital_order_deliveries) <> 1 THEN
   RAISE EXCEPTION 'Customers must only read their own delivered payload';
 END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000203',true);
DO $$
BEGIN
 IF (SELECT count(*) FROM public.digital_products WHERE slug LIKE 'rls-digital-%') <> 2 THEN
   RAISE EXCEPTION 'Catalog managers must read draft and published products';
 END IF;
 IF (SELECT count(*) FROM public.digital_orders WHERE order_number LIKE 'DIGITAL-RLS-%') <> 2 THEN
   RAISE EXCEPTION 'Catalog managers must read all digital orders';
 END IF;
 IF (SELECT count(*) FROM public.digital_order_deliveries) <> 2 THEN
   RAISE EXCEPTION 'Catalog managers must read all digital deliveries';
 END IF;
END $$;
RESET ROLE;

ROLLBACK;
