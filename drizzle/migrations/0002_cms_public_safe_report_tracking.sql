ALTER TABLE public.reports ALTER COLUMN report_code SET DEFAULT ('CMS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 24)));
CREATE VIEW public.report_tracking WITH (security_barrier = true) AS
SELECT report_code, status, created_at, updated_at
FROM public.reports
WHERE status <> 'draft';
GRANT SELECT ON public.report_tracking TO anon, authenticated;
