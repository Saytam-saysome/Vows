-- ==========================================================
-- VOWS WEDDING MANAGEMENT PLATFORM
-- Complete PostgreSQL + Supabase Relational Schema (12 Tables)
-- Run this in your Supabase SQL Editor for a fresh project.
-- If you already ran the initial schema, run /supabase/migration_email_auth_rls.sql instead.
-- ==========================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (Synced with auth.users for Email/Password Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automatically create/sync a profile row when a user signs up via Supabase Auth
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

-- 2. Weddings
CREATE TABLE IF NOT EXISTS public.weddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  bride_name TEXT NOT NULL,
  groom_name TEXT NOT NULL,
  wedding_date DATE NOT NULL,
  location TEXT NOT NULL,
  venue_city TEXT NOT NULL DEFAULT '',
  cover_image TEXT,
  story TEXT,
  status TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'in_progress', 'completed')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Wedding Members (Co-owners, Family Admins, Event Managers)
CREATE TABLE IF NOT EXISTS public.wedding_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'event_manager', 'guest')),
  side TEXT NOT NULL DEFAULT 'joint' CHECK (side IN ('bride', 'groom', 'joint')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'declined')),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  joined_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_wedding_members_wedding ON public.wedding_members(wedding_id);
CREATE INDEX IF NOT EXISTS idx_wedding_members_phone ON public.wedding_members(phone);
CREATE INDEX IF NOT EXISTS idx_wedding_members_user ON public.wedding_members(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_wedding_members_unique_user
  ON public.wedding_members(wedding_id, user_id)
  WHERE user_id IS NOT NULL;

-- 4. Events / Celebrations (Haldi, Mehendi, Sangeet, Wedding, Reception)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'custom',
  date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  venue_name TEXT NOT NULL,
  venue_address TEXT NOT NULL DEFAULT '',
  map_url TEXT,
  cover_image TEXT,
  dress_code TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_wedding ON public.events(wedding_id);

-- 5. Event Information Sections
CREATE TABLE IF NOT EXISTS public.event_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'custom',
  content TEXT NOT NULL,
  media_url TEXT,
  link_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_sections_event ON public.event_sections(event_id);

-- 6. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  author_name TEXT NOT NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent', 'pinned')),
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcements_wedding ON public.announcements(wedding_id);

-- 7. Guest Parties (Households / Self-Registered Guests)
CREATE TABLE IF NOT EXISTS public.guest_parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  primary_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  max_attendees INT NOT NULL DEFAULT 1 CHECK (max_attendees >= 1),
  notes TEXT,
  invitation_token TEXT UNIQUE NOT NULL,
  invite_status TEXT NOT NULL DEFAULT 'created' CHECK (invite_status IN ('created', 'sent', 'viewed', 'rsvp_completed', 'revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_guest_parties_wedding ON public.guest_parties(wedding_id);
CREATE INDEX IF NOT EXISTS idx_guest_parties_token ON public.guest_parties(invitation_token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_guest_parties_wedding_user
  ON public.guest_parties(wedding_id, user_id)
  WHERE user_id IS NOT NULL;

-- 8. Guest Invitations (General Guest & Admin Invitation Links)
CREATE TABLE IF NOT EXISTS public.guest_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  guest_party_id UUID REFERENCES public.guest_parties(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  invite_type TEXT NOT NULL DEFAULT 'guest' CHECK (invite_type IN ('guest', 'admin')),
  invitee_name TEXT,
  phone TEXT,
  role TEXT CHECK (role IN ('owner', 'admin', 'event_manager')),
  side TEXT CHECK (side IN ('bride', 'groom', 'joint')),
  token TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_guest_invitations_wedding ON public.guest_invitations(wedding_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_guest_invitations_active_general
  ON public.guest_invitations(wedding_id, invite_type)
  WHERE revoked_at IS NULL
    AND guest_party_id IS NULL
    AND status <> 'revoked';

-- 9. Event Guest Access (Which functions a guest household is invited to)
CREATE TABLE IF NOT EXISTS public.event_guest_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_party_id UUID NOT NULL REFERENCES public.guest_parties(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  UNIQUE(guest_party_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_event_guest_access_party ON public.event_guest_access(guest_party_id);
CREATE INDEX IF NOT EXISTS idx_event_guest_access_event ON public.event_guest_access(event_id);

-- 10. Event RSVPs (One consolidated RSVP per household per event)
CREATE TABLE IF NOT EXISTS public.event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_party_id UUID NOT NULL REFERENCES public.guest_parties(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('attending', 'not_attending', 'maybe')),
  attendee_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(guest_party_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_event_rsvps_event ON public.event_rsvps(event_id);
CREATE INDEX IF NOT EXISTS idx_event_rsvps_guest ON public.event_rsvps(guest_party_id);

-- 11. RSVP Individual Attendees & Dietary Preferences
CREATE TABLE IF NOT EXISTS public.rsvp_attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rsvp_id UUID NOT NULL REFERENCES public.event_rsvps(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  food_preference TEXT NOT NULL CHECK (food_preference IN ('veg', 'non_veg', 'special')),
  dietary_notes TEXT,
  is_child BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_rsvp_attendees_rsvp ON public.rsvp_attendees(rsvp_id);

-- 12. Activity Logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_wedding ON public.activity_logs(wedding_id);

-- ==========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_guest_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsvp_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper functions for strict Owner, Admin, and Member/Guest separation
CREATE OR REPLACE FUNCTION public.is_wedding_owner(target_wedding_id UUID)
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
      AND role = 'owner'
      AND (
        user_id = auth.uid()
        OR (email IS NOT NULL AND lower(email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
      )
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_wedding_admin(target_wedding_id UUID)
RETURNS BOOLEAN AS $$
  SELECT public.is_wedding_owner(target_wedding_id)
  OR EXISTS (
    SELECT 1 FROM public.wedding_members
    WHERE wedding_id = target_wedding_id
      AND status = 'active'
      AND role IN ('owner', 'admin', 'event_manager')
      AND (
        user_id = auth.uid()
        OR (email IS NOT NULL AND lower(email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
      )
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_wedding_member(target_wedding_id UUID)
RETURNS BOOLEAN AS $$
  SELECT public.is_wedding_admin(target_wedding_id)
  OR EXISTS (
    SELECT 1 FROM public.wedding_members
    WHERE wedding_id = target_wedding_id
      AND status = 'active'
      AND role = 'guest'
      AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 1. Profiles
DROP POLICY IF EXISTS "Users manage own profile" ON public.profiles;
CREATE POLICY "Users manage own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- 2. Weddings
DROP POLICY IF EXISTS "Members can view their weddings" ON public.weddings;
CREATE POLICY "Members can view their weddings" ON public.weddings
  FOR SELECT USING (public.is_wedding_member(id));

DROP POLICY IF EXISTS "Authenticated users create weddings" ON public.weddings;
CREATE POLICY "Authenticated users create weddings" ON public.weddings
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND (created_by IS NULL OR created_by = auth.uid()));

DROP POLICY IF EXISTS "Admins update weddings" ON public.weddings;
CREATE POLICY "Admins update weddings" ON public.weddings
  FOR UPDATE USING (public.is_wedding_admin(id)) WITH CHECK (public.is_wedding_admin(id));

DROP POLICY IF EXISTS "Owners delete weddings" ON public.weddings;
CREATE POLICY "Owners delete weddings" ON public.weddings
  FOR DELETE USING (public.is_wedding_owner(id));

-- 3. Wedding Members
DROP POLICY IF EXISTS "Members view own membership or admins manage" ON public.wedding_members;
CREATE POLICY "Members view own membership or admins manage" ON public.wedding_members
  FOR SELECT USING (user_id = auth.uid() OR public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins write non-owner members" ON public.wedding_members;
CREATE POLICY "Admins write non-owner members" ON public.wedding_members
  FOR INSERT WITH CHECK (
    public.is_wedding_owner(wedding_id)
    OR (public.is_wedding_admin(wedding_id) AND role IN ('admin', 'event_manager', 'guest'))
  );

DROP POLICY IF EXISTS "Admins update non-owner members" ON public.wedding_members;
CREATE POLICY "Admins update non-owner members" ON public.wedding_members
  FOR UPDATE USING (
    public.is_wedding_owner(wedding_id)
    OR (public.is_wedding_admin(wedding_id) AND role <> 'owner')
  ) WITH CHECK (
    public.is_wedding_owner(wedding_id)
    OR (public.is_wedding_admin(wedding_id) AND role <> 'owner')
  );

DROP POLICY IF EXISTS "Admins delete non-owner members" ON public.wedding_members;
CREATE POLICY "Admins delete non-owner members" ON public.wedding_members
  FOR DELETE USING (
    public.is_wedding_owner(wedding_id)
    OR (public.is_wedding_admin(wedding_id) AND role <> 'owner')
  );

-- 4. Events
DROP POLICY IF EXISTS "Invited guests view permitted published events" ON public.events;
CREATE POLICY "Invited guests view permitted published events" ON public.events
  FOR SELECT USING (
    public.is_wedding_admin(wedding_id)
    OR (
      is_published = true
      AND EXISTS (
        SELECT 1
        FROM public.event_guest_access ega
        JOIN public.guest_parties gp ON gp.id = ega.guest_party_id
        WHERE ega.event_id = events.id AND gp.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Admins write events" ON public.events;
CREATE POLICY "Admins write events" ON public.events
  FOR INSERT WITH CHECK (public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins update events" ON public.events;
CREATE POLICY "Admins update events" ON public.events
  FOR UPDATE USING (public.is_wedding_admin(wedding_id))
  WITH CHECK (public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins delete events" ON public.events;
CREATE POLICY "Admins delete events" ON public.events
  FOR DELETE USING (public.is_wedding_admin(wedding_id));

-- 5. Event Sections
DROP POLICY IF EXISTS "Invited guests view permitted event sections" ON public.event_sections;
CREATE POLICY "Invited guests view permitted event sections" ON public.event_sections
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_sections.event_id
        AND (
          public.is_wedding_admin(e.wedding_id)
          OR (
            e.is_published = true
            AND EXISTS (
              SELECT 1
              FROM public.event_guest_access ega
              JOIN public.guest_parties gp ON gp.id = ega.guest_party_id
              WHERE ega.event_id = e.id AND gp.user_id = auth.uid()
            )
          )
        )
    )
  );

DROP POLICY IF EXISTS "Admins write event sections" ON public.event_sections;
CREATE POLICY "Admins write event sections" ON public.event_sections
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

-- 6. Announcements
DROP POLICY IF EXISTS "Members view permitted announcements" ON public.announcements;
CREATE POLICY "Members view permitted announcements" ON public.announcements
  FOR SELECT USING (
    public.is_wedding_admin(wedding_id)
    OR (
      is_published = true
      AND public.is_wedding_member(wedding_id)
      AND (
        event_id IS NULL
        OR EXISTS (
          SELECT 1
          FROM public.event_guest_access ega
          JOIN public.guest_parties gp ON gp.id = ega.guest_party_id
          WHERE ega.event_id = announcements.event_id AND gp.user_id = auth.uid()
        )
      )
    )
  );

DROP POLICY IF EXISTS "Admins write announcements" ON public.announcements;
CREATE POLICY "Admins write announcements" ON public.announcements
  FOR ALL USING (public.is_wedding_admin(wedding_id)) WITH CHECK (public.is_wedding_admin(wedding_id));

-- 7. Guest Parties
DROP POLICY IF EXISTS "Guests view own party or admins manage" ON public.guest_parties;
CREATE POLICY "Guests view own party or admins manage" ON public.guest_parties
  FOR SELECT USING (user_id = auth.uid() OR public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins write guest parties" ON public.guest_parties;
CREATE POLICY "Admins write guest parties" ON public.guest_parties
  FOR ALL USING (public.is_wedding_admin(wedding_id)) WITH CHECK (public.is_wedding_admin(wedding_id));

-- 8. Guest Invitations (Admin invites strictly Owner-only)
DROP POLICY IF EXISTS "Role-scoped invitation management" ON public.guest_invitations;
CREATE POLICY "Role-scoped invitation management" ON public.guest_invitations
  FOR ALL USING (
    CASE
      WHEN invite_type = 'admin' THEN public.is_wedding_owner(wedding_id)
      ELSE public.is_wedding_admin(wedding_id)
    END
  ) WITH CHECK (
    CASE
      WHEN invite_type = 'admin' THEN public.is_wedding_owner(wedding_id)
      ELSE public.is_wedding_admin(wedding_id)
    END
  );

-- 9. Event Guest Access
DROP POLICY IF EXISTS "Guests view own access or admins manage" ON public.event_guest_access;
CREATE POLICY "Guests view own access or admins manage" ON public.event_guest_access
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.guest_parties gp
      WHERE gp.id = event_guest_access.guest_party_id
        AND (gp.user_id = auth.uid() OR public.is_wedding_admin(gp.wedding_id))
    )
  );

DROP POLICY IF EXISTS "Admins write event guest access" ON public.event_guest_access;
CREATE POLICY "Admins write event guest access" ON public.event_guest_access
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

-- 10. Event RSVPs
DROP POLICY IF EXISTS "Guests manage own rsvps or admins manage" ON public.event_rsvps;
CREATE POLICY "Guests manage own rsvps or admins manage" ON public.event_rsvps
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.guest_parties gp
      WHERE gp.id = event_rsvps.guest_party_id
        AND (gp.user_id = auth.uid() OR public.is_wedding_admin(gp.wedding_id))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.guest_parties gp
      WHERE gp.id = event_rsvps.guest_party_id
        AND (gp.user_id = auth.uid() OR public.is_wedding_admin(gp.wedding_id))
    )
  );

-- 11. RSVP Attendees
DROP POLICY IF EXISTS "Guests manage own rsvp attendees or admins manage" ON public.rsvp_attendees;
CREATE POLICY "Guests manage own rsvp attendees or admins manage" ON public.rsvp_attendees
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.event_rsvps er
      JOIN public.guest_parties gp ON gp.id = er.guest_party_id
      WHERE er.id = rsvp_attendees.rsvp_id
        AND (gp.user_id = auth.uid() OR public.is_wedding_admin(gp.wedding_id))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.event_rsvps er
      JOIN public.guest_parties gp ON gp.id = er.guest_party_id
      WHERE er.id = rsvp_attendees.rsvp_id
        AND (gp.user_id = auth.uid() OR public.is_wedding_admin(gp.wedding_id))
    )
  );

-- 12. Activity Logs
DROP POLICY IF EXISTS "Admins view and create activity logs" ON public.activity_logs;
CREATE POLICY "Admins view and create activity logs" ON public.activity_logs
  FOR ALL USING (public.is_wedding_admin(wedding_id)) WITH CHECK (public.is_wedding_admin(wedding_id));

-- Transactional Atomic Wedding Deletion RPC
CREATE OR REPLACE FUNCTION public.delete_wedding_cascade(
  p_wedding_id UUID,
  p_actor_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wedding_exists BOOLEAN;
  v_is_owner BOOLEAN;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.weddings WHERE id = p_wedding_id)
  INTO v_wedding_exists;

  IF NOT v_wedding_exists THEN
    RAISE EXCEPTION 'Wedding not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT (
    EXISTS (
      SELECT 1 FROM public.weddings
      WHERE id = p_wedding_id AND created_by = p_actor_user_id
    )
    OR EXISTS (
      SELECT 1 FROM public.wedding_members
      WHERE wedding_id = p_wedding_id
        AND user_id = p_actor_user_id
        AND role = 'owner'
        AND status = 'active'
    )
  ) INTO v_is_owner;

  IF NOT v_is_owner THEN
    RAISE EXCEPTION 'Only the wedding owner can permanently delete this wedding' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.rsvp_attendees
  WHERE rsvp_id IN (
    SELECT er.id
    FROM public.event_rsvps er
    WHERE er.event_id IN (SELECT id FROM public.events WHERE wedding_id = p_wedding_id)
       OR er.guest_party_id IN (SELECT id FROM public.guest_parties WHERE wedding_id = p_wedding_id)
  );

  DELETE FROM public.event_rsvps
  WHERE event_id IN (SELECT id FROM public.events WHERE wedding_id = p_wedding_id)
     OR guest_party_id IN (SELECT id FROM public.guest_parties WHERE wedding_id = p_wedding_id);

  DELETE FROM public.event_guest_access
  WHERE event_id IN (SELECT id FROM public.events WHERE wedding_id = p_wedding_id)
     OR guest_party_id IN (SELECT id FROM public.guest_parties WHERE wedding_id = p_wedding_id);

  DELETE FROM public.event_sections
  WHERE event_id IN (SELECT id FROM public.events WHERE wedding_id = p_wedding_id);

  DELETE FROM public.announcements WHERE wedding_id = p_wedding_id;
  DELETE FROM public.events WHERE wedding_id = p_wedding_id;
  DELETE FROM public.guest_invitations WHERE wedding_id = p_wedding_id;
  DELETE FROM public.guest_parties WHERE wedding_id = p_wedding_id;
  DELETE FROM public.wedding_members WHERE wedding_id = p_wedding_id;
  DELETE FROM public.activity_logs WHERE wedding_id = p_wedding_id;
  DELETE FROM public.weddings WHERE id = p_wedding_id;

  RETURN jsonb_build_object('deleted', true, 'wedding_id', p_wedding_id);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_wedding_cascade(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_wedding_cascade(UUID, UUID) TO authenticated, service_role;

-- Enable Supabase Realtime safely for live RSVP, Event, Guest & Announcement updates
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.weddings;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.event_rsvps;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.rsvp_attendees;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.announcements;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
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

NOTIFY pgrst, 'reload schema';
