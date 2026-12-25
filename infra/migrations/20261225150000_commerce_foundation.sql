-- NOVA commerce foundation: additive schema for all commerce domains.
-- Apply only after the complete migration chain passes against an isolated PostgreSQL 17 database.
-- Existing catalog records and the existing Storage bucket are preserved.
BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE SCHEMA IF NOT EXISTS app_private;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

REVOKE ALL ON SCHEMA app_private FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION app_private.normalize_persian_search(input_text text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
RETURNS NULL ON NULL INPUT
SET search_path = pg_catalog
AS $$
  SELECT btrim(
    regexp_replace(
      translate(
        replace(input_text, chr(8204), ''),
        'يىك٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹',
        'ییک01234567890123456789'
      ),
      '[[:space:]]+', ' ', 'g'
    )
  );
$$;
REVOKE ALL ON FUNCTION app_private.normalize_persian_search(text) FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA app_private TO service_role;
GRANT EXECUTE ON FUNCTION app_private.normalize_persian_search(text) TO service_role;

CREATE OR REPLACE FUNCTION app_private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION app_private.set_updated_at() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION app_private.reject_immutable_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS $$
BEGIN
  RAISE EXCEPTION 'IMMUTABLE_RECORD: this record is append-only'
    USING ERRCODE = '55000';
END;
$$;
REVOKE ALL ON FUNCTION app_private.reject_immutable_mutation() FROM PUBLIC, anon, authenticated;

-- Catalog normalization: retain legacy text columns while introducing relational keys.
CREATE TABLE IF NOT EXISTS public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  website_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(name)) > 0),
  search_normalized text GENERATED ALWAYS AS (app_private.normalize_persian_search(lower(name || ' ' || coalesce(description, '')))) STORED
);

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(name)) > 0),
  search_normalized text GENERATED ALWAYS AS (app_private.normalize_persian_search(lower(name || ' ' || coalesce(description, '')))) STORED
);

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS brand_id uuid REFERENCES public.brands(id) ON DELETE RESTRICT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS search_normalized text
  GENERATED ALWAYS AS (app_private.normalize_persian_search(lower(coalesce(name, '') || ' ' || coalesce(brand, '') || ' ' || coalesce(category, '') || ' ' || coalesce(sku, '') || ' ' || coalesce(model_name, '') || ' ' || coalesce(description, '')))) STORED;

ALTER TABLE public.device_models ADD COLUMN IF NOT EXISTS search_normalized text
  GENERATED ALWAYS AS (app_private.normalize_persian_search(lower(manufacturer || ' ' || family || ' ' || marketing_name || ' ' || model_number || ' ' || coalesce(region, '')))) STORED;

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  sku text NOT NULL UNIQUE,
  title text NOT NULL,
  option_values jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(option_values) = 'object'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(sku)) > 0),
  CHECK (length(btrim(title)) > 0),
  UNIQUE (id, product_id)
);

CREATE TABLE IF NOT EXISTS public.product_attributes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  name text NOT NULL,
  value text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(name)) > 0),
  FOREIGN KEY (variant_id, product_id) REFERENCES public.product_variants(id, product_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.product_specifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name text NOT NULL,
  value text NOT NULL,
  unit text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(name)) > 0)
);

CREATE TABLE IF NOT EXISTS public.media_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_media_id uuid NOT NULL REFERENCES public.product_media(id) ON DELETE RESTRICT,
  source_type text NOT NULL CHECK (source_type IN ('manufacturer', 'licensed', 'retailer', 'user_supplied', 'other')),
  source_url text NOT NULL,
  source_name text,
  license_name text,
  attribution text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(source_url)) > 0)
);

CREATE TABLE IF NOT EXISTS public.compatibility_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  compatibility_id uuid NOT NULL REFERENCES public.accessory_compatibility(id) ON DELETE RESTRICT,
  evidence_type text NOT NULL CHECK (evidence_type IN ('manufacturer_spec', 'manufacturer_page', 'official_document', 'physical_test', 'other')),
  evidence_url text NOT NULL,
  source_name text,
  reviewed_at timestamptz,
  reviewer_id uuid,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(evidence_url)) > 0)
);

-- Customer identity and delivery data.
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  phone_e164 text UNIQUE CHECK (phone_e164 IS NULL OR phone_e164 ~ '^[+]989[0-9]{9}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_name text NOT NULL,
  phone text NOT NULL CHECK (phone ~ '^09[0-9]{9}$'),
  province text NOT NULL,
  city text NOT NULL,
  street_address text NOT NULL,
  postal_code text NOT NULL CHECK (postal_code ~ '^[0-9]{10}$'),
  delivery_instructions text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(recipient_name)) > 0),
  CHECK (length(btrim(street_address)) > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS addresses_one_default_per_user
  ON public.addresses(user_id) WHERE is_default;

CREATE TABLE IF NOT EXISTS public.customer_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Cart and SKU-level inventory.
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_token_hash bytea UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'converted', 'abandoned', 'expired')),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((user_id IS NOT NULL) <> (guest_token_hash IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS carts_one_active_per_customer
  ON public.carts(user_id) WHERE user_id IS NOT NULL AND status = 'active';

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, variant_id),
  FOREIGN KEY (variant_id, product_id) REFERENCES public.product_variants(id, product_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.inventory (
  variant_id uuid PRIMARY KEY REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  quantity_on_hand integer NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  quantity_reserved integer NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (quantity_reserved <= quantity_on_hand)
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  movement_type text NOT NULL CHECK (movement_type IN ('receipt', 'sale', 'reservation', 'release', 'adjustment', 'return', 'damage')),
  quantity_delta integer NOT NULL CHECK (quantity_delta <> 0),
  reference_type text,
  reference_id uuid,
  note text,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid REFERENCES public.carts(id) ON DELETE SET NULL,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  order_id uuid,
  quantity integer NOT NULL CHECK (quantity > 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'consumed', 'released', 'expired')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Server-authoritative prices and promotions; all money is integer Toman.
CREATE TABLE IF NOT EXISTS public.price_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.product_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  price_list_id uuid NOT NULL REFERENCES public.price_lists(id) ON DELETE RESTRICT,
  product_id uuid REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  amount_toman bigint NOT NULL CHECK (amount_toman >= 0),
  compare_at_toman bigint CHECK (compare_at_toman IS NULL OR compare_at_toman >= amount_toman),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((product_id IS NOT NULL) <> (variant_id IS NOT NULL)),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS product_prices_product_unique
  ON public.product_prices(price_list_id, product_id) WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS product_prices_variant_unique
  ON public.product_prices(price_list_id, variant_id) WHERE variant_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed_toman')),
  value bigint NOT NULL CHECK (value > 0),
  minimum_order_toman bigint NOT NULL DEFAULT 0 CHECK (minimum_order_toman >= 0),
  maximum_discount_toman bigint CHECK (maximum_discount_toman IS NULL OR maximum_discount_toman >= 0),
  max_redemptions integer CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  per_customer_limit integer CHECK (per_customer_limit IS NULL OR per_customer_limit > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percentage' OR value <= 100),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.discount_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  discount_id uuid NOT NULL REFERENCES public.discounts(id) ON DELETE RESTRICT,
  user_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  order_id uuid,
  discount_toman bigint NOT NULL CHECK (discount_toman >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Shipping configuration and fulfillment.
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  province text,
  city text,
  postal_prefix text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipping_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  provider_code text,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipping_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id uuid NOT NULL REFERENCES public.shipping_zones(id) ON DELETE RESTRICT,
  method_id uuid NOT NULL REFERENCES public.shipping_methods(id) ON DELETE RESTRICT,
  base_cost_toman bigint NOT NULL CHECK (base_cost_toman >= 0),
  free_shipping_threshold_toman bigint CHECK (free_shipping_threshold_toman IS NULL OR free_shipping_threshold_toman >= 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (zone_id, method_id)
);

-- Orders preserve immutable customer, address, product and financial snapshots.
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  guest_email text,
  guest_phone text CHECK (guest_phone IS NULL OR guest_phone ~ '^09[0-9]{9}$'),
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'paid', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'payment_failed', 'refunded', 'partially_refunded')),
  customer_snapshot jsonb NOT NULL CHECK (jsonb_typeof(customer_snapshot) = 'object'),
  address_snapshot jsonb NOT NULL CHECK (jsonb_typeof(address_snapshot) = 'object'),
  subtotal_toman bigint NOT NULL CHECK (subtotal_toman >= 0),
  discount_toman bigint NOT NULL DEFAULT 0 CHECK (discount_toman >= 0),
  shipping_toman bigint NOT NULL DEFAULT 0 CHECK (shipping_toman >= 0),
  total_toman bigint NOT NULL CHECK (total_toman >= 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_toman <= subtotal_toman),
  CHECK (total_toman = subtotal_toman - discount_toman + shipping_toman),
  CHECK ((customer_id IS NOT NULL) OR (guest_email IS NOT NULL OR guest_phone IS NOT NULL))
);

ALTER TABLE public.stock_reservations
  ADD CONSTRAINT stock_reservations_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE RESTRICT;
ALTER TABLE public.discount_redemptions
  ADD CONSTRAINT discount_redemptions_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE RESTRICT;

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  sku_snapshot text NOT NULL,
  product_snapshot jsonb NOT NULL CHECK (jsonb_typeof(product_snapshot) = 'object'),
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_toman bigint NOT NULL CHECK (unit_price_toman >= 0),
  discount_toman bigint NOT NULL DEFAULT 0 CHECK (discount_toman >= 0),
  line_total_toman bigint NOT NULL CHECK (line_total_toman >= 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_toman <= unit_price_toman * quantity),
  CHECK (line_total_toman = (unit_price_toman * quantity) - discount_toman),
  FOREIGN KEY (variant_id, product_id) REFERENCES public.product_variants(id, product_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  from_status text,
  to_status text NOT NULL,
  actor_id uuid,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  provider text NOT NULL,
  provider_reference text,
  authority_reference text,
  amount_toman bigint NOT NULL CHECK (amount_toman > 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'requires_action', 'succeeded', 'failed', 'cancelled', 'expired', 'partially_refunded', 'refunded')),
  idempotency_key text NOT NULL UNIQUE,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  provider_event_id text,
  event_type text NOT NULL,
  payload_redacted jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload_redacted) = 'object'),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (payment_id, provider_event_id)
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  provider_refund_reference text,
  amount_toman bigint NOT NULL CHECK (amount_toman > 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  method_id uuid REFERENCES public.shipping_methods(id) ON DELETE RESTRICT,
  provider_code text,
  tracking_number text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'label_created', 'in_transit', 'delivered', 'failed', 'returned')),
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE RESTRICT,
  event_code text NOT NULL,
  description text,
  occurred_at timestamptz NOT NULL,
  payload_redacted jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload_redacted) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Authorization is maintained outside user-editable metadata.
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code IN ('support', 'catalog_manager', 'inventory_manager', 'order_manager', 'administrator', 'super_administrator')),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_role_permissions (
  role_id uuid NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.admin_permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.user_admin_roles (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.admin_roles(id) ON DELETE RESTRICT,
  granted_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  request_id text,
  ip_hash text,
  before_state_redacted jsonb,
  after_state_redacted jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Notification templates and append-only delivery/event records.
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('sms', 'email', 'in_app')),
  locale text NOT NULL DEFAULT 'fa-IR',
  version integer NOT NULL CHECK (version > 0),
  subject_template text,
  body_template text NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_type, channel, locale, version)
);

CREATE TABLE IF NOT EXISTS public.notification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_key text NOT NULL UNIQUE,
  event_type text NOT NULL,
  payload_redacted jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload_redacted) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.notification_events(id) ON DELETE RESTRICT,
  template_id uuid REFERENCES public.notification_templates(id) ON DELETE RESTRICT,
  channel text NOT NULL CHECK (channel IN ('sms', 'email', 'in_app')),
  provider_code text,
  destination_hash text,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'failed', 'retrying')),
  attempt_number integer NOT NULL DEFAULT 1 CHECK (attempt_number > 0),
  provider_reference text,
  error_code text,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, channel, attempt_number)
);

-- Operational indexes.
CREATE INDEX IF NOT EXISTS products_search_trgm_idx ON public.products USING gin (search_normalized extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS brands_search_trgm_idx ON public.brands USING gin (search_normalized extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS categories_search_trgm_idx ON public.categories USING gin (search_normalized extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS device_models_search_trgm_idx ON public.device_models USING gin (search_normalized extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS products_brand_category_idx ON public.products(brand_id, category_id);
CREATE INDEX IF NOT EXISTS variants_product_active_idx ON public.product_variants(product_id) WHERE is_active;
CREATE INDEX IF NOT EXISTS product_attributes_product_order_idx ON public.product_attributes(product_id, sort_order);
CREATE INDEX IF NOT EXISTS product_specs_product_order_idx ON public.product_specifications(product_id, sort_order);
CREATE INDEX IF NOT EXISTS media_sources_media_idx ON public.media_sources(product_media_id);
CREATE INDEX IF NOT EXISTS compatibility_evidence_compat_idx ON public.compatibility_evidence(compatibility_id, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS cart_items_cart_idx ON public.cart_items(cart_id);
CREATE INDEX IF NOT EXISTS inventory_movements_variant_created_idx ON public.inventory_movements(variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS stock_reservations_expiry_idx ON public.stock_reservations(expires_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS product_prices_lookup_idx ON public.product_prices(price_list_id, product_id, variant_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS discounts_active_window_idx ON public.discounts(code, starts_at, ends_at) WHERE is_active;
CREATE INDEX IF NOT EXISTS orders_customer_created_idx ON public.orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS payments_order_created_idx ON public.payments(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_events_unprocessed_idx ON public.payment_events(created_at) WHERE processed_at IS NULL;
CREATE INDEX IF NOT EXISTS shipments_order_idx ON public.shipments(order_id);
CREATE INDEX IF NOT EXISTS shipment_events_shipment_time_idx ON public.shipment_events(shipment_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_resource_created_idx ON public.audit_logs(resource_type, resource_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notification_events_user_created_idx ON public.notification_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notification_delivery_status_idx ON public.notification_delivery_attempts(status, attempted_at);

-- Updated-at triggers.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'brands','categories','products','product_variants','addresses','customer_preferences',
    'carts','cart_items','inventory','stock_reservations','price_lists','discounts',
    'shipping_zones','shipping_methods','shipping_rates','orders','payments','refunds','shipments'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at()', t);
  END LOOP;
END $$;

-- Historical facts and snapshots are append-only.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'inventory_movements','order_items','order_status_history','payment_events',
    'shipment_events','audit_logs','notification_events','notification_delivery_attempts'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS reject_immutable_mutation ON public.%I', t);
    EXECUTE format('CREATE TRIGGER reject_immutable_mutation BEFORE UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION app_private.reject_immutable_mutation()', t);
  END LOOP;
END $$;

-- RLS is enabled on every public domain table. No broad default policies.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'brands','categories','products','product_variants','product_attributes','product_specifications',
    'media_sources','compatibility_evidence','product_media','device_models','accessory_compatibility',
    'profiles','addresses','customer_preferences','carts','cart_items','inventory','inventory_movements',
    'stock_reservations','price_lists','product_prices','discounts','discount_redemptions',
    'shipping_zones','shipping_methods','shipping_rates','orders','order_items','order_status_history',
    'payments','payment_events','refunds','shipments','shipment_events','admin_roles','admin_permissions',
    'admin_role_permissions','user_admin_roles','audit_logs','notification_templates','notification_events',
    'notification_delivery_attempts'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Revoke browser access first; then explicitly grant only intended operations.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

GRANT SELECT ON public.brands, public.categories, public.products, public.product_variants,
  public.product_attributes, public.product_specifications, public.product_media,
  public.device_models, public.accessory_compatibility TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses, public.customer_preferences, public.carts, public.cart_items TO authenticated;
GRANT SELECT ON public.orders, public.order_items, public.order_status_history,
  public.payments, public.refunds, public.shipments, public.shipment_events,
  public.notification_events TO authenticated;

-- Public catalogue policies.
CREATE POLICY brands_public_active ON public.brands FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY categories_public_active ON public.categories FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY variants_public_active ON public.product_variants FOR SELECT TO anon, authenticated
  USING (is_active AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'));
CREATE POLICY attributes_public_catalog ON public.product_attributes FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'));
CREATE POLICY specifications_public_catalog ON public.product_specifications FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'));

-- Existing catalogue policies remain in force; tighten product media and compatibility.
DROP POLICY IF EXISTS "Public can read verified media for published products" ON public.product_media;
CREATE POLICY product_media_verified_public ON public.product_media FOR SELECT TO anon, authenticated
  USING (verification_status = 'verified' AND EXISTS (
    SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'
  ));

-- Customer ownership policies; no user-controlled role/permission writes.
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY addresses_select_own ON public.addresses FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY addresses_insert_own ON public.addresses FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY addresses_update_own ON public.addresses FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY addresses_delete_own ON public.addresses FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY preferences_select_own ON public.customer_preferences FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY preferences_insert_own ON public.customer_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY preferences_update_own ON public.customer_preferences FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY carts_select_own ON public.carts FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY carts_insert_own ON public.carts FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()) AND guest_token_hash IS NULL);
CREATE POLICY carts_update_own ON public.carts FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()) AND guest_token_hash IS NULL);
CREATE POLICY carts_delete_own ON public.carts FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY cart_items_select_own ON public.cart_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY cart_items_insert_own ON public.cart_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY cart_items_update_own ON public.cart_items FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY cart_items_delete_own ON public.cart_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));

CREATE POLICY orders_select_own ON public.orders FOR SELECT TO authenticated USING (customer_id = (SELECT auth.uid()));
CREATE POLICY order_items_select_own ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY order_history_select_own ON public.order_status_history FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY payments_select_own ON public.payments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY refunds_select_own ON public.refunds FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.payments p JOIN public.orders o ON o.id = p.order_id
    WHERE p.id = payment_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY shipments_select_own ON public.shipments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY shipment_events_select_own ON public.shipment_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.shipments s JOIN public.orders o ON o.id = s.order_id
    WHERE s.id = shipment_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY notifications_select_own ON public.notification_events FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- No browser grants or policies for inventory, prices, discounts, payments events,
-- stock reservations, admin RBAC, audit records, templates or delivery attempts.

COMMIT;
),
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_name text NOT NULL,
  phone text NOT NULL CHECK (phone ~ '^09[0-9]{9}$'),
  province text NOT NULL,
  city text NOT NULL,
  street_address text NOT NULL,
  postal_code text NOT NULL CHECK (postal_code ~ '^[0-9]{10}$'),
  delivery_instructions text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(btrim(recipient_name)) > 0),
  CHECK (length(btrim(street_address)) > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS addresses_one_default_per_user
  ON public.addresses(user_id) WHERE is_default;

CREATE TABLE IF NOT EXISTS public.customer_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Cart and SKU-level inventory.
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_token_hash bytea UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'converted', 'abandoned', 'expired')),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((user_id IS NOT NULL) <> (guest_token_hash IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS carts_one_active_per_customer
  ON public.carts(user_id) WHERE user_id IS NOT NULL AND status = 'active';

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, variant_id),
  FOREIGN KEY (variant_id, product_id) REFERENCES public.product_variants(id, product_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.inventory (
  variant_id uuid PRIMARY KEY REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  quantity_on_hand integer NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  quantity_reserved integer NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (quantity_reserved <= quantity_on_hand)
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  movement_type text NOT NULL CHECK (movement_type IN ('receipt', 'sale', 'reservation', 'release', 'adjustment', 'return', 'damage')),
  quantity_delta integer NOT NULL CHECK (quantity_delta <> 0),
  reference_type text,
  reference_id uuid,
  note text,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid REFERENCES public.carts(id) ON DELETE SET NULL,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  order_id uuid,
  quantity integer NOT NULL CHECK (quantity > 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'consumed', 'released', 'expired')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Server-authoritative prices and promotions; all money is integer Toman.
CREATE TABLE IF NOT EXISTS public.price_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.product_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  price_list_id uuid NOT NULL REFERENCES public.price_lists(id) ON DELETE RESTRICT,
  product_id uuid REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  amount_toman bigint NOT NULL CHECK (amount_toman >= 0),
  compare_at_toman bigint CHECK (compare_at_toman IS NULL OR compare_at_toman >= amount_toman),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((product_id IS NOT NULL) <> (variant_id IS NOT NULL)),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS product_prices_product_unique
  ON public.product_prices(price_list_id, product_id) WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS product_prices_variant_unique
  ON public.product_prices(price_list_id, variant_id) WHERE variant_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed_toman')),
  value bigint NOT NULL CHECK (value > 0),
  minimum_order_toman bigint NOT NULL DEFAULT 0 CHECK (minimum_order_toman >= 0),
  maximum_discount_toman bigint CHECK (maximum_discount_toman IS NULL OR maximum_discount_toman >= 0),
  max_redemptions integer CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  per_customer_limit integer CHECK (per_customer_limit IS NULL OR per_customer_limit > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percentage' OR value <= 100),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.discount_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  discount_id uuid NOT NULL REFERENCES public.discounts(id) ON DELETE RESTRICT,
  user_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  order_id uuid,
  discount_toman bigint NOT NULL CHECK (discount_toman >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Shipping configuration and fulfillment.
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  province text,
  city text,
  postal_prefix text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipping_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  provider_code text,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipping_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id uuid NOT NULL REFERENCES public.shipping_zones(id) ON DELETE RESTRICT,
  method_id uuid NOT NULL REFERENCES public.shipping_methods(id) ON DELETE RESTRICT,
  base_cost_toman bigint NOT NULL CHECK (base_cost_toman >= 0),
  free_shipping_threshold_toman bigint CHECK (free_shipping_threshold_toman IS NULL OR free_shipping_threshold_toman >= 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (zone_id, method_id)
);

-- Orders preserve immutable customer, address, product and financial snapshots.
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  guest_email text,
  guest_phone text CHECK (guest_phone IS NULL OR guest_phone ~ '^09[0-9]{9}$'),
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'paid', 'processing', 'ready_to_ship', 'shipped', 'delivered', 'cancelled', 'payment_failed', 'refunded', 'partially_refunded')),
  customer_snapshot jsonb NOT NULL CHECK (jsonb_typeof(customer_snapshot) = 'object'),
  address_snapshot jsonb NOT NULL CHECK (jsonb_typeof(address_snapshot) = 'object'),
  subtotal_toman bigint NOT NULL CHECK (subtotal_toman >= 0),
  discount_toman bigint NOT NULL DEFAULT 0 CHECK (discount_toman >= 0),
  shipping_toman bigint NOT NULL DEFAULT 0 CHECK (shipping_toman >= 0),
  total_toman bigint NOT NULL CHECK (total_toman >= 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_toman <= subtotal_toman),
  CHECK (total_toman = subtotal_toman - discount_toman + shipping_toman),
  CHECK ((customer_id IS NOT NULL) OR (guest_email IS NOT NULL OR guest_phone IS NOT NULL))
);

ALTER TABLE public.stock_reservations
  ADD CONSTRAINT stock_reservations_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE RESTRICT;
ALTER TABLE public.discount_redemptions
  ADD CONSTRAINT discount_redemptions_order_id_fkey
  FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE RESTRICT;

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  sku_snapshot text NOT NULL,
  product_snapshot jsonb NOT NULL CHECK (jsonb_typeof(product_snapshot) = 'object'),
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_toman bigint NOT NULL CHECK (unit_price_toman >= 0),
  discount_toman bigint NOT NULL DEFAULT 0 CHECK (discount_toman >= 0),
  line_total_toman bigint NOT NULL CHECK (line_total_toman >= 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_toman <= unit_price_toman * quantity),
  CHECK (line_total_toman = (unit_price_toman * quantity) - discount_toman),
  FOREIGN KEY (variant_id, product_id) REFERENCES public.product_variants(id, product_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  from_status text,
  to_status text NOT NULL,
  actor_id uuid,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  provider text NOT NULL,
  provider_reference text,
  authority_reference text,
  amount_toman bigint NOT NULL CHECK (amount_toman > 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'requires_action', 'succeeded', 'failed', 'cancelled', 'expired', 'partially_refunded', 'refunded')),
  idempotency_key text NOT NULL UNIQUE,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  provider_event_id text,
  event_type text NOT NULL,
  payload_redacted jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload_redacted) = 'object'),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (payment_id, provider_event_id)
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  provider_refund_reference text,
  amount_toman bigint NOT NULL CHECK (amount_toman > 0),
  currency text NOT NULL DEFAULT 'IRR_TOMAN' CHECK (currency = 'IRR_TOMAN'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  method_id uuid REFERENCES public.shipping_methods(id) ON DELETE RESTRICT,
  provider_code text,
  tracking_number text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'label_created', 'in_transit', 'delivered', 'failed', 'returned')),
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE RESTRICT,
  event_code text NOT NULL,
  description text,
  occurred_at timestamptz NOT NULL,
  payload_redacted jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload_redacted) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Authorization is maintained outside user-editable metadata.
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code IN ('support', 'catalog_manager', 'inventory_manager', 'order_manager', 'administrator', 'super_administrator')),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_role_permissions (
  role_id uuid NOT NULL REFERENCES public.admin_roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.admin_permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.user_admin_roles (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.admin_roles(id) ON DELETE RESTRICT,
  granted_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  request_id text,
  ip_hash text,
  before_state_redacted jsonb,
  after_state_redacted jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Notification templates and append-only delivery/event records.
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('sms', 'email', 'in_app')),
  locale text NOT NULL DEFAULT 'fa-IR',
  version integer NOT NULL CHECK (version > 0),
  subject_template text,
  body_template text NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_type, channel, locale, version)
);

CREATE TABLE IF NOT EXISTS public.notification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_key text NOT NULL UNIQUE,
  event_type text NOT NULL,
  payload_redacted jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload_redacted) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.notification_events(id) ON DELETE RESTRICT,
  template_id uuid REFERENCES public.notification_templates(id) ON DELETE RESTRICT,
  channel text NOT NULL CHECK (channel IN ('sms', 'email', 'in_app')),
  provider_code text,
  destination_hash text,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'failed', 'retrying')),
  attempt_number integer NOT NULL DEFAULT 1 CHECK (attempt_number > 0),
  provider_reference text,
  error_code text,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, channel, attempt_number)
);

-- Operational indexes.
CREATE INDEX IF NOT EXISTS products_search_trgm_idx ON public.products USING gin (search_normalized extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS products_brand_category_idx ON public.products(brand_id, category_id);
CREATE INDEX IF NOT EXISTS variants_product_active_idx ON public.product_variants(product_id) WHERE is_active;
CREATE INDEX IF NOT EXISTS product_attributes_product_order_idx ON public.product_attributes(product_id, sort_order);
CREATE INDEX IF NOT EXISTS product_specs_product_order_idx ON public.product_specifications(product_id, sort_order);
CREATE INDEX IF NOT EXISTS media_sources_media_idx ON public.media_sources(product_media_id);
CREATE INDEX IF NOT EXISTS compatibility_evidence_compat_idx ON public.compatibility_evidence(compatibility_id, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS cart_items_cart_idx ON public.cart_items(cart_id);
CREATE INDEX IF NOT EXISTS inventory_movements_variant_created_idx ON public.inventory_movements(variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS stock_reservations_expiry_idx ON public.stock_reservations(expires_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS product_prices_lookup_idx ON public.product_prices(price_list_id, product_id, variant_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS discounts_active_window_idx ON public.discounts(code, starts_at, ends_at) WHERE is_active;
CREATE INDEX IF NOT EXISTS orders_customer_created_idx ON public.orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS payments_order_created_idx ON public.payments(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_events_unprocessed_idx ON public.payment_events(created_at) WHERE processed_at IS NULL;
CREATE INDEX IF NOT EXISTS shipments_order_idx ON public.shipments(order_id);
CREATE INDEX IF NOT EXISTS shipment_events_shipment_time_idx ON public.shipment_events(shipment_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_resource_created_idx ON public.audit_logs(resource_type, resource_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notification_events_user_created_idx ON public.notification_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notification_delivery_status_idx ON public.notification_delivery_attempts(status, attempted_at);

-- Updated-at triggers.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'brands','categories','products','product_variants','addresses','customer_preferences',
    'carts','cart_items','inventory','stock_reservations','price_lists','discounts',
    'shipping_zones','shipping_methods','shipping_rates','orders','payments','refunds','shipments'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at()', t);
  END LOOP;
END $$;

-- Historical facts and snapshots are append-only.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'inventory_movements','order_items','order_status_history','payment_events',
    'shipment_events','audit_logs','notification_events','notification_delivery_attempts'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS reject_immutable_mutation ON public.%I', t);
    EXECUTE format('CREATE TRIGGER reject_immutable_mutation BEFORE UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION app_private.reject_immutable_mutation()', t);
  END LOOP;
END $$;

-- RLS is enabled on every public domain table. No broad default policies.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'brands','categories','products','product_variants','product_attributes','product_specifications',
    'media_sources','compatibility_evidence','product_media','device_models','accessory_compatibility',
    'profiles','addresses','customer_preferences','carts','cart_items','inventory','inventory_movements',
    'stock_reservations','price_lists','product_prices','discounts','discount_redemptions',
    'shipping_zones','shipping_methods','shipping_rates','orders','order_items','order_status_history',
    'payments','payment_events','refunds','shipments','shipment_events','admin_roles','admin_permissions',
    'admin_role_permissions','user_admin_roles','audit_logs','notification_templates','notification_events',
    'notification_delivery_attempts'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Revoke browser access first; then explicitly grant only intended operations.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

GRANT SELECT ON public.brands, public.categories, public.products, public.product_variants,
  public.product_attributes, public.product_specifications, public.product_media,
  public.device_models, public.accessory_compatibility TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses, public.customer_preferences, public.carts, public.cart_items TO authenticated;
GRANT SELECT ON public.orders, public.order_items, public.order_status_history,
  public.payments, public.refunds, public.shipments, public.shipment_events,
  public.notification_events TO authenticated;

-- Public catalogue policies.
CREATE POLICY brands_public_active ON public.brands FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY categories_public_active ON public.categories FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY variants_public_active ON public.product_variants FOR SELECT TO anon, authenticated
  USING (is_active AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'));
CREATE POLICY attributes_public_catalog ON public.product_attributes FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'));
CREATE POLICY specifications_public_catalog ON public.product_specifications FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'));

-- Existing catalogue policies remain in force; tighten product media and compatibility.
DROP POLICY IF EXISTS "Public can read verified media for published products" ON public.product_media;
CREATE POLICY product_media_verified_public ON public.product_media FOR SELECT TO anon, authenticated
  USING (verification_status = 'verified' AND EXISTS (
    SELECT 1 FROM public.products p WHERE p.id = product_id AND p.publication_status = 'published'
  ));

-- Customer ownership policies; no user-controlled role/permission writes.
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY addresses_select_own ON public.addresses FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY addresses_insert_own ON public.addresses FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY addresses_update_own ON public.addresses FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY addresses_delete_own ON public.addresses FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY preferences_select_own ON public.customer_preferences FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY preferences_insert_own ON public.customer_preferences FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY preferences_update_own ON public.customer_preferences FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY carts_select_own ON public.carts FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY carts_insert_own ON public.carts FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()) AND guest_token_hash IS NULL);
CREATE POLICY carts_update_own ON public.carts FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()) AND guest_token_hash IS NULL);
CREATE POLICY carts_delete_own ON public.carts FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY cart_items_select_own ON public.cart_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY cart_items_insert_own ON public.cart_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY cart_items_update_own ON public.cart_items FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));
CREATE POLICY cart_items_delete_own ON public.cart_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = (SELECT auth.uid())));

CREATE POLICY orders_select_own ON public.orders FOR SELECT TO authenticated USING (customer_id = (SELECT auth.uid()));
CREATE POLICY order_items_select_own ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY order_history_select_own ON public.order_status_history FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY payments_select_own ON public.payments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY refunds_select_own ON public.refunds FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.payments p JOIN public.orders o ON o.id = p.order_id
    WHERE p.id = payment_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY shipments_select_own ON public.shipments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY shipment_events_select_own ON public.shipment_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.shipments s JOIN public.orders o ON o.id = s.order_id
    WHERE s.id = shipment_id AND o.customer_id = (SELECT auth.uid())));
CREATE POLICY notifications_select_own ON public.notification_events FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- No browser grants or policies for inventory, prices, discounts, payments events,
-- stock reservations, admin RBAC, audit records, templates or delivery attempts.

COMMIT;
