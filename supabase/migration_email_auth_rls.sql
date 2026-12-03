-- ==========================================================
-- VOWS INCREMENTAL MIGRATION FOR ALREADY-EXECUTED DATABASES
-- Run this in Supabase SQL Editor if you already ran the initial 12-table schema.sql
-- ==========================================================

-- 1. Update profiles for Email/Password Auth (make phone optional, add email)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT UNIQUE;
ALTER TABLE public.profiles ALTER COLUMN phone DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(COALESCE(NEW.email, 'User'), '@', 1)),
    NULLIF(TRIM(NEW.email), ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone)), '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.profiles.full_name),
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Add email to wedding_members and allow optional phone
ALTER TABLE public.wedding_members ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.wedding_members ALTER COLUMN phone SET DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_wedding_members_user ON public.wedding_members(user_id);

-- 3. Extend guest_invitations to store both guest token hashes and admin invitation links
ALTER TABLE public.guest_invitations ADD COLUMN IF NOT EXISTS invite_type TEXT NOT NULL DEFAULT 'guest';
ALTER TABLE public.guest_invitations ADD COLUMN IF NOT EXISTS invitee_name TEXT;
ALTER TABLE public.guest_invitations ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.guest_invitations ADD COLUMN IF NOT EXISTS role TEXT;
ALTER TABLE public.guest_invitations ADD COLUMN IF NOT EXISTS side TEXT;
ALTER TABLE public.guest_invitations ADD COLUMN IF NOT EXISTS token TEXT UNIQUE;
ALTER TABLE public.guest_invitations ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_guest_invitations_wedding ON public.guest_invitations(wedding_id);

-- 4. Enable RLS on guest_invitations & add missing RLS policies across all 12 tables
ALTER TABLE public.guest_invitations ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_wedding_admin(target_wedding_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.weddings
    WHERE id = target_wedding_id
      AND created_by = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.wedding_members
    WHERE wedding_id = target_wedding_id
      AND status = 'active'
      AND (
        user_id = auth.uid()
        OR (email IS NOT NULL AND lower(email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
      )
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

DROP POLICY IF EXISTS "Admins manage wedding members" ON public.wedding_members;
CREATE POLICY "Admins manage wedding members" ON public.wedding_members
  FOR ALL USING (public.is_wedding_admin(wedding_id)) WITH CHECK (public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins manage event sections" ON public.event_sections;
CREATE POLICY "Admins manage event sections" ON public.event_sections
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_sections.event_id AND public.is_wedding_admin(e.wedding_id)
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_sections.event_id AND public.is_wedding_admin(e.wedding_id)
    )
  );

DROP POLICY IF EXISTS "Admins manage guest invitations" ON public.guest_invitations;
CREATE POLICY "Admins manage guest invitations" ON public.guest_invitations
  FOR ALL USING (public.is_wedding_admin(wedding_id)) WITH CHECK (public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins manage event guest access" ON public.event_guest_access;
CREATE POLICY "Admins manage event guest access" ON public.event_guest_access
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.guest_parties gp
      WHERE gp.id = event_guest_access.guest_party_id AND public.is_wedding_admin(gp.wedding_id)
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.guest_parties gp
      WHERE gp.id = event_guest_access.guest_party_id AND public.is_wedding_admin(gp.wedding_id)
    )
  );

DROP POLICY IF EXISTS "Admins manage event rsvps" ON public.event_rsvps;
CREATE POLICY "Admins manage event rsvps" ON public.event_rsvps
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.guest_parties gp
      WHERE gp.id = event_rsvps.guest_party_id AND public.is_wedding_admin(gp.wedding_id)
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.guest_parties gp
      WHERE gp.id = event_rsvps.guest_party_id AND public.is_wedding_admin(gp.wedding_id)
    )
  );

DROP POLICY IF EXISTS "Admins manage rsvp attendees" ON public.rsvp_attendees;
CREATE POLICY "Admins manage rsvp attendees" ON public.rsvp_attendees
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.event_rsvps er
      JOIN public.guest_parties gp ON gp.id = er.guest_party_id
      WHERE er.id = rsvp_attendees.rsvp_id AND public.is_wedding_admin(gp.wedding_id)
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.event_rsvps er
      JOIN public.guest_parties gp ON gp.id = er.guest_party_id
      WHERE er.id = rsvp_attendees.rsvp_id AND public.is_wedding_admin(gp.wedding_id)
    )
  );

DROP POLICY IF EXISTS "Admins view and create activity logs" ON public.activity_logs;
CREATE POLICY "Admins view and create activity logs" ON public.activity_logs
  FOR ALL USING (public.is_wedding_admin(wedding_id)) WITH CHECK (public.is_wedding_admin(wedding_id));

-- Realtime publications for live dashboard sync
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.guest_parties;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.wedding_members;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
