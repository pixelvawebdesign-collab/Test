BEGIN;

-- Admin-visible draft metadata and secure write policies.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['product_specifications','product_attributes','product_variants'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_catalog_admin_select', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (app_private.has_admin_permission(''catalog.products.read''))', t || '_catalog_admin_select', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_catalog_admin_insert', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (app_private.has_admin_permission(''catalog.products.manage''))', t || '_catalog_admin_insert', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_catalog_admin_update', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (app_private.has_admin_permission(''catalog.products.manage'')) WITH CHECK (app_private.has_admin_permission(''catalog.products.manage''))', t || '_catalog_admin_update', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_catalog_admin_delete', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (app_private.has_admin_permission(''catalog.products.manage''))', t || '_catalog_admin_delete', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', t);
  END LOOP;
END $$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['brands','categories'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_catalog_admin_select', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (app_private.has_admin_permission(''catalog.products.read''))', t || '_catalog_admin_select', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_catalog_admin_insert', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (app_private.has_admin_permission(''catalog.products.manage''))', t || '_catalog_admin_insert', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_catalog_admin_update', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (app_private.has_admin_permission(''catalog.products.manage'')) WITH CHECK (app_private.has_admin_permission(''catalog.products.manage''))', t || '_catalog_admin_update', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.%I TO authenticated', t);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.admin_replace_product_specifications(
  p_product_id uuid,
  p_specifications jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, auth, app_private
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT app_private.has_admin_permission('catalog.products.manage') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF p_specifications IS NULL OR jsonb_typeof(p_specifications) <> 'array'
     OR jsonb_array_length(p_specifications) > 100 THEN
    RAISE EXCEPTION 'invalid specifications' USING ERRCODE = '22023';
  END IF;
  PERFORM 1 FROM public.products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'product not found' USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM public.product_specifications WHERE product_id = p_product_id;
  INSERT INTO public.product_specifications(product_id, name, value, unit, sort_order)
  SELECT
    p_product_id,
    left(trim(item->>'name'), 120),
    left(trim(item->>'value'), 2000),
    nullif(left(trim(coalesce(item->>'unit','')), 40), ''),
    greatest(0, least(999, coalesce((item->>'sort_order')::integer, ordinality::integer - 1)))
  FROM jsonb_array_elements(p_specifications) WITH ORDINALITY AS specs(item, ordinality)
  WHERE jsonb_typeof(item) = 'object'
    AND length(trim(coalesce(item->>'name',''))) BETWEEN 1 AND 120
    AND length(trim(coalesce(item->>'value',''))) BETWEEN 1 AND 2000;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  -- Touch the product row so the existing product audit trigger records spec-only edits.
  UPDATE public.products SET updated_at = now() WHERE id = p_product_id;
  RETURN v_count;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_replace_product_specifications(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_replace_product_specifications(uuid, jsonb) TO authenticated;

COMMIT;
