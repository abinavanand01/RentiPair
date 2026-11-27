-- =====================================================================
-- RentiPair Real-World Multi-User Marketplace, Notifications & Workflows
-- Migration: 20261128_realtime_notifications_and_workflows.sql
-- Preserves all existing accounts, profiles, user_roles & user_capabilities
-- =====================================================================

-- 1. EXTEND ENUMS & STATUS CONSTRAINTS
ALTER TYPE public.rental_status_type ADD VALUE IF NOT EXISTS 'REJECTED';

ALTER TYPE public.repair_status_type ADD VALUE IF NOT EXISTS 'PENDING';
ALTER TYPE public.repair_status_type ADD VALUE IF NOT EXISTS 'ACCEPTED';
ALTER TYPE public.repair_status_type ADD VALUE IF NOT EXISTS 'REJECTED';

ALTER TABLE public.equipment DROP CONSTRAINT IF EXISTS equipment_status_check;
ALTER TABLE public.equipment
  ADD CONSTRAINT equipment_status_check
  CHECK (status IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ACTIVE', 'INACTIVE', 'UNLISTED'));

DROP POLICY IF EXISTS "Approved equipment viewable by all" ON public.equipment;
CREATE POLICY "Approved equipment viewable by all"
  ON public.equipment FOR SELECT
  USING (status IN ('APPROVED', 'ACTIVE') OR auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

-- 2. ENHANCE NOTIFICATIONS TABLE FOR REAL-TIME DEEP-LINKING & PERSISTENCE
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS link TEXT,
  ADD COLUMN IF NOT EXISTS target_section TEXT,
  ADD COLUMN IF NOT EXISTS reference_id TEXT,
  ADD COLUMN IF NOT EXISTS reference_table TEXT,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, read)
  WHERE read = FALSE;

DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users delete own notifications" ON public.notifications;

CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = user_id);

-- 3. ENABLE SUPABASE REALTIME FOR CROSS-DEVICE LIVE UPDATES
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'notifications',
    'seller_applications',
    'technician_applications',
    'equipment',
    'rentals',
    'repair_requests',
    'reports_disputes'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;

-- 4. PREVENT OVERLAPPING CONFIRMED / ACTIVE RENTALS
CREATE OR REPLACE FUNCTION public.prevent_overlapping_rentals()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('CONFIRMED', 'ACTIVE') THEN
    IF EXISTS (
      SELECT 1 FROM public.rentals r
      WHERE r.equipment_id = NEW.equipment_id
        AND r.id IS DISTINCT FROM NEW.id
        AND r.status IN ('CONFIRMED', 'ACTIVE')
        AND NOT (NEW.end_date < r.start_date OR NEW.start_date > r.end_date)
    ) THEN
      RAISE EXCEPTION 'Equipment is already reserved for overlapping dates.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_overlapping_rentals ON public.rentals;
CREATE TRIGGER trg_prevent_overlapping_rentals
  BEFORE INSERT OR UPDATE ON public.rentals
  FOR EACH ROW EXECUTE FUNCTION public.prevent_overlapping_rentals();

-- 5. RELIABLE DATABASE-SIDE NOTIFICATION HELPERS & TRIGGERS
CREATE OR REPLACE FUNCTION public.notify_user(
  p_user_id UUID,
  p_title TEXT,
  p_message TEXT,
  p_type TEXT DEFAULT 'general',
  p_target_section TEXT DEFAULT NULL,
  p_reference_id TEXT DEFAULT NULL,
  p_reference_table TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.notifications (
    user_id, title, message, type, target_section, reference_id, reference_table, metadata
  )
  VALUES (
    p_user_id, p_title, p_message, p_type, p_target_section, p_reference_id, p_reference_table, COALESCE(p_metadata, '{}'::JSONB)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_master_admins(
  p_title TEXT,
  p_message TEXT,
  p_type TEXT DEFAULT 'admin_alert',
  p_target_section TEXT DEFAULT 'overview',
  p_reference_id TEXT DEFAULT NULL,
  p_reference_table TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
BEGIN
  FOR v_admin_id IN
    SELECT DISTINCT p.id
    FROM public.profiles p
    LEFT JOIN public.user_roles ur ON ur.user_id = p.id
    WHERE p.account_status = 'ACTIVE'
      AND (p.is_admin = TRUE OR (ur.role = 'MASTER_ADMIN' AND ur.status = 'ACTIVE'))
  LOOP
    INSERT INTO public.notifications (
      user_id, title, message, type, target_section, reference_id, reference_table, metadata
    )
    VALUES (
      v_admin_id, p_title, p_message, p_type, p_target_section, p_reference_id, p_reference_table, COALESCE(p_metadata, '{}'::JSONB)
    );
  END LOOP;
END;
$$;

-- 5a. Seller Application Submitted Trigger
CREATE OR REPLACE FUNCTION public.trg_notify_seller_application()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.notify_master_admins(
    'New Seller Application',
    format('%s submitted a seller application (%s).', NEW.full_name, NEW.city),
    'seller_application',
    'seller_apps',
    NEW.id::TEXT,
    'seller_applications',
    jsonb_build_object(
      'applicant_name', NEW.full_name,
      'applicant_id', NEW.user_id,
      'application_id', NEW.id,
      'submitted_at', NEW.created_at
    )
  );

  PERFORM public.notify_user(
    NEW.user_id,
    'Seller Application Received',
    'Your seller application has been submitted and is awaiting administrator approval.',
    'seller_application',
    'dashboard',
    NEW.id::TEXT,
    'seller_applications',
    jsonb_build_object('status', NEW.application_status)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_seller_application_notify ON public.seller_applications;
CREATE TRIGGER trg_seller_application_notify
  AFTER INSERT ON public.seller_applications
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_seller_application();

-- 5b. Technician Application Submitted Trigger
CREATE OR REPLACE FUNCTION public.trg_notify_technician_application()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_spec TEXT;
BEGIN
  v_spec := COALESCE(NEW.professional_title, array_to_string(NEW.specializations, ', '), 'General Electronics');

  PERFORM public.notify_master_admins(
    'New Technician Verification Request',
    format('%s (%s) applied for technician verification.', NEW.full_name, v_spec),
    'technician_application',
    'tech_apps',
    NEW.id::TEXT,
    'technician_applications',
    jsonb_build_object(
      'technician_name', NEW.full_name,
      'applicant_id', NEW.user_id,
      'application_id', NEW.id,
      'specialization', v_spec,
      'submitted_at', NEW.created_at
    )
  );

  PERFORM public.notify_user(
    NEW.user_id,
    'Technician Application Received',
    'Your technician verification application has been submitted and is pending administrator review.',
    'technician_application',
    'dashboard',
    NEW.id::TEXT,
    'technician_applications',
    jsonb_build_object('status', NEW.application_status)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_technician_application_notify ON public.technician_applications;
CREATE TRIGGER trg_technician_application_notify
  AFTER INSERT ON public.technician_applications
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_technician_application();

-- 5c. Equipment Listing Created / Moderated Triggers
CREATE OR REPLACE FUNCTION public.trg_notify_equipment_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seller_name TEXT;
BEGIN
  SELECT full_name INTO v_seller_name FROM public.profiles WHERE id = NEW.owner_id;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'PENDING' THEN
      PERFORM public.notify_master_admins(
        'New Equipment Listing Pending Review',
        format('"%s" by %s requires moderation approval.', NEW.name, COALESCE(v_seller_name, 'Seller')),
        'equipment_moderation',
        'equipment',
        NEW.id::TEXT,
        'equipment',
        jsonb_build_object(
          'product_name', NEW.name,
          'seller_name', COALESCE(v_seller_name, 'Seller'),
          'listing_id', NEW.id
        )
      );
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.status IN ('APPROVED', 'ACTIVE') THEN
      PERFORM public.notify_user(
        NEW.owner_id,
        'Equipment Listing Approved',
        format('Your listing "%s" has been approved and is now live in the marketplace.', NEW.name),
        'equipment_moderation',
        'dashboard',
        NEW.id::TEXT,
        'equipment',
        jsonb_build_object('status', NEW.status)
      );
    ELSIF NEW.status = 'REJECTED' THEN
      PERFORM public.notify_user(
        NEW.owner_id,
        'Equipment Listing Rejected',
        format('Your listing "%s" was not approved. Please review listing guidelines.', NEW.name),
        'equipment_moderation',
        'dashboard',
        NEW.id::TEXT,
        'equipment',
        jsonb_build_object('status', NEW.status)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_equipment_notify ON public.equipment;
CREATE TRIGGER trg_equipment_notify
  AFTER INSERT OR UPDATE OF status ON public.equipment
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_equipment_events();

-- 5d. Rental Request Created / Status Updated Triggers
CREATE OR REPLACE FUNCTION public.trg_notify_rental_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID;
  v_eq_name TEXT;
  v_renter_name TEXT;
BEGIN
  SELECT owner_id, name INTO v_owner_id, v_eq_name FROM public.equipment WHERE id = NEW.equipment_id;
  SELECT full_name INTO v_renter_name FROM public.profiles WHERE id = NEW.renter_id;

  IF TG_OP = 'INSERT' THEN
    PERFORM public.notify_user(
      v_owner_id,
      'New Rental Request',
      format('%s requested to rent "%s" (%s to %s).', COALESCE(v_renter_name, 'A renter'), COALESCE(v_eq_name, 'Equipment'), NEW.start_date, NEW.end_date),
      'rental',
      'dashboard',
      NEW.id::TEXT,
      'rentals',
      jsonb_build_object('status', NEW.status, 'equipment_id', NEW.equipment_id)
    );

    PERFORM public.notify_user(
      NEW.renter_id,
      'Rental Request Submitted',
      format('Your rental request for "%s" has been sent to the owner and is awaiting confirmation.', COALESCE(v_eq_name, 'Equipment')),
      'rental',
      'dashboard',
      NEW.id::TEXT,
      'rentals',
      jsonb_build_object('status', NEW.status, 'equipment_id', NEW.equipment_id)
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.notify_user(
      NEW.renter_id,
      format('Rental %s', initcap(replace(NEW.status::TEXT, '_', ' '))),
      format('Your rental for "%s" is now %s.', COALESCE(v_eq_name, 'Equipment'), NEW.status::TEXT),
      'rental',
      'dashboard',
      NEW.id::TEXT,
      'rentals',
      jsonb_build_object('status', NEW.status)
    );

    IF NEW.status IN ('CANCELLED', 'DISPUTED') AND v_owner_id IS DISTINCT FROM NEW.renter_id THEN
      PERFORM public.notify_user(
        v_owner_id,
        format('Rental %s', initcap(replace(NEW.status::TEXT, '_', ' '))),
        format('Rental for "%s" was updated to %s.', COALESCE(v_eq_name, 'Equipment'), NEW.status::TEXT),
        'rental',
        'dashboard',
        NEW.id::TEXT,
        'rentals',
        jsonb_build_object('status', NEW.status)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rental_notify ON public.rentals;
CREATE TRIGGER trg_rental_notify
  AFTER INSERT OR UPDATE OF status ON public.rentals
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_rental_events();

-- 5e. Repair Request Created / Status Updated Triggers
CREATE OR REPLACE FUNCTION public.trg_notify_repair_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_name TEXT;
BEGIN
  SELECT full_name INTO v_customer_name FROM public.profiles WHERE id = NEW.customer_id;

  IF TG_OP = 'INSERT' THEN
    IF NEW.technician_id IS NOT NULL THEN
      PERFORM public.notify_user(
        NEW.technician_id,
        'New Repair Request',
        format('%s requested repair for %s (%s).', COALESCE(v_customer_name, 'Customer'), NEW.device_model, NEW.location),
        'repair',
        'dashboard',
        NEW.id::TEXT,
        'repair_requests',
        jsonb_build_object('status', NEW.status)
      );
    END IF;

    PERFORM public.notify_user(
      NEW.customer_id,
      'Repair Request Submitted',
      format('Your repair request for %s has been recorded.', NEW.device_model),
      'repair',
      'dashboard',
      NEW.id::TEXT,
      'repair_requests',
      jsonb_build_object('status', NEW.status)
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.notify_user(
      NEW.customer_id,
      format('Repair %s', initcap(replace(NEW.status::TEXT, '_', ' '))),
      format('Your repair request for %s is now %s.', NEW.device_model, replace(NEW.status::TEXT, '_', ' ')),
      'repair',
      'dashboard',
      NEW.id::TEXT,
      'repair_requests',
      jsonb_build_object('status', NEW.status)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_repair_notify ON public.repair_requests;
CREATE TRIGGER trg_repair_notify
  AFTER INSERT OR UPDATE OF status ON public.repair_requests
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_repair_events();

-- 5f. Reports & Disputes Trigger
CREATE OR REPLACE FUNCTION public.trg_notify_dispute_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.notify_master_admins(
    'New Report / Dispute Filed',
    format('A new %s was filed: %s', replace(NEW.target_type, '_', ' '), left(NEW.reason, 120)),
    'dispute',
    'disputes',
    NEW.id::TEXT,
    'reports_disputes',
    jsonb_build_object('target_type', NEW.target_type, 'reporter_id', NEW.reporter_id)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_dispute_notify ON public.reports_disputes;
CREATE TRIGGER trg_dispute_notify
  AFTER INSERT ON public.reports_disputes
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_dispute_created();

-- 5g. New User Registration Notification Trigger (respects platform_settings)
CREATE OR REPLACE FUNCTION public.trg_notify_new_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_enabled BOOLEAN := TRUE;
BEGIN
  SELECT COALESCE((value::TEXT)::BOOLEAN, TRUE)
  INTO v_enabled
  FROM public.platform_settings
  WHERE key = 'notify_new_registrations'
  LIMIT 1;

  IF v_enabled AND COALESCE(NEW.is_admin, FALSE) = FALSE THEN
    PERFORM public.notify_master_admins(
      'New User Registration',
      format('%s joined RentiPair (%s).', COALESCE(NEW.full_name, 'New user'), COALESCE(NEW.city, 'Unknown city')),
      'registration',
      'users',
      NEW.id::TEXT,
      'profiles',
      jsonb_build_object('user_id', NEW.id, 'full_name', NEW.full_name)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_registration_notify ON public.profiles;
CREATE TRIGGER trg_profile_registration_notify
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_new_registration();

-- 6. ATOMIC ADMIN APPROVAL & ANNOUNCEMENT RPCs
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

  PERFORM public.notify_user(
    v_user_id,
    'Seller Application ' || initcap(replace(new_status, '_', ' ')),
    COALESCE(NULLIF(notes, ''), 'Your seller application status is now ' || new_status || '.'),
    'seller_application',
    'dashboard',
    app_id::TEXT,
    'seller_applications',
    jsonb_build_object('status', new_status)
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

  PERFORM public.notify_user(
    v_app.user_id,
    'Technician Application ' || initcap(replace(new_status, '_', ' ')),
    COALESCE(NULLIF(notes, ''), 'Your technician application status is now ' || new_status || '.'),
    'technician_application',
    'dashboard',
    app_id::TEXT,
    'technician_applications',
    jsonb_build_object('status', new_status)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_broadcast_announcement(
  p_title TEXT,
  p_message TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  IF NOT public.is_master_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Master Admin privileges required.';
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type, target_section)
  SELECT id, p_title, p_message, 'announcement', 'dashboard'
  FROM public.profiles
  WHERE account_status = 'ACTIVE';

  GET DIAGNOSTICS v_count = ROW_COUNT;

  INSERT INTO public.admin_audit_logs (admin_id, action, target_table, metadata)
  VALUES (auth.uid(), 'ANNOUNCEMENT_BROADCAST', 'notifications', jsonb_build_object('title', p_title, 'recipients', v_count));

  RETURN v_count;
END;
$$;

-- 7. SUPABASE STORAGE BUCKETS & PRIVATE DOCUMENT RLS
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('equipment-images', 'equipment-images', true),
  ('avatars', 'avatars', true),
  ('technician-portfolio', 'technician-portfolio', true),
  ('seller-verifications', 'seller-verifications', false),
  ('technician-verifications', 'technician-verifications', false),
  ('repair-images', 'repair-images', false)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

-- Public read for public marketplace buckets
DROP POLICY IF EXISTS "Public read for public buckets" ON storage.objects;
CREATE POLICY "Public read for public buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('equipment-images', 'avatars', 'technician-portfolio'));

-- Authenticated users can upload into their own {uid}/ folder across buckets
DROP POLICY IF EXISTS "Users upload to own folder" ON storage.objects;
CREATE POLICY "Users upload to own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('equipment-images', 'avatars', 'technician-portfolio', 'seller-verifications', 'technician-verifications', 'repair-images')
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

-- Private verification documents: ONLY owner or Master Admin can read
DROP POLICY IF EXISTS "Private docs readable by owner or admin" ON storage.objects;
CREATE POLICY "Private docs readable by owner or admin"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id IN ('seller-verifications', 'technician-verifications', 'repair-images')
    AND (
      (storage.foldername(name))[1] = auth.uid()::TEXT
      OR public.is_master_admin(auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users delete own uploaded files" ON storage.objects;
CREATE POLICY "Users delete own uploaded files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    (storage.foldername(name))[1] = auth.uid()::TEXT
    OR public.is_master_admin(auth.uid())
  );
