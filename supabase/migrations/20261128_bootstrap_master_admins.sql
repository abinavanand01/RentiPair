-- =====================================================================
-- RentiPair Master Admin Bootstrap Migration
-- Designated Master Admins:
--   - uvashridevaraj@gmail.com
--   - aabinavanand01@gmail.com
-- =====================================================================

-- 1. Server-only table of designated Master Admin emails (no public/client RLS access)
CREATE TABLE IF NOT EXISTS public.designated_master_admins (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.designated_master_admins ENABLE ROW LEVEL SECURITY;
-- Intentionally NO SELECT/INSERT/UPDATE/DELETE policies for anon or authenticated users.

INSERT INTO public.designated_master_admins (email)
VALUES
  ('uvashridevaraj@gmail.com'),
  ('aabinavanand01@gmail.com')
ON CONFLICT (email) DO NOTHING;

-- 2. Update handle_new_user() trigger so designated Master Admins receive
--    MASTER_ADMIN role automatically on Supabase Auth signup (using their UUID),
--    while all other users receive USER + RENTER only.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_designated_admin BOOLEAN := FALSE;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.designated_master_admins
    WHERE lower(email) = lower(NEW.email)
  ) INTO v_is_designated_admin;

  INSERT INTO public.profiles (
    id, user_id, full_name, avatar_url, phone, city, onboarding_completed, is_admin, account_status
  )
  VALUES (
    NEW.id,
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'city', 'Chennai'),
    v_is_designated_admin,
    v_is_designated_admin,
    'ACTIVE'
  )
  ON CONFLICT (id) DO UPDATE SET
    is_admin = CASE WHEN v_is_designated_admin THEN TRUE ELSE public.profiles.is_admin END,
    account_status = 'ACTIVE',
    updated_at = NOW();

  INSERT INTO public.user_roles (user_id, role, status)
  VALUES (NEW.id, 'USER', 'ACTIVE')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.user_capabilities (user_id, capability)
  VALUES (NEW.id, 'RENTER')
  ON CONFLICT (user_id, capability) DO NOTHING;

  IF v_is_designated_admin THEN
    INSERT INTO public.user_roles (user_id, role, status)
    VALUES (NEW.id, 'MASTER_ADMIN', 'ACTIVE')
    ON CONFLICT (user_id, role) DO UPDATE SET status = 'ACTIVE', updated_at = NOW();
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Immediately assign MASTER_ADMIN by UUID for any designated admin already in auth.users
DO $$
DECLARE
  v_rec RECORD;
BEGIN
  FOR v_rec IN
    SELECT u.id, u.email, u.raw_user_meta_data
    FROM auth.users u
    JOIN public.designated_master_admins d ON lower(u.email) = lower(d.email)
  LOOP
    INSERT INTO public.profiles (
      id, user_id, full_name, avatar_url, phone, city, onboarding_completed, is_admin, account_status
    )
    VALUES (
      v_rec.id,
      v_rec.id,
      COALESCE(v_rec.raw_user_meta_data->>'full_name', split_part(v_rec.email, '@', 1)),
      COALESCE(v_rec.raw_user_meta_data->>'avatar_url', ''),
      COALESCE(v_rec.raw_user_meta_data->>'phone', ''),
      COALESCE(v_rec.raw_user_meta_data->>'city', 'Chennai'),
      TRUE,
      TRUE,
      'ACTIVE'
    )
    ON CONFLICT (id) DO UPDATE SET
      is_admin = TRUE,
      onboarding_completed = TRUE,
      account_status = 'ACTIVE',
      updated_at = NOW();

    INSERT INTO public.user_roles (user_id, role, status)
    VALUES (v_rec.id, 'USER', 'ACTIVE')
    ON CONFLICT (user_id, role) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role, status)
    VALUES (v_rec.id, 'MASTER_ADMIN', 'ACTIVE')
    ON CONFLICT (user_id, role) DO UPDATE SET status = 'ACTIVE', updated_at = NOW();
  END LOOP;
END $$;
