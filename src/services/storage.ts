/**
 * VOWS Wedding Platform Storage & Database Service
 * Provides full relational persistence with real-time reactive event dispatching.
 * Simulates a Supabase client layer with local caching and offline-first durability.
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
  EventType,
  PriorityLevel
} from '../types/wedding';

import {
  INITIAL_USER,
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

const STORAGE_KEYS = {
  USER: 'vows_current_user',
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
  private notifyListeners() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vows_database_change'));
    }
  }

  // --- Initialize Storage ---
  public initialize() {
    if (typeof window === 'undefined') return;
    if (!localStorage.getItem(STORAGE_KEYS.WEDDINGS)) {
      this.resetToDefaults();
    }
  }

  public resetToDefaults() {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(INITIAL_USER));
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
    this.notifyListeners();
  }

  // --- User Profile ---
  public getCurrentUser(): UserProfile {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER);
      return stored ? JSON.parse(stored) : INITIAL_USER;
    } catch {
      return INITIAL_USER;
    }
  }

  public setCurrentUser(user: UserProfile) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    this.notifyListeners();
  }

  // --- Active Wedding ---
  public getActiveWeddingId(): string {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_WEDDING_ID) || INITIAL_WEDDINGS[0].id;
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
    const currentUser = this.getCurrentUser();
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

    // Add user as Owner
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

    // Create initial selected events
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
    this.notifyListeners();
    return newWedding;
  }

  public updateWedding(id: string, updates: Partial<Wedding>): Wedding | null {
    const weddings = this.getWeddings();
    const idx = weddings.findIndex(w => w.id === id);
    if (idx === -1) return null;
    weddings[idx] = { ...weddings[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.WEDDINGS, JSON.stringify(weddings));
    this.notifyListeners();
    return weddings[idx];
  }

  // --- Members / Roles ---
  public getMembers(weddingId: string): WeddingMember[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      const all: WeddingMember[] = data ? JSON.parse(data) : INITIAL_MEMBERS;
      return all.filter(m => m.weddingId === weddingId);
    } catch {
      return INITIAL_MEMBERS.filter(m => m.weddingId === weddingId);
    }
  }

  public addMember(member: Omit<WeddingMember, 'id'>): WeddingMember {
    const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    const all: WeddingMember[] = data ? JSON.parse(data) : INITIAL_MEMBERS;
    const newMember: WeddingMember = {
      ...member,
      id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    all.push(newMember);
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(all));
    this.notifyListeners();
    return newMember;
  }

  public updateMemberRole(memberId: string, role: UserRole): boolean {
    const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    const all: WeddingMember[] = data ? JSON.parse(data) : INITIAL_MEMBERS;
    const idx = all.findIndex(m => m.id === memberId);
    if (idx === -1) return false;
    all[idx].role = role;
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(all));
    this.notifyListeners();
    return true;
  }

  public removeMember(memberId: string): boolean {
    const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    let all: WeddingMember[] = data ? JSON.parse(data) : INITIAL_MEMBERS;
    all = all.filter(m => m.id !== memberId);
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(all));
    this.notifyListeners();
    return true;
  }

  // --- Events ---
  public getEvents(weddingId: string): WeddingEvent[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
      const all: WeddingEvent[] = data ? JSON.parse(data) : INITIAL_EVENTS;
      return all
        .filter(e => e.weddingId === weddingId)
        .sort((a, b) => a.sortOrder - b.sortOrder);
    } catch {
      return INITIAL_EVENTS.filter(e => e.weddingId === weddingId);
    }
  }

  public getEventById(eventId: string): WeddingEvent | undefined {
    const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
    const all: WeddingEvent[] = data ? JSON.parse(data) : INITIAL_EVENTS;
    return all.find(e => e.id === eventId);
  }

  public createEvent(eventData: Omit<WeddingEvent, 'id'>): WeddingEvent {
    const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
    const all: WeddingEvent[] = data ? JSON.parse(data) : INITIAL_EVENTS;
    const newEvent: WeddingEvent = {
      ...eventData,
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    all.push(newEvent);
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(all));
    this.logActivity(eventData.weddingId, this.getCurrentUser().fullName, 'Added Event', `Created new event: ${newEvent.name}`);
    this.notifyListeners();
    return newEvent;
  }

  public updateEvent(eventId: string, updates: Partial<WeddingEvent>): WeddingEvent | null {
    const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
    const all: WeddingEvent[] = data ? JSON.parse(data) : INITIAL_EVENTS;
    const idx = all.findIndex(e => e.id === eventId);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(all));
    this.notifyListeners();
    return all[idx];
  }

  public deleteEvent(eventId: string): boolean {
    const data = localStorage.getItem(STORAGE_KEYS.EVENTS);
    let all: WeddingEvent[] = data ? JSON.parse(data) : INITIAL_EVENTS;
    const target = all.find(e => e.id === eventId);
    all = all.filter(e => e.id !== eventId);
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(all));
    if (target) {
      this.logActivity(target.weddingId, this.getCurrentUser().fullName, 'Deleted Event', `Removed event: ${target.name}`);
    }
    this.notifyListeners();
    return true;
  }

  // --- Event Sections ---
  public getSections(eventId: string): EventSection[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SECTIONS);
      const all: EventSection[] = data ? JSON.parse(data) : INITIAL_EVENT_SECTIONS;
      return all.filter(s => s.eventId === eventId).sort((a, b) => a.sortOrder - b.sortOrder);
    } catch {
      return INITIAL_EVENT_SECTIONS.filter(s => s.eventId === eventId);
    }
  }

  public addSection(section: Omit<EventSection, 'id'>): EventSection {
    const data = localStorage.getItem(STORAGE_KEYS.SECTIONS);
    const all: EventSection[] = data ? JSON.parse(data) : INITIAL_EVENT_SECTIONS;
    const newSection: EventSection = {
      ...section,
      id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    all.push(newSection);
    localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(all));
    this.notifyListeners();
    return newSection;
  }

  public updateSection(sectionId: string, updates: Partial<EventSection>): EventSection | null {
    const data = localStorage.getItem(STORAGE_KEYS.SECTIONS);
    const all: EventSection[] = data ? JSON.parse(data) : INITIAL_EVENT_SECTIONS;
    const idx = all.findIndex(s => s.id === sectionId);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(all));
    this.notifyListeners();
    return all[idx];
  }

  public deleteSection(sectionId: string): boolean {
    const data = localStorage.getItem(STORAGE_KEYS.SECTIONS);
    let all: EventSection[] = data ? JSON.parse(data) : INITIAL_EVENT_SECTIONS;
    all = all.filter(s => s.id !== sectionId);
    localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(all));
    this.notifyListeners();
    return true;
  }

  // --- Announcements ---
  public getAnnouncements(weddingId: string): Announcement[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
      const all: Announcement[] = data ? JSON.parse(data) : INITIAL_ANNOUNCEMENTS;
      return all
        .filter(a => a.weddingId === weddingId)
        .sort((a, b) => {
          if (a.priority === 'pinned' && b.priority !== 'pinned') return -1;
          if (b.priority === 'pinned' && a.priority !== 'pinned') return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
    } catch {
      return INITIAL_ANNOUNCEMENTS.filter(a => a.weddingId === weddingId);
    }
  }

  public createAnnouncement(annData: Omit<Announcement, 'id' | 'createdAt'>): Announcement {
    const data = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
    const all: Announcement[] = data ? JSON.parse(data) : INITIAL_ANNOUNCEMENTS;
    const newAnn: Announcement = {
      ...annData,
      id: `ann_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    all.unshift(newAnn);
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(all));
    this.logActivity(annData.weddingId, annData.authorName, 'Published Announcement', annData.title);
    this.notifyListeners();
    return newAnn;
  }

  public toggleAnnouncementPin(annId: string): boolean {
    const data = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
    const all: Announcement[] = data ? JSON.parse(data) : INITIAL_ANNOUNCEMENTS;
    const idx = all.findIndex(a => a.id === annId);
    if (idx === -1) return false;
    all[idx].priority = all[idx].priority === 'pinned' ? 'normal' : 'pinned';
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(all));
    this.notifyListeners();
    return true;
  }

  public deleteAnnouncement(annId: string): boolean {
    const data = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
    let all: Announcement[] = data ? JSON.parse(data) : INITIAL_ANNOUNCEMENTS;
    all = all.filter(a => a.id !== annId);
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(all));
    this.notifyListeners();
    return true;
  }

  // --- Guest Parties ---
  public getGuestParties(weddingId: string): GuestParty[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.GUEST_PARTIES);
      const all: GuestParty[] = data ? JSON.parse(data) : INITIAL_GUEST_PARTIES;
      return all.filter(g => g.weddingId === weddingId);
    } catch {
      return INITIAL_GUEST_PARTIES.filter(g => g.weddingId === weddingId);
    }
  }

  public getGuestPartyByToken(token: string): GuestParty | undefined {
    const data = localStorage.getItem(STORAGE_KEYS.GUEST_PARTIES);
    const all: GuestParty[] = data ? JSON.parse(data) : INITIAL_GUEST_PARTIES;
    return all.find(g => g.invitationToken === token);
  }

  public getGuestPartyByPhone(phone: string, weddingId?: string): GuestParty | undefined {
    const data = localStorage.getItem(STORAGE_KEYS.GUEST_PARTIES);
    const all: GuestParty[] = data ? JSON.parse(data) : INITIAL_GUEST_PARTIES;
    const clean = phone.replace(/\D/g, '');
    return all.find(g => {
      const gClean = g.phone.replace(/\D/g, '');
      const match = gClean.endsWith(clean) || clean.endsWith(gClean);
      return weddingId ? match && g.weddingId === weddingId : match;
    });
  }

  public addGuestParty(guestData: Omit<GuestParty, 'id' | 'invitationToken' | 'createdAt'>): GuestParty {
    const data = localStorage.getItem(STORAGE_KEYS.GUEST_PARTIES);
    const all: GuestParty[] = data ? JSON.parse(data) : INITIAL_GUEST_PARTIES;
    const randomSlug = Math.floor(1000 + Math.random() * 9000);
    const cleanName = guestData.primaryName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
    const token = `vows_${cleanName}_${randomSlug}`;

    const newGuest: GuestParty = {
      ...guestData,
      id: `gst_${Date.now()}`,
      invitationToken: token,
      createdAt: new Date().toISOString(),
    };
    all.push(newGuest);
    localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(all));
    this.logActivity(guestData.weddingId, this.getCurrentUser().fullName, 'Added Guest', `Added household: ${newGuest.primaryName}`);
    this.notifyListeners();
    return newGuest;
  }

  public updateGuestParty(guestId: string, updates: Partial<GuestParty>): GuestParty | null {
    const data = localStorage.getItem(STORAGE_KEYS.GUEST_PARTIES);
    const all: GuestParty[] = data ? JSON.parse(data) : INITIAL_GUEST_PARTIES;
    const idx = all.findIndex(g => g.id === guestId);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(all));
    this.notifyListeners();
    return all[idx];
  }

  public removeGuestParty(guestId: string): boolean {
    const data = localStorage.getItem(STORAGE_KEYS.GUEST_PARTIES);
    let all: GuestParty[] = data ? JSON.parse(data) : INITIAL_GUEST_PARTIES;
    all = all.filter(g => g.id !== guestId);
    localStorage.setItem(STORAGE_KEYS.GUEST_PARTIES, JSON.stringify(all));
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
    const rsvps = this.getRSVPs();
    return rsvps.find(r => r.guestPartyId === guestPartyId && r.eventId === eventId);
  }

  public submitRSVP(rsvpData: {
    guestPartyId: string;
    eventId: string;
    status: 'attending' | 'not_attending' | 'maybe';
    attendees: { name: string; foodPreference: 'veg' | 'non_veg' | 'special'; dietaryNotes?: string }[];
  }): EventRSVP {
    const data = localStorage.getItem(STORAGE_KEYS.RSVPS);
    const all: EventRSVP[] = data ? JSON.parse(data) : INITIAL_RSVPS;
    const idx = all.findIndex(r => r.guestPartyId === rsvpData.guestPartyId && r.eventId === rsvpData.eventId);

    const updatedRSVP: EventRSVP = {
      id: idx >= 0 ? all[idx].id : `rsvp_${Date.now()}`,
      guestPartyId: rsvpData.guestPartyId,
      eventId: rsvpData.eventId,
      status: rsvpData.status,
      attendeeCount: rsvpData.status === 'attending' ? rsvpData.attendees.length : 0,
      attendees: rsvpData.status === 'attending' ? rsvpData.attendees.map((a, i) => ({
        id: `att_${Date.now()}_${i}`,
        name: a.name,
        foodPreference: a.foodPreference,
        dietaryNotes: a.dietaryNotes || '',
      })) : [],
      updatedAt: new Date().toISOString(),
    };

    if (idx >= 0) {
      all[idx] = updatedRSVP;
    } else {
      all.push(updatedRSVP);
    }
    localStorage.setItem(STORAGE_KEYS.RSVPS, JSON.stringify(all));

    // Update guest party status
    this.updateGuestParty(rsvpData.guestPartyId, { inviteStatus: 'rsvp_completed' });

    // Log activity
    const guest = this.getGuestParties(this.getActiveWeddingId()).find(g => g.id === rsvpData.guestPartyId);
    const event = this.getEventById(rsvpData.eventId);
    if (guest && event) {
      this.logActivity(
        guest.weddingId,
        guest.primaryName,
        'Submitted RSVP',
        `${rsvpData.status === 'attending' ? `Confirmed ${rsvpData.attendees.length} guests` : 'Declined invitation'} for ${event.name}`
      );
    }

    this.notifyListeners();
    return updatedRSVP;
  }

  // --- Realtime Calculations & Derived Stats ---
  public getWeddingStats(weddingId: string) {
    const guests = this.getGuestParties(weddingId);
    const events = this.getEvents(weddingId);
    const rsvps = this.getRSVPs(weddingId);

    // Total invited guests across all invited events / capacities
    let totalMaxAllowedCapacity = 0;
    guests.forEach(g => {
      totalMaxAllowedCapacity += g.maxAttendees;
    });

    let totalConfirmedAttendees = 0;
    let totalDeclinedCount = 0;
    let totalVegCount = 0;
    let totalNonVegCount = 0;
    let totalSpecialDietaryCount = 0;

    // Distinct attendee counts for the primary Wedding event or across all RSVPs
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

    // Breakdown per event
    const eventBreakdowns = events.map(evt => {
      // Find all guest parties invited to this event
      const invitedParties = guests.filter(g => g.invitedEventIds.includes(evt.id));
      let invitedCapacity = 0;
      invitedParties.forEach(p => invitedCapacity += p.maxAttendees);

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
  public getAdminInvitations(weddingId: string): AdminInvitation[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ADMIN_INVITATIONS);
      const all: AdminInvitation[] = data ? JSON.parse(data) : INITIAL_ADMIN_INVITATIONS;
      return all.filter(a => a.weddingId === weddingId);
    } catch {
      return INITIAL_ADMIN_INVITATIONS.filter(a => a.weddingId === weddingId);
    }
  }

  public createAdminInvitation(data: {
    weddingId: string;
    inviteeName: string;
    phone: string;
    role: UserRole;
    side: FamilySide;
  }): AdminInvitation {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_INVITATIONS);
    const all: AdminInvitation[] = raw ? JSON.parse(raw) : INITIAL_ADMIN_INVITATIONS;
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
    this.notifyListeners();
    return newInvite;
  }

  public revokeAdminInvitation(inviteId: string): boolean {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_INVITATIONS);
    const all: AdminInvitation[] = raw ? JSON.parse(raw) : INITIAL_ADMIN_INVITATIONS;
    const idx = all.findIndex(i => i.id === inviteId);
    if (idx === -1) return false;
    all[idx].status = 'revoked';
    localStorage.setItem(STORAGE_KEYS.ADMIN_INVITATIONS, JSON.stringify(all));
    this.notifyListeners();
    return true;
  }

  // --- Activity Logs ---
  public getActivityLogs(weddingId: string): ActivityLog[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LOGS);
      const all: ActivityLog[] = data ? JSON.parse(data) : INITIAL_ACTIVITY_LOGS;
      return all.filter(l => l.weddingId === weddingId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch {
      return INITIAL_ACTIVITY_LOGS.filter(l => l.weddingId === weddingId);
    }
  }

  public logActivity(weddingId: string, userName: string, action: string, description: string) {
    const data = localStorage.getItem(STORAGE_KEYS.LOGS);
    const all: ActivityLog[] = data ? JSON.parse(data) : INITIAL_ACTIVITY_LOGS;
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
    const wedding = this.getWeddingById(weddingId);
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
