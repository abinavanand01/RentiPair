-- =====================================================================
-- RentiPair RBAC Migration — Database-Backed Role-Based Access Control
-- Reuses existing tables & enforces server-side authorization via RLS & RPCs
-- =====================================================================

-- 1. EXTEND PROFILES FOR ACCOUNT STATUS & SUSPENSION
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK (account_status IN ('ACTIVE', 'SUSPENDED')),
  ADD COLUMN IF NOT EXISTS suspended_reason TEXT,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;

-- 2. USER ROLES TABLE (Authoritative Role Assignments)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('MASTER_ADMIN', 'USER', 'SELLER', 'TECHNICIAN')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'REVOKED')),
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT user_roles_unique UNIQUE (user_id, role)
);

-- Backfill USER role for any existing profiles without a role
INSERT INTO public.user_roles (user_id, role, status)
SELECT id, 'USER', 'ACTIVE' FROM public.profiles
ON CONFLICT (user_id, role) DO NOTHING;

-- Backfill MASTER_ADMIN for any existing profiles with is_admin = true
INSERT INTO public.user_roles (user_id, role, status)
SELECT id, 'MASTER_ADMIN', 'ACTIVE' FROM public.profiles WHERE is_admin = true
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. SECURITY HELPER FUNCTIONS (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.is_master_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = uid AND role = 'MASTER_ADMIN' AND status = 'ACTIVE'
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND is_admin = true AND account_status = 'ACTIVE'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role(uid UUID, role_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = uid AND role = role_name AND status = 'ACTIVE'
  ) AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND account_status = 'ACTIVE'
  );
$$;

-- 4. PREVENT PRIVILEGE ESCALATION ON PROFILES
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow service_role or existing Master Admin
  IF auth.uid() IS NULL OR public.is_master_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  -- Block non-admins from changing is_admin or account_status
  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
    RAISE EXCEPTION 'Unauthorized: Only Master Admin can modify admin privileges.';
  END IF;
  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    RAISE EXCEPTION 'Unauthorized: Only Master Admin can change account status.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 5. UPDATE NEW USER SIGNUP TRIGGER TO ASSIGN 'USER' ROLE AUTOMATICALLY
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, user_id, full_name, avatar_url, phone, city, onboarding_completed, is_admin, account_status)
  VALUES (
    NEW.id,
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'city', 'Chennai'),
    FALSE,
    FALSE,
    'ACTIVE'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role, status)
  VALUES (NEW.id, 'USER', 'ACTIVE')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.user_capabilities (user_id, capability)
  VALUES (NEW.id, 'RENTER')
  ON CONFLICT (user_id, capability) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 6. SELLER APPLICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.seller_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pin_code TEXT NOT NULL,
  seller_type TEXT NOT NULL CHECK (seller_type IN ('Individual', 'Business')),
  equipment_categories TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  equipment_count INTEGER NOT NULL DEFAULT 1,
  description TEXT NOT NULL,
  previous_experience TEXT,
  ownership_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  ownership_document_path TEXT,
  policies_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  payout_method TEXT,
  payout_account_label TEXT,
  agreement_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  application_status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (application_status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED', 'MORE_INFO_REQUIRED')),
  admin_notes TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TECHNICIAN APPLICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.technician_applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  professional_title TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  specializations TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  years_experience INTEGER NOT NULL DEFAULT 0,
  service_description TEXT NOT NULL,
  service_locations TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  service_pricing NUMERIC(10, 2) NOT NULL DEFAULT 299,
  profile_photo_url TEXT,
  certifications TEXT[] DEFAULT ARRAY[]::TEXT[],
  portfolio_images TEXT[] DEFAULT ARRAY[]::TEXT[],
  work_evidence TEXT,
  verification_document_path TEXT,
  policies_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  application_status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (application_status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED', 'MORE_INFO_REQUIRED')),
  admin_notes TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. EQUIPMENT IMAGES TABLE (Complements equipment.images array)
CREATE TABLE IF NOT EXISTS public.equipment_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. ADMIN AUDIT LOGS TABLE (Immutable to ordinary users)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_record_id TEXT,
  target_table TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. PLATFORM SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. REPORTS & DISPUTES TABLE
CREATE TABLE IF NOT EXISTS public.reports_disputes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('RENTAL_DISPUTE', 'REPAIR_DISPUTE', 'USER_REPORT', 'LISTING_REPORT')),
  reference_id TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED')),
  resolution_notes TEXT,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. ENABLE RLS ON ALL NEW & EXISTING TABLES
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports_disputes ENABLE ROW LEVEL SECURITY;

-- Fix insecure user_capabilities policies (no self-assignment of SELLER/TECHNICIAN)
DROP POLICY IF EXISTS "Users can insert own capabilities" ON public.user_capabilities;
DROP POLICY IF EXISTS "Users can delete own capabilities" ON public.user_capabilities;
CREATE POLICY "Admins manage user capabilities"
  ON public.user_capabilities FOR ALL
  USING (public.is_master_admin(auth.uid()))
  WITH CHECK (public.is_master_admin(auth.uid()));

-- USER ROLES Policies (Users read own; only Master Admin writes)
CREATE POLICY "Users read own roles or admin reads all"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

CREATE POLICY "Only Master Admin manages user roles"
  ON public.user_roles FOR ALL
  USING (public.is_master_admin(auth.uid()))
  WITH CHECK (public.is_master_admin(auth.uid()));

-- SELLER APPLICATIONS Policies
CREATE POLICY "Users view own seller applications or admin views all"
  ON public.seller_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

CREATE POLICY "Users can submit own seller application as PENDING"
  ON public.seller_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id AND application_status = 'PENDING');

CREATE POLICY "Only Master Admin updates seller applications"
  ON public.seller_applications FOR UPDATE
  USING (public.is_master_admin(auth.uid()))
  WITH CHECK (public.is_master_admin(auth.uid()));

-- TECHNICIAN APPLICATIONS Policies
CREATE POLICY "Users view own technician applications or admin views all"
  ON public.technician_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

CREATE POLICY "Users can submit own technician application as PENDING"
  ON public.technician_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id AND application_status = 'PENDING');

CREATE POLICY "Only Master Admin updates technician applications"
  ON public.technician_applications FOR UPDATE
  USING (public.is_master_admin(auth.uid()))
  WITH CHECK (public.is_master_admin(auth.uid()));

-- EQUIPMENT Policies (Enforce approved SELLER role on INSERT, Admin full control)
DROP POLICY IF EXISTS "Authenticated users can insert equipment" ON public.equipment;
CREATE POLICY "Approved sellers or admins can insert equipment"
  ON public.equipment FOR INSERT
  WITH CHECK (
    auth.uid() = owner_id
    AND (public.has_role(auth.uid(), 'SELLER') OR public.is_master_admin(auth.uid()))
  );

DROP POLICY IF EXISTS "Owners can update own equipment" ON public.equipment;
CREATE POLICY "Owners or admins can update equipment"
  ON public.equipment FOR UPDATE
  USING (auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Owners can delete own equipment" ON public.equipment;
CREATE POLICY "Owners or admins can delete equipment"
  ON public.equipment FOR DELETE
  USING (auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

-- EQUIPMENT IMAGES Policies
CREATE POLICY "Equipment images viewable by all"
  ON public.equipment_images FOR SELECT USING (true);

CREATE POLICY "Sellers manage own equipment images"
  ON public.equipment_images FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.equipment e WHERE e.id = equipment_id AND (e.owner_id = auth.uid() OR public.is_master_admin(auth.uid())))
  );

-- TECHNICIAN SERVICES Policies (Enforce approved TECHNICIAN role)
ALTER TABLE public.technician_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Technician services viewable by all"
  ON public.technician_services FOR SELECT USING (true);

CREATE POLICY "Approved technicians manage own services"
  ON public.technician_services FOR ALL
  USING (
    public.is_master_admin(auth.uid())
    OR (
      public.has_role(auth.uid(), 'TECHNICIAN')
      AND EXISTS (SELECT 1 FROM public.technicians t WHERE t.id = technician_id AND t.user_id = auth.uid())
    )
  );

-- ADMIN AUDIT LOGS Policies (Read-only for Master Admin; never editable by ordinary users)
CREATE POLICY "Only Master Admin views audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (public.is_master_admin(auth.uid()));

CREATE POLICY "Only Master Admin inserts audit logs"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (public.is_master_admin(auth.uid()));

-- PLATFORM SETTINGS Policies
CREATE POLICY "Platform settings readable by authenticated"
  ON public.platform_settings FOR SELECT USING (true);

CREATE POLICY "Only Master Admin updates platform settings"
  ON public.platform_settings FOR ALL
  USING (public.is_master_admin(auth.uid()))
  WITH CHECK (public.is_master_admin(auth.uid()));

-- REPORTS & DISPUTES Policies
CREATE POLICY "Users view own reports or admin views all"
  ON public.reports_disputes FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_master_admin(auth.uid()));

CREATE POLICY "Authenticated users can submit reports"
  ON public.reports_disputes FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Only Master Admin updates reports"
  ON public.reports_disputes FOR UPDATE
  USING (public.is_master_admin(auth.uid()));

-- 13. PRIVATE STORAGE BUCKET FOR SELLER VERIFICATION DOCS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('seller-verifications', 'seller-verifications', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Seller verification docs viewable only by owner or admin"
  ON storage.objects FOR SELECT USING (
    bucket_id = 'seller-verifications'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_master_admin(auth.uid())
    )
  );

CREATE POLICY "Users can upload own seller verification docs"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'seller-verifications'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 14. TRUSTED SERVER-SIDE RPCs FOR MASTER ADMIN OPERATIONS
CREATE OR REPLACE FUNCTION public.admin_review_seller_application(
  app_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  IF NOT public.is_master_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Master Admin privileges required.';
  END IF;

  SELECT user_id INTO v_user_id FROM public.seller_applications WHERE id = app_id;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Seller application not found.';
  END IF;

  UPDATE public.seller_applications
  SET application_status = new_status,
      admin_notes = COALESCE(notes, admin_notes),
      reviewed_by = auth.uid(),
      reviewed_at = NOW(),
      updated_at = NOW()
  WHERE id = app_id;

  IF new_status = 'APPROVED' THEN
    INSERT INTO public.user_roles (user_id, role, status, granted_by)
    VALUES (v_user_id, 'SELLER', 'ACTIVE', auth.uid())
    ON CONFLICT (user_id, role) DO UPDATE SET status = 'ACTIVE', granted_by = auth.uid(), updated_at = NOW();

    INSERT INTO public.user_capabilities (user_id, capability)
    VALUES (v_user_id, 'EQUIPMENT_OWNER')
    ON CONFLICT (user_id, capability) DO NOTHING;
  ELSIF new_status IN ('REJECTED', 'SUSPENDED') THEN
    UPDATE public.user_roles
    SET status = CASE WHEN new_status = 'SUSPENDED' THEN 'SUSPENDED' ELSE 'REVOKED' END,
        updated_at = NOW()
    WHERE user_id = v_user_id AND role = 'SELLER';
  END IF;

  INSERT INTO public.admin_audit_logs (admin_id, action, target_user_id, target_record_id, target_table, metadata)
  VALUES (auth.uid(), 'SELLER_APPLICATION_' || new_status, v_user_id, app_id::TEXT, 'seller_applications', jsonb_build_object('notes', notes));

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    v_user_id,
    'Seller Application ' || initcap(replace(new_status, '_', ' ')),
    COALESCE(notes, 'Your seller application status is now ' || new_status || '.'),
    'seller_application'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_review_technician_application(
  app_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app RECORD;
BEGIN
  IF NOT public.is_master_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Master Admin privileges required.';
  END IF;

  SELECT * INTO v_app FROM public.technician_applications WHERE id = app_id;
  IF v_app.id IS NULL THEN
    RAISE EXCEPTION 'Technician application not found.';
  END IF;

  UPDATE public.technician_applications
  SET application_status = new_status,
      admin_notes = COALESCE(notes, admin_notes),
      reviewed_by = auth.uid(),
      reviewed_at = NOW(),
      updated_at = NOW()
  WHERE id = app_id;

  IF new_status = 'APPROVED' THEN
    INSERT INTO public.user_roles (user_id, role, status, granted_by)
    VALUES (v_app.user_id, 'TECHNICIAN', 'ACTIVE', auth.uid())
    ON CONFLICT (user_id, role) DO UPDATE SET status = 'ACTIVE', granted_by = auth.uid(), updated_at = NOW();

    INSERT INTO public.user_capabilities (user_id, capability)
    VALUES (v_app.user_id, 'TECHNICIAN')
    ON CONFLICT (user_id, capability) DO NOTHING;

    INSERT INTO public.technicians (user_id, bio, experience_years, service_area, city, verification_status)
    VALUES (v_app.user_id, v_app.service_description, v_app.years_experience, array_to_string(v_app.service_locations, ', '), v_app.city, 'VERIFIED')
    ON CONFLICT (user_id) DO UPDATE SET
      bio = EXCLUDED.bio,
      experience_years = EXCLUDED.experience_years,
      service_area = EXCLUDED.service_area,
      city = EXCLUDED.city,
      verification_status = 'VERIFIED',
      updated_at = NOW();
  ELSIF new_status IN ('REJECTED', 'SUSPENDED') THEN
    UPDATE public.user_roles
    SET status = CASE WHEN new_status = 'SUSPENDED' THEN 'SUSPENDED' ELSE 'REVOKED' END,
        updated_at = NOW()
    WHERE user_id = v_app.user_id AND role = 'TECHNICIAN';

    UPDATE public.technicians
    SET verification_status = CASE WHEN new_status = 'REJECTED' THEN 'REJECTED' ELSE 'PENDING' END,
        updated_at = NOW()
    WHERE user_id = v_app.user_id;
  END IF;

  INSERT INTO public.admin_audit_logs (admin_id, action, target_user_id, target_record_id, target_table, metadata)
  VALUES (auth.uid(), 'TECHNICIAN_APPLICATION_' || new_status, v_app.user_id, app_id::TEXT, 'technician_applications', jsonb_build_object('notes', notes));

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    v_app.user_id,
    'Technician Application ' || initcap(replace(new_status, '_', ' ')),
    COALESCE(notes, 'Your technician application status is now ' || new_status || '.'),
    'technician_application'
  );
END;
$$;

-- 15. TRUSTED MASTER ADMIN BOOTSTRAP (Server-side / SQL Editor only)
CREATE OR REPLACE FUNCTION public.bootstrap_master_admin(admin_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID;
BEGIN
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(admin_email) LIMIT 1;
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No auth.users record found for email: %', admin_email;
  END IF;

  UPDATE public.profiles SET is_admin = TRUE, account_status = 'ACTIVE', updated_at = NOW() WHERE id = v_uid;

  INSERT INTO public.user_roles (user_id, role, status)
  VALUES (v_uid, 'MASTER_ADMIN', 'ACTIVE')
  ON CONFLICT (user_id, role) DO UPDATE SET status = 'ACTIVE', updated_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.bootstrap_master_admin(TEXT) FROM PUBLIC, anon, authenticated;
