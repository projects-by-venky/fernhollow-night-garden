CREATE FUNCTION public.guard_cms_report_creation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NEW.owner_id <> auth.uid() THEN
      RAISE EXCEPTION 'A report must belong to the signed-in person';
    END IF;
    IF NEW.status <> 'draft' THEN
      RAISE EXCEPTION 'A new report must start as a draft';
    END IF;
    NEW.report_code := 'CMS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 24));
    NEW.created_at := now();
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_cms_report_creation() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER guard_cms_report_creation BEFORE INSERT ON public.reports FOR EACH ROW EXECUTE FUNCTION public.guard_cms_report_creation();