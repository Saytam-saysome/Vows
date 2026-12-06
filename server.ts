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
const INVITE_TOKEN_SECRET = process.env.INVITE_TOKEN_SECRET || SUPABASE_SERVICE_ROLE_KEY || '';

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

type WeddingRole = 'owner' | 'admin' | 'event_manager' | 'guest';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isUuid(val: unknown): val is string {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateSecureToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

function getEncryptionKey(): Buffer | null {
  if (!INVITE_TOKEN_SECRET) return null;
  return crypto.createHash('sha256').update(`vows-invite-v2:${INVITE_TOKEN_SECRET}`).digest();
}

function encryptInviteToken(rawToken: string): string {
  const key = getEncryptionKey();
  if (!key) {
    throw new Error('Server encryption secret is unavailable.');
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(rawToken, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc1.${iv.toString('hex')}.${tag.toString('hex')}.${encrypted.toString('hex')}`;
}

function decryptInviteToken(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!stored.startsWith('enc1.')) {
    return stored;
  }
  const key = getEncryptionKey();
  if (!key) return null;
  const parts = stored.split('.');
  if (parts.length !== 4) return null;
  try {
    const iv = Buffer.from(parts[1], 'hex');
    const tag = Buffer.from(parts[2], 'hex');
    const ciphertext = Buffer.from(parts[3], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

function normalizeDigits(phone: string | null | undefined): string {
  return (phone || '').replace(/\D/g, '');
}

function defaultCoverForEventType(type: string): string {
  switch (type) {
    case 'haldi':
      return '/src/assets/images/haldi_courtyard_cover_1796476583901.jpg';
    case 'mehendi':
    case 'sangeet':
      return '/src/assets/images/sangeet_mehendi_cover_1796476584292.jpg';
    case 'reception':
      return '/src/assets/images/indian_reception_cover_1796476583754.jpg';
    case 'wedding':
      return '/src/assets/images/hindu_pheras_ceremony_1796476582967.jpg';
    default:
      return '/src/assets/images/indian_mandap_hero_1796476584319.jpg';
  }
}

// --- Sliding-Window Rate Limiter ---
function createRateLimiter(maxRequests: number, windowMs: number, keyPrefix: string) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const windowStart = now - windowMs;
    const timestamps = (hits.get(key) || []).filter(t => t > windowStart);

    if (timestamps.length >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }

    timestamps.push(now);
    hits.set(key, timestamps);

    // Opportunistic cleanup to keep memory bounded
    if (hits.size > 5000) {
      for (const [k, ts] of hits.entries()) {
        if (ts.every(t => t <= windowStart)) hits.delete(k);
      }
    }

    next();
  };
}

const publicInviteLookupLimiter = createRateLimiter(45, 60_000, 'pub_inv');
const inviteJoinLimiter = createRateLimiter(15, 60_000, 'inv_join');
const inviteManageLimiter = createRateLimiter(25, 60_000, 'inv_mgmt');
const deleteWeddingLimiter = createRateLimiter(10, 60_000, 'del_wed');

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
    coverImage: row.cover_image || '/src/assets/images/indian_mandap_hero_1796476584319.jpg',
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
    role: row.role as WeddingRole,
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
    userId: row.user_id || undefined,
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

function mapGeneralInvitation(row: any, rawTokenOverride?: string) {
  const rawToken = rawTokenOverride ?? decryptInviteToken(row.token);
  const expired = Boolean(row.expires_at && new Date(row.expires_at).getTime() < Date.now());
  const revoked = Boolean(row.revoked_at || row.status === 'revoked');
  return {
    id: row.id,
    weddingId: row.wedding_id,
    inviteType: row.invite_type === 'admin' ? 'admin' : 'guest',
    token: rawToken || '',
    status: revoked ? 'revoked' : expired ? 'expired' : 'active',
    expiresAt: row.expires_at || undefined,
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
    (user.email ? user.email.split('@')[0] : 'Wedding Guest');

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
      const { data: updated, error: updErr } = await sb
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select('*')
        .single();
      if (updErr) {
        throw new Error(`Failed to update profile: ${updErr.message}`);
      }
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

const ROLE_PRIORITY: Record<WeddingRole, number> = {
  owner: 4,
  admin: 3,
  event_manager: 2,
  guest: 1,
};

async function getWeddingUserRole(
  sb: SupabaseClient,
  weddingId: string,
  user: User
): Promise<WeddingRole | null> {
  if (!isUuid(weddingId)) return null;

  const { data: wedding } = await sb
    .from('weddings')
    .select('id, created_by')
    .eq('id', weddingId)
    .maybeSingle();

  if (!wedding) return null;
  if (wedding.created_by === user.id) return 'owner';

  const { data: members } = await sb
    .from('wedding_members')
    .select('id, user_id, email, role, status')
    .eq('wedding_id', weddingId)
    .eq('status', 'active');

  if (!members || members.length === 0) return null;

  let highest: WeddingRole | null = null;
  for (const m of members) {
    const matchesUser =
      m.user_id === user.id ||
      (Boolean(user.email && m.email) && m.email.toLowerCase() === user.email!.toLowerCase());
    if (!matchesUser) continue;
    const role = (m.role || 'guest') as WeddingRole;
    if (!highest || (ROLE_PRIORITY[role] || 0) > (ROLE_PRIORITY[highest] || 0)) {
      highest = role;
    }
  }
  return highest;
}

async function assertWeddingOwner(sb: SupabaseClient, weddingId: string, user: User): Promise<boolean> {
  return (await getWeddingUserRole(sb, weddingId, user)) === 'owner';
}

async function assertWeddingAdmin(sb: SupabaseClient, weddingId: string, user: User): Promise<boolean> {
  const role = await getWeddingUserRole(sb, weddingId, user);
  return role === 'owner' || role === 'admin';
}

async function assertWeddingStaff(sb: SupabaseClient, weddingId: string, user: User): Promise<boolean> {
  const role = await getWeddingUserRole(sb, weddingId, user);
  return role === 'owner' || role === 'admin' || role === 'event_manager';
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

async function grantPublishedEventAccessToGuests(
  sb: SupabaseClient,
  weddingId: string,
  eventId: string
) {
  const { data: selfRegisteredParties } = await sb
    .from('guest_parties')
    .select('id')
    .eq('wedding_id', weddingId)
    .not('user_id', 'is', null);

  if (!selfRegisteredParties || selfRegisteredParties.length === 0) return;

  await sb
    .from('event_guest_access')
    .upsert(
      selfRegisteredParties.map(gp => ({
        guest_party_id: gp.id,
        event_id: eventId,
      })),
      { onConflict: 'guest_party_id,event_id' }
    );
}

// Parse Supabase Storage object URLs like .../storage/v1/object/public/<bucket>/<path>
function extractStorageObjectRef(url: string | null | undefined): { bucket: string; path: string } | null {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/([^?#]+)/i);
  if (!match) return null;
  return {
    bucket: decodeURIComponent(match[1]),
    path: decodeURIComponent(match[2]),
  };
}

async function cleanupWeddingStorage(sb: SupabaseClient, weddingId: string): Promise<number> {
  const [{ data: weddingRow }, { data: eventRows }] = await Promise.all([
    sb.from('weddings').select('cover_image').eq('id', weddingId).maybeSingle(),
    sb.from('events').select('id, cover_image').eq('wedding_id', weddingId),
  ]);

  const eventIds = (eventRows || []).map(e => e.id);
  const { data: sectionRows } =
    eventIds.length > 0
      ? await sb.from('event_sections').select('media_url').in('event_id', eventIds)
      : { data: [] as any[] };

  const filesByBucket = new Map<string, Set<string>>();
  const addRef = (url: string | null | undefined) => {
    const ref = extractStorageObjectRef(url);
    if (!ref) return;
    if (!filesByBucket.has(ref.bucket)) filesByBucket.set(ref.bucket, new Set());
    filesByBucket.get(ref.bucket)!.add(ref.path);
  };

  addRef(weddingRow?.cover_image);
  (eventRows || []).forEach(e => addRef(e.cover_image));
  (sectionRows || []).forEach(s => addRef(s.media_url));

  // Check Supabase Storage buckets for any objects under `<weddingId>/` prefix
  const { data: buckets, error: listBucketsErr } = await sb.storage.listBuckets();
  if (listBucketsErr && filesByBucket.size > 0) {
    throw new Error(`Storage bucket inspection failed: ${listBucketsErr.message}`);
  }

  for (const bucket of buckets || []) {
    const { data: listed, error: listErr } = await sb.storage
      .from(bucket.name)
      .list(weddingId, { limit: 1000 });
    if (listErr) {
      throw new Error(`Failed listing files in storage bucket "${bucket.name}": ${listErr.message}`);
    }
    if (listed && listed.length > 0) {
      if (!filesByBucket.has(bucket.name)) filesByBucket.set(bucket.name, new Set());
      for (const item of listed) {
        if (item.name && item.id) {
          filesByBucket.get(bucket.name)!.add(`${weddingId}/${item.name}`);
        }
      }
    }
  }

  let deletedCount = 0;
  for (const [bucket, pathSet] of filesByBucket.entries()) {
    const paths = Array.from(pathSet);
    if (paths.length === 0) continue;
    const { error: removeErr } = await sb.storage.from(bucket).remove(paths);
    if (removeErr) {
      throw new Error(`Failed deleting storage files in "${bucket}": ${removeErr.message}`);
    }
    deletedCount += paths.length;
  }

  return deletedCount;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // 1. Health Check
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

  // 2. Sync Profile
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

  // 3. Role-Scoped Authenticated State Hydration
  app.get('/api/state', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const profileRow = await ensureUserProfile(sb, user);

      // Safely link unlinked staff invitations by verified email if user doesn't already belong to that wedding
      if (user.email) {
        const { data: unlinkedMembers } = await sb
          .from('wedding_members')
          .select('id, wedding_id, email, user_id')
          .is('user_id', null)
          .ilike('email', user.email);

        if (unlinkedMembers && unlinkedMembers.length > 0) {
          for (const m of unlinkedMembers) {
            const { data: alreadyLinked } = await sb
              .from('wedding_members')
              .select('id')
              .eq('wedding_id', m.wedding_id)
              .eq('user_id', user.id)
              .maybeSingle();

            if (!alreadyLinked) {
              await sb
                .from('wedding_members')
                .update({ user_id: user.id, status: 'active', joined_at: new Date().toISOString() })
                .eq('id', m.id);
            }
          }
        }
      }

      const [{ data: ownedWeddings, error: ownedErr }, { data: memberRows, error: memErr }] =
        await Promise.all([
          sb.from('weddings').select('*').eq('created_by', user.id),
          sb.from('wedding_members').select('*').eq('user_id', user.id).eq('status', 'active'),
        ]);

      if (ownedErr) throw ownedErr;
      if (memErr) throw memErr;

      const userRolesByWedding: Record<string, WeddingRole> = {};
      for (const m of memberRows || []) {
        const r = (m.role || 'guest') as WeddingRole;
        const prev = userRolesByWedding[m.wedding_id];
        if (!prev || (ROLE_PRIORITY[r] || 0) > (ROLE_PRIORITY[prev] || 0)) {
          userRolesByWedding[m.wedding_id] = r;
        }
      }
      for (const w of ownedWeddings || []) {
        userRolesByWedding[w.id] = 'owner';
      }

      const weddingIds = Object.keys(userRolesByWedding);
      if (weddingIds.length === 0) {
        return res.json({
          profile: mapProfile(profileRow),
          userRolesByWedding: {},
          weddings: [],
          members: [],
          events: [],
          sections: [],
          announcements: [],
          guestParties: [],
          rsvps: [],
          generalGuestInvitations: [],
          generalAdminInvitations: [],
          activityLogs: [],
        });
      }

      const staffWeddingIds = weddingIds.filter(id => {
        const r = userRolesByWedding[id];
        return r === 'owner' || r === 'admin' || r === 'event_manager';
      });
      const adminWeddingIds = weddingIds.filter(id => {
        const r = userRolesByWedding[id];
        return r === 'owner' || r === 'admin';
      });
      const ownerWeddingIds = weddingIds.filter(id => userRolesByWedding[id] === 'owner');
      const guestWeddingIds = weddingIds.filter(id => userRolesByWedding[id] === 'guest');

      const { data: weddingsRows, error: wErr } = await sb
        .from('weddings')
        .select('*')
        .in('id', weddingIds)
        .order('created_at', { ascending: false });
      if (wErr) throw wErr;

      // Staff queries (for weddings where user is owner / admin / event_manager)
      let staffMembers: any[] = [];
      let staffEvents: any[] = [];
      let staffSections: any[] = [];
      let staffAnnouncements: any[] = [];
      let staffGuestParties: any[] = [];
      let staffAccessRows: any[] = [];
      let staffRsvps: any[] = [];
      let staffAttendeeRows: any[] = [];
      let staffLogs: any[] = [];
      let activeGeneralInvites: any[] = [];

      if (staffWeddingIds.length > 0) {
        const [
          { data: mRows, error: mErr },
          { data: eRows, error: eErr },
          { data: aRows, error: aErr },
          { data: gRows, error: gErr },
          { data: lRows, error: lErr },
          { data: invRows, error: invErr },
        ] = await Promise.all([
          sb.from('wedding_members').select('*').in('wedding_id', staffWeddingIds),
          sb.from('events').select('*').in('wedding_id', staffWeddingIds).order('sort_order', { ascending: true }),
          sb.from('announcements').select('*').in('wedding_id', staffWeddingIds).order('created_at', { ascending: false }),
          sb.from('guest_parties').select('*').in('wedding_id', staffWeddingIds).order('created_at', { ascending: true }),
          sb.from('activity_logs').select('*').in('wedding_id', staffWeddingIds).order('created_at', { ascending: false }).limit(100),
          adminWeddingIds.length > 0
            ? sb
                .from('guest_invitations')
                .select('*')
                .in('wedding_id', adminWeddingIds)
                .is('guest_party_id', null)
                .is('revoked_at', null)
                .neq('status', 'revoked')
                .order('created_at', { ascending: false })
            : Promise.resolve({ data: [] as any[], error: null }),
        ]);

        if (mErr) throw mErr;
        if (eErr) throw eErr;
        if (aErr) throw aErr;
        if (gErr) throw gErr;
        if (lErr) throw lErr;
        if (invErr) throw invErr;

        staffMembers = mRows || [];
        staffEvents = eRows || [];
        staffAnnouncements = aRows || [];
        staffGuestParties = gRows || [];
        staffLogs = lRows || [];
        activeGeneralInvites = invRows || [];

        const staffEventIds = staffEvents.map(e => e.id);
        const staffGuestPartyIds = staffGuestParties.map(g => g.id);

        const [{ data: secRows }, { data: accRows }, { data: rsvpRows }] = await Promise.all([
          staffEventIds.length > 0
            ? sb.from('event_sections').select('*').in('event_id', staffEventIds).order('sort_order', { ascending: true })
            : Promise.resolve({ data: [] as any[] }),
          staffGuestPartyIds.length > 0
            ? sb.from('event_guest_access').select('*').in('guest_party_id', staffGuestPartyIds)
            : Promise.resolve({ data: [] as any[] }),
          staffGuestPartyIds.length > 0
            ? sb.from('event_rsvps').select('*').in('guest_party_id', staffGuestPartyIds)
            : Promise.resolve({ data: [] as any[] }),
        ]);

        staffSections = secRows || [];
        staffAccessRows = accRows || [];
        staffRsvps = rsvpRows || [];

        const staffRsvpIds = staffRsvps.map(r => r.id);
        if (staffRsvpIds.length > 0) {
          const { data: attRows } = await sb.from('rsvp_attendees').select('*').in('rsvp_id', staffRsvpIds);
          staffAttendeeRows = attRows || [];
        }
      }

      // Guest-scoped queries (STRICTLY isolated to this user's own guest_party, permitted events & RSVPs)
      let guestOwnMembers: any[] = [];
      let guestOwnParties: any[] = [];
      let guestAccessRows: any[] = [];
      let guestEvents: any[] = [];
      let guestSections: any[] = [];
      let guestAnnouncements: any[] = [];
      let guestRsvps: any[] = [];
      let guestAttendeeRows: any[] = [];

      if (guestWeddingIds.length > 0) {
        guestOwnMembers = (memberRows || []).filter(m => guestWeddingIds.includes(m.wedding_id));

        const { data: ownGpRows, error: gpErr } = await sb
          .from('guest_parties')
          .select('*')
          .in('wedding_id', guestWeddingIds)
          .eq('user_id', user.id);

        if (gpErr) throw gpErr;
        guestOwnParties = ownGpRows || [];
        const ownGpIds = guestOwnParties.map(gp => gp.id);

        const [{ data: gAccRows }, { data: gPubEvents }, { data: gPubAnn }, { data: gRsvpRows }] =
          await Promise.all([
            ownGpIds.length > 0
              ? sb.from('event_guest_access').select('*').in('guest_party_id', ownGpIds)
              : Promise.resolve({ data: [] as any[] }),
            sb
              .from('events')
              .select('*')
              .in('wedding_id', guestWeddingIds)
              .eq('is_published', true)
              .order('sort_order', { ascending: true }),
            sb
              .from('announcements')
              .select('*')
              .in('wedding_id', guestWeddingIds)
              .eq('is_published', true)
              .order('created_at', { ascending: false }),
            ownGpIds.length > 0
              ? sb.from('event_rsvps').select('*').in('guest_party_id', ownGpIds)
              : Promise.resolve({ data: [] as any[] }),
          ]);

        guestAccessRows = gAccRows || [];
        const permittedEventIdSet = new Set(guestAccessRows.map(a => a.event_id));
        guestEvents = (gPubEvents || []).filter(e => permittedEventIdSet.has(e.id));

        const permittedEventIds = guestEvents.map(e => e.id);
        guestAnnouncements = (gPubAnn || []).filter(
          a => a.event_id === null || permittedEventIdSet.has(a.event_id)
        );
        guestRsvps = gRsvpRows || [];

        const gRsvpIds = guestRsvps.map(r => r.id);
        const [{ data: gSecRows }, { data: gAttRows }] = await Promise.all([
          permittedEventIds.length > 0
            ? sb.from('event_sections').select('*').in('event_id', permittedEventIds).order('sort_order', { ascending: true })
            : Promise.resolve({ data: [] as any[] }),
          gRsvpIds.length > 0
            ? sb.from('rsvp_attendees').select('*').in('rsvp_id', gRsvpIds)
            : Promise.resolve({ data: [] as any[] }),
        ]);

        guestSections = gSecRows || [];
        guestAttendeeRows = gAttRows || [];
      }

      // Filter general invitations strictly by role
      const generalGuestInvitations = activeGeneralInvites
        .filter(inv => inv.invite_type === 'guest' && adminWeddingIds.includes(inv.wedding_id))
        .map(inv => mapGeneralInvitation(inv))
        .filter(inv => inv.token && inv.status === 'active');

      // General Admin Invitation Links are STRICTLY visible ONLY to Wedding Owners!
      const generalAdminInvitations = activeGeneralInvites
        .filter(inv => inv.invite_type === 'admin' && ownerWeddingIds.includes(inv.wedding_id))
        .map(inv => mapGeneralInvitation(inv))
        .filter(inv => inv.token && inv.status === 'active');

      const combinedAccess = [...staffAccessRows, ...guestAccessRows];
      const combinedAttendees = [...staffAttendeeRows, ...guestAttendeeRows];

      res.json({
        profile: mapProfile(profileRow),
        userRolesByWedding,
        weddings: (weddingsRows || []).map(mapWedding),
        members: [...staffMembers, ...guestOwnMembers].map(mapMember),
        events: [...staffEvents, ...guestEvents].map(mapEvent),
        sections: [...staffSections, ...guestSections].map(mapSection),
        announcements: [...staffAnnouncements, ...guestAnnouncements].map(mapAnnouncement),
        guestParties: [
          ...staffGuestParties.map(gp => mapGuestParty(gp, combinedAccess)),
          ...guestOwnParties.map(gp => ({
            ...mapGuestParty(gp, combinedAccess),
            notes: undefined,
          })),
        ],
        rsvps: [...staffRsvps, ...guestRsvps].map(r => mapRsvp(r, combinedAttendees)),
        generalGuestInvitations,
        generalAdminInvitations,
        activityLogs: staffLogs.map(mapActivityLog),
      });
    } catch (err: any) {
      console.error('GET /api/state failed:', err);
      res.status(500).json({ error: err?.message || 'Failed to load wedding workspace from Supabase' });
    }
  });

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
          cover_image: coverImage || '/src/assets/images/indian_mandap_hero_1796476584319.jpg',
          story: (story || '').trim() || 'A celebration of love, family, and lifelong beginnings.',
          status: 'planning',
          created_by: user.id,
        })
        .select('*')
        .single();

      if (wErr) throw wErr;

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
        return res.status(403).json({ error: 'Only wedding owners and admins can update wedding settings.' });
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

  // 6. Delete Wedding (Owner-only, Storage cleanup + Atomic Transactional Cascade)
  app.delete('/api/weddings/:id', deleteWeddingLimiter, requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const weddingId = String(req.params.id);
      if (!isUuid(weddingId)) {
        return res.status(400).json({ error: 'Invalid wedding identifier.' });
      }

      const { data: weddingRow } = await sb
        .from('weddings')
        .select('id, created_by')
        .eq('id', weddingId)
        .maybeSingle();

      if (!weddingRow) {
        return res.status(404).json({ error: 'Wedding not found.' });
      }

      const isOwner = await assertWeddingOwner(sb, weddingId, user);
      if (!isOwner) {
        return res.status(403).json({ error: 'Only the wedding owner can delete this wedding.' });
      }

      // Step 1: Clean up any wedding files stored in Supabase Storage before deleting DB rows
      let deletedStorageFilesCount = 0;
      try {
        deletedStorageFilesCount = await cleanupWeddingStorage(sb, weddingId);
      } catch (storageErr: any) {
        console.error('Wedding storage cleanup failed:', storageErr);
        return res.status(500).json({
          error:
            storageErr?.message ||
            'Failed to delete wedding storage files. Database records were left untouched.',
        });
      }

      // Step 2: Execute atomic transactional cascade delete RPC
      const { error: rpcErr } = await sb.rpc('delete_wedding_cascade', {
        p_wedding_id: weddingId,
        p_actor_user_id: user.id,
      });

      if (rpcErr) {
        if (rpcErr.code === 'P0002') {
          return res.status(404).json({ error: 'Wedding not found.' });
        }
        if (rpcErr.code === '42501') {
          return res.status(403).json({ error: 'Only the wedding owner can delete this wedding.' });
        }
        if (rpcErr.code === 'PGRST202' || rpcErr.message?.includes('delete_wedding_cascade')) {
          return res.status(500).json({
            error:
              'Database delete function missing. Please run /supabase/migration_v2_invitations_and_delete.sql in your Supabase SQL Editor.',
          });
        }
        throw rpcErr;
      }

      res.json({
        ok: true,
        deletedWeddingId: weddingId,
        deletedStorageFilesCount,
      });
    } catch (err: any) {
      console.error('DELETE /api/weddings/:id failed:', err);
      res.status(500).json({ error: err?.message || 'Failed to delete wedding.' });
    }
  });

  // 7. Wedding Members CRUD (Role-Protected)
  app.post('/api/weddings/:id/members', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const weddingId = String(req.params.id);
      const actorRole = await getWeddingUserRole(sb, weddingId, user);
      if (actorRole !== 'owner' && actorRole !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to manage members for this wedding.' });
      }

      const { name, phone, email, role, side } = req.body || {};
      if (!name?.trim() || (!phone?.trim() && !email?.trim())) {
        return res.status(400).json({ error: 'Member name and mobile number or email are required.' });
      }

      const requestedRole = (role || 'admin') as WeddingRole;
      if (!['owner', 'admin', 'event_manager'].includes(requestedRole)) {
        return res.status(400).json({ error: 'Invalid team role.' });
      }
      if (requestedRole === 'owner' && actorRole !== 'owner') {
        return res.status(403).json({ error: 'Only wedding owners can add another owner.' });
      }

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

      if (matchedUserId) {
        const { data: dupCheck } = await sb
          .from('wedding_members')
          .select('id')
          .eq('wedding_id', weddingId)
          .eq('user_id', matchedUserId)
          .maybeSingle();
        if (dupCheck) {
          return res.status(409).json({ error: 'This user is already a member of this wedding.' });
        }
      }

      const payload: Record<string, any> = {
        wedding_id: weddingId,
        user_id: matchedUserId,
        name: name.trim(),
        phone: (phone || '').trim(),
        email: email?.trim() || null,
        role: requestedRole,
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

      const prof = await ensureUserProfile(sb, user);
      await writeActivityLog(sb, weddingId, prof.full_name, 'Added Admin', `Added ${name.trim()} as ${requestedRole}`);

      res.status(201).json({ member: mapMember(result.data) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to add member' });
    }
  });

  app.patch('/api/members/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const memberId = String(req.params.id);
      if (!isUuid(memberId)) return res.status(400).json({ error: 'Invalid member id' });

      const { data: existing } = await sb.from('wedding_members').select('*').eq('id', memberId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Member not found' });

      const actorRole = await getWeddingUserRole(sb, existing.wedding_id, user);
      if (actorRole !== 'owner' && actorRole !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }
      if (existing.role === 'owner' && actorRole !== 'owner') {
        return res.status(403).json({ error: 'Only a wedding owner can modify an owner.' });
      }

      const updates: Record<string, any> = {};
      if (req.body?.role) {
        const nextRole = req.body.role as WeddingRole;
        if (!['owner', 'admin', 'event_manager', 'guest'].includes(nextRole)) {
          return res.status(400).json({ error: 'Invalid role.' });
        }
        if (nextRole === 'owner' && actorRole !== 'owner') {
          return res.status(403).json({ error: 'Only a wedding owner can promote someone to owner.' });
        }
        updates.role = nextRole;
      }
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
      const user = req.authUser!;
      const memberId = String(req.params.id);
      if (!isUuid(memberId)) return res.status(400).json({ error: 'Invalid member id' });

      const { data: existing } = await sb.from('wedding_members').select('*').eq('id', memberId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Member not found' });

      const actorRole = await getWeddingUserRole(sb, existing.wedding_id, user);
      if (actorRole !== 'owner' && actorRole !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }
      if (existing.role === 'owner') {
        return res.status(403).json({ error: 'Wedding owners cannot be removed from the team.' });
      }

      const { error } = await sb.from('wedding_members').delete().eq('id', memberId);
      if (error) throw error;
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete member' });
    }
  });

  // 8. Events CRUD
  app.post('/api/weddings/:id/events', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingStaff(sb, weddingId, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized to create events for this wedding.' });
      }

      const b = req.body || {};
      if (!b.name?.trim() || !b.date || !b.venueName?.trim()) {
        return res.status(400).json({ error: 'Event name, date, and venue name are required.' });
      }

      const isPublished = b.isPublished !== undefined ? Boolean(b.isPublished) : true;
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
          is_published: isPublished,
          sort_order: Number(b.sortOrder ?? 0),
        })
        .select('*')
        .single();

      if (error) throw error;

      if (isPublished) {
        await grantPublishedEventAccessToGuests(sb, weddingId, data.id);
      }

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

      const { data: existing } = await sb.from('events').select('wedding_id, is_published').eq('id', eventId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Event not found' });
      if (!(await assertWeddingStaff(sb, existing.wedding_id, req.authUser!))) {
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

      if (!existing.is_published && data.is_published) {
        await grantPublishedEventAccessToGuests(sb, existing.wedding_id, data.id);
      }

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
      if (!(await assertWeddingStaff(sb, existing.wedding_id, req.authUser!))) {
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

  // 9. Event Sections CRUD
  app.post('/api/events/:id/sections', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const eventId = String(req.params.id);
      if (!isUuid(eventId)) return res.status(400).json({ error: 'Invalid event id' });

      const { data: evt } = await sb.from('events').select('wedding_id').eq('id', eventId).maybeSingle();
      if (!evt) return res.status(404).json({ error: 'Event not found' });
      if (!(await assertWeddingStaff(sb, evt.wedding_id, req.authUser!))) {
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
      if (!evt || !(await assertWeddingStaff(sb, evt.wedding_id, req.authUser!))) {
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
      if (!evt || !(await assertWeddingStaff(sb, evt.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb.from('event_sections').delete().eq('id', sectionId);
      if (error) throw error;
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to delete section' });
    }
  });

  // 10. Announcements CRUD
  app.post('/api/weddings/:id/announcements', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const weddingId = String(req.params.id);
      if (!(await assertWeddingStaff(sb, weddingId, req.authUser!))) {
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
      if (!(await assertWeddingStaff(sb, existing.wedding_id, req.authUser!))) {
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
      if (!(await assertWeddingStaff(sb, existing.wedding_id, req.authUser!))) {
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

  // 11. Guest Parties Management (Staff can adjust maxAttendees, event access, or remove guests — no individual invite links)
  app.patch('/api/guests/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const guestId = String(req.params.id);
      if (!isUuid(guestId)) return res.status(400).json({ error: 'Invalid guest id' });

      const { data: existing } = await sb.from('guest_parties').select('*').eq('id', guestId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Guest party not found' });
      if (!(await assertWeddingStaff(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const b = req.body || {};
      const updates: Record<string, any> = { updated_at: new Date().toISOString() };
      if (typeof b.primaryName === 'string' && b.primaryName.trim()) updates.primary_name = b.primaryName.trim();
      if (typeof b.phone === 'string') updates.phone = b.phone.trim();
      if (typeof b.maxAttendees === 'number') updates.max_attendees = Math.max(1, b.maxAttendees);
      if (b.notes !== undefined) updates.notes = (b.notes || '').trim() || null;

      const { data: gpRow, error: gpErr } = await sb
        .from('guest_parties')
        .update(updates)
        .eq('id', guestId)
        .select('*')
        .single();
      if (gpErr) throw gpErr;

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
      res.status(500).json({ error: err?.message || 'Failed to update guest' });
    }
  });

  app.delete('/api/guests/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const guestId = String(req.params.id);
      if (!isUuid(guestId)) return res.status(400).json({ error: 'Invalid guest id' });

      const { data: existing } = await sb.from('guest_parties').select('wedding_id, user_id').eq('id', guestId).maybeSingle();
      if (!existing) return res.status(404).json({ error: 'Guest not found' });
      if (!(await assertWeddingStaff(sb, existing.wedding_id, req.authUser!))) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { error } = await sb.from('guest_parties').delete().eq('id', guestId);
      if (error) throw error;

      // Also remove guest role membership if they were strictly a guest
      if (existing.user_id) {
        await sb
          .from('wedding_members')
          .delete()
          .eq('wedding_id', existing.wedding_id)
          .eq('user_id', existing.user_id)
          .eq('role', 'guest');
      }

      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to remove guest' });
    }
  });

  // =====================================================================
  // 12. GENERAL GUEST INVITATION LINK (Owner & Admin Only, 1 Active/Wedding)
  // =====================================================================
  app.post(
    '/api/weddings/:id/invitations/guest',
    inviteManageLimiter,
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const sb = req.supabase!;
        const user = req.authUser!;
        const weddingId = String(req.params.id);
        if (!isUuid(weddingId)) return res.status(400).json({ error: 'Invalid wedding id' });

        if (!(await assertWeddingAdmin(sb, weddingId, user))) {
          return res.status(403).json({ error: 'Only wedding owners and admins can manage guest invitation links.' });
        }

        // Revoke any existing active general guest link
        const { data: prevActive } = await sb
          .from('guest_invitations')
          .select('id')
          .eq('wedding_id', weddingId)
          .eq('invite_type', 'guest')
          .is('guest_party_id', null)
          .is('revoked_at', null);

        const isRegenerate = Boolean(prevActive && prevActive.length > 0);
        if (isRegenerate) {
          await sb
            .from('guest_invitations')
            .update({ status: 'revoked', revoked_at: new Date().toISOString() })
            .eq('wedding_id', weddingId)
            .eq('invite_type', 'guest')
            .is('guest_party_id', null)
            .is('revoked_at', null);
        }

        const rawToken = generateSecureToken();
        const tokenHash = hashToken(rawToken);
        const encryptedToken = encryptInviteToken(rawToken);
        const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

        const { data: inserted, error: insErr } = await sb
          .from('guest_invitations')
          .insert({
            wedding_id: weddingId,
            guest_party_id: null,
            token_hash: tokenHash,
            invite_type: 'guest',
            token: encryptedToken,
            status: 'pending',
            expires_at: expiresAt,
          })
          .select('*')
          .single();

        if (insErr) throw insErr;

        const prof = await ensureUserProfile(sb, user);
        await writeActivityLog(
          sb,
          weddingId,
          prof.full_name,
          isRegenerate ? 'Regenerated Guest Link' : 'Generated Guest Link',
          `${isRegenerate ? 'Regenerated' : 'Created'} the general wedding guest invitation link`
        );

        res.status(201).json({ invitation: mapGeneralInvitation(inserted, rawToken) });
      } catch (err: any) {
        console.error('POST /api/weddings/:id/invitations/guest failed:', err);
        res.status(500).json({ error: err?.message || 'Failed to generate guest invitation link.' });
      }
    }
  );

  app.delete(
    '/api/weddings/:id/invitations/guest',
    inviteManageLimiter,
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const sb = req.supabase!;
        const user = req.authUser!;
        const weddingId = String(req.params.id);
        if (!isUuid(weddingId)) return res.status(400).json({ error: 'Invalid wedding id' });

        if (!(await assertWeddingAdmin(sb, weddingId, user))) {
          return res.status(403).json({ error: 'Only wedding owners and admins can revoke guest invitation links.' });
        }

        const { error } = await sb
          .from('guest_invitations')
          .update({ status: 'revoked', revoked_at: new Date().toISOString() })
          .eq('wedding_id', weddingId)
          .eq('invite_type', 'guest')
          .is('guest_party_id', null)
          .is('revoked_at', null);

        if (error) throw error;

        const prof = await ensureUserProfile(sb, user);
        await writeActivityLog(
          sb,
          weddingId,
          prof.full_name,
          'Revoked Guest Link',
          'Revoked the general wedding guest invitation link'
        );

        res.json({ ok: true });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to revoke guest invitation link.' });
      }
    }
  );

  // =====================================================================
  // 13. GENERAL ADMIN INVITATION LINK (OWNER-ONLY, 1 Active/Wedding)
  // =====================================================================
  app.post(
    '/api/weddings/:id/invitations/admin',
    inviteManageLimiter,
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const sb = req.supabase!;
        const user = req.authUser!;
        const weddingId = String(req.params.id);
        if (!isUuid(weddingId)) return res.status(400).json({ error: 'Invalid wedding id' });

        if (!(await assertWeddingOwner(sb, weddingId, user))) {
          return res.status(403).json({
            error: 'Only wedding owners can generate or manage the General Admin Invitation Link.',
          });
        }

        const { data: prevActive } = await sb
          .from('guest_invitations')
          .select('id')
          .eq('wedding_id', weddingId)
          .eq('invite_type', 'admin')
          .is('guest_party_id', null)
          .is('revoked_at', null);

        const isRegenerate = Boolean(prevActive && prevActive.length > 0);
        if (isRegenerate) {
          await sb
            .from('guest_invitations')
            .update({ status: 'revoked', revoked_at: new Date().toISOString() })
            .eq('wedding_id', weddingId)
            .eq('invite_type', 'admin')
            .is('guest_party_id', null)
            .is('revoked_at', null);
        }

        const rawToken = generateSecureToken();
        const tokenHash = hashToken(rawToken);
        const encryptedToken = encryptInviteToken(rawToken);
        const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

        const { data: inserted, error: insErr } = await sb
          .from('guest_invitations')
          .insert({
            wedding_id: weddingId,
            guest_party_id: null,
            token_hash: tokenHash,
            invite_type: 'admin',
            role: 'admin',
            token: encryptedToken,
            status: 'pending',
            expires_at: expiresAt,
          })
          .select('*')
          .single();

        if (insErr) throw insErr;

        const prof = await ensureUserProfile(sb, user);
        await writeActivityLog(
          sb,
          weddingId,
          prof.full_name,
          isRegenerate ? 'Regenerated Admin Link' : 'Generated Admin Link',
          `${isRegenerate ? 'Regenerated' : 'Created'} the general wedding admin invitation link`
        );

        res.status(201).json({ invitation: mapGeneralInvitation(inserted, rawToken) });
      } catch (err: any) {
        console.error('POST /api/weddings/:id/invitations/admin failed:', err);
        res.status(500).json({ error: err?.message || 'Failed to generate admin invitation link.' });
      }
    }
  );

  app.delete(
    '/api/weddings/:id/invitations/admin',
    inviteManageLimiter,
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const sb = req.supabase!;
        const user = req.authUser!;
        const weddingId = String(req.params.id);
        if (!isUuid(weddingId)) return res.status(400).json({ error: 'Invalid wedding id' });

        if (!(await assertWeddingOwner(sb, weddingId, user))) {
          return res.status(403).json({
            error: 'Only wedding owners can revoke the General Admin Invitation Link.',
          });
        }

        const { error } = await sb
          .from('guest_invitations')
          .update({ status: 'revoked', revoked_at: new Date().toISOString() })
          .eq('wedding_id', weddingId)
          .eq('invite_type', 'admin')
          .is('guest_party_id', null)
          .is('revoked_at', null);

        if (error) throw error;

        const prof = await ensureUserProfile(sb, user);
        await writeActivityLog(
          sb,
          weddingId,
          prof.full_name,
          'Revoked Admin Link',
          'Revoked the general wedding admin invitation link'
        );

        res.json({ ok: true });
      } catch (err: any) {
        res.status(500).json({ error: err?.message || 'Failed to revoke admin invitation link.' });
      }
    }
  );

  // =====================================================================
  // 14. PUBLIC INVITATION LOOKUP & AUTHENTICATED SELF-REGISTRATION / JOIN
  // =====================================================================
  app.get(
    '/api/invites/public/:token',
    publicInviteLookupLimiter,
    requireSupabase,
    async (req: AuthedRequest, res) => {
      try {
        const sb = req.supabase!;
        const token = String(req.params.token || '').trim();
        const expectedType =
          req.query?.type === 'guest' || req.query?.type === 'admin' ? String(req.query.type) : null;

        if (!token || token.length < 10) {
          return res.status(404).json({ error: 'Invalid invitation link.' });
        }

        const { data: invite, error: invErr } = await sb
          .from('guest_invitations')
          .select('id, wedding_id, invite_type, status, expires_at, revoked_at')
          .eq('token_hash', hashToken(token))
          .is('guest_party_id', null)
          .maybeSingle();

        if (invErr) throw invErr;
        if (!invite) {
          return res.status(404).json({ error: 'This invitation link is invalid or no longer exists.' });
        }
        if (expectedType && invite.invite_type !== expectedType) {
          return res.status(404).json({ error: 'This invitation link is not valid for this destination.' });
        }
        if (invite.revoked_at || invite.status === 'revoked') {
          return res.status(410).json({ error: 'This invitation link has been revoked by the hosts.' });
        }
        if (invite.expires_at && new Date(invite.expires_at).getTime() < Date.now()) {
          return res.status(410).json({ error: 'This invitation link has expired.' });
        }

        const { data: weddingRow } = await sb
          .from('weddings')
          .select('id, title, bride_name, groom_name, wedding_date, location, venue_city, cover_image, story, status')
          .eq('id', invite.wedding_id)
          .maybeSingle();

        if (!weddingRow) {
          return res.status(404).json({ error: 'Associated wedding was not found.' });
        }

        let publicEvents: any[] = [];
        if (invite.invite_type === 'guest') {
          const { data: evtRows } = await sb
            .from('events')
            .select('id, name, type, date, start_time, venue_name')
            .eq('wedding_id', invite.wedding_id)
            .eq('is_published', true)
            .order('sort_order', { ascending: true });
          publicEvents = (evtRows || []).map(e => ({
            id: e.id,
            name: e.name,
            type: e.type,
            date: e.date,
            startTime: e.start_time,
            venueName: e.venue_name,
          }));
        }

        res.json({
          inviteType: invite.invite_type,
          expiresAt: invite.expires_at,
          wedding: {
            id: weddingRow.id,
            title: weddingRow.title,
            brideName: weddingRow.bride_name,
            groomName: weddingRow.groom_name,
            weddingDate: weddingRow.wedding_date,
            location: weddingRow.location,
            venueCity: weddingRow.venue_city || '',
            coverImage: weddingRow.cover_image || '/src/assets/images/indian_mandap_hero_1796476584319.jpg',
            story: weddingRow.story || '',
            status: weddingRow.status || 'planning',
          },
          publicEvents,
        });
      } catch (err: any) {
        console.error('GET /api/invites/public/:token failed:', err);
        res.status(500).json({ error: err?.message || 'Failed to validate invitation link.' });
      }
    }
  );

  // Guest Self-Registration Join (NEVER grants admin role)
  app.post(
    '/api/invites/guest/:token/join',
    inviteJoinLimiter,
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const sb = req.supabase!;
        const user = req.authUser!;
        const token = String(req.params.token || '').trim();
        if (!token) return res.status(400).json({ error: 'Invitation token is required.' });

        const { data: invite } = await sb
          .from('guest_invitations')
          .select('*')
          .eq('token_hash', hashToken(token))
          .eq('invite_type', 'guest')
          .is('guest_party_id', null)
          .maybeSingle();

        if (!invite) {
          return res.status(404).json({ error: 'Guest invitation link is invalid.' });
        }
        if (invite.revoked_at || invite.status === 'revoked') {
          return res.status(410).json({ error: 'This guest invitation link has been revoked.' });
        }
        if (invite.expires_at && new Date(invite.expires_at).getTime() < Date.now()) {
          return res.status(410).json({ error: 'This guest invitation link has expired.' });
        }

        const profileRow = await ensureUserProfile(sb, user, {
          fullName: typeof req.body?.fullName === 'string' ? req.body.fullName : undefined,
          phone: typeof req.body?.phone === 'string' ? req.body.phone : undefined,
        });

        const cleanPhoneDigits = normalizeDigits(profileRow.phone);
        if (!profileRow.full_name?.trim() || cleanPhoneDigits.length < 7) {
          return res.status(400).json({
            error: 'Please enter your full name and mobile number to complete your guest profile.',
            needsProfileCompletion: true,
          });
        }

        const existingRole = await getWeddingUserRole(sb, invite.wedding_id, user);
        let finalRole: WeddingRole = existingRole || 'guest';

        if (!existingRole) {
          const memberPayload: Record<string, any> = {
            wedding_id: invite.wedding_id,
            user_id: user.id,
            name: profileRow.full_name.trim(),
            phone: profileRow.phone.trim(),
            email: user.email || null,
            role: 'guest',
            side: 'joint',
            status: 'active',
            joined_at: new Date().toISOString(),
          };
          let memRes = await sb.from('wedding_members').insert(memberPayload);
          if (memRes.error && memRes.error.code === '42703') {
            delete memberPayload.email;
            memRes = await sb.from('wedding_members').insert(memberPayload);
          }
          if (memRes.error && memRes.error.code !== '23505') {
            throw memRes.error;
          }
          finalRole = 'guest';
        }

        // Ensure a single guest_parties record exists for this user in this wedding
        let { data: guestParty } = await sb
          .from('guest_parties')
          .select('*')
          .eq('wedding_id', invite.wedding_id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (!guestParty) {
          const internalPartyToken = `gp_${crypto.randomBytes(8).toString('hex')}`;
          const { data: createdGp, error: gpErr } = await sb
            .from('guest_parties')
            .insert({
              wedding_id: invite.wedding_id,
              user_id: user.id,
              primary_name: profileRow.full_name.trim(),
              phone: profileRow.phone.trim(),
              max_attendees: 6,
              notes: 'Joined via General Guest Invitation Link',
              invitation_token: internalPartyToken,
              invite_status: 'viewed',
            })
            .select('*')
            .single();

          if (gpErr) throw gpErr;
          guestParty = createdGp;
        }

        // Grant access to all currently published events of this wedding
        const { data: pubEvents } = await sb
          .from('events')
          .select('id')
          .eq('wedding_id', invite.wedding_id)
          .eq('is_published', true);

        if (pubEvents && pubEvents.length > 0) {
          await sb
            .from('event_guest_access')
            .upsert(
              pubEvents.map(e => ({
                guest_party_id: guestParty.id,
                event_id: e.id,
              })),
              { onConflict: 'guest_party_id,event_id' }
            );
        }

        await writeActivityLog(
          sb,
          invite.wedding_id,
          profileRow.full_name,
          'Guest Joined Wedding',
          `${profileRow.full_name} joined via the General Guest Invitation Link`
        );

        res.json({
          ok: true,
          weddingId: invite.wedding_id,
          role: finalRole,
          guestPartyId: guestParty.id,
        });
      } catch (err: any) {
        console.error('POST /api/invites/guest/:token/join failed:', err);
        res.status(500).json({ error: err?.message || 'Failed to join wedding as guest.' });
      }
    }
  );

  // General Admin Invitation Join (Server enforces role = 'admin', NEVER trusts client role/weddingId)
  app.post(
    '/api/invites/admin/:token/join',
    inviteJoinLimiter,
    requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const sb = req.supabase!;
        const user = req.authUser!;
        const token = String(req.params.token || '').trim();
        if (!token) return res.status(400).json({ error: 'Invitation token is required.' });

        const { data: invite } = await sb
          .from('guest_invitations')
          .select('*')
          .eq('token_hash', hashToken(token))
          .eq('invite_type', 'admin')
          .is('guest_party_id', null)
          .maybeSingle();

        if (!invite) {
          return res.status(404).json({ error: 'Admin invitation link is invalid.' });
        }
        if (invite.revoked_at || invite.status === 'revoked') {
          return res.status(410).json({ error: 'This admin invitation link has been revoked.' });
        }
        if (invite.expires_at && new Date(invite.expires_at).getTime() < Date.now()) {
          return res.status(410).json({ error: 'This admin invitation link has expired.' });
        }

        const profileRow = await ensureUserProfile(sb, user, {
          fullName: typeof req.body?.fullName === 'string' ? req.body.fullName : undefined,
          phone: typeof req.body?.phone === 'string' ? req.body.phone : undefined,
        });

        const existingRole = await getWeddingUserRole(sb, invite.wedding_id, user);
        let resultingRole: WeddingRole = 'admin';

        if (existingRole === 'owner') {
          resultingRole = 'owner';
        } else if (existingRole === 'admin') {
          resultingRole = 'admin';
        } else if (existingRole === 'guest' || existingRole === 'event_manager') {
          const { error: updErr } = await sb
            .from('wedding_members')
            .update({
              role: 'admin',
              status: 'active',
              name: profileRow.full_name.trim(),
              phone: profileRow.phone || '',
              joined_at: new Date().toISOString(),
            })
            .eq('wedding_id', invite.wedding_id)
            .eq('user_id', user.id);
          if (updErr) throw updErr;
          resultingRole = 'admin';
        } else {
          const memPayload: Record<string, any> = {
            wedding_id: invite.wedding_id,
            user_id: user.id,
            name: profileRow.full_name.trim(),
            phone: profileRow.phone || '',
            email: user.email || null,
            role: 'admin',
            side: 'joint',
            status: 'active',
            joined_at: new Date().toISOString(),
          };
          let memRes = await sb.from('wedding_members').insert(memPayload);
          if (memRes.error && memRes.error.code === '42703') {
            delete memPayload.email;
            memRes = await sb.from('wedding_members').insert(memPayload);
          }
          if (memRes.error && memRes.error.code !== '23505') {
            throw memRes.error;
          }
          resultingRole = 'admin';
        }

        await writeActivityLog(
          sb,
          invite.wedding_id,
          profileRow.full_name,
          'Joined as Admin',
          `${profileRow.full_name} joined as Wedding Admin via the General Admin Invitation Link`
        );

        res.json({
          ok: true,
          weddingId: invite.wedding_id,
          role: resultingRole,
        });
      } catch (err: any) {
        console.error('POST /api/invites/admin/:token/join failed:', err);
        res.status(500).json({ error: err?.message || 'Failed to join wedding as admin.' });
      }
    }
  );

  // 15. Submit / Update Event RSVP (Authenticated Guest Owner OR Wedding Staff)
  app.post('/api/rsvps', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sb = req.supabase!;
      const user = req.authUser!;
      const { guestPartyId, eventId, status, attendees } = req.body || {};

      if (!isUuid(guestPartyId) || !isUuid(eventId)) {
        return res.status(400).json({ error: 'Valid guestPartyId and eventId are required.' });
      }
      if (!['attending', 'not_attending', 'maybe'].includes(status)) {
        return res.status(400).json({ error: 'Invalid RSVP status.' });
      }

      const { data: gpRow } = await sb.from('guest_parties').select('*').eq('id', guestPartyId).maybeSingle();
      if (!gpRow || gpRow.invite_status === 'revoked') {
        return res.status(404).json({ error: 'Guest record not found.' });
      }

      const isPartyOwner = gpRow.user_id === user.id;
      const isStaff = await assertWeddingStaff(sb, gpRow.wedding_id, user);
      if (!isPartyOwner && !isStaff) {
        return res.status(403).json({ error: 'Not authorized to submit RSVP for this guest.' });
      }

      const { data: evtRow } = await sb.from('events').select('id, wedding_id, name, is_published').eq('id', eventId).maybeSingle();
      if (!evtRow || evtRow.wedding_id !== gpRow.wedding_id) {
        return res.status(404).json({ error: 'Event not found for this wedding.' });
      }
      if (!isStaff && !evtRow.is_published) {
        return res.status(403).json({ error: 'This event is not published.' });
      }

      const { data: accessRow } = await sb
        .from('event_guest_access')
        .select('id')
        .eq('guest_party_id', guestPartyId)
        .eq('event_id', eventId)
        .maybeSingle();

      if (!accessRow) {
        return res.status(403).json({ error: 'You do not have access to RSVP for this event.' });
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

      await sb
        .from('guest_parties')
        .update({ invite_status: 'rsvp_completed', updated_at: new Date().toISOString() })
        .eq('id', guestPartyId);

      const desc =
        status === 'attending'
          ? `Confirmed ${normalizedAttendees.length} guests for ${evtRow.name}`
          : status === 'maybe'
          ? `Marked Maybe for ${evtRow.name}`
          : `Declined invitation for ${evtRow.name}`;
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
