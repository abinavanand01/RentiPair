-- =====================================================================
-- RentiPair Equipment Storage Bucket, Tables, RLS & Approval Workflow
-- Migration: 20261129_equipment_storage_and_workflow.sql
-- Safe & Idempotent: Preserves all existing records & admin permissions
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CREATE / EXTEND PUBLIC.EQUIPMENT & PUBLIC.EQUIPMENT_IMAGES
CREATE TABLE IF NOT EXISTS public.equipment (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  brand TEXT,
  model TEXT,
  condition TEXT DEFAULT 'Good',
  purchase_year INTEGER,
  serial_number TEXT,
  price_per_day NUMERIC(10, 2) NOT NULL CHECK (price_per_day > 0),
  price_per_week NUMERIC(10, 2),
  security_deposit NUMERIC(10, 2) NOT NULL DEFAULT 0,
  min_rental_days INTEGER NOT NULL DEFAULT 1,
  max_rental_days INTEGER NOT NULL DEFAULT 30,
  delivery_available BOOLEAN NOT NULL DEFAULT TRUE,
  pickup_available BOOLEAN NOT NULL DEFAULT TRUE,
  location TEXT NOT NULL,
  city TEXT NOT NULL,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  status TEXT DEFAULT 'PENDING'
    CHECK (status IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ACTIVE', 'INACTIVE', 'UNLISTED')),
  is_available BOOLEAN DEFAULT TRUE,
  rent_to_buy_enabled BOOLEAN DEFAULT FALSE,
  purchase_price NUMERIC(10, 2),
  rent_to_buy_terms TEXT,
  student_discount_enabled BOOLEAN DEFAULT FALSE,
  student_discount_percent INTEGER DEFAULT 10,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS public.equipment_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  storage_path TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.equipment_images
  ADD COLUMN IF NOT EXISTS storage_path TEXT,
  ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_equipment_status_created
  ON public.equipment (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_equipment_owner_id
  ON public.equipment (owner_id);

CREATE INDEX IF NOT EXISTS idx_equipment_images_equipment_order
  ON public.equipment_images (equipment_id, display_order);

-- 2. HELPER FUNCTION FOR SELLER CAPABILITY CHECK
CREATE OR REPLACE FUNCTION public.is_approved_seller(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_master_admin(uid)
  OR EXISTS (
    SELECT 1 FROM public.user_capabilities
    WHERE user_id = uid AND capability = 'EQUIPMENT_OWNER'
  )
  OR EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = uid AND role = 'SELLER' AND status = 'ACTIVE'
  );
$$;

-- 3. ROW LEVEL SECURITY ON EQUIPMENT & EQUIPMENT_IMAGES
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Approved equipment viewable by all" ON public.equipment;
CREATE POLICY "Approved equipment viewable by all"
  ON public.equipment FOR SELECT
  USING (
    (
      status IN ('APPROVED', 'ACTIVE')
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = equipment.owner_id
          AND COALESCE(p.account_status, 'ACTIVE') = 'ACTIVE'
      )
    )
    OR auth.uid() = owner_id
    OR public.is_master_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Approved sellers or admins can insert equipment" ON public.equipment;
CREATE POLICY "Approved sellers or admins can insert equipment"
  ON public.equipment FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = owner_id
    AND public.is_approved_seller(auth.uid())
  );

DROP POLICY IF EXISTS "Owners or admins can update equipment" ON public.equipment;
CREATE POLICY "Owners or admins can update equipment"
  ON public.equipment FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Owners or admins can delete equipment" ON public.equipment;
CREATE POLICY "Owners or admins can delete equipment"
  ON public.equipment FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Equipment images viewable by authorized users" ON public.equipment_images;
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

-- 4. MODERATION & ADMIN NOTIFICATION TRIGGERS
CREATE OR REPLACE FUNCTION public.enforce_equipment_moderation_rules()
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
    NEW.status := 'PENDING';
    NEW.is_available := FALSE;
    NEW.submitted_at := NOW();
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.rejection_reason := NULL;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
      RAISE EXCEPTION 'Unauthorized: Only Master Admin can modify review metadata.';
    END IF;

    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF OLD.status IN ('APPROVED', 'ACTIVE') AND NEW.status = 'INACTIVE' THEN
        NEW.is_available := FALSE;
      ELSIF OLD.status = 'INACTIVE' AND NEW.status IN ('APPROVED', 'ACTIVE') THEN
        IF OLD.reviewed_by IS NULL THEN
          RAISE EXCEPTION 'Unauthorized: Listing must be approved by an administrator.';
        END IF;
      ELSIF NEW.status = 'PENDING' THEN
        NEW.submitted_at := NOW();
        NEW.is_available := FALSE;
        NEW.reviewed_by := NULL;
        NEW.reviewed_at := NULL;
        NEW.rejection_reason := NULL;
      ELSE
        RAISE EXCEPTION 'Unauthorized: Sellers cannot directly approve or reject equipment listings.';
      END IF;
    END IF;

    IF (NEW.name IS DISTINCT FROM OLD.name
        OR NEW.description IS DISTINCT FROM OLD.description
        OR NEW.category IS DISTINCT FROM OLD.category
        OR NEW.condition IS DISTINCT FROM OLD.condition
        OR NEW.price_per_day IS DISTINCT FROM OLD.price_per_day
        OR NEW.images IS DISTINCT FROM OLD.images) THEN
      NEW.status := 'PENDING';
      NEW.is_available := FALSE;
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

CREATE OR REPLACE FUNCTION public.trg_notify_equipment_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID;
  v_seller_name TEXT;
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.status = 'PENDING')
     OR (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'PENDING') THEN
    SELECT full_name INTO v_seller_name FROM public.profiles WHERE id = NEW.owner_id;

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
        'New Equipment Listing Pending Approval',
        format('%s listed "%s" (%s, %s).', COALESCE(v_seller_name, 'Seller'), NEW.name, NEW.category, COALESCE(NEW.city, NEW.location)),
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
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_equipment_notify ON public.equipment;
CREATE TRIGGER trg_equipment_notify
  AFTER INSERT OR UPDATE OF status ON public.equipment
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_equipment_events();

-- 5. ATOMIC ADMIN EQUIPMENT REVIEW RPC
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
    admin_id, action, target_user_id, target_record_id, target_table, metadata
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

  INSERT INTO public.notifications (
    user_id, title, message, type, target_section, reference_id, reference_table
  )
  VALUES (
    v_eq.owner_id,
    CASE WHEN v_norm_status IN ('APPROVED', 'ACTIVE') THEN 'Equipment Listing Approved' ELSE 'Equipment Listing Not Approved' END,
    CASE
      WHEN v_norm_status IN ('APPROVED', 'ACTIVE') THEN 'Congratulations! Your equipment listing has been approved and is now available on RentiPair.'
      ELSE format('Your equipment listing could not be approved. Reason: %s', trim(p_rejection_reason))
    END,
    'equipment_moderation',
    'dashboard',
    p_equipment_id::TEXT,
    'equipment'
  );
END;
$$;

-- 6. SUPABASE STORAGE BUCKET 'equipment-images' & SECURE RLS POLICIES
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'equipment-images',
  'equipment-images',
  FALSE,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];

DROP POLICY IF EXISTS "Sellers upload equipment images to own folder" ON storage.objects;
CREATE POLICY "Sellers upload equipment images to own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'equipment-images'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND public.is_approved_seller(auth.uid())
  );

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

DROP POLICY IF EXISTS "Sellers delete own equipment images" ON storage.objects;
CREATE POLICY "Sellers delete own equipment images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'equipment-images'
    AND (
      (storage.foldername(name))[1] = auth.uid()::TEXT
      OR public.is_master_admin(auth.uid())
    )
  );

-- 7. ENABLE REALTIME & REFRESH POSTGREST SCHEMA CACHE
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'equipment'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.equipment;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'equipment_images'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.equipment_images;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
