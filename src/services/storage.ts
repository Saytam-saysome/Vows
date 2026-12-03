/**
 * VOWS Wedding Platform Storage & Database Service
 * Unifies Supabase (PostgreSQL + Auth + Realtime) when configured,
 * with Express Server File-Backed DB (/api/state) + localStorage reactive cache.
 */

import {
  Wedding,
  WeddingMember,
  WeddingEvent,
  EventSection,
  Announcement,
  GuestParty,
  EventRSVP,
  AdminInvitation,
  ActivityLog,
  UserProfile,
  UserRole,
  FamilySide,
  EventType
} from '../types/wedding';

import {
  INITIAL_WEDDINGS,
  INITIAL_MEMBERS,
  INITIAL_EVENTS,
  INITIAL_EVENT_SECTIONS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_GUEST_PARTIES,
  INITIAL_RSVPS,
  INITIAL_ADMIN_INVITATIONS,
  INITIAL_ACTIVITY_LOGS
} from '../data/initialData';

import { supabase, isSupabaseConfigured, signOutSupabase } from '../lib/supabase';

const STORAGE_KEYS = {
  USER: 'vows_auth_user',
  WEDDINGS: 'vows_weddings',
  MEMBERS: 'vows_members',
  EVENTS: 'vows_events',
  SECTIONS: 'vows_sections',
  ANNOUNCEMENTS: 'vows_announcements',
  GUEST_PARTIES: 'vows_guest_parties',
  RSVPS: 'vows_rsvps',
  ADMIN_INVITATIONS: 'vows_admin_invitations',
  LOGS: 'vows_activity_logs',
  ACTIVE_WEDDING_ID: 'vows_active_wedding_id',
};

class WeddingStorageService {
  private isHydrating = false;

  private notifyListeners() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vows_database_change'));
    }
  }

  private async syncToServer() {
    if (typeof window === 'undefined' || this.isHydrating) return;
    try {
      const payload = {
        weddings: this.getWeddings(),
        members: this.getAllMembers(),
        events: this.getAllEvents(),
        sections: this.getAllSections(),
        announcements: this.getAllAnnouncements(),
        guestParties: this.getAllGuestParties(),
        rsvps: this.getRSVPs(),
        adminInvitations: this.getAllAdminInvitations(),
        activityLogs: this.getAllActivityLogs(),
      };
      await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // Offline / static build fallback
    }
  }

  // --- Initialize Storage & Hydrate from Backend/Supabase ---
  public async initialize() {
    if (typeof window === 'undefined') return;

    if (!localStorage.getItem(STORAGE_KEYS.WEDDINGS)) {
      this.seedLocalDataOnly();
    }

    // Hydrate from Express /api/state so links across tabs always have fresh data
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const remote = await res.json();
        this.isHydrating = true;
        if (Array.isArray(remote.weddings)) localStorage.setItem(STORAGE_KEYS.WEDDINGS, JSON.stringify(remote.weddings));
        if (Array.isArray(remote.members)) localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(remote.members));
        if (Array.isArray(remote.events)) localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(remote.events));
        if (Array.isArray(remote.sections)) localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(remote.sections));
        if (Array.isArray(remote.announcements)) localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(remote.announcements));
        if (Array.isArray(remote.guestParties)) localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(remote.guestParties));
        if (Array.isArray(remote.rsvps)) localStorage.setItem(STORAGE_KEYS.RSVPS, JSON.stringify(remote.rsvps));
        if (Array.isArray(remote.adminInvitations)) localStorage.setItem(STORAGE_KEYS.ADMIN_INVITATIONS, JSON.stringify(remote.adminInvitations));
        if (Array.isArray(remote.activityLogs)) localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(remote.activityLogs));
        this.isHydrating = false;
        this.notifyListeners();
      }
    } catch {
      this.isHydrating = false;
    }

    // If Supabase is configured, check active Supabase Auth session
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        const u = data.session.user;
        const existing = this.getCurrentUser();
        if (!existing) {
          this.setCurrentUser({
            id: u.id,
            fullName: (u.user_metadata?.full_name as string) || 'Couple Member',
            phone: u.phone || '+91',
            createdAt: u.created_at,
          });
        }
      }
    }
  }

  private seedLocalDataOnly() {
    localStorage.setItem(STORAGE_KEYS.WEDDINGS, JSON.stringify(INITIAL_WEDDINGS));
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(INITIAL_MEMBERS));
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(INITIAL_EVENTS));
    localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(INITIAL_EVENT_SECTIONS));
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(INITIAL_ANNOUNCEMENTS));
    localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(INITIAL_GUEST_PARTIES));
    localStorage.setItem(STORAGE_KEYS.RSVPS, JSON.stringify(INITIAL_RSVPS));
    localStorage.setItem(STORAGE_KEYS.ADMIN_INVITATIONS, JSON.stringify(INITIAL_ADMIN_INVITATIONS));
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(INITIAL_ACTIVITY_LOGS));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_WEDDING_ID, INITIAL_WEDDINGS[0].id);
  }

  public async resetToDefaults() {
    this.seedLocalDataOnly();
    try {
      await fetch('/api/reset', { method: 'POST' });
    } catch {
      // ignore
    }
    this.notifyListeners();
  }

  // --- User Profile & Auth Session (Starts Logged Out!) ---
  public getCurrentUser(): UserProfile | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  public setCurrentUser(user: UserProfile | null) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
    this.notifyListeners();
  }

  public async logout() {
    localStorage.removeItem(STORAGE_KEYS.USER);
    await signOutSupabase();
    this.notifyListeners();
  }

  public loginOrRegisterUser(fullName: string, phone: string, explicitId?: string): UserProfile {
    const cleanPhone = phone.replace(/\D/g, '');
    // Check if matches any existing member
    const allMembers = this.getAllMembers();
    const matchedMember = allMembers.find(m => m.phone.replace(/\D/g, '').endsWith(cleanPhone.slice(-8)));

    const profile: UserProfile = {
      id: explicitId || matchedMember?.userId || `usr_${cleanPhone.slice(-8) || Date.now()}`,
      fullName: fullName.trim() || matchedMember?.name || 'Wedding Planner',
      phone: phone.trim(),
      createdAt: new Date().toISOString(),
    };

    this.setCurrentUser(profile);

    // Sync profile to Supabase if configured
    if (isSupabaseConfigured && supabase) {
      supabase
        .from('profiles')
        .upsert({
          id: profile.id,
          full_name: profile.fullName,
          phone: profile.phone,
        })
        .then(() => {});
    }

    return profile;
  }

  // --- Active Wedding ---
  public getActiveWeddingId(): string {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_WEDDING_ID) || this.getWeddings()[0]?.id || INITIAL_WEDDINGS[0].id;
  }

  public setActiveWeddingId(id: string) {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_WEDDING_ID, id);
    this.notifyListeners();
  }

  // --- Weddings ---
  public getWeddings(): Wedding[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.WEDDINGS);
      return data ? JSON.parse(data) : INITIAL_WEDDINGS;
    } catch {
      return INITIAL_WEDDINGS;
    }
  }

  public getWeddingsForUser(user: UserProfile): Wedding[] {
    const weddings = this.getWeddings();
    const members = this.getAllMembers();
    const cleanPhone = user.phone.replace(/\D/g, '').slice(-8);

    const userWeddingIds = new Set(
      members
        .filter(
          m =>
            m.userId === user.id ||
            (cleanPhone && m.phone.replace(/\D/g, '').endsWith(cleanPhone))
        )
        .map(m => m.weddingId)
    );

    const ownedOrMember = weddings.filter(w => w.createdBy === user.id || userWeddingIds.has(w.id));
    return ownedOrMember;
  }

  public getWeddingById(id: string): Wedding | undefined {
    return this.getWeddings().find(w => w.id === id);
  }

  public createWedding(weddingData: {
    brideName: string;
    groomName: string;
    title: string;
    weddingDate: string;
    location: string;
    coverImage?: string;
    story?: string;
    events?: { name: string; type: EventType; date: string; time: string; venue: string }[];
  }): Wedding {
    const weddings = this.getWeddings();
    const currentUser = this.getCurrentUser() || {
      id: `usr_${Date.now()}`,
      fullName: weddingData.brideName,
      phone: '+91 98000 00000',
      createdAt: new Date().toISOString(),
    };

    const newId = `wed_${Date.now()}`;
    const newWedding: Wedding = {
      id: newId,
      title: weddingData.title || `The Wedding of ${weddingData.brideName} & ${weddingData.groomName}`,
      brideName: weddingData.brideName,
      groomName: weddingData.groomName,
      weddingDate: weddingData.weddingDate,
      location: weddingData.location,
      venueCity: weddingData.location.split(',')[1]?.trim() || weddingData.location,
      coverImage: weddingData.coverImage || '/src/assets/images/vows_hero_wedding_1794475510365.jpg',
      story: weddingData.story || 'A celebration of love, family, and lifelong beginnings.',
      status: 'planning',
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
    };

    weddings.unshift(newWedding);
    localStorage.setItem(STORAGE_KEYS.WEDDINGS, JSON.stringify(weddings));

    this.addMember({
      weddingId: newId,
      userId: currentUser.id,
      name: currentUser.fullName,
      phone: currentUser.phone,
      role: 'owner',
      side: 'joint',
      status: 'active',
      invitedAt: new Date().toISOString(),
      joinedAt: new Date().toISOString(),
    });

    if (weddingData.events && weddingData.events.length > 0) {
      weddingData.events.forEach((evt, idx) => {
        this.createEvent({
          weddingId: newId,
          name: evt.name,
          type: evt.type,
          date: evt.date || weddingData.weddingDate,
          startTime: evt.time || '10:00 AM',
          endTime: '02:00 PM',
          venueName: evt.venue || weddingData.location,
          venueAddress: weddingData.location,
          coverImage: this.getCoverForEventType(evt.type),
          dressCode: 'Festive Indian Ethnic',
          isPublished: true,
          sortOrder: idx + 1,
        });
      });
    }

    this.logActivity(newId, currentUser.fullName, 'Created Wedding', `Created new wedding: ${newWedding.title}`);
    this.setActiveWeddingId(newId);
    this.syncToServer();
    this.notifyListeners();
    return newWedding;
  }

  public updateWedding(id: string, updates: Partial<Wedding>): Wedding | null {
    const weddings = this.getWeddings();
    const idx = weddings.findIndex(w => w.id === id);
    if (idx === -1) return null;
    weddings[idx] = { ...weddings[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.WEDDINGS, JSON.stringify(weddings));
    this.syncToServer();
    this.notifyListeners();
    return weddings[idx];
  }

  // --- Members / Roles ---
  private getAllMembers(): WeddingMember[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      return data ? JSON.parse(data) : INITIAL_MEMBERS;
    } catch {
      return INITIAL_MEMBERS;
    }
  }

  public getMembers(weddingId: string): WeddingMember[] {
    return this.getAllMembers().filter(m => m.weddingId === weddingId);
  }

  public addMember(member: Omit<WeddingMember, 'id'>): WeddingMember {
    const all = this.getAllMembers();
    const newMember: WeddingMember = {
      ...member,
      id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    all.push(newMember);
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return newMember;
  }

  public updateMemberRole(memberId: string, role: UserRole): boolean {
    const all = this.getAllMembers();
    const idx = all.findIndex(m => m.id === memberId);
    if (idx === -1) return false;
    all[idx].role = role;
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  public removeMember(memberId: string): boolean {
    const all = this.getAllMembers().filter(m => m.id !== memberId);
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  // --- Events ---
  private getAllEvents(): WeddingEvent[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
      return data ? JSON.parse(data) : INITIAL_EVENTS;
    } catch {
      return INITIAL_EVENTS;
    }
  }

  public getEvents(weddingId: string): WeddingEvent[] {
    return this.getAllEvents()
      .filter(e => e.weddingId === weddingId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getEventById(eventId: string): WeddingEvent | undefined {
    return this.getAllEvents().find(e => e.id === eventId);
  }

  public createEvent(eventData: Omit<WeddingEvent, 'id'>): WeddingEvent {
    const all = this.getAllEvents();
    const newEvent: WeddingEvent = {
      ...eventData,
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    all.push(newEvent);
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(all));
    const userName = this.getCurrentUser()?.fullName || 'Couple';
    this.logActivity(eventData.weddingId, userName, 'Added Event', `Created new event: ${newEvent.name}`);
    this.syncToServer();
    this.notifyListeners();
    return newEvent;
  }

  public updateEvent(eventId: string, updates: Partial<WeddingEvent>): WeddingEvent | null {
    const all = this.getAllEvents();
    const idx = all.findIndex(e => e.id === eventId);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return all[idx];
  }

  public deleteEvent(eventId: string): boolean {
    const existing = this.getAllEvents();
    const target = existing.find(e => e.id === eventId);
    const remaining = existing.filter(e => e.id !== eventId);
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(remaining));
    if (target) {
      const userName = this.getCurrentUser()?.fullName || 'Admin';
      this.logActivity(target.weddingId, userName, 'Deleted Event', `Removed event: ${target.name}`);
    }
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  // --- Event Sections ---
  private getAllSections(): EventSection[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SECTIONS);
      return data ? JSON.parse(data) : INITIAL_EVENT_SECTIONS;
    } catch {
      return INITIAL_EVENT_SECTIONS;
    }
  }

  public getSections(eventId: string): EventSection[] {
    return this.getAllSections()
      .filter(s => s.eventId === eventId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public addSection(section: Omit<EventSection, 'id'>): EventSection {
    const all = this.getAllSections();
    const newSection: EventSection = {
      ...section,
      id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    all.push(newSection);
    localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return newSection;
  }

  public updateSection(sectionId: string, updates: Partial<EventSection>): EventSection | null {
    const all = this.getAllSections();
    const idx = all.findIndex(s => s.id === sectionId);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return all[idx];
  }

  public deleteSection(sectionId: string): boolean {
    const remaining = this.getAllSections().filter(s => s.id !== sectionId);
    localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(remaining));
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  // --- Announcements ---
  private getAllAnnouncements(): Announcement[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
      return data ? JSON.parse(data) : INITIAL_ANNOUNCEMENTS;
    } catch {
      return INITIAL_ANNOUNCEMENTS;
    }
  }

  public getAnnouncements(weddingId: string): Announcement[] {
    return this.getAllAnnouncements()
      .filter(a => a.weddingId === weddingId)
      .sort((a, b) => {
        if (a.priority === 'pinned' && b.priority !== 'pinned') return -1;
        if (b.priority === 'pinned' && a.priority !== 'pinned') return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  public createAnnouncement(annData: Omit<Announcement, 'id' | 'createdAt'>): Announcement {
    const all = this.getAllAnnouncements();
    const newAnn: Announcement = {
      ...annData,
      id: `ann_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    all.unshift(newAnn);
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(all));
    this.logActivity(annData.weddingId, annData.authorName, 'Published Announcement', annData.title);
    this.syncToServer();
    this.notifyListeners();
    return newAnn;
  }

  public updateAnnouncement(annId: string, updates: Partial<Announcement>): Announcement | null {
    const all = this.getAllAnnouncements();
    const idx = all.findIndex(a => a.id === annId);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return all[idx];
  }

  public toggleAnnouncementPin(annId: string): boolean {
    const all = this.getAllAnnouncements();
    const idx = all.findIndex(a => a.id === annId);
    if (idx === -1) return false;
    all[idx].priority = all[idx].priority === 'pinned' ? 'normal' : 'pinned';
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  public deleteAnnouncement(annId: string): boolean {
    const all = this.getAllAnnouncements();
    const target = all.find(a => a.id === annId);
    const remaining = all.filter(a => a.id !== annId);
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(remaining));
    if (target) {
      const userName = this.getCurrentUser()?.fullName || 'Admin';
      this.logActivity(target.weddingId, userName, 'Deleted Announcement', `Removed: ${target.title}`);
    }
    if (typeof window !== 'undefined') {
      fetch(`/api/announcements/${encodeURIComponent(annId)}`, { method: 'DELETE' }).catch(() => {});
    }
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  // --- Guest Parties ---
  public getAllGuestParties(): GuestParty[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.GUEST_PARTIES);
      return data ? JSON.parse(data) : INITIAL_GUEST_PARTIES;
    } catch {
      return INITIAL_GUEST_PARTIES;
    }
  }

  public getGuestParties(weddingId: string): GuestParty[] {
    return this.getAllGuestParties().filter(g => g.weddingId === weddingId);
  }

  public getGuestPartyByToken(token: string): GuestParty | undefined {
    return this.getAllGuestParties().find(g => g.invitationToken === token);
  }

  public getGuestPartyByPhone(phone: string, weddingId?: string): GuestParty | undefined {
    const all = this.getAllGuestParties();
    const clean = phone.replace(/\D/g, '');
    if (!clean) return undefined;
    return all.find(g => {
      const gClean = g.phone.replace(/\D/g, '');
      const match = gClean.endsWith(clean.slice(-8)) || clean.endsWith(gClean.slice(-8));
      return weddingId ? match && g.weddingId === weddingId : match;
    });
  }

  public addGuestParty(guestData: Omit<GuestParty, 'id' | 'invitationToken' | 'createdAt'>): GuestParty {
    const all = this.getAllGuestParties();
    const randomSlug = Math.floor(1000 + Math.random() * 9000);
    const cleanName = guestData.primaryName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'guest';
    const token = `vows_${cleanName}_${randomSlug}`;

    const newGuest: GuestParty = {
      ...guestData,
      id: `gst_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      invitationToken: token,
      createdAt: new Date().toISOString(),
    };
    all.push(newGuest);
    localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(all));
    const userName = this.getCurrentUser()?.fullName || 'Admin';
    this.logActivity(guestData.weddingId, userName, 'Generated Guest Link', `Created invite link for ${newGuest.primaryName}`);
    this.syncToServer();
    this.notifyListeners();
    return newGuest;
  }

  public updateGuestParty(guestId: string, updates: Partial<GuestParty>): GuestParty | null {
    const all = this.getAllGuestParties();
    const idx = all.findIndex(g => g.id === guestId);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return all[idx];
  }

  public removeGuestParty(guestId: string): boolean {
    const remaining = this.getAllGuestParties().filter(g => g.id !== guestId);
    localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(remaining));
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  // --- RSVPs & Real-Time Stats Calculation ---
  public getRSVPs(weddingId?: string): EventRSVP[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RSVPS);
      const all: EventRSVP[] = data ? JSON.parse(data) : INITIAL_RSVPS;
      if (!weddingId) return all;
      const guests = this.getGuestParties(weddingId);
      const guestIds = new Set(guests.map(g => g.id));
      return all.filter(r => guestIds.has(r.guestPartyId));
    } catch {
      return INITIAL_RSVPS;
    }
  }

  public getRSVPForGuestAndEvent(guestPartyId: string, eventId: string): EventRSVP | undefined {
    return this.getRSVPs().find(r => r.guestPartyId === guestPartyId && r.eventId === eventId);
  }

  public submitRSVP(rsvpData: {
    guestPartyId: string;
    eventId: string;
    status: 'attending' | 'not_attending' | 'maybe';
    attendees: { name: string; foodPreference: 'veg' | 'non_veg' | 'special'; dietaryNotes?: string }[];
  }): EventRSVP {
    const all = this.getRSVPs();
    const idx = all.findIndex(r => r.guestPartyId === rsvpData.guestPartyId && r.eventId === rsvpData.eventId);

    const updatedRSVP: EventRSVP = {
      id: idx >= 0 ? all[idx].id : `rsvp_${Date.now()}`,
      guestPartyId: rsvpData.guestPartyId,
      eventId: rsvpData.eventId,
      status: rsvpData.status,
      attendeeCount: rsvpData.status === 'attending' ? rsvpData.attendees.length : 0,
      attendees:
        rsvpData.status === 'attending'
          ? rsvpData.attendees.map((a, i) => ({
              id: `att_${Date.now()}_${i}`,
              name: a.name,
              foodPreference: a.foodPreference,
              dietaryNotes: a.dietaryNotes || '',
            }))
          : [],
      updatedAt: new Date().toISOString(),
    };

    if (idx >= 0) {
      all[idx] = updatedRSVP;
    } else {
      all.push(updatedRSVP);
    }
    localStorage.setItem(STORAGE_KEYS.RSVPS, JSON.stringify(all));

    this.updateGuestParty(rsvpData.guestPartyId, { inviteStatus: 'rsvp_completed' });

    const guest = this.getAllGuestParties().find(g => g.id === rsvpData.guestPartyId);
    const event = this.getEventById(rsvpData.eventId);
    if (guest && event) {
      this.logActivity(
        guest.weddingId,
        guest.primaryName,
        'Submitted RSVP',
        `${rsvpData.status === 'attending' ? `Confirmed ${rsvpData.attendees.length} guests` : rsvpData.status === 'maybe' ? 'Marked Maybe' : 'Declined invitation'} for ${event.name}`
      );
    }

    this.syncToServer();
    this.notifyListeners();
    return updatedRSVP;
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
        responseRatePercent: invitedParties.length > 0 ? Math.round((respondedPartiesCount / invitedParties.length) * 100) : 0,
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

  // --- Admin Invitations ---
  private getAllAdminInvitations(): AdminInvitation[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ADMIN_INVITATIONS);
      return data ? JSON.parse(data) : INITIAL_ADMIN_INVITATIONS;
    } catch {
      return INITIAL_ADMIN_INVITATIONS;
    }
  }

  public getAdminInvitations(weddingId: string): AdminInvitation[] {
    return this.getAllAdminInvitations().filter(a => a.weddingId === weddingId);
  }

  public createAdminInvitation(data: {
    weddingId: string;
    inviteeName: string;
    phone: string;
    role: UserRole;
    side: FamilySide;
  }): AdminInvitation {
    const all = this.getAllAdminInvitations();
    const token = `vows_adm_${Math.random().toString(36).substring(2, 9)}`;

    const newInvite: AdminInvitation = {
      id: `ainv_${Date.now()}`,
      weddingId: data.weddingId,
      inviteeName: data.inviteeName,
      phone: data.phone,
      role: data.role,
      side: data.side,
      token,
      status: 'pending',
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    all.push(newInvite);
    localStorage.setItem(STORAGE_KEYS.ADMIN_INVITATIONS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return newInvite;
  }

  public revokeAdminInvitation(inviteId: string): boolean {
    const all = this.getAllAdminInvitations();
    const idx = all.findIndex(i => i.id === inviteId);
    if (idx === -1) return false;
    all[idx].status = 'revoked';
    localStorage.setItem(STORAGE_KEYS.ADMIN_INVITATIONS, JSON.stringify(all));
    this.syncToServer();
    this.notifyListeners();
    return true;
  }

  // --- Activity Logs ---
  private getAllActivityLogs(): ActivityLog[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LOGS);
      return data ? JSON.parse(data) : INITIAL_ACTIVITY_LOGS;
    } catch {
      return INITIAL_ACTIVITY_LOGS;
    }
  }

  public getActivityLogs(weddingId: string): ActivityLog[] {
    return this.getAllActivityLogs()
      .filter(l => l.weddingId === weddingId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public logActivity(weddingId: string, userName: string, action: string, description: string) {
    const all = this.getAllActivityLogs();
    all.unshift({
      id: `act_${Date.now()}`,
      weddingId,
      userName,
      action,
      description,
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(all.slice(0, 50)));
    this.notifyListeners();
  }

  // Helper for event image defaults
  public getCoverForEventType(type: EventType): string {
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

  // Export CSV
  public generateRSVPExportCSV(weddingId: string): string {
    const guests = this.getGuestParties(weddingId);
    const events = this.getEvents(weddingId);
    const rsvps = this.getRSVPs(weddingId);

    const headers = ['Guest Household', 'Phone', 'Event', 'RSVP Status', 'Attendee Name', 'Food Preference', 'Dietary Restrictions', 'Last Updated'];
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
