-- NOVA catalog foundation. Apply manually after reviewing the migration.
-- This migration intentionally excludes customers, sessions, carts, orders and payments.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  sku TEXT,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  model_name TEXT,
  description TEXT,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS products_sku_unique
  ON products (sku)
  WHERE sku IS NOT NULL;

CREATE INDEX IF NOT EXISTS products_public_catalog_idx
  ON products (category, brand, name)
  WHERE publication_status = 'published';

CREATE TABLE IF NOT EXISTS product_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  storage_key TEXT,
  source_url TEXT,
  alt_text TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (storage_key IS NOT NULL AND storage_key <> '')
    OR (source_url IS NOT NULL AND source_url <> '')
  )
);

CREATE INDEX IF NOT EXISTS product_media_product_order_idx
  ON product_media (product_id, sort_order);

CREATE TABLE IF NOT EXISTS device_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer TEXT NOT NULL,
  family TEXT NOT NULL,
  marketing_name TEXT NOT NULL,
  model_number TEXT NOT NULL,
  region TEXT,
  release_year SMALLINT CHECK (release_year IS NULL OR release_year BETWEEN 1990 AND 2200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (manufacturer, model_number)
);

CREATE INDEX IF NOT EXISTS device_models_lookup_idx
  ON device_models (manufacturer, family, marketing_name);

CREATE TABLE IF NOT EXISTS accessory_compatibility (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accessory_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  device_model_id UUID NOT NULL REFERENCES device_models(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'rejected')),
  evidence_url TEXT,
  evidence_type TEXT,
  evidence_checked_at TIMESTAMPTZ,
  reviewer_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (accessory_product_id, device_model_id),
  CHECK (
    status <> 'verified'
    OR (
      evidence_url IS NOT NULL
      AND evidence_url <> ''
      AND evidence_type IS NOT NULL
      AND evidence_type <> ''
      AND evidence_checked_at IS NOT NULL
    )
  )
);

CREATE INDEX IF NOT EXISTS accessory_compatibility_device_status_idx
  ON accessory_compatibility (device_model_id, status);

COMMIT;
