/**
 * Wedding Planner & Management Platform Type Definitions
 * Relational schema representation aligned with PostgreSQL / Supabase
 */

export type UserRole = 'owner' | 'admin' | 'event_manager' | 'guest';
export type FamilySide = 'bride' | 'groom' | 'joint';
export type FoodPreference = 'veg' | 'non_veg' | 'special';
export type RSVPStatus = 'attending' | 'not_attending' | 'maybe' | 'pending';
export type PriorityLevel = 'normal' | 'urgent' | 'pinned';
export type InvitationStatus = 'created' | 'sent' | 'viewed' | 'rsvp_completed' | 'revoked';

export interface UserProfile {
  id: string;
  fullName: string;
  email?: string;
  phone: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Wedding {
  id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string; // YYYY-MM-DD
  location: string;
  venueCity: string;
  coverImage: string;
  story?: string;
  status: 'planning' | 'in_progress' | 'completed';
  createdBy: string;
  createdAt: string;
}

export interface WeddingMember {
  id: string;
  weddingId: string;
  userId: string;
  name: string;
  email?: string;
  phone: string;
  role: UserRole;
  side: FamilySide;
  status: 'active' | 'invited' | 'declined';
  invitedAt: string;
  joinedAt?: string;
}

export type EventType = 'haldi' | 'mehendi' | 'sangeet' | 'wedding' | 'reception' | 'custom';

export interface WeddingEvent {
  id: string;
  weddingId: string;
  name: string;
  type: EventType;
  date: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueAddress: string;
  mapUrl?: string;
  coverImage: string;
  dressCode?: string;
  isPublished: boolean;
  sortOrder: number;
}

export interface EventSection {
  id: string;
  eventId: string;
  title: string;
  type: 'schedule' | 'dress_code' | 'travel' | 'parking' | 'notes' | 'custom';
  content: string;
  mediaUrl?: string;
  linkUrl?: string;
  sortOrder: number;
}

export interface Announcement {
  id: string;
  weddingId: string;
  title: string;
  message: string;
  authorName: string;
  eventId: string | null; // null means entire wedding
  priority: PriorityLevel;
  isPublished: boolean;
  createdAt: string;
}

export interface GuestParty {
  id: string;
  weddingId: string;
  userId?: string;
  primaryName: string;
  phone: string;
  maxAttendees: number;
  notes?: string;
  invitationToken: string;
  inviteStatus: InvitationStatus;
  invitedEventIds: string[]; // List of event IDs this guest is invited to
  createdAt: string;
}

export interface RSVPAttendee {
  id: string;
  name: string;
  foodPreference: FoodPreference;
  dietaryNotes?: string;
  isChild?: boolean;
}

export interface EventRSVP {
  id: string;
  guestPartyId: string;
  eventId: string;
  status: RSVPStatus;
  attendeeCount: number;
  attendees: RSVPAttendee[];
  updatedAt: string;
}

export interface GeneralInvitation {
  id: string;
  weddingId: string;
  inviteType: 'guest' | 'admin';
  token: string;
  status: 'active' | 'revoked' | 'expired';
  expiresAt?: string;
  createdAt: string;
}

export interface PublicInvitationPreview {
  inviteType: 'guest' | 'admin';
  expiresAt?: string;
  wedding: Omit<Wedding, 'createdBy' | 'createdAt'>;
  publicEvents: {
    id: string;
    name: string;
    type: EventType;
    date: string;
    startTime: string;
    venueName: string;
  }[];
}

export interface ActivityLog {
  id: string;
  weddingId: string;
  userName: string;
  action: string;
  description: string;
  createdAt: string;
}
