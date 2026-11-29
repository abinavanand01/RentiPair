-- =====================================================================
-- RentiPair Equipment Listing Verification & Admin Approval Workflow
-- Migration: 20261128_equipment_verification_workflow.sql
-- Reuses: equipment, equipment_images, profiles, user_capabilities,
--         notifications, admin_audit_logs
-- =====================================================================

-- 1. EXTEND EXISTING EQUIPMENT & EQUIPMENT_IMAGES TABLES (Non-destructive)
ALTER TABLE public.equipment
  ADD COLUMN IF NOT EXISTS purchase_year INTEGER,
  ADD COLUMN IF NOT EXISTS serial_number TEXT,
  ADD COLUMN IF NOT EXISTS price_per_week NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS min_rental_days INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS max_rental_days INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS delivery_available BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS pickup_available BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE public.equipment_images
  ADD COLUMN IF NOT EXISTS storage_path TEXT,
  ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_equipment_status_created
  ON public.equipment (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_equipment_owner_id
  ON public.equipment (owner_id);

CREATE INDEX IF NOT EXISTS idx_equipment_images_equipment_order
  ON public.equipment_images (equipment_id, display_order);

-- 2. PREVENT SELLERS FROM SELF-APPROVING OR BYPASSING MODERATION
CREATE OR REPLACE FUNCTION public.enforce_equipment_moderation_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Master Admins & service_role bypass seller restrictions
  IF auth.uid() IS NULL OR public.is_master_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'PENDING';
    NEW.submitted_at := NOW();
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.rejection_reason := NULL;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Block sellers from forging review metadata or directly setting APPROVED/ACTIVE/REJECTED
    IF NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
      RAISE EXCEPTION 'Unauthorized: Only Master Admin can modify review metadata.';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      -- Sellers may only deactivate an approved listing (INACTIVE) or resubmit a rejected listing (PENDING)
      IF OLD.status IN ('APPROVED', 'ACTIVE') AND NEW.status = 'INACTIVE' THEN
        NEW.is_available := FALSE;
      ELSIF OLD.status = 'INACTIVE' AND NEW.status IN ('APPROVED', 'ACTIVE') THEN
        -- Only allow reactivating if it was previously reviewed by an admin
        IF OLD.reviewed_by IS NULL THEN
          RAISE EXCEPTION 'Unauthorized: Listing must be approved by an administrator.';
        END IF;
      ELSIF NEW.status = 'PENDING' THEN
        NEW.submitted_at := NOW();
        NEW.reviewed_by := NULL;
        NEW.reviewed_at := NULL;
        NEW.rejection_reason := NULL;
      ELSE
        RAISE EXCEPTION 'Unauthorized: Sellers cannot directly approve or reject equipment listings.';
      END IF;
    END IF;

    -- Material edits to an approved/rejected listing require admin re-verification
    IF (NEW.name IS DISTINCT FROM OLD.name
        OR NEW.description IS DISTINCT FROM OLD.description
        OR NEW.category IS DISTINCT FROM OLD.category
        OR NEW.condition IS DISTINCT FROM OLD.condition
        OR NEW.price_per_day IS DISTINCT FROM OLD.price_per_day
        OR NEW.images IS DISTINCT FROM OLD.images) THEN
      NEW.status := 'PENDING';
      NEW.submitted_at := NOW();
      NEW.reviewed_by := NULL;
      NEW.reviewed_at := NULL;
      NEW.rejection_reason := NULL;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_equipment_moderation ON public.equipment;
CREATE TRIGGER trg_enforce_equipment_moderation
  BEFORE INSERT OR UPDATE ON public.equipment
  FOR EACH ROW EXECUTE FUNCTION public.enforce_equipment_moderation_rules();

-- 3. PUBLIC MARKETPLACE VISIBILITY RLS (PENDING & REJECTED NEVER PUBLIC)
DROP POLICY IF EXISTS "Approved equipment viewable by all" ON public.equipment;
CREATE POLICY "Approved equipment viewable by all"
  ON public.equipment FOR SELECT
  USING (
    (
      status IN ('APPROVED', 'ACTIVE')
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = equipment.owner_id
          AND p.account_status = 'ACTIVE'
      )
    )
    OR auth.uid() = owner_id
    OR public.is_master_admin(auth.uid())
  );

-- Equipment images RLS: sellers manage images for their own listings; public reads approved listings
DROP POLICY IF EXISTS "Equipment images viewable by all" ON public.equipment_images;
CREATE POLICY "Equipment images viewable by authorized users"
  ON public.equipment_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.equipment e
      WHERE e.id = equipment_images.equipment_id
        AND (
          e.status IN ('APPROVED', 'ACTIVE')
          OR e.owner_id = auth.uid()
          OR public.is_master_admin(auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "Sellers manage own equipment images" ON public.equipment_images;
CREATE POLICY "Sellers manage own equipment images"
  ON public.equipment_images FOR ALL
  TO authenticated
  USING (
    public.is_master_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.equipment e
      WHERE e.id = equipment_images.equipment_id
        AND e.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_master_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.equipment e
      WHERE e.id = equipment_images.equipment_id
        AND e.owner_id = auth.uid()
    )
  );

-- 4. ADMIN NOTIFICATION TRIGGER (NEW OR RESUBMITTED PENDING LISTINGS ONLY)
CREATE OR REPLACE FUNCTION public.trg_notify_equipment_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seller_name TEXT;
  v_submitted_str TEXT;
BEGIN
  SELECT full_name INTO v_seller_name FROM public.profiles WHERE id = NEW.owner_id;
  v_submitted_str := to_char(COALESCE(NEW.submitted_at, NOW()) AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY HH12:MI AM');

  IF TG_OP = 'INSERT' AND NEW.status = 'PENDING' THEN
    PERFORM public.notify_master_admins(
      'New Equipment Listing Pending Approval',
      format('%s listed "%s" (%s, %s) on %s.', COALESCE(v_seller_name, 'Seller'), NEW.name, NEW.category, COALESCE(NEW.city, NEW.location), v_submitted_str),
      'equipment_moderation',
      'pending_equipment',
      NEW.id::TEXT,
      'equipment',
      jsonb_build_object(
        'product_name', NEW.name,
        'seller_name', COALESCE(v_seller_name, 'Seller'),
        'listing_id', NEW.id,
        'category', NEW.category,
        'location', COALESCE(NEW.city, NEW.location),
        'submitted_at', COALESCE(NEW.submitted_at, NOW())
      )
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'PENDING' THEN
    PERFORM public.notify_master_admins(
      'New Equipment Listing Pending Approval',
      format('%s resubmitted "%s" (%s, %s) for review.', COALESCE(v_seller_name, 'Seller'), NEW.name, NEW.category, COALESCE(NEW.city, NEW.location)),
      'equipment_moderation',
      'pending_equipment',
      NEW.id::TEXT,
      'equipment',
      jsonb_build_object(
        'product_name', NEW.name,
        'seller_name', COALESCE(v_seller_name, 'Seller'),
        'listing_id', NEW.id,
        'category', NEW.category,
        'location', COALESCE(NEW.city, NEW.location),
        'submitted_at', COALESCE(NEW.submitted_at, NOW())
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_equipment_notify ON public.equipment;
CREATE TRIGGER trg_equipment_notify
  AFTER INSERT OR UPDATE OF status ON public.equipment
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_equipment_events();

-- 5. ATOMIC ADMIN EQUIPMENT REVIEW RPC (APPROVE / REJECT + AUDIT LOG + NOTIFICATION)
CREATE OR REPLACE FUNCTION public.admin_review_equipment(
  p_equipment_id UUID,
  p_new_status TEXT,
  p_rejection_reason TEXT DEFAULT NULL,
  p_checklist JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_eq RECORD;
  v_norm_status TEXT;
BEGIN
  IF NOT public.is_master_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Master Admin privileges required.';
  END IF;

  v_norm_status := upper(trim(p_new_status));
  IF v_norm_status NOT IN ('APPROVED', 'ACTIVE', 'REJECTED', 'INACTIVE') THEN
    RAISE EXCEPTION 'Invalid equipment review status: %', p_new_status;
  END IF;

  IF v_norm_status = 'REJECTED' AND (p_rejection_reason IS NULL OR length(trim(p_rejection_reason)) < 3) THEN
    RAISE EXCEPTION 'A rejection reason is required when rejecting an equipment listing.';
  END IF;

  SELECT * INTO v_eq FROM public.equipment WHERE id = p_equipment_id;
  IF v_eq.id IS NULL THEN
    RAISE EXCEPTION 'Equipment listing not found.';
  END IF;

  UPDATE public.equipment
  SET status = v_norm_status,
      is_available = (v_norm_status IN ('APPROVED', 'ACTIVE')),
      reviewed_by = auth.uid(),
      reviewed_at = NOW(),
      rejection_reason = CASE WHEN v_norm_status = 'REJECTED' THEN trim(p_rejection_reason) ELSE NULL END,
      updated_at = NOW()
  WHERE id = p_equipment_id;

  INSERT INTO public.admin_audit_logs (
    admin_id,
    action,
    target_user_id,
    target_record_id,
    target_table,
    metadata
  )
  VALUES (
    auth.uid(),
    'EQUIPMENT_' || v_norm_status,
    v_eq.owner_id,
    p_equipment_id::TEXT,
    'equipment',
    jsonb_build_object(
      'previous_status', v_eq.status,
      'new_status', v_norm_status,
      'rejection_reason', p_rejection_reason,
      'checklist', COALESCE(p_checklist, '{}'::JSONB)
    )
  );

  IF v_norm_status IN ('APPROVED', 'ACTIVE') THEN
    PERFORM public.notify_user(
      v_eq.owner_id,
      'Equipment Listing Approved',
      'Congratulations! Your equipment listing has been approved and is now available on RentiPair.',
      'equipment_moderation',
      'dashboard',
      p_equipment_id::TEXT,
      'equipment',
      jsonb_build_object('status', v_norm_status, 'listing_id', p_equipment_id)
    );
  ELSIF v_norm_status = 'REJECTED' THEN
    PERFORM public.notify_user(
      v_eq.owner_id,
      'Equipment Listing Not Approved',
      format('Your equipment listing could not be approved. Reason: %s', trim(p_rejection_reason)),
      'equipment_moderation',
      'dashboard',
      p_equipment_id::TEXT,
      'equipment',
      jsonb_build_object('status', v_norm_status, 'listing_id', p_equipment_id, 'rejection_reason', trim(p_rejection_reason))
    );
  END IF;
END;
$$;

-- 6. PRIVATE STORAGE BUCKET & SIGNED-URL-ONLY SECURITY FOR EQUIPMENT IMAGES
UPDATE storage.buckets
SET public = FALSE
WHERE id = 'equipment-images';

DROP POLICY IF EXISTS "Public read for public buckets" ON storage.objects;
CREATE POLICY "Public read for public buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('avatars', 'technician-portfolio'));

DROP POLICY IF EXISTS "Equipment images private until approved" ON storage.objects;
CREATE POLICY "Equipment images private until approved"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'equipment-images'
    AND (
      (storage.foldername(name))[1] = auth.uid()::TEXT
      OR public.is_master_admin(auth.uid())
      OR EXISTS (
        SELECT 1
        FROM public.equipment_images ei
        JOIN public.equipment e ON e.id = ei.equipment_id
        WHERE (ei.storage_path = name OR ei.image_url = name)
          AND e.status IN ('APPROVED', 'ACTIVE')
      )
    )
  );

DROP POLICY IF EXISTS "Sellers update own equipment images" ON storage.objects;
CREATE POLICY "Sellers update own equipment images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'equipment-images'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );
