BEGIN;

CREATE INDEX IF NOT EXISTS accessory_compatibility_device_model_idx
  ON public.accessory_compatibility (device_model_id);

-- Only reviewed product imagery is exposed in the public catalogue.
DROP POLICY IF EXISTS "Public can read media for published products" ON public.product_media;
CREATE POLICY "Public can read verified media for published products"
  ON public.product_media FOR SELECT TO anon, authenticated
  USING (
    verification_status = 'verified'
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_media.product_id
        AND p.publication_status = 'published'
    )
  );

COMMIT;
