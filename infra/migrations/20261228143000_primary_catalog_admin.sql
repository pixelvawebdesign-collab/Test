BEGIN;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS source_url TEXT;

ALTER TABLE public.products
  ADD CONSTRAINT products_source_url_https_check
  CHECK (
    source_url IS NULL OR (
      source_url ~ '^https://'
      AND length(source_url) <= 2048
    )
  );

INSERT INTO public.admin_permissions (code, description)
VALUES
  ('catalog.products.read', 'Read all NOVA physical catalog products, including drafts.'),
  ('catalog.products.manage', 'Create and edit NOVA physical catalog product drafts.')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.admin_roles r
CROSS JOIN public.admin_permissions p
WHERE r.code IN ('catalog_manager', 'administrator', 'super_administrator')
  AND p.code IN ('catalog.products.read', 'catalog.products.manage')
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION app_private.has_admin_permission(p_permission_code TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.user_admin_roles uar
    JOIN public.admin_role_permissions arp ON arp.role_id = uar.role_id
    JOIN public.admin_permissions ap ON ap.id = arp.permission_id
    WHERE uar.user_id = auth.uid()
      AND ap.code = p_permission_code
  );
$function$;

REVOKE ALL ON FUNCTION app_private.has_admin_permission(TEXT) FROM PUBLIC, anon, service_role;
GRANT USAGE ON SCHEMA app_private TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.has_admin_permission(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.has_admin_permission(p_permission_code TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public, auth, app_private
AS $function$
  SELECT auth.uid() IS NOT NULL
    AND p_permission_code IN ('catalog.products.read', 'catalog.products.manage')
    AND app_private.has_admin_permission(p_permission_code);
$function$;

REVOKE ALL ON FUNCTION public.has_admin_permission(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_admin_permission(TEXT) TO authenticated;

CREATE TABLE IF NOT EXISTS public.admin_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('created', 'updated', 'archived')),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('product')),
  entity_id UUID NOT NULL,
  before_data JSONB,
  after_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_audit_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_audit_events FROM anon, authenticated, service_role;
GRANT SELECT ON TABLE public.admin_audit_events TO authenticated;

DROP POLICY IF EXISTS admin_audit_events_read_catalog_admin ON public.admin_audit_events;
CREATE POLICY admin_audit_events_read_catalog_admin
  ON public.admin_audit_events
  FOR SELECT TO authenticated
  USING (app_private.has_admin_permission('catalog.products.read'));

CREATE OR REPLACE FUNCTION app_private.audit_product_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $function$
DECLARE
  v_event TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_event := 'created';
    INSERT INTO public.admin_audit_events(actor_id, event_type, entity_type, entity_id, after_data)
    VALUES (auth.uid(), v_event, 'product', NEW.id, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    v_event := CASE WHEN OLD.publication_status <> 'archived' AND NEW.publication_status = 'archived'
      THEN 'archived' ELSE 'updated' END;
    INSERT INTO public.admin_audit_events(actor_id, event_type, entity_type, entity_id, before_data, after_data)
    VALUES (auth.uid(), v_event, 'product', NEW.id, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.admin_audit_events(actor_id, event_type, entity_type, entity_id, before_data)
    VALUES (auth.uid(), 'archived', 'product', OLD.id, to_jsonb(OLD));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.audit_product_change() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS products_admin_audit ON public.products;
CREATE TRIGGER products_admin_audit
AFTER INSERT OR UPDATE OR DELETE ON public.products
FOR EACH ROW EXECUTE FUNCTION app_private.audit_product_change();

DROP POLICY IF EXISTS products_catalog_admin_select ON public.products;
CREATE POLICY products_catalog_admin_select
  ON public.products FOR SELECT TO authenticated
  USING (app_private.has_admin_permission('catalog.products.read'));

DROP POLICY IF EXISTS products_catalog_admin_insert ON public.products;
CREATE POLICY products_catalog_admin_insert
  ON public.products FOR INSERT TO authenticated
  WITH CHECK (app_private.has_admin_permission('catalog.products.manage'));

DROP POLICY IF EXISTS products_catalog_admin_update ON public.products;
CREATE POLICY products_catalog_admin_update
  ON public.products FOR UPDATE TO authenticated
  USING (app_private.has_admin_permission('catalog.products.manage'))
  WITH CHECK (app_private.has_admin_permission('catalog.products.manage'));

DROP POLICY IF EXISTS products_catalog_admin_delete ON public.products;
CREATE POLICY products_catalog_admin_delete
  ON public.products FOR DELETE TO authenticated
  USING (app_private.has_admin_permission('catalog.products.manage'));

GRANT INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;

COMMIT;
