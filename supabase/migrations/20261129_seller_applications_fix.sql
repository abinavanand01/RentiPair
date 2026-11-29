-- =====================================================================
-- RentiPair Seller Applications, Private Storage, RLS & Schema Cache Fix
-- Migration: 20261129_seller_applications_fix.sql
-- Safe & Idempotent: Preserves all existing accounts, profiles & capabilities
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ENSURE USER_ROLES & IS_MASTER_ADMIN EXIST (Idempotent)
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

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'ACTIVE';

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
    WHERE id = uid AND is_admin = true AND COALESCE(account_status, 'ACTIVE') = 'ACTIVE'
  );
$$;

-- 2. ENSURE NOTIFICATIONS & ADMIN_AUDIT_LOGS EXIST (Idempotent)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'general',
  read BOOLEAN DEFAULT FALSE,
  link TEXT,
  target_section TEXT,
  reference_id TEXT,
  reference_table TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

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

-- 3. CREATE / EXTEND PUBLIC.SELLER_APPLICATIONS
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
    CHECK (application_status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED', 'MORE_INFO_REQUIRED', 'NEEDS_INFORMATION')),
  admin_notes TEXT,
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.seller_applications
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.seller_applications
  DROP CONSTRAINT IF EXISTS seller_applications_application_status_check;

ALTER TABLE public.seller_applications
  ADD CONSTRAINT seller_applications_application_status_check
  CHECK (application_status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED', 'MORE_INFO_REQUIRED', 'NEEDS_INFORMATION'));

CREATE INDEX IF NOT EXISTS idx_seller_applications_user_id
  ON public.seller_applications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_seller_applications_status
  ON public.seller_applications (application_status, created_at DESC);

-- 4. ROW LEVEL SECURITY ON SELLER_APPLICATIONS
ALTER TABLE public.seller_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own seller apps or admin views all" ON public.seller_applications;
CREATE POLICY "Users view own seller apps or admin views all"
  ON public.seller_applications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Users submit own seller app as PENDING" ON public.seller_applications;
CREATE POLICY "Users submit own seller app as PENDING"
  ON public.seller_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND application_status = 'PENDING'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Applicants update editable fields or admin updates" ON public.seller_applications;
DROP POLICY IF EXISTS "Only Master Admin updates seller apps" ON public.seller_applications;
CREATE POLICY "Applicants update editable fields or admin updates"
  ON public.seller_applications FOR UPDATE
  TO authenticated
  USING (
    public.is_master_admin(auth.uid())
    OR (
      auth.uid() = user_id
      AND application_status IN ('PENDING', 'MORE_INFO_REQUIRED', 'NEEDS_INFORMATION')
    )
  )
  WITH CHECK (
    public.is_master_admin(auth.uid())
    OR (
      auth.uid() = user_id
      AND application_status = 'PENDING'
      AND reviewed_by IS NULL
      AND reviewed_at IS NULL
    )
  );

-- Prevent non-admin applicants from tampering with review metadata
CREATE OR REPLACE FUNCTION public.enforce_seller_application_security()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_master_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.application_status := 'PENDING';
    NEW.submitted_at := NOW();
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.admin_notes := NULL;
    NEW.rejection_reason := NULL;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.admin_notes IS DISTINCT FROM OLD.admin_notes
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
      RAISE EXCEPTION 'Unauthorized: Only Master Admin can modify review fields.';
    END IF;
    NEW.application_status := 'PENDING';
    NEW.submitted_at := NOW();
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_seller_application_security ON public.seller_applications;
CREATE TRIGGER trg_enforce_seller_application_security
  BEFORE INSERT OR UPDATE ON public.seller_applications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_seller_application_security();

-- 5. REAL-TIME DATABASE NOTIFICATION TRIGGERS FOR SELLER APPLICATIONS
CREATE OR REPLACE FUNCTION public.trg_notify_seller_application()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
BEGIN
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.application_status IS DISTINCT FROM NEW.application_status AND NEW.application_status = 'PENDING') THEN
    FOR v_admin_id IN
      SELECT DISTINCT p.id
      FROM public.profiles p
      LEFT JOIN public.user_roles ur ON ur.user_id = p.id
      WHERE COALESCE(p.account_status, 'ACTIVE') = 'ACTIVE'
        AND (p.is_admin = TRUE OR (ur.role = 'MASTER_ADMIN' AND ur.status = 'ACTIVE'))
    LOOP
      INSERT INTO public.notifications (
        user_id, title, message, type, target_section, reference_id, reference_table, metadata
      )
      VALUES (
        v_admin_id,
        'New Seller Application Pending Review',
        format('%s (%s) submitted Seller Application #%s.', NEW.full_name, NEW.city, left(NEW.id::TEXT, 8)),
        'seller_application',
        'seller_apps',
        NEW.id::TEXT,
        'seller_applications',
        jsonb_build_object(
          'applicant_name', NEW.full_name,
          'application_id', NEW.id,
          'submitted_at', COALESCE(NEW.submitted_at, NEW.created_at)
        )
      );
    END LOOP;

    INSERT INTO public.notifications (
      user_id, title, message, type, target_section, reference_id, reference_table, metadata
    )
    VALUES (
      NEW.user_id,
      'Seller Application Received',
      'Your seller application has been submitted successfully. Our administration team will review your application and notify you of the decision.',
      'seller_application',
      'dashboard',
      NEW.id::TEXT,
      'seller_applications',
      jsonb_build_object('status', NEW.application_status)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_seller_application_notify ON public.seller_applications;
CREATE TRIGGER trg_seller_application_notify
  AFTER INSERT OR UPDATE OF application_status ON public.seller_applications
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_seller_application();

-- 6. ATOMIC ADMIN REVIEW RPC (APPROVE / REJECT / NEEDS_INFORMATION)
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
  v_norm_status TEXT;
BEGIN
  IF NOT public.is_master_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Master Admin privileges required.';
  END IF;

  v_norm_status := upper(trim(new_status));
  SELECT user_id INTO v_user_id FROM public.seller_applications WHERE id = app_id;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Seller application not found.';
  END IF;

  UPDATE public.seller_applications
  SET application_status = v_norm_status,
      admin_notes = COALESCE(NULLIF(trim(notes), ''), admin_notes),
      rejection_reason = CASE WHEN v_norm_status = 'REJECTED' THEN NULLIF(trim(notes), '') ELSE rejection_reason END,
      reviewed_by = auth.uid(),
      reviewed_at = NOW(),
      updated_at = NOW()
  WHERE id = app_id;

  IF v_norm_status = 'APPROVED' THEN
    INSERT INTO public.user_roles (user_id, role, status, granted_by)
    VALUES (v_user_id, 'SELLER', 'ACTIVE', auth.uid())
    ON CONFLICT (user_id, role) DO UPDATE SET status = 'ACTIVE', granted_by = auth.uid(), updated_at = NOW();

    INSERT INTO public.user_capabilities (user_id, capability)
    VALUES (v_user_id, 'EQUIPMENT_OWNER')
    ON CONFLICT (user_id, capability) DO NOTHING;
  ELSIF v_norm_status IN ('REJECTED', 'SUSPENDED') THEN
    UPDATE public.user_roles
    SET status = CASE WHEN v_norm_status = 'SUSPENDED' THEN 'SUSPENDED' ELSE 'REVOKED' END,
        updated_at = NOW()
    WHERE user_id = v_user_id AND role = 'SELLER';
  END IF;

  INSERT INTO public.admin_audit_logs (admin_id, action, target_user_id, target_record_id, target_table, metadata)
  VALUES (auth.uid(), 'SELLER_APPLICATION_' || v_norm_status, v_user_id, app_id::TEXT, 'seller_applications', jsonb_build_object('notes', notes));

  INSERT INTO public.notifications (user_id, title, message, type, target_section, reference_id, reference_table)
  VALUES (
    v_user_id,
    'Seller Application ' || initcap(replace(v_norm_status, '_', ' ')),
    CASE
      WHEN v_norm_status = 'APPROVED' THEN 'Congratulations! Your seller application has been approved. Seller Dashboard access is now enabled.'
      WHEN v_norm_status = 'REJECTED' THEN COALESCE('Your seller application was not approved. Reason: ' || NULLIF(trim(notes), ''), 'Your seller application was not approved.')
      ELSE COALESCE(NULLIF(trim(notes), ''), 'Your seller application status is now ' || v_norm_status || '.')
    END,
    'seller_application',
    'dashboard',
    app_id::TEXT,
    'seller_applications'
  );
END;
$$;

-- 7. PRIVATE STORAGE BUCKET FOR SELLER VERIFICATION DOCUMENTS
INSERT INTO storage.buckets (id, name, public)
VALUES ('seller-verifications', 'seller-verifications', false)
ON CONFLICT (id) DO UPDATE SET public = FALSE;

DROP POLICY IF EXISTS "Seller docs upload own folder" ON storage.objects;
CREATE POLICY "Seller docs upload own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'seller-verifications'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Seller docs readable by owner or admin" ON storage.objects;
CREATE POLICY "Seller docs readable by owner or admin"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'seller-verifications'
    AND (
      (storage.foldername(name))[1] = auth.uid()::TEXT
      OR public.is_master_admin(auth.uid())
    )
  );

-- 8. ENABLE REALTIME & RELOAD POSTGREST SCHEMA CACHE
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'seller_applications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.seller_applications;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
