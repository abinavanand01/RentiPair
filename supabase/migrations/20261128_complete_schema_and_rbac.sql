-- =====================================================================
-- RentiPair Consolidated Schema, RBAC & Master Admin Migration
-- Preserves existing `profiles` and `user_capabilities` tables
-- Fixes table creation order (`repair_requests` before `conversations`)
-- Contains ZERO fake/demo records
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE capability_type AS ENUM ('RENTER', 'EQUIPMENT_OWNER', 'REPAIR_CUSTOMER', 'TECHNICIAN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE verification_status_type AS ENUM ('DRAFT', 'PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE rental_status_type AS ENUM ('PENDING', 'CONFIRMED', 'ACTIVE', 'RETURN_PENDING', 'COMPLETED', 'CANCELLED', 'DISPUTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE repair_status_type AS ENUM ('REQUESTED', 'FINDING_TECHNICIAN', 'TECHNICIAN_ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. EXTEND EXISTING PROFILES (Non-destructive)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK (account_status IN ('ACTIVE', 'SUSPENDED')),
  ADD COLUMN IF NOT EXISTS suspended_reason TEXT,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;

-- 3. USER ROLES (Authoritative RBAC)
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

-- Backfill USER role for existing profiles
INSERT INTO public.user_roles (user_id, role, status)
SELECT id, 'USER', 'ACTIVE' FROM public.profiles
ON CONFLICT (user_id, role) DO NOTHING;

-- 4. SECURITY HELPER FUNCTIONS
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

-- Prevent non-admins from self-escalating is_admin or account_status
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_master_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;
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

-- 5. EQUIPMENT & EQUIPMENT IMAGES
CREATE TABLE IF NOT EXISTS public.equipment (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  brand TEXT,
  model TEXT,
  condition TEXT DEFAULT 'Good',
  price_per_day NUMERIC(10, 2) NOT NULL CHECK (price_per_day > 0),
  security_deposit NUMERIC(10, 2) NOT NULL DEFAULT 0,
  location TEXT NOT NULL,
  city TEXT NOT NULL,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'UNLISTED')),
  is_available BOOLEAN DEFAULT TRUE,
  rent_to_buy_enabled BOOLEAN DEFAULT FALSE,
  purchase_price NUMERIC(10, 2),
  rent_to_buy_terms TEXT,
  student_discount_enabled BOOLEAN DEFAULT FALSE,
  student_discount_percent INTEGER DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.equipment_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. RENTALS
CREATE TABLE IF NOT EXISTS public.rentals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  renter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  rental_price NUMERIC(10, 2) NOT NULL,
  deposit NUMERIC(10, 2) NOT NULL,
  damage_protection_selected BOOLEAN DEFAULT FALSE,
  damage_protection_fee NUMERIC(10, 2) DEFAULT 0,
  is_rent_to_buy BOOLEAN DEFAULT FALSE,
  student_discount_applied NUMERIC(10, 2) DEFAULT 0,
  status rental_status_type DEFAULT 'PENDING',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_dates CHECK (end_date >= start_date)
);

-- 7. TECHNICIANS, SERVICES & VERIFICATIONS
CREATE TABLE IF NOT EXISTS public.technicians (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  bio TEXT,
  experience_years INTEGER DEFAULT 0,
  service_area TEXT,
  city TEXT,
  verification_status verification_status_type DEFAULT 'DRAFT',
  rating NUMERIC(3, 2) DEFAULT 5.0,
  completed_jobs INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.technician_services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  technician_id UUID NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.technician_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  technician_id UUID NOT NULL REFERENCES public.technicians(id) ON DELETE CASCADE,
  verification_type TEXT NOT NULL,
  status verification_status_type DEFAULT 'PENDING',
  document_path TEXT NOT NULL,
  document_masked_preview TEXT,
  review_notes TEXT,
  reviewed_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. REPAIR REQUESTS (Created BEFORE conversations so FK succeeds)
CREATE TABLE IF NOT EXISTS public.repair_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  technician_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  device_type TEXT NOT NULL,
  device_model TEXT NOT NULL,
  problem_description TEXT NOT NULL,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  location TEXT NOT NULL,
  preferred_date DATE,
  status repair_status_type DEFAULT 'REQUESTED',
  estimated_quote NUMERIC(10, 2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. WISHLISTS, ALERTS, CHAT, VERIFICATIONS, REVIEWS, NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_user_wishlist UNIQUE (user_id, equipment_id)
);

CREATE TABLE IF NOT EXISTS public.availability_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'NOTIFIED', 'CANCELLED')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  notified_at TIMESTAMPTZ,
  CONSTRAINT unique_user_alert UNIQUE (user_id, equipment_id)
);

CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  equipment_id UUID REFERENCES public.equipment(id) ON DELETE SET NULL,
  repair_id UUID REFERENCES public.repair_requests(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  last_message TEXT,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_participant UNIQUE (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution_name TEXT NOT NULL,
  student_email TEXT,
  document_url TEXT,
  status verification_status_type DEFAULT 'PENDING',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'general',
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. SELLER & TECHNICIAN APPLICATIONS, AUDIT LOGS, SETTINGS, DISPUTES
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

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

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

-- 11. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repair_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technician_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports_disputes ENABLE ROW LEVEL SECURITY;

-- 12. RLS POLICIES
DROP POLICY IF EXISTS "Users read own roles or admin reads all" ON public.user_roles;
CREATE POLICY "Users read own roles or admin reads all"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Only Master Admin manages user roles" ON public.user_roles;
CREATE POLICY "Only Master Admin manages user roles"
  ON public.user_roles FOR ALL
  USING (public.is_master_admin(auth.uid()))
  WITH CHECK (public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Approved equipment viewable by all" ON public.equipment;
CREATE POLICY "Approved equipment viewable by all"
  ON public.equipment FOR SELECT
  USING (status = 'APPROVED' OR auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Approved sellers or admins can insert equipment" ON public.equipment;
CREATE POLICY "Approved sellers or admins can insert equipment"
  ON public.equipment FOR INSERT
  WITH CHECK (auth.uid() = owner_id AND (public.has_role(auth.uid(), 'SELLER') OR public.is_master_admin(auth.uid())));

DROP POLICY IF EXISTS "Owners or admins can update equipment" ON public.equipment;
CREATE POLICY "Owners or admins can update equipment"
  ON public.equipment FOR UPDATE
  USING (auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Owners or admins can delete equipment" ON public.equipment;
CREATE POLICY "Owners or admins can delete equipment"
  ON public.equipment FOR DELETE
  USING (auth.uid() = owner_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Equipment images viewable by all" ON public.equipment_images;
CREATE POLICY "Equipment images viewable by all"
  ON public.equipment_images FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users view own rentals or admin views all" ON public.rentals;
CREATE POLICY "Users view own rentals or admin views all"
  ON public.rentals FOR SELECT
  USING (
    auth.uid() = renter_id
    OR auth.uid() IN (SELECT owner_id FROM public.equipment WHERE id = rentals.equipment_id)
    OR public.is_master_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Renters can create rental orders" ON public.rentals;
CREATE POLICY "Renters can create rental orders"
  ON public.rentals FOR INSERT WITH CHECK (auth.uid() = renter_id);

DROP POLICY IF EXISTS "Renters owners or admins can update rental status" ON public.rentals;
CREATE POLICY "Renters owners or admins can update rental status"
  ON public.rentals FOR UPDATE
  USING (
    auth.uid() = renter_id
    OR auth.uid() IN (SELECT owner_id FROM public.equipment WHERE id = rentals.equipment_id)
    OR public.is_master_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Technicians viewable if verified self or admin" ON public.technicians;
CREATE POLICY "Technicians viewable if verified self or admin"
  ON public.technicians FOR SELECT
  USING (verification_status = 'VERIFIED' OR auth.uid() = user_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can create own technician profile" ON public.technicians;
CREATE POLICY "Users can create own technician profile"
  ON public.technicians FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Technicians or admins can update profile" ON public.technicians;
CREATE POLICY "Technicians or admins can update profile"
  ON public.technicians FOR UPDATE
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Technician services viewable by all" ON public.technician_services;
CREATE POLICY "Technician services viewable by all"
  ON public.technician_services FOR SELECT USING (true);

DROP POLICY IF EXISTS "Approved technicians manage own services" ON public.technician_services;
CREATE POLICY "Approved technicians manage own services"
  ON public.technician_services FOR ALL
  USING (
    public.is_master_admin(auth.uid())
    OR (public.has_role(auth.uid(), 'TECHNICIAN') AND EXISTS (
      SELECT 1 FROM public.technicians t WHERE t.id = technician_id AND t.user_id = auth.uid()
    ))
  );

DROP POLICY IF EXISTS "Users view own repair requests or admin views all" ON public.repair_requests;
CREATE POLICY "Users view own repair requests or admin views all"
  ON public.repair_requests FOR SELECT
  USING (auth.uid() = customer_id OR auth.uid() = technician_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Customers can create repair requests" ON public.repair_requests;
CREATE POLICY "Customers can create repair requests"
  ON public.repair_requests FOR INSERT WITH CHECK (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Parties or admins can update repair requests" ON public.repair_requests;
CREATE POLICY "Parties or admins can update repair requests"
  ON public.repair_requests FOR UPDATE
  USING (auth.uid() = customer_id OR auth.uid() = technician_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Users manage own wishlists" ON public.wishlists;
CREATE POLICY "Users manage own wishlists"
  ON public.wishlists FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own availability alerts" ON public.availability_alerts;
CREATE POLICY "Users manage own availability alerts"
  ON public.availability_alerts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users access own conversations" ON public.conversations;
CREATE POLICY "Users access own conversations"
  ON public.conversations FOR ALL
  USING (auth.uid() = created_by OR EXISTS (
    SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = id AND cp.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users access own messages" ON public.messages;
CREATE POLICY "Users access own messages"
  ON public.messages FOR ALL
  USING (auth.uid() = sender_id OR EXISTS (
    SELECT 1 FROM public.conversation_participants cp WHERE cp.conversation_id = conversation_id AND cp.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users manage own student verification" ON public.student_verifications;
CREATE POLICY "Users manage own student verification"
  ON public.student_verifications FOR ALL
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Reviews viewable by everyone" ON public.reviews;
CREATE POLICY "Reviews viewable by everyone"
  ON public.reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users submit reviews" ON public.reviews;
CREATE POLICY "Authenticated users submit reviews"
  ON public.reviews FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users view own seller apps or admin views all" ON public.seller_applications;
CREATE POLICY "Users view own seller apps or admin views all"
  ON public.seller_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Users submit own seller app as PENDING" ON public.seller_applications;
CREATE POLICY "Users submit own seller app as PENDING"
  ON public.seller_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id AND application_status = 'PENDING');

DROP POLICY IF EXISTS "Only Master Admin updates seller apps" ON public.seller_applications;
CREATE POLICY "Only Master Admin updates seller apps"
  ON public.seller_applications FOR UPDATE USING (public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Users view own tech apps or admin views all" ON public.technician_applications;
CREATE POLICY "Users view own tech apps or admin views all"
  ON public.technician_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Users submit own tech app as PENDING" ON public.technician_applications;
CREATE POLICY "Users submit own tech app as PENDING"
  ON public.technician_applications FOR INSERT
  WITH CHECK (auth.uid() = user_id AND application_status = 'PENDING');

DROP POLICY IF EXISTS "Only Master Admin updates tech apps" ON public.technician_applications;
CREATE POLICY "Only Master Admin updates tech apps"
  ON public.technician_applications FOR UPDATE USING (public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Only Master Admin views audit logs" ON public.admin_audit_logs;
CREATE POLICY "Only Master Admin views audit logs"
  ON public.admin_audit_logs FOR SELECT USING (public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Only Master Admin inserts audit logs" ON public.admin_audit_logs;
CREATE POLICY "Only Master Admin inserts audit logs"
  ON public.admin_audit_logs FOR INSERT WITH CHECK (public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Platform settings readable" ON public.platform_settings;
CREATE POLICY "Platform settings readable"
  ON public.platform_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Only Master Admin updates settings" ON public.platform_settings;
CREATE POLICY "Only Master Admin updates settings"
  ON public.platform_settings FOR ALL USING (public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Users view own disputes or admin views all" ON public.reports_disputes;
CREATE POLICY "Users view own disputes or admin views all"
  ON public.reports_disputes FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_master_admin(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users submit disputes" ON public.reports_disputes;
CREATE POLICY "Authenticated users submit disputes"
  ON public.reports_disputes FOR INSERT WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Only Master Admin updates disputes" ON public.reports_disputes;
CREATE POLICY "Only Master Admin updates disputes"
  ON public.reports_disputes FOR UPDATE USING (public.is_master_admin(auth.uid()));
