-- NOVA digital products and Bunny supplier integration.
-- Public catalogue fields are separated from supplier costs and provider credentials.
BEGIN;

CREATE TABLE IF NOT EXISTS public.digital_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,118}[a-z0-9]$'),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 2 AND 180),
  summary text,
  description text,
  category text NOT NULL DEFAULT 'other' CHECK (category IN ('vpn','software','subscription','gift-card','other')),
  duration_label text,
  delivery_type text NOT NULL DEFAULT 'code' CHECK (delivery_type IN ('code','license-key','manual','account')),
  display_price_toman bigint CHECK (display_price_toman IS NULL OR display_price_toman > 0),
  stock_available boolean NOT NULL DEFAULT false,
  stock_label text NOT NULL DEFAULT 'نامشخص',
  resale_approved boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.digital_provider_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  digital_product_id uuid NOT NULL UNIQUE REFERENCES public.digital_products(id) ON DELETE CASCADE,
  provider_code text NOT NULL DEFAULT 'bunny' CHECK (provider_code = 'bunny'),
  provider_product_id text NOT NULL,
  wholesale_price_usd numeric(12,4) NOT NULL CHECK (wholesale_price_usd >= 0),
  stock_count integer CHECK (stock_count IS NULL OR stock_count >= 0),
  stock_unlimited boolean NOT NULL DEFAULT false,
  warranty_info text,
  eligibility_status text NOT NULL DEFAULT 'pending' CHECK (eligibility_status IN ('pending','approved','rejected')),
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider_code, provider_product_id)
);

CREATE TABLE IF NOT EXISTS public.digital_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  digital_product_id uuid NOT NULL REFERENCES public.digital_products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  unit_price_toman bigint NOT NULL CHECK (unit_price_toman > 0),
  total_toman bigint NOT NULL CHECK (total_toman = unit_price_toman * quantity),
  status text NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN ('awaiting_payment','paid','fulfillment_pending','fulfilling','delivered','failed','cancelled','refunded')),
  payment_provider text,
  payment_reference text,
  idempotency_key text NOT NULL,
  provider_order_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.digital_order_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  digital_order_id uuid NOT NULL UNIQUE REFERENCES public.digital_orders(id) ON DELETE RESTRICT,
  encrypted_payload text NOT NULL,
  encryption_version smallint NOT NULL DEFAULT 1,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.digital_provider_sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_code text NOT NULL DEFAULT 'bunny' CHECK (provider_code = 'bunny'),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  products_seen integer NOT NULL DEFAULT 0 CHECK (products_seen >= 0),
  products_updated integer NOT NULL DEFAULT 0 CHECK (products_updated >= 0),
  status text NOT NULL CHECK (status IN ('succeeded','failed')),
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS digital_products_public_idx
  ON public.digital_products (category, updated_at DESC)
  WHERE is_active AND is_published AND resale_approved;

CREATE INDEX IF NOT EXISTS digital_orders_customer_idx
  ON public.digital_orders (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS digital_provider_sync_created_idx
  ON public.digital_provider_sync_runs (created_at DESC);

DROP TRIGGER IF EXISTS digital_products_set_updated_at ON public.digital_products;
CREATE TRIGGER digital_products_set_updated_at
  BEFORE UPDATE ON public.digital_products
  FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();

DROP TRIGGER IF EXISTS digital_provider_products_set_updated_at ON public.digital_provider_products;
CREATE TRIGGER digital_provider_products_set_updated_at
  BEFORE UPDATE ON public.digital_provider_products
  FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();

DROP TRIGGER IF EXISTS digital_orders_set_updated_at ON public.digital_orders;
CREATE TRIGGER digital_orders_set_updated_at
  BEFORE UPDATE ON public.digital_orders
  FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();

ALTER TABLE public.digital_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_provider_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_order_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_provider_sync_runs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION app_private.is_digital_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.user_admin_roles uar
    JOIN public.admin_roles ar ON ar.id = uar.role_id
    WHERE uar.user_id = auth.uid()
      AND ar.code IN ('catalog_manager','administrator','super_administrator')
  );
$$;

REVOKE ALL ON FUNCTION app_private.is_digital_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.is_digital_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_digital_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, app_private
AS $$
  SELECT auth.uid() IS NOT NULL AND app_private.is_digital_admin();
$$;

REVOKE ALL ON FUNCTION public.is_digital_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_digital_admin() TO authenticated;

INSERT INTO public.admin_roles (code, name)
VALUES
  ('catalog_manager','مدیر کاتالوگ'),
  ('administrator','مدیر سامانه'),
  ('super_administrator','مدیر ارشد سامانه')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.admin_permissions (code, description)
VALUES
  ('digital.catalog.read','مشاهده کاتالوگ دیجیتال و وضعیت تأمین‌کننده'),
  ('digital.catalog.manage','مدیریت محصولات دیجیتال و قیمت فروش'),
  ('digital.provider.sync','همگام‌سازی محصولات و موجودی Bunny'),
  ('digital.orders.manage','مدیریت سفارش‌های دیجیتال')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.admin_roles r
CROSS JOIN public.admin_permissions p
WHERE
  (r.code IN ('catalog_manager','administrator','super_administrator')
    AND p.code IN ('digital.catalog.read','digital.catalog.manage','digital.provider.sync'))
  OR (r.code IN ('administrator','super_administrator') AND p.code = 'digital.orders.manage')
ON CONFLICT DO NOTHING;

GRANT SELECT ON public.digital_products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.digital_products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.digital_provider_products TO authenticated;
GRANT SELECT ON public.digital_orders, public.digital_order_deliveries TO authenticated;
GRANT SELECT, INSERT ON public.digital_provider_sync_runs TO authenticated;

CREATE POLICY digital_products_public_read ON public.digital_products
  FOR SELECT TO anon, authenticated
  USING (is_active AND is_published AND resale_approved);
CREATE POLICY digital_products_admin_all ON public.digital_products
  FOR ALL TO authenticated
  USING (app_private.is_digital_admin())
  WITH CHECK (app_private.is_digital_admin());

CREATE POLICY digital_provider_products_admin_all ON public.digital_provider_products
  FOR ALL TO authenticated
  USING (app_private.is_digital_admin())
  WITH CHECK (app_private.is_digital_admin());

CREATE POLICY digital_orders_customer_read ON public.digital_orders
  FOR SELECT TO authenticated USING (customer_id = (SELECT auth.uid()));
CREATE POLICY digital_orders_admin_read ON public.digital_orders
  FOR SELECT TO authenticated USING (app_private.is_digital_admin());

CREATE POLICY digital_deliveries_customer_read ON public.digital_order_deliveries
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.digital_orders o
    WHERE o.id = digital_order_id AND o.customer_id = (SELECT auth.uid())
      AND o.status = 'delivered'
  ));
CREATE POLICY digital_deliveries_admin_read ON public.digital_order_deliveries
  FOR SELECT TO authenticated USING (app_private.is_digital_admin());

CREATE POLICY digital_provider_sync_admin_read ON public.digital_provider_sync_runs
  FOR SELECT TO authenticated USING (app_private.is_digital_admin());
CREATE POLICY digital_provider_sync_admin_insert ON public.digital_provider_sync_runs
  FOR INSERT TO authenticated WITH CHECK (app_private.is_digital_admin());

COMMIT;