import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

// Load .env.local first (if present in local dev), then .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

let supabaseAdminClient: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient | null {
  if (supabaseAdminClient) return supabaseAdminClient;
  if (
    !SUPABASE_URL ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !SUPABASE_URL.startsWith('https://') ||
    SUPABASE_URL.includes('your-project-id') ||
    SUPABASE_SERVICE_ROLE_KEY.includes('your-supabase-service-role-key')
  ) {
    return null;
  }
  supabaseAdminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return supabaseAdminClient;
}

interface AuthedRequest extends Request {
  authUser?: User;
  supabase?: SupabaseClient;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isUuid(val: unknown): val is string {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function normalizeDigits(phone: string | null | undefined): string {
  return (phone || '').replace(/\D/g, '');
}

function defaultCoverForEventType(type: string): string {
  switch (type) {
    case 'haldi':
    case 'mehendi':
      return '/src/assets/images/event_haldi_cover_1794475511032.jpg';
    case 'sangeet':
      return '/src/assets/images/event_sangeet_cover_1794475512146.jpg';
    case 'reception':
      return '/src/assets/images/event_reception_cover_1794475512071.jpg';
    case 'wedding':
    default:
      return '/src/assets/images/vows_hero_wedding_1794475510365.jpg';
  }
}

function generateInviteToken(prefix: string, name: string): string {
  const cleanName =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 8) || 'guest';
  const rand = crypto.randomBytes(3).toString('hex');
  return `${prefix}_${cleanName}_${rand}`;
}

// --- DB Row -> App Model Mappers ---
function mapProfile(row: any) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email || undefined,
    phone: row.phone || '',
    avatarUrl: row.avatar_url || undefined,
    createdAt: row.created_at,
  };
}

function mapWedding(row: any) {
  return {
    id: row.id,
    title: row.title,
    brideName: row.bride_name,
    groomName: row.groom_name,
    weddingDate: row.wedding_date,
    location: row.location,
    venueCity: row.venue_city || '',
    coverImage: row.cover_image || '/src/assets/images/vows_hero_wedding_1794475510365.jpg',
    story: row.story || '',
    status: row.status || 'planning',
    createdBy: row.created_by || '',
    createdAt: row.created_at,
  };
}

function mapMember(row: any) {
  return {
    id: row.id,
    weddingId: row.wedding_id,
    userId: row.user_id || '',
    name: row.name,
    email: row.email || undefined,
    phone: row.phone || '',
    role: row.role,
    side: row.side || 'joint',
    status: row.status || 'active',
    invitedAt: row.invited_at,
    joinedAt: row.joined_at || undefined,
  };
}

function mapEvent(row: any) {
  return {
    id: row.id,
    weddingId: row.wedding_id,
    name: row.name,
    type: row.type || 'custom',
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time || '',
    venueName: row.venue_name,
    venueAddress: row.venue_address || '',
    mapUrl: row.map_url || undefined,
    coverImage: row.cover_image || defaultCoverForEventType(row.type || 'custom'),
    dressCode: row.dress_code || undefined,
    isPublished: Boolean(row.is_published),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapSection(row: any) {
  return {
    id: row.id,
    eventId: row.event_id,
    title: row.title,
    type: row.type || 'custom',
    content: row.content,
    mediaUrl: row.media_url || undefined,
    linkUrl: row.link_url || undefined,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapAnnouncement(row: any) {
  return {
    id: row.id,
    weddingId: row.wedding_id,
    title: row.title,
    message: row.message,
    authorName: row.author_name,
    eventId: row.event_id || null,
    priority: row.priority || 'normal',
    isPublished: Boolean(row.is_published),
    createdAt: row.created_at,
  };
}

function mapGuestParty(row: any, accessRows: any[]) {
  const invitedEventIds = accessRows
    .filter(a => a.guest_party_id === row.id)
    .map(a => a.event_id);
  return {
    id: row.id,
    weddingId: row.wedding_id,
    primaryName: row.primary_name,
    phone: row.phone,
    maxAttendees: Number(row.max_attendees ?? 1),
    notes: row.notes || undefined,
    invitationToken: row.invitation_token,
    inviteStatus: row.invite_status || 'created',
    invitedEventIds,
    createdAt: row.created_at,
  };
}

function mapRsvp(row: any, attendeeRows: any[]) {
  const attendees = attendeeRows
    .filter(a => a.rsvp_id === row.id)
    .map(a => ({
      id: a.id,
      name: a.name,
      foodPreference: a.food_preference,
      dietaryNotes: a.dietary_notes || '',
      isChild: Boolean(a.is_child),
    }));
  return {
    id: row.id,
    guestPartyId: row.guest_party_id,
    eventId: row.event_id,
    status: row.status,
    attendeeCount: Number(row.attendee_count ?? attendees.length),
    attendees,
    updatedAt: row.updated_at,
  };
}

function mapAdminInvitation(row: any) {
  return {
    id: row.id,
    weddingId: row.wedding_id,
    inviteeName: row.invitee_name || 'Invited Administrator',
    phone: row.phone || '',
    role: row.role || 'admin',
    side: row.side || 'joint',
    token: row.token || '',
    status: row.revoked_at ? 'revoked' : row.status || 'pending',
    expiresAt: row.expires_at || new Date(Date.now() + 14 * 86400000).toISOString(),
    createdAt: row.created_at,
  };
}

function mapActivityLog(row: any) {
  return {
    id: row.id,
    weddingId: row.wedding_id,
    userName: row.user_name,
    action: row.action,
    description: row.description,
    createdAt: row.created_at,
  };
}

// --- Auth & Authorization Helpers ---
async function requireSupabase(req: AuthedRequest, res: Response, next: NextFunction) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return res.status(503).json({
      error:
        'Supabase server client is not configured. Set SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY in your environment.',
    });
  }
  req.supabase = sb;
  next();
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return res.status(503).json({
      error:
        'Supabase server client is not configured. Set SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY in your environment.',
    });
  }
  req.supabase = sb;

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
  }

  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }

  req.authUser = data.user;
  next();
}

async function ensureUserProfile(
  sb: SupabaseClient,
  user: User,
  overrides?: { fullName?: string; phone?: string }
) {
  const fullName =
    overrides?.fullName?.trim() ||
    (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
    (user.email ? user.email.split('@')[0] : 'Wedding Planner');

  const rawPhone =
    overrides?.phone?.trim() ||
    (typeof user.user_metadata?.phone === 'string' && user.user_metadata.phone.trim()) ||
    user.phone ||
    '';

  const { data: existing } = await sb
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (existing) {
    const updates: Record<string, any> = {};
    if (overrides?.fullName?.trim() && overrides.fullName.trim() !== existing.full_name) {
      updates.full_name = overrides.fullName.trim();
    }
    if (overrides?.phone?.trim() && overrides.phone.trim() !== existing.phone) {
      updates.phone = overrides.phone.trim();
    }
    if (user.email && existing.email !== user.email && 'email' in existing) {
      updates.email = user.email;
    }
    if (Object.keys(updates).length > 0) {
      updates.updated_at = new Date().toISOString();
      const { data: updated } = await sb
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select('*')
        .single();
      return updated || existing;
    }
    return existing;
  }

  const insertPayload: Record<string, any> = {
    id: user.id,
    full_name: fullName,
    email: user.email || null,
    phone: rawPhone || null,
  };

  let res = await sb.from('profiles').insert(insertPayload).select('*').single();

  // Fallback if user has not yet applied migration_email_auth_rls.sql (e.g. missing email col or phone NOT NULL)
  if (res.error) {
    const code = res.error.code;
    if (code === '42703' || code === '23502' || res.error.message?.includes('email')) {
      const legacyPayload: Record<string, any> = {
        id: user.id,
        full_name: fullName,
        phone: rawPhone || `email:${user.id.slice(0, 12)}`,
      };
      res = await sb.from('profiles').insert(legacyPayload).select('*').single();
    }
  }

  if (res.error) {
    throw new Error(`Failed to sync user profile: ${res.error.message}`);
  }
  return res.data;
}

async function assertWeddingAdmin(sb: SupabaseClient, weddingId: string, user: User): Promise<boolean> {
  if (!isUuid(weddingId)) return false;

  const { data: wedding } = await sb
    .from('weddings')
    .select('id, created_by')
    .eq('id', weddingId)
    .maybeSingle();

  if (!wedding) return false;
  if (wedding.created_by === user.id) return true;

  const { data: members } = await sb
    .from('wedding_members')
    .select('id, user_id, email, phone, status')
    .eq('wedding_id', weddingId)
    .eq('status', 'active');

  if (!members || members.length === 0) return false;

  return members.some(
    m =>
      m.user_id === user.id ||
      (user.email && m.email && m.email.toLowerCase() === user.email.toLowerCase())
  );
}

async function writeActivityLog(
  sb: SupabaseClient,
  weddingId: string,
  userName: string,
  action: string,
  description: string
) {
  const { error } = await sb.from('activity_logs').insert({
    wedding_id: weddingId,
    user_name: userName,
    action,
    description,
  });
  if (error) {
    console.error('Activity log insert failed:', error.message);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // 1. Health Check (non-fatal if DB keys aren't set in preview yet)
  app.get('/api/health', async (_req, res) => {
    const sb = getSupabaseAdmin();
    if (!sb) {
      return res.json({
        status: 'unconfigured',
        supabaseUrlConfigured: Boolean(SUPABASE_URL && !SUPABASE_URL.includes('your-project-id')),
        serviceRoleConfigured: false,
        databaseConnected: false,
        timestamp: new Date().toISOString(),
      });
    }

    const { error } = await sb.from('weddings').select('id').limit(1);
    return res.json({
      status: error ? 'error' : 'ok',
      supabaseUrlConfigured: true,
      serviceRoleConfigured: true,
      databaseConnected: !error,
      error: error ? error.message : undefined,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Sync Profile (called right after email signup/login)
  app.post('/api/profile/sync', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const profile = await ensureUserProfile(req.supabase!, req.authUser!, {
        fullName: typeof req.body?.fullName === 'string' ? req.body.fullName : undefined,
        phone: typeof req.body?.phone === 'string' ? req.body.phone : undefined,
      });
      res.json({ profile: mapProfile(profile) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to sync profile' });
    }
  });

  // 3. Authenticated Workspace State Hydration (Strictly user's authorized weddings)
  app.get('/api/state', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const profileRow = await ensureUserProfile(sb, user);

      // Link any pending/invited wedding_members by matching phone or email to this user's id
      const profilePhoneDigits = normalizeDigits(profileRow.phone).slice(-8);
      if (user.email || profilePhoneDigits.length >= 8) {
        const { data: unlinkedMembers } = await sb
          .from('wedding_members')
          .select('id, phone, email, user_id')
          .is('user_id', null);

        if (unlinkedMembers && unlinkedMembers.length > 0) {
          for (const m of unlinkedMembers) {
            const mDigits = normalizeDigits(m.phone).slice(-8);
            const phoneMatches = profilePhoneDigits.length >= 8 && mDigits === profilePhoneDigits;
            const emailMatches =
              Boolean(user.email && m.email && m.email.toLowerCase() === user.email.toLowerCase());
            if (phoneMatches || emailMatches) {
              await sb
                .from('wedding_members')
                .update({ user_id: user.id, status: 'active', joined_at: new Date().toISOString() })
                .eq('id', m.id);
            }
          }
        }
      }

      // Find weddings created by user OR where user is an active member
      const [{ data: ownedWeddings, error: ownedErr }, { data: memberRows, error: memErr }] =
        await Promise.all([
          sb.from('weddings').select('*').eq('created_by', user.id),
          sb.from('wedding_members').select('wedding_id').eq('user_id', user.id).eq('status', 'active'),
        ]);

      if (ownedErr) throw ownedErr;
      if (memErr) throw memErr;

      const weddingIdSet = new Set<string>();
      (ownedWeddings || []).forEach(w => weddingIdSet.add(w.id));
      (memberRows || []).forEach(m => weddingIdSet.add(m.wedding_id));

      const weddingIds = Array.from(weddingIdSet);
      if (weddingIds.length === 0) {
        return res.json({
          profile: mapProfile(profileRow),
          weddings: [],
          members: [],
          events: [],
          sections: [],
          announcements: [],
          guestParties: [],
          rsvps: [],
          adminInvitations: [],
          activityLogs: [],
        });
      }

      const [
        { data: weddingsRows, error: wErr },
        { data: allMembersRows, error: mErr },
        { data: eventsRows, error: eErr },
        { data: announcementsRows, error: aErr },
        { data: guestPartiesRows, error: gErr },
        { data: invitationsRows, error: invErr },
        { data: logsRows, error: lErr },
      ] = await Promise.all([
        sb.from('weddings').select('*').in('id', weddingIds).order('created_at', { ascending: false }),
        sb.from('wedding_members').select('*').in('wedding_id', weddingIds),
        sb.from('events').select('*').in('wedding_id', weddingIds).order('sort_order', { ascending: true }),
        sb.from('announcements').select('*').in('wedding_id', weddingIds).order('created_at', { ascending: false }),
        sb.from('guest_parties').select('*').in('wedding_id', weddingIds).order('created_at', { ascending: true }),
        sb.from('guest_invitations').select('*').in('wedding_id', weddingIds).order('created_at', { ascending: false }),
        sb.from('activity_logs').select('*').in('wedding_id', weddingIds).order('created_at', { ascending: false }).limit(100),
      ]);

      if (wErr) throw wErr;
      if (mErr) throw mErr;
      if (eErr) throw eErr;
      if (aErr) throw aErr;
      if (gErr) throw gErr;
      if (invErr) throw invErr;
      if (lErr) throw lErr;

      const eventIds = (eventsRows || []).map(e => e.id);
      const guestPartyIds = (guestPartiesRows || []).map(g => g.id);

      const [{ data: sectionsRows }, { data: accessRows }, { data: rsvpsRows }] = await Promise.all([
        eventIds.length > 0
          ? sb.from('event_sections').select('*').in('event_id', eventIds).order('sort_order', { ascending: true })
          : Promise.resolve({ data: [] as any[] }),
        guestPartyIds.length > 0
          ? sb.from('event_guest_access').select('*').in('guest_party_id', guestPartyIds)
          : Promise.resolve({ data: [] as any[] }),
        guestPartyIds.length > 0
          ? sb.from('event_rsvps').select('*').in('guest_party_id', guestPartyIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);

      const rsvpIds = (rsvpsRows || []).map(r => r.id);
      const { data: attendeeRows } =
        rsvpIds.length > 0
          ? await sb.from('rsvp_attendees').select('*').in('rsvp_id', rsvpIds)
          : { data: [] as any[] };

      const adminInvitationRows = (invitationsRows || []).filter(
        inv => inv.invite_type === 'admin' || (!inv.guest_party_id && inv.invitee_name)
      );

      res.json({
        profile: mapProfile(profileRow),
        weddings: (weddingsRows || []).map(mapWedding),
        members: (allMembersRows || []).map(mapMember),
        events: (eventsRows || []).map(mapEvent),
        sections: (sectionsRows || []).map(mapSection),
        announcements: (announcementsRows || []).map(mapAnnouncement),
        guestParties: (guestPartiesRows || []).map(gp => mapGuestParty(gp, accessRows || [])),
        rsvps: (rsvpsRows || []).map(r => mapRsvp(r, attendeeRows || [])),
        adminInvitations: adminInvitationRows.map(mapAdminInvitation),
        activityLogs: (logsRows || []).map(mapActivityLog),
      });
    } catch (err: any) {
      console.error('GET /api/state failed:', err);
      res.status(500).json({ error: err?.message || 'Failed to load wedding workspace from Supabase' });
    }
  });

  // Preserve /api/state PUT safely (rejects raw unauthenticated bulk overwrites)
  app.put('/api/state', requireAuth, async (_req, res) => {
    res.json({ ok: true });
  });

  // 4. Create Wedding (+ Owner Member + Initial Events + Activity Log)
  app.post('/api/weddings', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const profileRow = await ensureUserProfile(sb, user);

      const { brideName, groomName, title, weddingDate, location, coverImage, story, events } = req.body || {};
      if (!brideName?.trim() || !groomName?.trim() || !weddingDate || !location?.trim()) {
        return res.status(400).json({ error: 'Bride name, Groom name, wedding date, and location are required.' });
      }

      const weddingTitle = (title || '').trim() || `The Wedding of ${brideName.trim()} & ${groomName.trim()}`;
      const venueCity = location.includes(',') ? location.split(',')[1].trim() : location.trim();

      const { data: weddingRow, error: wErr } = await sb
        .from('weddings')
        .insert({
          title: weddingTitle,
          bride_name: brideName.trim(),
          groom_name: groomName.trim(),
          wedding_date: weddingDate,
          location: location.trim(),
          venue_city: venueCity,
          cover_image: coverImage || '/src/assets/images/vows_hero_wedding_1794475510365.jpg',
          story: (story || '').trim() || 'A celebration of love, family, and lifelong beginnings.',
          status: 'planning',
          created_by: user.id,
        })
        .select('*')
        .single();

      if (wErr) throw wErr;

      // Owner record in wedding_members
      const memberPayload: Record<string, any> = {
        wedding_id: weddingRow.id,
        user_id: user.id,
        name: profileRow.full_name,
        phone: profileRow.phone || '',
        email: user.email || null,
        role: 'owner',
        side: 'joint',
        status: 'active',
        joined_at: new Date().toISOString(),
      };
      let memRes = await sb.from('wedding_members').insert(memberPayload).select('*').single();
      if (memRes.error && memRes.error.code === '42703') {
        delete memberPayload.email;
        memRes = await sb.from('wedding_members').insert(memberPayload).select('*').single();
      }
      if (memRes.error) throw memRes.error;

      // Optional initial events
      const createdEvents: any[] = [];
      if (Array.isArray(events) && events.length > 0) {
        const eventsPayload = events.map((evt: any, idx: number) => ({
          wedding_id: weddingRow.id,
          name: evt.name,
          type: evt.type || 'custom',
          date: evt.date || weddingDate,
          start_time: evt.time || evt.startTime || '10:00 AM',
          end_time: evt.endTime || '02:00 PM',
          venue_name: evt.venue || evt.venueName || location.trim(),
          venue_address: location.trim(),
          cover_image: defaultCoverForEventType(evt.type || 'custom'),
          dress_code: 'Festive Indian Ethnic',
          is_published: true,
          sort_order: idx + 1,
        }));
        const { data: evtRows, error: eErr } = await sb.from('events').insert(eventsPayload).select('*');
        if (eErr) throw eErr;
        (evtRows || []).forEach(r => createdEvents.push(mapEvent(r)));
      }

      await writeActivityLog(
        sb,
        weddingRow.id,
        profileRow.full_name,
        'Created Wedding',
        `Created new wedding: ${weddingRow.title}`
      );

      res.status(201).json({
        wedding: mapWedding(weddingRow),
        member: mapMember(memRes.data),
        events: createdEvents,
      });
    } catch (err: any) {
      console.error('POST /api/weddings failed:', err);
      res.status(500).json({ error: err?.message || 'Failed to create wedding' });
    }
  });

  // 5. Update Wedding
  app.patch('/api/weddings/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingAdmin(sb, weddingId, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized to update this wedding.' });
      }

      const updates: Record<string, any> = { updated_at: new Date().toISOString() };
      const b = req.body || {};
      if (typeof b.title === 'string') updates.title = b.title.trim();
      if (typeof b.brideName === 'string') updates.bride_name = b.brideName.trim();
      if (typeof b.groomName === 'string') updates.groom_name = b.groomName.trim();
      if (typeof b.weddingDate === 'string') updates.wedding_date = b.weddingDate;
      if (typeof b.location === 'string') {
        updates.location = b.location.trim();
        updates.venue_city = b.location.includes(',') ? b.location.split(',')[1].trim() : b.location.trim();
      }
      if (typeof b.coverImage === 'string') updates.cover_image = b.coverImage;
      if (typeof b.story === 'string') updates.story = b.story.trim();
      if (typeof b.status === 'string') updates.status = b.status;

      const { data, error } = await sb
        .from('weddings')
        .update(updates)
        .eq('id', weddingId)
        .select('*')
        .single();

      if (error) throw error;
      res.json({ wedding: mapWedding(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update wedding' });
    }
  });

  // 6. Wedding Members CRUD
  app.post('/api/weddings/:id/members', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingAdmin(sb, weddingId, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized to manage members for this wedding.' });
      }

      const { name, phone, email, role, side } = req.body || {};
      if (!name?.trim() || (!phone?.trim() && !email?.trim())) {
        return res.status(400).json({ error: 'Member name and mobile number or email are required.' });
      }

      // Check if a matching profile already exists
      let matchedUserId: string | null = null;
      if (email?.trim()) {
        const { data: profByEmail } = await sb
          .from('profiles')
          .select('id')
          .ilike('email', email.trim())
          .maybeSingle();
        if (profByEmail) matchedUserId = profByEmail.id;
      }
      if (!matchedUserId && phone?.trim()) {
        const { data: profByPhone } = await sb
          .from('profiles')
          .select('id')
          .eq('phone', phone.trim())
          .maybeSingle();
        if (profByPhone) matchedUserId = profByPhone.id;
      }

      const payload: Record<string, any> = {
        wedding_id: weddingId,
        user_id: matchedUserId,
        name: name.trim(),
        phone: (phone || '').trim(),
        email: email?.trim() || null,
        role: role || 'admin',
        side: side || 'joint',
        status: 'active',
        joined_at: matchedUserId ? new Date().toISOString() : null,
      };

      let result = await sb.from('wedding_members').insert(payload).select('*').single();
      if (result.error && result.error.code === '42703') {
        delete payload.email;
        result = await sb.from('wedding_members').insert(payload).select('*').single();
      }
      if (result.error) throw result.error;

      const prof = await ensureUserProfile(sb, req.authUser!);
      await writeActivityLog(sb, weddingId, prof.full_name, 'Added Admin', `Added ${name.trim()} as ${role || 'admin'}`);

      res.status(201).json({ member: mapMember(result.data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to add member' });
    }
  });

  app.patch('/api/members/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const memberId = String(req.params.id);
      if (!isUuid(memberId)) return res.status(400).json({ error: 'Invalid member id' });

      const { data: existing } = await sb.from('wedding_members').select('wedding_id').eq('id', memberId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Member not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const updates: Record<string, any> = {};
      if (req.body?.role) updates.role = req.body.role;
      if (req.body?.status) updates.status = req.body.status;

      const { data, error } = await sb.from('wedding_members').update(updates).eq('id', memberId).select('*').single();
      if (error) throw error;
      res.json({ member: mapMember(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update member' });
    }
  });

  app.delete('/api/members/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const memberId = String(req.params.id);
      if (!isUuid(memberId)) return res.status(400).json({ error: 'Invalid member id' });

      const { data: existing } = await sb.from('wedding_members').select('wedding_id').eq('id', memberId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Member not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb.from('wedding_members').delete().eq('id', memberId);
      if (error) throw error;
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete member' });
    }
  });

  // 7. Events CRUD
  app.post('/api/weddings/:id/events', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingAdmin(sb, weddingId, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized to create events for this wedding.' });
      }

      const b = req.body || {};
      if (!b.name?.trim() || !b.date || !b.venueName?.trim()) {
        return res.status(400).json({ error: 'Event name, date, and venue name are required.' });
      }

      const { data, error } = await sb
        .from('events')
        .insert({
          wedding_id: weddingId,
          name: b.name.trim(),
          type: b.type || 'custom',
          date: b.date,
          start_time: (b.startTime || '10:00 AM').trim(),
          end_time: (b.endTime || '').trim(),
          venue_name: b.venueName.trim(),
          venue_address: (b.venueAddress || '').trim(),
          map_url: b.mapUrl || null,
          cover_image: b.coverImage || defaultCoverForEventType(b.type || 'custom'),
          dress_code: b.dressCode || null,
          is_published: b.isPublished !== undefined ? Boolean(b.isPublished) : true,
          sort_order: Number(b.sortOrder ?? 0),
        })
        .select('*')
        .single();

      if (error) throw error;

      const prof = await ensureUserProfile(sb, req.authUser!);
      await writeActivityLog(sb, weddingId, prof.full_name, 'Added Event', `Created new event: ${data.name}`);

      res.status(201).json({ event: mapEvent(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to create event' });
    }
  });

  app.patch('/api/events/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const eventId = String(req.params.id);
      if (!isUuid(eventId)) return res.status(400).json({ error: 'Invalid event id' });

      const { data: existing } = await sb.from('events').select('wedding_id').eq('id', eventId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Event not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      const updates: Record<string, any> = { updated_at: new Date().toISOString() };
      if (typeof b.name === 'string') updates.name = b.name.trim();
      if (typeof b.type === 'string') updates.type = b.type;
      if (typeof b.date === 'string') updates.date = b.date;
      if (typeof b.startTime === 'string') updates.start_time = b.startTime.trim();
      if (typeof b.endTime === 'string') updates.end_time = b.endTime.trim();
      if (typeof b.venueName === 'string') updates.venue_name = b.venueName.trim();
      if (typeof b.venueAddress === 'string') updates.venue_address = b.venueAddress.trim();
      if (b.mapUrl !== undefined) updates.map_url = b.mapUrl || null;
      if (b.coverImage !== undefined) updates.cover_image = b.coverImage;
      if (b.dressCode !== undefined) updates.dress_code = b.dressCode || null;
      if (typeof b.isPublished === 'boolean') updates.is_published = b.isPublished;
      if (typeof b.sortOrder === 'number') updates.sort_order = b.sortOrder;

      const { data, error } = await sb.from('events').update(updates).eq('id', eventId).select('*').single();
      if (error) throw error;
      res.json({ event: mapEvent(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update event' });
    }
  });

  app.delete('/api/events/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const eventId = String(req.params.id);
      if (!isUuid(eventId)) return res.status(400).json({ error: 'Invalid event id' });

      const { data: existing } = await sb.from('events').select('wedding_id, name').eq('id', eventId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Event not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb.from('events').delete().eq('id', eventId);
      if (error) throw error;

      const prof = await ensureUserProfile(sb, req.authUser!);
      await writeActivityLog(sb, existing.wedding_id, prof.full_name, 'Deleted Event', `Removed event: ${existing.name}`);

      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete event' });
    }
  });

  // 8. Event Sections CRUD
  app.post('/api/events/:id/sections', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const eventId = String(req.params.id);
      if (!isUuid(eventId)) return res.status(400).json({ error: 'Invalid event id' });

      const { data: evt } = await sb.from('events').select('wedding_id').eq('id', eventId).maybeSingle();
      if (!evt) return res.status(404).json({ error: 'Event not found' });
      if (!(await assertWeddingAdmin(sb, evt.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      if (!b.title?.trim() || !b.content?.trim()) {
        return res.status(400).json({ error: 'Section title and content are required.' });
      }

      const { data, error } = await sb
        .from('event_sections')
        .insert({
          event_id: eventId,
          title: b.title.trim(),
          type: b.type || 'custom',
          content: b.content.trim(),
          media_url: b.mediaUrl || null,
          link_url: b.linkUrl || null,
          sort_order: Number(b.sortOrder ?? 0),
        })
        .select('*')
        .single();

      if (error) throw error;
      res.status(201).json({ section: mapSection(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to add event section' });
    }
  });

  app.patch('/api/sections/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const sectionId = String(req.params.id);
      if (!isUuid(sectionId)) return res.status(400).json({ error: 'Invalid section id' });

      const { data: existing } = await sb.from('event_sections').select('event_id').eq('id', sectionId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Section not found' });
      const { data: evt } = await sb.from('events').select('wedding_id').eq('id', existing.event_id).maybeSingle();
      if (!evt || !(await assertWeddingAdmin(sb, evt.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      const updates: Record<string, any> = {};
      if (typeof b.title === 'string') updates.title = b.title.trim();
      if (typeof b.type === 'string') updates.type = b.type;
      if (typeof b.content === 'string') updates.content = b.content.trim();
      if (b.mediaUrl !== undefined) updates.media_url = b.mediaUrl || null;
      if (b.linkUrl !== undefined) updates.link_url = b.linkUrl || null;
      if (typeof b.sortOrder === 'number') updates.sort_order = b.sortOrder;

      const { data, error } = await sb.from('event_sections').update(updates).eq('id', sectionId).select('*').single();
      if (error) throw error;
      res.json({ section: mapSection(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update section' });
    }
  });

  app.delete('/api/sections/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const sectionId = String(req.params.id);
      if (!isUuid(sectionId)) return res.status(400).json({ error: 'Invalid section id' });

      const { data: existing } = await sb.from('event_sections').select('event_id').eq('id', sectionId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Section not found' });
      const { data: evt } = await sb.from('events').select('wedding_id').eq('id', existing.event_id).maybeSingle();
      if (!evt || !(await assertWeddingAdmin(sb, evt.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb.from('event_sections').delete().eq('id', sectionId);
      if (error) throw error;
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete section' });
    }
  });

  // 9. Announcements CRUD
  app.post('/api/weddings/:id/announcements', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingAdmin(sb, weddingId, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      if (!b.title?.trim() || !b.message?.trim()) {
        return res.status(400).json({ error: 'Announcement title and message are required.' });
      }

      const prof = await ensureUserProfile(sb, req.authUser!);
      const { data, error } = await sb
        .from('announcements')
        .insert({
          wedding_id: weddingId,
          title: b.title.trim(),
          message: b.message.trim(),
          author_name: (b.authorName || prof.full_name).trim(),
          event_id: b.eventId && isUuid(b.eventId) ? b.eventId : null,
          priority: b.priority || 'normal',
          is_published: b.isPublished !== undefined ? Boolean(b.isPublished) : true,
        })
        .select('*')
        .single();

      if (error) throw error;
      await writeActivityLog(sb, weddingId, prof.full_name, 'Published Announcement', data.title);
      res.status(201).json({ announcement: mapAnnouncement(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to create announcement' });
    }
  });

  app.patch('/api/announcements/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const annId = String(req.params.id);
      if (!isUuid(annId)) return res.status(400).json({ error: 'Invalid announcement id' });

      const { data: existing } = await sb.from('announcements').select('wedding_id').eq('id', annId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Announcement not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      const updates: Record<string, any> = { updated_at: new Date().toISOString() };
      if (typeof b.title === 'string') updates.title = b.title.trim();
      if (typeof b.message === 'string') updates.message = b.message.trim();
      if (b.eventId !== undefined) updates.event_id = b.eventId && isUuid(b.eventId) ? b.eventId : null;
      if (typeof b.priority === 'string') updates.priority = b.priority;
      if (typeof b.isPublished === 'boolean') updates.is_published = b.isPublished;

      const { data, error } = await sb.from('announcements').update(updates).eq('id', annId).select('*').single();
      if (error) throw error;
      res.json({ announcement: mapAnnouncement(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update announcement' });
    }
  });

  app.delete('/api/announcements/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const annId = String(req.params.id);
      if (!isUuid(annId)) return res.status(400).json({ error: 'Invalid announcement id' });

      const { data: existing } = await sb.from('announcements').select('wedding_id, title').eq('id', annId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Announcement not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb.from('announcements').delete().eq('id', annId);
      if (error) throw error;

      const prof = await ensureUserProfile(sb, req.authUser!);
      await writeActivityLog(sb, existing.wedding_id, prof.full_name, 'Deleted Announcement', `Removed: ${existing.title}`);

      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete announcement' });
    }
  });

  // 10. Guest Parties + Guest Invitations + Event Guest Access CRUD
  app.post('/api/weddings/:id/guests', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingAdmin(sb, weddingId, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      if (!b.primaryName?.trim() || !b.phone?.trim()) {
        return res.status(400).json({ error: 'Guest household name and mobile number are required.' });
      }

      const token = generateInviteToken('vows', b.primaryName.trim());
      const { data: gpRow, error: gpErr } = await sb
        .from('guest_parties')
        .insert({
          wedding_id: weddingId,
          primary_name: b.primaryName.trim(),
          phone: b.phone.trim(),
          max_attendees: Math.max(1, Number(b.maxAttendees ?? 1)),
          notes: (b.notes || '').trim() || null,
          invitation_token: token,
          invite_status: b.inviteStatus || 'sent',
        })
        .select('*')
        .single();

      if (gpErr) throw gpErr;

      // Record SHA-256 token hash in guest_invitations
      const invPayload: Record<string, any> = {
        wedding_id: weddingId,
        guest_party_id: gpRow.id,
        token_hash: hashToken(token),
        invite_type: 'guest',
        status: 'pending',
      };
      let invRes = await sb.from('guest_invitations').insert(invPayload);
      if (invRes.error && invRes.error.code === '42703') {
        await sb.from('guest_invitations').insert({
          wedding_id: weddingId,
          guest_party_id: gpRow.id,
          token_hash: hashToken(token),
        });
      }

      // Sync event_guest_access
      const validEventIds: string[] = Array.isArray(b.invitedEventIds)
        ? b.invitedEventIds.filter((id: unknown) => isUuid(id))
        : [];
      let accessRows: any[] = [];
      if (validEventIds.length > 0) {
        const rowsToInsert = validEventIds.map(eventId => ({
          guest_party_id: gpRow.id,
          event_id: eventId,
        }));
        const { data: acc, error: accErr } = await sb
          .from('event_guest_access')
          .insert(rowsToInsert)
          .select('*');
        if (accErr) throw accErr;
        accessRows = acc || [];
      }

      const prof = await ensureUserProfile(sb, req.authUser!);
      await writeActivityLog(sb, weddingId, prof.full_name, 'Generated Guest Link', `Created invite link for ${gpRow.primary_name}`);

      res.status(201).json({ guestParty: mapGuestParty(gpRow, accessRows) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to create guest household' });
    }
  });

  app.patch('/api/guests/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const guestId = String(req.params.id);
      if (!isUuid(guestId)) return res.status(400).json({ error: 'Invalid guest id' });

      const { data: existing } = await sb.from('guest_parties').select('*').eq('id', guestId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Guest household not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      const updates: Record<string, any> = { updated_at: new Date().toISOString() };
      if (typeof b.primaryName === 'string') updates.primary_name = b.primaryName.trim();
      if (typeof b.phone === 'string') updates.phone = b.phone.trim();
      if (typeof b.maxAttendees === 'number') updates.max_attendees = Math.max(1, b.maxAttendees);
      if (b.notes !== undefined) updates.notes = (b.notes || '').trim() || null;
      if (typeof b.inviteStatus === 'string') updates.invite_status = b.inviteStatus;

      let regeneratedToken: string | null = null;
      if (b.regenerateToken === true || (typeof b.invitationToken === 'string' && b.invitationToken !== existing.invitation_token)) {
        regeneratedToken = generateInviteToken('vows', b.primaryName || existing.primary_name);
        updates.invitation_token = regeneratedToken;
      }

      const { data: gpRow, error: gpErr } = await sb
        .from('guest_parties')
        .update(updates)
        .eq('id', guestId)
        .select('*')
        .single();
      if (gpErr) throw gpErr;

      if (regeneratedToken) {
        await sb
          .from('guest_invitations')
          .update({ revoked_at: new Date().toISOString() })
          .eq('guest_party_id', guestId)
          .is('revoked_at', null);

        const invPayload: Record<string, any> = {
          wedding_id: existing.wedding_id,
          guest_party_id: guestId,
          token_hash: hashToken(regeneratedToken),
          invite_type: 'guest',
          status: 'pending',
        };
        const invRes = await sb.from('guest_invitations').insert(invPayload);
        if (invRes.error && invRes.error.code === '42703') {
          await sb.from('guest_invitations').insert({
            wedding_id: existing.wedding_id,
            guest_party_id: guestId,
            token_hash: hashToken(regeneratedToken),
          });
        }
      }

      if (Array.isArray(b.invitedEventIds)) {
        const validEventIds = b.invitedEventIds.filter((id: unknown) => isUuid(id));
        await sb.from('event_guest_access').delete().eq('guest_party_id', guestId);
        if (validEventIds.length > 0) {
          await sb.from('event_guest_access').insert(
            validEventIds.map((eventId: string) => ({
              guest_party_id: guestId,
              event_id: eventId,
            }))
          );
        }
      }

      const { data: accessRows } = await sb
        .from('event_guest_access')
        .select('*')
        .eq('guest_party_id', guestId);

      res.json({ guestParty: mapGuestParty(gpRow, accessRows || []) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update guest household' });
    }
  });

  app.delete('/api/guests/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const guestId = String(req.params.id);
      if (!isUuid(guestId)) return res.status(400).json({ error: 'Invalid guest id' });

      const { data: existing } = await sb.from('guest_parties').select('wedding_id').eq('id', guestId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Guest household not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb.from('guest_parties').delete().eq('id', guestId);
      if (error) throw error;
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to remove guest household' });
    }
  });

  // 11. Admin Invitations (stored in guest_invitations with invite_type='admin')
  app.post('/api/weddings/:id/admin-invites', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingAdmin(sb, weddingId, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { inviteeName, phone, role, side } = req.body || {};
      if (!inviteeName?.trim() || !phone?.trim()) {
        return res.status(400).json({ error: 'Invitee name and mobile number are required.' });
      }

      const token = generateInviteToken('vows_adm', inviteeName.trim());
      const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

      const { data, error } = await sb
        .from('guest_invitations')
        .insert({
          wedding_id: weddingId,
          guest_party_id: null,
          token_hash: hashToken(token),
          invite_type: 'admin',
          invitee_name: inviteeName.trim(),
          phone: phone.trim(),
          role: role || 'admin',
          side: side || 'joint',
          token,
          status: 'pending',
          expires_at: expiresAt,
        })
        .select('*')
        .single();

      if (error) {
        if (error.code === '42703') {
          return res.status(400).json({
            error: 'Run /supabase/migration_email_auth_rls.sql in Supabase SQL Editor to enable admin invitation links.',
          });
        }
        throw error;
      }

      res.status(201).json({ adminInvitation: mapAdminInvitation(data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to create admin invitation' });
    }
  });

  app.patch('/api/admin-invites/:id/revoke', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const inviteId = String(req.params.id);
      if (!isUuid(inviteId)) return res.status(400).json({ error: 'Invalid invitation id' });

      const { data: existing } = await sb.from('guest_invitations').select('wedding_id').eq('id', inviteId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Admin invitation not found' });
      if (!(await assertWeddingAdmin(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb
        .from('guest_invitations')
        .update({ status: 'revoked', revoked_at: new Date().toISOString() })
        .eq('id', inviteId);
      if (error) throw error;
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to revoke admin invitation' });
    }
  });

  app.post('/api/admin-invites/:token/accept', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const token = String(req.params.token);
      const tokenHash = hashToken(token);

      const { data: invite } = await sb
        .from('guest_invitations')
        .select('*')
        .eq('token_hash', tokenHash)
        .is('revoked_at', null)
        .maybeSingle();

      if (!invite || invite.status === 'revoked') {
        return res.status(404).json({ error: 'Admin invitation link not found or revoked.' });
      }
      if (invite.expires_at && new Date(invite.expires_at).getTime() < Date.now()) {
        return res.status(410).json({ error: 'Admin invitation link has expired.' });
      }

      const profileRow = await ensureUserProfile(sb, user);

      // Add active wedding_member if not already present
      const { data: existingMember } = await sb
        .from('wedding_members')
        .select('*')
        .eq('wedding_id', invite.wedding_id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!existingMember) {
        const memPayload: Record<string, any> = {
          wedding_id: invite.wedding_id,
          user_id: user.id,
          name: profileRow.full_name || invite.invitee_name || 'Co-Planner',
          phone: profileRow.phone || invite.phone || '',
          email: user.email || null,
          role: invite.role || 'admin',
          side: invite.side || 'joint',
          status: 'active',
          joined_at: new Date().toISOString(),
        };
        const memRes = await sb.from('wedding_members').insert(memPayload);
        if (memRes.error && memRes.error.code === '42703') {
          delete memPayload.email;
          await sb.from('wedding_members').insert(memPayload);
        }
      }

      await sb
        .from('guest_invitations')
        .update({ status: 'accepted' })
        .eq('id', invite.id);

      await writeActivityLog(
        sb,
        invite.wedding_id,
        profileRow.full_name,
        'Joined Wedding Team',
        `${profileRow.full_name} accepted admin invitation (${invite.role || 'admin'})`
      );

      res.json({ ok: true, weddingId: invite.wedding_id });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to accept admin invitation' });
    }
  });

  // 12. Public Guest Invitation Endpoints (Token-Gated, No Admin Auth Required)
  async function loadInviteBundle(sb: SupabaseClient, guestPartyRow: any) {
    const [{ data: weddingRow }, { data: accessRows }, { data: eventsRows }, { data: annRows }, { data: rsvpRows }] =
      await Promise.all([
        sb.from('weddings').select('*').eq('id', guestPartyRow.wedding_id).single(),
        sb.from('event_guest_access').select('*').eq('guest_party_id', guestPartyRow.id),
        sb
          .from('events')
          .select('*')
          .eq('wedding_id', guestPartyRow.wedding_id)
          .eq('is_published', true)
          .order('sort_order', { ascending: true }),
        sb
          .from('announcements')
          .select('*')
          .eq('wedding_id', guestPartyRow.wedding_id)
          .eq('is_published', true)
          .order('created_at', { ascending: false }),
        sb.from('event_rsvps').select('*').eq('guest_party_id', guestPartyRow.id),
      ]);

    if (!weddingRow) return null;

    const invitedIds = new Set((accessRows || []).map(a => a.event_id));
    const invitedEvents = (eventsRows || []).filter(e => invitedIds.has(e.id));
    const invitedEventIds = invitedEvents.map(e => e.id);
    const rsvpIds = (rsvpRows || []).map(r => r.id);

    const [{ data: sectionRows }, { data: attendeeRows }] = await Promise.all([
      invitedEventIds.length > 0
        ? sb.from('event_sections').select('*').in('event_id', invitedEventIds).order('sort_order', { ascending: true })
        : Promise.resolve({ data: [] as any[] }),
      rsvpIds.length > 0
        ? sb.from('rsvp_attendees').select('*').in('rsvp_id', rsvpIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    return {
      guestParty: mapGuestParty(guestPartyRow, accessRows || []),
      wedding: mapWedding(weddingRow),
      events: invitedEvents.map(mapEvent),
      sections: (sectionRows || []).map(mapSection),
      announcements: (annRows || []).map(mapAnnouncement),
      rsvps: (rsvpRows || []).map(r => mapRsvp(r, attendeeRows || [])),
    };
  }

  app.get('/api/invite/:token', requireSupabase, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const token = String(req.params.token).trim();
      if (!token) return res.status(400).json({ error: 'Invitation token is required' });

      const { data: gpRow } = await sb
        .from('guest_parties')
        .select('*')
        .eq('invitation_token', token)
        .maybeSingle();

      if (!gpRow || gpRow.invite_status === 'revoked') {
        return res.status(404).json({ error: 'Invitation link not found or expired' });
      }

      // Check token revocation in guest_invitations
      const { data: invMeta } = await sb
        .from('guest_invitations')
        .select('revoked_at, expires_at')
        .eq('token_hash', hashToken(token))
        .maybeSingle();

      if (invMeta?.revoked_at || (invMeta?.expires_at && new Date(invMeta.expires_at).getTime() < Date.now())) {
        return res.status(404).json({ error: 'Invitation link has expired or been revoked' });
      }

      const bundle = await loadInviteBundle(sb, gpRow);
      if (!bundle) {
        return res.status(404).json({ error: 'Associated wedding not found' });
      }

      // Mask full phone before guest confirms mobile number in 1-step check
      const digits = normalizeDigits(bundle.guestParty.phone);
      const phoneLast4 = digits.slice(-4);

      res.json({
        ...bundle,
        phoneLast4,
        guestParty: {
          ...bundle.guestParty,
          phone: phoneLast4 ? `••••••${phoneLast4}` : '',
          notes: undefined, // Never expose private admin notes to guest portal
        },
      });
    } catch (err: any) {
      console.error('GET /api/invite/:token failed:', err);
      res.status(500).json({ error: err?.message || 'Failed to load invitation' });
    }
  });

  app.post('/api/invite/:token/verify', requireSupabase, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const token = String(req.params.token).trim();
      const phoneInput = normalizeDigits(req.body?.phone);

      const { data: gpRow } = await sb
        .from('guest_parties')
        .select('*')
        .eq('invitation_token', token)
        .maybeSingle();

      if (!gpRow || gpRow.invite_status === 'revoked') {
        return res.status(404).json({ error: 'Invitation link not found or revoked' });
      }

      const expectedDigits = normalizeDigits(gpRow.phone);
      const tailLen = Math.min(8, expectedDigits.length);
      if (tailLen >= 4 && !phoneInput.endsWith(expectedDigits.slice(-tailLen))) {
        return res.status(403).json({
          error: `Please enter the mobile number registered on this invitation (ending in ${expectedDigits.slice(-4)}).`,
        });
      }

      if (gpRow.invite_status === 'created' || gpRow.invite_status === 'sent') {
        await sb
          .from('guest_parties')
          .update({ invite_status: 'viewed', updated_at: new Date().toISOString() })
          .eq('id', gpRow.id);
        gpRow.invite_status = 'viewed';
      }

      const bundle = await loadInviteBundle(sb, gpRow);
      if (!bundle) return res.status(404).json({ error: 'Associated wedding not found' });

      res.json({
        ...bundle,
        guestParty: {
          ...bundle.guestParty,
          notes: undefined,
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to verify invitation' });
    }
  });

  // 13. Direct Public Event Link Endpoints
  app.get('/api/event-link/:eventId', requireSupabase, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const eventId = String(req.params.eventId);
      if (!isUuid(eventId)) return res.status(404).json({ error: 'Event not found' });

      const { data: eventRow } = await sb.from('events').select('*').eq('id', eventId).maybeSingle();
      if (!eventRow || !eventRow.is_published) {
        return res.status(404).json({ error: 'Event not found or not published' });
      }

      const [{ data: weddingRow }, { data: sectionRows }, { data: annRows }] = await Promise.all([
        sb.from('weddings').select('*').eq('id', eventRow.wedding_id).single(),
        sb.from('event_sections').select('*').eq('event_id', eventId).order('sort_order', { ascending: true }),
        sb
          .from('announcements')
          .select('*')
          .eq('wedding_id', eventRow.wedding_id)
          .eq('is_published', true)
          .order('created_at', { ascending: false }),
      ]);

      if (!weddingRow) return res.status(404).json({ error: 'Wedding not found' });

      const filteredAnnouncements = (annRows || []).filter(
        a => a.event_id === null || a.event_id === eventId
      );

      res.json({
        event: mapEvent(eventRow),
        wedding: mapWedding(weddingRow),
        sections: (sectionRows || []).map(mapSection),
        announcements: filteredAnnouncements.map(mapAnnouncement),
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load event link' });
    }
  });

  app.post('/api/event-link/:eventId/register-guest', requireSupabase, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const eventId = String(req.params.eventId);
      if (!isUuid(eventId)) return res.status(404).json({ error: 'Event not found' });

      const { primaryName, phone } = req.body || {};
      const cleanDigits = normalizeDigits(phone);
      if (cleanDigits.length < 8) {
        return res.status(400).json({ error: 'Please enter a valid mobile number.' });
      }

      const { data: eventRow } = await sb.from('events').select('*').eq('id', eventId).maybeSingle();
      if (!eventRow || !eventRow.is_published) {
        return res.status(404).json({ error: 'Event not found' });
      }

      // Look up existing guest party in this wedding by phone tail
      const { data: existingParties } = await sb
        .from('guest_parties')
        .select('*')
        .eq('wedding_id', eventRow.wedding_id);

      let matched = (existingParties || []).find(g => {
        const gDigits = normalizeDigits(g.phone);
        return gDigits.length >= 8 && gDigits.slice(-8) === cleanDigits.slice(-8);
      });

      if (!matched) {
        if (!primaryName?.trim()) {
          return res.status(400).json({ error: 'Please enter your name or family name to continue.' });
        }
        const token = generateInviteToken('vows', primaryName.trim());
        const { data: created, error: createErr } = await sb
          .from('guest_parties')
          .insert({
            wedding_id: eventRow.wedding_id,
            primary_name: primaryName.trim(),
            phone: phone.trim(),
            max_attendees: 4,
            notes: 'Registered via direct event invitation link',
            invitation_token: token,
            invite_status: 'viewed',
          })
          .select('*')
          .single();
        if (createErr) throw createErr;
        matched = created;

        const invRes = await sb.from('guest_invitations').insert({
          wedding_id: eventRow.wedding_id,
          guest_party_id: matched.id,
          token_hash: hashToken(token),
          invite_type: 'guest',
          status: 'pending',
        });
        if (invRes.error && invRes.error.code === '42703') {
          await sb.from('guest_invitations').insert({
            wedding_id: eventRow.wedding_id,
            guest_party_id: matched.id,
            token_hash: hashToken(token),
          });
        }
      }

      // Ensure guest has access to this event
      await sb
        .from('event_guest_access')
        .upsert(
          { guest_party_id: matched.id, event_id: eventId },
          { onConflict: 'guest_party_id,event_id' }
        );

      const bundle = await loadInviteBundle(sb, matched);
      if (!bundle) return res.status(404).json({ error: 'Wedding not found' });

      res.json({
        ...bundle,
        guestParty: {
          ...bundle.guestParty,
          notes: undefined,
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to register for event link' });
    }
  });

  // 14. Submit / Update Event RSVP (Admin JWT OR valid guest invitation token)
  app.post('/api/rsvps', requireSupabase, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const { guestPartyId, eventId, status, attendees, invitationToken } = req.body || {};

      if (!isUuid(guestPartyId) || !isUuid(eventId)) {
        return res.status(400).json({ error: 'Valid guestPartyId and eventId are required.' });
      }
      if (!['attending', 'not_attending', 'maybe'].includes(status)) {
        return res.status(400).json({ error: 'Invalid RSVP status.' });
      }

      const { data: gpRow } = await sb.from('guest_parties').select('*').eq('id', guestPartyId).maybeSingle();
      if (!gpRow || gpRow.invite_status === 'revoked') {
        return res.status(404).json({ error: 'Guest invitation not found or revoked.' });
      }

      // Authorize caller: either valid guest invitationToken OR authenticated wedding admin
      let authorized = false;
      if (typeof invitationToken === 'string' && invitationToken === gpRow.invitation_token) {
        authorized = true;
      } else {
        const authHeader = req.headers.authorization || '';
        const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (jwt) {
          const { data: authData } = await sb.auth.getUser(jwt);
          if (authData?.user && (await assertWeddingAdmin(sb, gpRow.wedding_id, authData.user))) {
            authorized = true;
          }
        }
      }

      if (!authorized) {
        return res.status(403).json({ error: 'Not authorized to submit RSVP for this invitation.' });
      }

      // Verify guest has access to this event
      const { data: accessRow } = await sb
        .from('event_guest_access')
        .select('id')
        .eq('guest_party_id', guestPartyId)
        .eq('event_id', eventId)
        .maybeSingle();

      if (!accessRow) {
        return res.status(403).json({ error: 'This household is not invited to the selected event.' });
      }

      const normalizedAttendees =
        status === 'attending' && Array.isArray(attendees)
          ? attendees.slice(0, gpRow.max_attendees).map((a: any) => ({
              name: String(a.name || '').trim() || 'Guest',
              food_preference: ['veg', 'non_veg', 'special'].includes(a.foodPreference)
                ? a.foodPreference
                : 'veg',
              dietary_notes: String(a.dietaryNotes || '').trim() || null,
              is_child: Boolean(a.isChild),
            }))
          : [];

      const { data: rsvpRow, error: rsvpErr } = await sb
        .from('event_rsvps')
        .upsert(
          {
            guest_party_id: guestPartyId,
            event_id: eventId,
            status,
            attendee_count: status === 'attending' ? normalizedAttendees.length : 0,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'guest_party_id,event_id' }
        )
        .select('*')
        .single();

      if (rsvpErr) throw rsvpErr;

      // Replace rsvp_attendees for this rsvp_id
      await sb.from('rsvp_attendees').delete().eq('rsvp_id', rsvpRow.id);
      let insertedAttendees: any[] = [];
      if (normalizedAttendees.length > 0) {
        const { data: attData, error: attErr } = await sb
          .from('rsvp_attendees')
          .insert(normalizedAttendees.map(a => ({ ...a, rsvp_id: rsvpRow.id })))
          .select('*');
        if (attErr) throw attErr;
        insertedAttendees = attData || [];
      }

      // Mark invitation status as rsvp_completed
      await sb
        .from('guest_parties')
        .update({ invite_status: 'rsvp_completed', updated_at: new Date().toISOString() })
        .eq('id', guestPartyId);

      const { data: evtRow } = await sb.from('events').select('name').eq('id', eventId).maybeSingle();
      const desc =
        status === 'attending'
          ? `Confirmed ${normalizedAttendees.length} guests for ${evtRow?.name || 'event'}`
          : status === 'maybe'
          ? `Marked Maybe for ${evtRow?.name || 'event'}`
          : `Declined invitation for ${evtRow?.name || 'event'}`;
      await writeActivityLog(sb, gpRow.wedding_id, gpRow.primary_name, 'Submitted RSVP', desc);

      res.json({ rsvp: mapRsvp(rsvpRow, insertedAttendees) });
    } catch (err: any) {
      console.error('POST /api/rsvps failed:', err);
      res.status(500).json({ error: err?.message || 'Failed to save RSVP' });
    }
  });

  // Mount Vite middleware in development, static assets in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VOWS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
