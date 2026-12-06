/**
 * VOWS Wedding Platform Database Service
 * Direct PostgreSQL + Auth + Realtime synchronization via Supabase & Express API.
 * Uses strictly in-memory reactive state hydrated from Supabase PostgreSQL (no localStorage or JSON).
 */

import {
  Wedding,
  WeddingMember,
  WeddingEvent,
  EventSection,
  Announcement,
  GuestParty,
  EventRSVP,
  GeneralInvitation,
  PublicInvitationPreview,
  ActivityLog,
  UserProfile,
  UserRole,
  FamilySide,
  EventType,
} from '../types/wedding';

import {
  supabase,
  isSupabaseConfigured,
  getAccessToken,
  signOutSupabase,
} from '../lib/supabase';

export interface ServerHealthStatus {
  status: 'ok' | 'unconfigured' | 'error';
  supabaseUrlConfigured: boolean;
  serviceRoleConfigured: boolean;
  databaseConnected: boolean;
  error?: string;
}

class WeddingStorageService {
  private currentUser: UserProfile | null = null;
  private activeWeddingId = '';
  private userRolesByWedding: Record<string, UserRole> = {};
  private weddings: Wedding[] = [];
  private members: WeddingMember[] = [];
  private events: WeddingEvent[] = [];
  private sections: EventSection[] = [];
  private announcements: Announcement[] = [];
  private guestParties: GuestParty[] = [];
  private rsvps: EventRSVP[] = [];
  private generalGuestInvitations: GeneralInvitation[] = [];
  private generalAdminInvitations: GeneralInvitation[] = [];
  private activityLogs: ActivityLog[] = [];

  private initialized = false;
  private authListenerAttached = false;
  private realtimeUnsubscribe: (() => void) | null = null;
  private loadingState = false;
  private lastSyncError: string | null = null;

  private notifyListeners() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vows_database_change'));
    }
  }

  private clearWorkspaceData() {
    this.userRolesByWedding = {};
    this.weddings = [];
    this.members = [];
    this.events = [];
    this.sections = [];
    this.announcements = [];
    this.guestParties = [];
    this.rsvps = [];
    this.generalGuestInvitations = [];
    this.generalAdminInvitations = [];
    this.activityLogs = [];
    this.activeWeddingId = '';
  }

  private async authedFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Authentication required. Please sign in.');
    }

    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err: any = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.needsProfileCompletion = Boolean(data?.needsProfileCompletion);
      throw err;
    }
    return data as T;
  }

  private async publicFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err: any = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data as T;
  }

  private attachRealtime() {
    if (!supabase || this.realtimeUnsubscribe) return;

    const channel = supabase
      .channel('vows_db_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'weddings' }, () => {
        if (this.currentUser) this.refreshState();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_rsvps' }, () => {
        if (this.currentUser) this.refreshState();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rsvp_attendees' }, () => {
        if (this.currentUser) this.refreshState();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
        if (this.currentUser) this.refreshState();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
        if (this.currentUser) this.refreshState();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'guest_parties' }, () => {
        if (this.currentUser) this.refreshState();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wedding_members' }, () => {
        if (this.currentUser) this.refreshState();
      })
      .subscribe();

    this.realtimeUnsubscribe = () => {
      supabase?.removeChannel(channel);
      this.realtimeUnsubscribe = null;
    };
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public isLoading(): boolean {
    return this.loadingState;
  }

  public getLastError(): string | null {
    return this.lastSyncError;
  }

  public async checkHealth(): Promise<ServerHealthStatus> {
    try {
      const res = await fetch('/api/health');
      return (await res.json()) as ServerHealthStatus;
    } catch {
      return {
        status: 'error',
        supabaseUrlConfigured: isSupabaseConfigured,
        serviceRoleConfigured: false,
        databaseConnected: false,
        error: 'Unable to reach application server',
      };
    }
  }

  // --- Initialize Storage & Hydrate from Supabase ---
  public async initialize(): Promise<void> {
    if (typeof window === 'undefined') return;

    if (isSupabaseConfigured && supabase && !this.authListenerAttached) {
      this.authListenerAttached = true;
      supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          this.currentUser = null;
          this.clearWorkspaceData();
          this.realtimeUnsubscribe?.();
          this.notifyListeners();
        } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          this.refreshState();
        }
      });
    }

    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        await this.refreshState();
        this.attachRealtime();
      }
    }

    this.initialized = true;
    this.notifyListeners();
  }

  public async refreshState(): Promise<void> {
    const token = await getAccessToken();
    if (!token) {
      this.currentUser = null;
      this.clearWorkspaceData();
      this.notifyListeners();
      return;
    }

    this.loadingState = true;
    this.lastSyncError = null;
    this.notifyListeners();

    try {
      const remote = await this.authedFetch<any>('/api/state');
      if (remote.profile) this.currentUser = remote.profile;
      this.userRolesByWedding = remote.userRolesByWedding || {};
      this.weddings = Array.isArray(remote.weddings) ? remote.weddings : [];
      this.members = Array.isArray(remote.members) ? remote.members : [];
      this.events = Array.isArray(remote.events) ? remote.events : [];
      this.sections = Array.isArray(remote.sections) ? remote.sections : [];
      this.announcements = Array.isArray(remote.announcements) ? remote.announcements : [];
      this.guestParties = Array.isArray(remote.guestParties) ? remote.guestParties : [];
      this.rsvps = Array.isArray(remote.rsvps) ? remote.rsvps : [];
      this.generalGuestInvitations = Array.isArray(remote.generalGuestInvitations)
        ? remote.generalGuestInvitations
        : [];
      this.generalAdminInvitations = Array.isArray(remote.generalAdminInvitations)
        ? remote.generalAdminInvitations
        : [];
      this.activityLogs = Array.isArray(remote.activityLogs) ? remote.activityLogs : [];

      if (!this.activeWeddingId || !this.weddings.some(w => w.id === this.activeWeddingId)) {
        this.activeWeddingId = this.weddings[0]?.id || '';
      }

      this.attachRealtime();
    } catch (err: any) {
      this.lastSyncError = err?.message || 'Failed to sync state from Supabase';
      console.error('Supabase sync error:', err);
    } finally {
      this.loadingState = false;
      this.notifyListeners();
    }
  }

  public async syncProfile(fullName?: string, phone?: string): Promise<UserProfile | null> {
    const data = await this.authedFetch<{ profile: UserProfile }>('/api/profile/sync', {
      method: 'POST',
      body: JSON.stringify({ fullName, phone }),
    });
    this.currentUser = data.profile;
    await this.refreshState();
    return data.profile;
  }

  // --- Auth Session ---
  public getCurrentUser(): UserProfile | null {
    return this.currentUser;
  }

  public async logout(): Promise<void> {
    this.currentUser = null;
    this.clearWorkspaceData();
    this.realtimeUnsubscribe?.();
    await signOutSupabase();
    this.notifyListeners();
  }

  // --- Active Wedding ---
  public getActiveWeddingId(): string {
    return this.activeWeddingId || this.weddings[0]?.id || '';
  }

  public setActiveWeddingId(id: string) {
    this.activeWeddingId = id;
    this.notifyListeners();
  }

  // --- Role Helper ---
  public getUserRoleForWedding(weddingId: string, user?: UserProfile | null): UserRole | null {
    const targetUser = user ?? this.currentUser;
    if (!targetUser) return null;

    const wedding = this.weddings.find(w => w.id === weddingId);
    if (wedding && wedding.createdBy === targetUser.id) return 'owner';

    const mapped = this.userRolesByWedding[weddingId];
    if (mapped) return mapped;

    const member = this.members.find(
      m => m.weddingId === weddingId && m.userId === targetUser.id && m.status === 'active'
    );
    return member ? member.role : null;
  }

  // --- Weddings ---
  public getWeddings(): Wedding[] {
    return this.weddings;
  }

  public getWeddingsForUser(user: UserProfile): Wedding[] {
    const userWeddingIds = new Set(
      this.members
        .filter(
          m =>
            m.userId === user.id ||
            (user.email && m.email && m.email.toLowerCase() === user.email.toLowerCase())
        )
        .map(m => m.weddingId)
    );

    return this.weddings.filter(
      w => w.createdBy === user.id || userWeddingIds.has(w.id) || Boolean(this.userRolesByWedding[w.id])
    );
  }

  public getWeddingById(id: string): Wedding | undefined {
    return this.weddings.find(w => w.id === id);
  }

  public async createWedding(weddingData: {
    brideName: string;
    groomName: string;
    title: string;
    weddingDate: string;
    location: string;
    coverImage?: string;
    story?: string;
    events?: { name: string; type: EventType; date: string; time: string; venue: string }[];
  }): Promise<Wedding> {
    const res = await this.authedFetch<{
      wedding: Wedding;
      member: WeddingMember;
      events: WeddingEvent[];
    }>('/api/weddings', {
      method: 'POST',
      body: JSON.stringify(weddingData),
    });

    this.weddings = [res.wedding, ...this.weddings];
    this.userRolesByWedding[res.wedding.id] = 'owner';
    if (res.member) this.members = [...this.members, res.member];
    if (Array.isArray(res.events)) this.events = [...this.events, ...res.events];
    this.activeWeddingId = res.wedding.id;
    await this.refreshState();
    return res.wedding;
  }

  public async updateWedding(id: string, updates: Partial<Wedding>): Promise<Wedding | null> {
    const res = await this.authedFetch<{ wedding: Wedding }>(`/api/weddings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const idx = this.weddings.findIndex(w => w.id === id);
    if (idx >= 0) this.weddings[idx] = res.wedding;
    else this.weddings.push(res.wedding);
    this.notifyListeners();
    return res.wedding;
  }

  public async deleteWedding(weddingId: string): Promise<void> {
    await this.authedFetch<{ ok: boolean }>(`/api/weddings/${encodeURIComponent(weddingId)}`, {
      method: 'DELETE',
    });

    // Clear deleted wedding and all associated child caches immediately
    const removedEventIds = new Set(this.events.filter(e => e.weddingId === weddingId).map(e => e.id));
    const removedGuestIds = new Set(
      this.guestParties.filter(g => g.weddingId === weddingId).map(g => g.id)
    );

    delete this.userRolesByWedding[weddingId];
    this.weddings = this.weddings.filter(w => w.id !== weddingId);
    this.members = this.members.filter(m => m.weddingId !== weddingId);
    this.events = this.events.filter(e => e.weddingId !== weddingId);
    this.sections = this.sections.filter(s => !removedEventIds.has(s.eventId));
    this.announcements = this.announcements.filter(a => a.weddingId !== weddingId);
    this.guestParties = this.guestParties.filter(g => g.weddingId !== weddingId);
    this.rsvps = this.rsvps.filter(
      r => !removedEventIds.has(r.eventId) && !removedGuestIds.has(r.guestPartyId)
    );
    this.generalGuestInvitations = this.generalGuestInvitations.filter(i => i.weddingId !== weddingId);
    this.generalAdminInvitations = this.generalAdminInvitations.filter(i => i.weddingId !== weddingId);
    this.activityLogs = this.activityLogs.filter(l => l.weddingId !== weddingId);
    if (this.activeWeddingId === weddingId) {
      this.activeWeddingId = this.weddings[0]?.id || '';
    }

    this.notifyListeners();
    await this.refreshState();
  }

  // --- Members / Roles ---
  public getMembers(weddingId: string): WeddingMember[] {
    return this.members.filter(m => m.weddingId === weddingId);
  }

  public async addMember(member: {
    weddingId: string;
    name: string;
    phone: string;
    email?: string;
    role: UserRole;
    side: FamilySide;
  }): Promise<WeddingMember> {
    const res = await this.authedFetch<{ member: WeddingMember }>(
      `/api/weddings/${encodeURIComponent(member.weddingId)}/members`,
      {
        method: 'POST',
        body: JSON.stringify(member),
      }
    );
    this.members = [...this.members, res.member];
    this.notifyListeners();
    return res.member;
  }

  public async updateMemberRole(memberId: string, role: UserRole): Promise<boolean> {
    const res = await this.authedFetch<{ member: WeddingMember }>(`/api/members/${encodeURIComponent(memberId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    const idx = this.members.findIndex(m => m.id === memberId);
    if (idx >= 0) this.members[idx] = res.member;
    this.notifyListeners();
    return true;
  }

  public async removeMember(memberId: string): Promise<boolean> {
    await this.authedFetch(`/api/members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
    });
    this.members = this.members.filter(m => m.id !== memberId);
    this.notifyListeners();
    return true;
  }

  // --- Events ---
  public getEvents(weddingId: string): WeddingEvent[] {
    return this.events
      .filter(e => e.weddingId === weddingId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getEventById(eventId: string): WeddingEvent | undefined {
    return this.events.find(e => e.id === eventId);
  }

  public async createEvent(eventData: Omit<WeddingEvent, 'id'>): Promise<WeddingEvent> {
    const res = await this.authedFetch<{ event: WeddingEvent }>(
      `/api/weddings/${encodeURIComponent(eventData.weddingId)}/events`,
      {
        method: 'POST',
        body: JSON.stringify(eventData),
      }
    );
    this.events = [...this.events, res.event];
    this.notifyListeners();
    return res.event;
  }

  public async updateEvent(eventId: string, updates: Partial<WeddingEvent>): Promise<WeddingEvent | null> {
    const res = await this.authedFetch<{ event: WeddingEvent }>(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const idx = this.events.findIndex(e => e.id === eventId);
    if (idx >= 0) this.events[idx] = res.event;
    this.notifyListeners();
    return res.event;
  }

  public async deleteEvent(eventId: string): Promise<boolean> {
    await this.authedFetch(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    });
    this.events = this.events.filter(e => e.id !== eventId);
    this.sections = this.sections.filter(s => s.eventId !== eventId);
    this.rsvps = this.rsvps.filter(r => r.eventId !== eventId);
    this.guestParties = this.guestParties.map(g => ({
      ...g,
      invitedEventIds: g.invitedEventIds.filter(id => id !== eventId),
    }));
    this.notifyListeners();
    return true;
  }

  // --- Event Sections ---
  public getSections(eventId: string): EventSection[] {
    return this.sections
      .filter(s => s.eventId === eventId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public async addSection(section: Omit<EventSection, 'id'>): Promise<EventSection> {
    const res = await this.authedFetch<{ section: EventSection }>(
      `/api/events/${encodeURIComponent(section.eventId)}/sections`,
      {
        method: 'POST',
        body: JSON.stringify(section),
      }
    );
    this.sections = [...this.sections, res.section];
    this.notifyListeners();
    return res.section;
  }

  public async updateSection(sectionId: string, updates: Partial<EventSection>): Promise<EventSection | null> {
    const res = await this.authedFetch<{ section: EventSection }>(`/api/sections/${encodeURIComponent(sectionId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const idx = this.sections.findIndex(s => s.id === sectionId);
    if (idx >= 0) this.sections[idx] = res.section;
    this.notifyListeners();
    return res.section;
  }

  public async deleteSection(sectionId: string): Promise<boolean> {
    await this.authedFetch(`/api/sections/${encodeURIComponent(sectionId)}`, {
      method: 'DELETE',
    });
    this.sections = this.sections.filter(s => s.id !== sectionId);
    this.notifyListeners();
    return true;
  }

  // --- Announcements ---
  public getAnnouncements(weddingId: string): Announcement[] {
    return this.announcements
      .filter(a => a.weddingId === weddingId)
      .sort((a, b) => {
        if (a.priority === 'pinned' && b.priority !== 'pinned') return -1;
        if (b.priority === 'pinned' && a.priority !== 'pinned') return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  public async createAnnouncement(annData: Omit<Announcement, 'id' | 'createdAt'>): Promise<Announcement> {
    const res = await this.authedFetch<{ announcement: Announcement }>(
      `/api/weddings/${encodeURIComponent(annData.weddingId)}/announcements`,
      {
        method: 'POST',
        body: JSON.stringify(annData),
      }
    );
    this.announcements = [res.announcement, ...this.announcements];
    this.notifyListeners();
    return res.announcement;
  }

  public async updateAnnouncement(annId: string, updates: Partial<Announcement>): Promise<Announcement | null> {
    const res = await this.authedFetch<{ announcement: Announcement }>(
      `/api/announcements/${encodeURIComponent(annId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
    const idx = this.announcements.findIndex(a => a.id === annId);
    if (idx >= 0) this.announcements[idx] = res.announcement;
    this.notifyListeners();
    return res.announcement;
  }

  public async toggleAnnouncementPin(annId: string): Promise<boolean> {
    const existing = this.announcements.find(a => a.id === annId);
    if (!existing) return false;
    const nextPriority = existing.priority === 'pinned' ? 'normal' : 'pinned';
    await this.updateAnnouncement(annId, { priority: nextPriority });
    return true;
  }

  public async deleteAnnouncement(annId: string): Promise<boolean> {
    await this.authedFetch(`/api/announcements/${encodeURIComponent(annId)}`, {
      method: 'DELETE',
    });
    this.announcements = this.announcements.filter(a => a.id !== annId);
    this.notifyListeners();
    return true;
  }

  // --- Guest Parties (Self-Registered Guests & Household Access) ---
  public getGuestParties(weddingId: string): GuestParty[] {
    return this.guestParties.filter(g => g.weddingId === weddingId);
  }

  public getGuestPartyForCurrentUser(weddingId: string): GuestParty | undefined {
    const userId = this.currentUser?.id;
    if (!userId) return undefined;
    return this.guestParties.find(g => g.weddingId === weddingId && g.userId === userId);
  }

  public async updateGuestParty(
    guestId: string,
    updates: Partial<GuestParty>
  ): Promise<GuestParty | null> {
    const res = await this.authedFetch<{ guestParty: GuestParty }>(
      `/api/guests/${encodeURIComponent(guestId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
    const idx = this.guestParties.findIndex(g => g.id === guestId);
    if (idx >= 0) this.guestParties[idx] = res.guestParty;
    this.notifyListeners();
    return res.guestParty;
  }

  public async removeGuestParty(guestId: string): Promise<boolean> {
    await this.authedFetch(`/api/guests/${encodeURIComponent(guestId)}`, {
      method: 'DELETE',
    });
    this.guestParties = this.guestParties.filter(g => g.id !== guestId);
    this.rsvps = this.rsvps.filter(r => r.guestPartyId !== guestId);
    this.notifyListeners();
    return true;
  }

  // --- Two General Invitation Link Systems ONLY ---
  public getGeneralGuestInvitation(weddingId: string): GeneralInvitation | undefined {
    return this.generalGuestInvitations.find(i => i.weddingId === weddingId && i.status === 'active');
  }

  public getGeneralAdminInvitation(weddingId: string): GeneralInvitation | undefined {
    return this.generalAdminInvitations.find(i => i.weddingId === weddingId && i.status === 'active');
  }

  public async generateGeneralGuestInvitation(weddingId: string): Promise<GeneralInvitation> {
    const res = await this.authedFetch<{ invitation: GeneralInvitation }>(
      `/api/weddings/${encodeURIComponent(weddingId)}/invitations/guest`,
      { method: 'POST' }
    );
    this.generalGuestInvitations = [
      res.invitation,
      ...this.generalGuestInvitations.filter(i => i.weddingId !== weddingId),
    ];
    this.notifyListeners();
    return res.invitation;
  }

  public async revokeGeneralGuestInvitation(weddingId: string): Promise<void> {
    await this.authedFetch(`/api/weddings/${encodeURIComponent(weddingId)}/invitations/guest`, {
      method: 'DELETE',
    });
    this.generalGuestInvitations = this.generalGuestInvitations.filter(i => i.weddingId !== weddingId);
    this.notifyListeners();
  }

  public async generateGeneralAdminInvitation(weddingId: string): Promise<GeneralInvitation> {
    const res = await this.authedFetch<{ invitation: GeneralInvitation }>(
      `/api/weddings/${encodeURIComponent(weddingId)}/invitations/admin`,
      { method: 'POST' }
    );
    this.generalAdminInvitations = [
      res.invitation,
      ...this.generalAdminInvitations.filter(i => i.weddingId !== weddingId),
    ];
    this.notifyListeners();
    return res.invitation;
  }

  public async revokeGeneralAdminInvitation(weddingId: string): Promise<void> {
    await this.authedFetch(`/api/weddings/${encodeURIComponent(weddingId)}/invitations/admin`, {
      method: 'DELETE',
    });
    this.generalAdminInvitations = this.generalAdminInvitations.filter(i => i.weddingId !== weddingId);
    this.notifyListeners();
  }

  public async fetchPublicInvitation(
    token: string,
    expectedType?: 'guest' | 'admin'
  ): Promise<PublicInvitationPreview> {
    const qs = expectedType ? `?type=${encodeURIComponent(expectedType)}` : '';
    return await this.publicFetch<PublicInvitationPreview>(
      `/api/invites/public/${encodeURIComponent(token)}${qs}`
    );
  }

  public async joinWeddingViaGuestInvite(
    token: string,
    profile?: { fullName?: string; phone?: string }
  ): Promise<{ weddingId: string; role: UserRole; guestPartyId: string }> {
    const res = await this.authedFetch<{
      ok: boolean;
      weddingId: string;
      role: UserRole;
      guestPartyId: string;
    }>(`/api/invites/guest/${encodeURIComponent(token)}/join`, {
      method: 'POST',
      body: JSON.stringify(profile || {}),
    });
    await this.refreshState();
    this.activeWeddingId = res.weddingId;
    return res;
  }

  public async joinWeddingViaAdminInvite(
    token: string,
    profile?: { fullName?: string; phone?: string }
  ): Promise<{ weddingId: string; role: UserRole }> {
    const res = await this.authedFetch<{
      ok: boolean;
      weddingId: string;
      role: UserRole;
    }>(`/api/invites/admin/${encodeURIComponent(token)}/join`, {
      method: 'POST',
      body: JSON.stringify(profile || {}),
    });
    await this.refreshState();
    this.activeWeddingId = res.weddingId;
    return res;
  }

  // --- RSVPs & Real-Time Stats Calculation ---
  public getRSVPs(weddingId?: string): EventRSVP[] {
    if (!weddingId) return this.rsvps;
    const guestIds = new Set(this.getGuestParties(weddingId).map(g => g.id));
    return this.rsvps.filter(r => guestIds.has(r.guestPartyId));
  }

  public async submitRSVP(rsvpData: {
    guestPartyId: string;
    eventId: string;
    status: 'attending' | 'not_attending' | 'maybe';
    attendees: { name: string; foodPreference: 'veg' | 'non_veg' | 'special'; dietaryNotes?: string }[];
  }): Promise<EventRSVP> {
    const data = await this.authedFetch<{ rsvp: EventRSVP }>('/api/rsvps', {
      method: 'POST',
      body: JSON.stringify(rsvpData),
    });

    const saved = data.rsvp;
    const idx = this.rsvps.findIndex(
      r => r.guestPartyId === saved.guestPartyId && r.eventId === saved.eventId
    );
    if (idx >= 0) this.rsvps[idx] = saved;
    else this.rsvps = [...this.rsvps, saved];

    const gIdx = this.guestParties.findIndex(g => g.id === saved.guestPartyId);
    if (gIdx >= 0) {
      this.guestParties[gIdx] = { ...this.guestParties[gIdx], inviteStatus: 'rsvp_completed' };
    }

    this.notifyListeners();
    return saved;
  }

  // --- Realtime Calculations & Derived Stats ---
  public getWeddingStats(weddingId: string) {
    const guests = this.getGuestParties(weddingId);
    const events = this.getEvents(weddingId);
    const rsvps = this.getRSVPs(weddingId);

    let totalMaxAllowedCapacity = 0;
    guests.forEach(g => {
      totalMaxAllowedCapacity += g.maxAttendees;
    });

    let totalConfirmedAttendees = 0;
    let totalDeclinedCount = 0;
    let totalVegCount = 0;
    let totalNonVegCount = 0;
    let totalSpecialDietaryCount = 0;

    rsvps.forEach(rsvp => {
      if (rsvp.status === 'attending') {
        totalConfirmedAttendees += rsvp.attendees.length;
        rsvp.attendees.forEach(att => {
          if (att.foodPreference === 'veg') totalVegCount++;
          else if (att.foodPreference === 'non_veg') totalNonVegCount++;
          else totalSpecialDietaryCount++;
        });
      } else if (rsvp.status === 'not_attending') {
        totalDeclinedCount++;
      }
    });

    const eventBreakdowns = events.map(evt => {
      const invitedParties = guests.filter(g => g.invitedEventIds.includes(evt.id));
      let invitedCapacity = 0;
      invitedParties.forEach(p => (invitedCapacity += p.maxAttendees));

      const eventRSVPs = rsvps.filter(r => r.eventId === evt.id);
      let confirmedAttendees = 0;
      let veg = 0;
      let nonVeg = 0;
      let special = 0;
      let attendingHouseholds = 0;
      let declinedHouseholds = 0;

      eventRSVPs.forEach(r => {
        if (r.status === 'attending') {
          attendingHouseholds++;
          confirmedAttendees += r.attendees.length;
          r.attendees.forEach(a => {
            if (a.foodPreference === 'veg') veg++;
            else if (a.foodPreference === 'non_veg') nonVeg++;
            else special++;
          });
        } else if (r.status === 'not_attending') {
          declinedHouseholds++;
        }
      });

      const respondedPartiesCount = eventRSVPs.length;
      const pendingPartiesCount = Math.max(0, invitedParties.length - respondedPartiesCount);

      return {
        event: evt,
        invitedPartiesCount: invitedParties.length,
        invitedCapacity,
        confirmedAttendees,
        veg,
        nonVeg,
        special,
        attendingHouseholds,
        declinedHouseholds,
        pendingPartiesCount,
        responseRatePercent:
          invitedParties.length > 0 ? Math.round((respondedPartiesCount / invitedParties.length) * 100) : 0,
      };
    });

    return {
      totalGuestHouseholds: guests.length,
      totalMaxAllowedCapacity,
      totalConfirmedAttendees,
      totalDeclinedCount,
      totalVegCount,
      totalNonVegCount,
      totalSpecialDietaryCount,
      eventsCount: events.length,
      eventBreakdowns,
    };
  }

  // --- Activity Logs ---
  public getActivityLogs(weddingId: string): ActivityLog[] {
    return this.activityLogs
      .filter(l => l.weddingId === weddingId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getCoverForEventType(type: EventType): string {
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

  public generateRSVPExportCSV(weddingId: string): string {
    const guests = this.getGuestParties(weddingId);
    const events = this.getEvents(weddingId);
    const rsvps = this.getRSVPs(weddingId);

    const headers = [
      'Guest Household',
      'Phone',
      'Event',
      'RSVP Status',
      'Attendee Name',
      'Food Preference',
      'Dietary Restrictions',
      'Last Updated',
    ];
    const rows: string[][] = [];

    rsvps.forEach(rsvp => {
      const guest = guests.find(g => g.id === rsvp.guestPartyId);
      const event = events.find(e => e.id === rsvp.eventId);
      if (!guest || !event) return;

      if (rsvp.status === 'attending' && rsvp.attendees.length > 0) {
        rsvp.attendees.forEach(att => {
          rows.push([
            `"${guest.primaryName}"`,
            `"${guest.phone}"`,
            `"${event.name}"`,
            `"Attending"`,
            `"${att.name}"`,
            `"${att.foodPreference.toUpperCase()}"`,
            `"${att.dietaryNotes || 'None'}"`,
            `"${new Date(rsvp.updatedAt).toLocaleDateString()}"`,
          ]);
        });
      } else {
        rows.push([
          `"${guest.primaryName}"`,
          `"${guest.phone}"`,
          `"${event.name}"`,
          `"${rsvp.status === 'not_attending' ? 'Declined' : 'Maybe'}"`,
          `"-"`,
          `"-"`,
          `"-"`,
          `"${new Date(rsvp.updatedAt).toLocaleDateString()}"`,
        ]);
      }
    });

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }
}

export const weddingStorage = new WeddingStorageService();
