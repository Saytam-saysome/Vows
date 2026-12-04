-- ==========================================================
-- VOWS V2 MIGRATION:
-- 1. General Guest & Admin Invitation Links + Guest Role Membership
-- 2. Strict Role-Separated RLS Policies (Owner, Admin, Event Manager, Guest)
-- 3. Transactional Cascade Wedding Deletion Function
-- 4. PostgREST Schema Cache Reload
--
-- Run this in your Supabase SQL Editor before deploying V2 code.
-- Safe to run multiple times (idempotent).
-- ==========================================================

-- 1. Support 'guest' role in wedding_members and prevent duplicate memberships
DO $$
DECLARE
  c RECORD;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.wedding_members'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE public.wedding_members DROP CONSTRAINT IF EXISTS %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.wedding_members
  ADD CONSTRAINT wedding_members_role_check
  CHECK (role IN ('owner', 'admin', 'event_manager', 'guest'));

-- Deduplicate any existing accidental duplicate (wedding_id, user_id) memberships
DELETE FROM public.wedding_members a
USING public.wedding_members b
WHERE a.ctid < b.ctid
  AND a.wedding_id = b.wedding_id
  AND a.user_id IS NOT NULL
  AND a.user_id = b.user_id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_wedding_members_unique_user
  ON public.wedding_members(wedding_id, user_id)
  WHERE user_id IS NOT NULL;

-- 2. Link self-registered guest_parties directly to Supabase auth user profile
ALTER TABLE public.guest_parties
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_guest_parties_wedding_user
  ON public.guest_parties(wedding_id, user_id)
  WHERE user_id IS NOT NULL;

-- 3. Enforce at most one active General Guest Link and one active General Admin Link per wedding
CREATE UNIQUE INDEX IF NOT EXISTS idx_guest_invitations_active_general
  ON public.guest_invitations(wedding_id, invite_type)
  WHERE revoked_at IS NULL
    AND guest_party_id IS NULL
    AND status <> 'revoked';

-- 4. Role-aware Security Helper Functions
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

-- 5. Updated Role-Separated RLS Policies across all 12 tables
DROP POLICY IF EXISTS "Admins can view their weddings" ON public.weddings;
DROP POLICY IF EXISTS "Members can view their weddings" ON public.weddings;
CREATE POLICY "Members can view their weddings" ON public.weddings
  FOR SELECT USING (public.is_wedding_member(id));

DROP POLICY IF EXISTS "Owners delete weddings" ON public.weddings;
CREATE POLICY "Owners delete weddings" ON public.weddings
  FOR DELETE USING (public.is_wedding_owner(id));

DROP POLICY IF EXISTS "Admins manage wedding members" ON public.wedding_members;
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

DROP POLICY IF EXISTS "Admins manage events" ON public.events;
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
        WHERE ega.event_id = events.id
          AND gp.user_id = auth.uid()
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

DROP POLICY IF EXISTS "Admins manage event sections" ON public.event_sections;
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
              WHERE ega.event_id = e.id
                AND gp.user_id = auth.uid()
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

DROP POLICY IF EXISTS "Admins manage announcements" ON public.announcements;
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
          WHERE ega.event_id = announcements.event_id
            AND gp.user_id = auth.uid()
        )
      )
    )
  );

DROP POLICY IF EXISTS "Admins write announcements" ON public.announcements;
CREATE POLICY "Admins write announcements" ON public.announcements
  FOR ALL USING (public.is_wedding_admin(wedding_id))
  WITH CHECK (public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins manage guest parties" ON public.guest_parties;
DROP POLICY IF EXISTS "Guests view own party or admins manage" ON public.guest_parties;
CREATE POLICY "Guests view own party or admins manage" ON public.guest_parties
  FOR SELECT USING (user_id = auth.uid() OR public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins write guest parties" ON public.guest_parties;
CREATE POLICY "Admins write guest parties" ON public.guest_parties
  FOR ALL USING (public.is_wedding_admin(wedding_id))
  WITH CHECK (public.is_wedding_admin(wedding_id));

DROP POLICY IF EXISTS "Admins manage guest invitations" ON public.guest_invitations;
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

DROP POLICY IF EXISTS "Admins manage event guest access" ON public.event_guest_access;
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

DROP POLICY IF EXISTS "Admins manage event rsvps" ON public.event_rsvps;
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

DROP POLICY IF EXISTS "Admins manage rsvp attendees" ON public.rsvp_attendees;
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

-- 6. Transactional Atomic Wedding Deletion RPC (Owner-only, preserves Auth/Profiles & other weddings)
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

-- Restrict direct browser RPC execution unless authenticated
REVOKE ALL ON FUNCTION public.delete_wedding_cascade(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_wedding_cascade(UUID, UUID) TO authenticated, service_role;

-- 7. Realtime publication for weddings
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.weddings;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 8. Refresh Supabase PostgREST schema cache
NOTIFY pgrst, 'reload schema';
