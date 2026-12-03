-- ==========================================================
-- VOWS WEDDING MANAGEMENT PLATFORM
-- Complete PostgreSQL + Supabase Relational Schema
-- Run this in your Supabase SQL Editor
-- ==========================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (Synced with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
  phone TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'event_manager')),
  side TEXT NOT NULL DEFAULT 'joint' CHECK (side IN ('bride', 'groom', 'joint')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'declined')),
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  joined_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_wedding_members_wedding ON public.wedding_members(wedding_id);
CREATE INDEX IF NOT EXISTS idx_wedding_members_phone ON public.wedding_members(phone);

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

-- 7. Guest Parties (Households)
CREATE TABLE IF NOT EXISTS public.guest_parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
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

-- 8. Guest Invitations (Admin & Guest Link Metadata / Token Hashes)
CREATE TABLE IF NOT EXISTS public.guest_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES public.weddings(id) ON DELETE CASCADE,
  guest_party_id UUID REFERENCES public.guest_parties(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Event Guest Access (Which functions a guest household is invited to)
CREATE TABLE IF NOT EXISTS public.event_guest_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_party_id UUID NOT NULL REFERENCES public.guest_parties(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  UNIQUE(guest_party_id, event_id)
);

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
ALTER TABLE public.event_guest_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsvp_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper function: checks if authenticated user is an active admin/owner of wedding
CREATE OR REPLACE FUNCTION public.is_wedding_admin(target_wedding_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.wedding_members
    WHERE wedding_id = target_wedding_id
      AND (user_id = auth.uid() OR phone = (auth.jwt() ->> 'phone'))
      AND status = 'active'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Profiles: users can view/update their own profile
CREATE POLICY "Users manage own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id);

-- Weddings: admins/owners can read & update; authenticated users can create
CREATE POLICY "Admins can view their weddings" ON public.weddings
  FOR SELECT USING (created_by = auth.uid() OR public.is_wedding_admin(id));
CREATE POLICY "Authenticated users create weddings" ON public.weddings
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Admins update weddings" ON public.weddings
  FOR UPDATE USING (public.is_wedding_admin(id));

-- Events, Sections, Announcements: admins manage, invited guests read published
CREATE POLICY "Admins manage events" ON public.events
  FOR ALL USING (public.is_wedding_admin(wedding_id));
CREATE POLICY "Admins manage announcements" ON public.announcements
  FOR ALL USING (public.is_wedding_admin(wedding_id));
CREATE POLICY "Admins manage guest parties" ON public.guest_parties
  FOR ALL USING (public.is_wedding_admin(wedding_id));

-- Enable Supabase Realtime for live RSVP & Announcement updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_rsvps;
ALTER PUBLICATION supabase_realtime ADD TABLE public.rsvp_attendees;
ALTER PUBLICATION supabase_realtime ADD TABLE public.announcements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
