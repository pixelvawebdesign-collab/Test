BEGIN;

-- Generic 3D reference assets are not retail listings. Keep their metadata
-- available in the admin database, but do not expose them as published products.
UPDATE public.products
SET publication_status = 'archived',
    updated_at = now()
WHERE slug LIKE 'reference-%'
  AND brand = 'Generic'
  AND name LIKE '%نمونه عمومی'
  AND publication_status <> 'archived';

COMMIT;
