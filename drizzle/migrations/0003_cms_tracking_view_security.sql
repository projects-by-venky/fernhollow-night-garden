ALTER VIEW public.report_tracking SET (security_invoker = true);
GRANT SELECT (report_code, status, created_at, updated_at) ON public.reports TO anon;
CREATE POLICY "Public can check submitted report status" ON public.reports FOR SELECT TO anon USING (status <> 'draft');
REVOKE EXECUTE ON FUNCTION public.create_cms_user_records() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_cms_report_updates() FROM PUBLIC, anon, authenticated;
CREATE INDEX reports_owner_updated_at_idx ON public.reports (owner_id, updated_at DESC);
CREATE INDEX evidence_files_owner_id_idx ON public.evidence_files (owner_id);
CREATE INDEX evidence_files_report_id_idx ON public.evidence_files (report_id);
DROP POLICY "People can view their own profile" ON public.profiles;
CREATE POLICY "People can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
DROP POLICY "People can update their own profile" ON public.profiles;
CREATE POLICY "People can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));
DROP POLICY "People can view their own roles" ON public.user_roles;
CREATE POLICY "People can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY "Citizens can view their own reports" ON public.reports;
CREATE POLICY "Citizens can view their own reports" ON public.reports FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
DROP POLICY "Citizens can create their own reports" ON public.reports;
CREATE POLICY "Citizens can create their own reports" ON public.reports FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()));
DROP POLICY "Citizens can update their own drafts" ON public.reports;
CREATE POLICY "Citizens can update their own drafts" ON public.reports FOR UPDATE TO authenticated USING (owner_id = (SELECT auth.uid()) AND status = 'draft') WITH CHECK (owner_id = (SELECT auth.uid()));
DROP POLICY "Citizens can view their own evidence" ON public.evidence_files;
CREATE POLICY "Citizens can view their own evidence" ON public.evidence_files FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
DROP POLICY "Citizens can attach evidence to their own reports" ON public.evidence_files;
CREATE POLICY "Citizens can attach evidence to their own reports" ON public.evidence_files FOR INSERT TO authenticated WITH CHECK (
  owner_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.owner_id = (SELECT auth.uid())
  )
);
DROP POLICY "Citizens can remove their own evidence" ON public.evidence_files;
CREATE POLICY "Citizens can remove their own evidence" ON public.evidence_files FOR DELETE TO authenticated USING (owner_id = (SELECT auth.uid()));
DROP POLICY "Private CMS evidence access" ON storage.objects;
CREATE POLICY "Private CMS evidence access" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'cms-evidence' AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = (SELECT auth.uid())
  )
);
DROP POLICY "Upload private CMS evidence to owned reports" ON storage.objects;
CREATE POLICY "Upload private CMS evidence to owned reports" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'cms-evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (storage.foldername(name))[2] IS NOT NULL
  AND (metadata ->> 'size')::bigint BETWEEN 1 AND 52428800
  AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'application/pdf')
  AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = (SELECT auth.uid())
  )
);
DROP POLICY "Delete private CMS evidence from owned reports" ON storage.objects;
CREATE POLICY "Delete private CMS evidence from owned reports" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'cms-evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = (SELECT auth.uid())
  )
);