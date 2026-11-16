CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 100),
  avatar_url text CHECK (avatar_url IS NULL OR char_length(avatar_url) <= 2048),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "People can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "People can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('citizen', 'official', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "People can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code text NOT NULL UNIQUE DEFAULT ('CMS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 5 AND 160),
  category text NOT NULL CHECK (category IN ('Roads and potholes', 'Water supply', 'Drainage and sewage', 'Garbage and sanitation', 'Electricity and streetlights', 'Public transport', 'Traffic and road safety', 'Public infrastructure', 'Government services', 'Environmental pollution', 'Public health and sanitation', 'Waterlogging and flooding', 'Public safety', 'Other civic issues')),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 20 AND 5000),
  state text NOT NULL CHECK (char_length(trim(state)) BETWEEN 2 AND 100),
  district text CHECK (district IS NULL OR char_length(district) <= 100),
  city text CHECK (city IS NULL OR char_length(city) <= 100),
  locality text CHECK (locality IS NULL OR char_length(locality) <= 160),
  latitude double precision CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  longitude double precision CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180)),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'evidence_received', 'ai_assessed', 'under_review', 'official_response_received', 'human_verified', 'resolved', 'archived', 'disputed', 'reopened')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((latitude IS NULL) = (longitude IS NULL))
);
GRANT SELECT, INSERT, UPDATE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Citizens can view their own reports" ON public.reports FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Citizens can create their own reports" ON public.reports FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Citizens can update their own drafts" ON public.reports FOR UPDATE TO authenticated USING (owner_id = auth.uid() AND status = 'draft') WITH CHECK (owner_id = auth.uid());

CREATE FUNCTION public.protect_cms_report_updates() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NEW.owner_id <> OLD.owner_id OR NEW.report_code <> OLD.report_code THEN
      RAISE EXCEPTION 'Report ownership and tracking code cannot be changed';
    END IF;
    IF NEW.status <> OLD.status AND NOT (OLD.status = 'draft' AND NEW.status = 'submitted') THEN
      RAISE EXCEPTION 'This report status transition is not allowed';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_cms_report_updates BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.protect_cms_report_updates();

CREATE TABLE public.evidence_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE CHECK (char_length(storage_path) <= 512),
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 255),
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'application/pdf')),
  size_bytes bigint NOT NULL CHECK (size_bytes BETWEEN 1 AND 52428800),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.evidence_files TO authenticated;
GRANT ALL ON public.evidence_files TO service_role;
ALTER TABLE public.evidence_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Citizens can view their own evidence" ON public.evidence_files FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Citizens can attach evidence to their own reports" ON public.evidence_files FOR INSERT TO authenticated WITH CHECK (
  owner_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.owner_id = auth.uid() AND r.status <> 'draft'
  )
);
CREATE POLICY "Citizens can remove their own evidence" ON public.evidence_files FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE FUNCTION public.create_cms_user_records() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''),
    NEW.raw_user_meta_data ->> 'avatar_url'
  ) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'citizen') ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_cms AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_cms_user_records();

CREATE POLICY "Private CMS evidence access" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'cms-evidence' AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = auth.uid()
  )
);
CREATE POLICY "Upload private CMS evidence to owned reports" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'cms-evidence'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (storage.foldername(name))[2] IS NOT NULL
  AND (metadata ->> 'size')::bigint BETWEEN 1 AND 52428800
  AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'application/pdf')
  AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = auth.uid() AND r.status <> 'draft'
  )
);
CREATE POLICY "Delete private CMS evidence from owned reports" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'cms-evidence'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND EXISTS (
    SELECT 1 FROM public.reports r
    WHERE r.id::text = (storage.foldername(name))[2]
      AND r.owner_id = auth.uid()
  )
);