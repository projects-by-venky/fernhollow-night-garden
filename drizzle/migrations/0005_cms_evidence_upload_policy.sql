DROP POLICY "Upload private CMS evidence to owned reports" ON storage.objects;
CREATE POLICY "Upload private CMS evidence to owned reports" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'cms-evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (storage.foldername(name))[2] IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = (SELECT auth.uid())
  )
);