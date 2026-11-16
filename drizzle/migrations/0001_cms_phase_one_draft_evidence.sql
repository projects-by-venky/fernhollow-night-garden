DROP POLICY "Citizens can attach evidence to their own reports" ON public.evidence_files;
CREATE POLICY "Citizens can attach evidence to their own reports" ON public.evidence_files FOR INSERT TO authenticated WITH CHECK (
  owner_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.owner_id = auth.uid()
  )
);
DROP POLICY "Upload private CMS evidence to owned reports" ON storage.objects;
CREATE POLICY "Upload private CMS evidence to owned reports" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'cms-evidence'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (storage.foldername(name))[2] IS NOT NULL
  AND (metadata ->> 'size')::bigint BETWEEN 1 AND 52428800
  AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'application/pdf')
  AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = auth.uid()
  )
);