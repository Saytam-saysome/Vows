import { useState, useEffect } from 'react';
import {
  Clock,
  MapPin,
  ExternalLink,
  ChevronRight,
  Shirt,
  ShieldAlert,
} from 'lucide-react';
import {
  Wedding,
  GuestParty,
  WeddingEvent,
  Announcement,
  EventRSVP,
} from '../../types/wedding';
import { weddingStorage } from '../../services/storage';
import { GuestRSVPModal } from './GuestRSVPModal';
import { FloralCornerFlourish, JharokhaArchOverlay, MarigoldDivider } from '../common/IndianMotifs';

interface GuestPortalProps {
  weddingId: string;
  isPreviewFromAdmin?: boolean;
  onExitGuestView?: () => void;
}

export function GuestPortal({
  weddingId,
  isPreviewFromAdmin = false,
  onExitGuestView,
}: GuestPortalProps) {
  const [wedding, setWedding] = useState<Wedding | undefined>(() =>
    weddingStorage.getWeddingById(weddingId)
  );
  const [guestParties, setGuestParties] = useState<GuestParty[]>(() =>
    isPreviewFromAdmin ? weddingStorage.getGuestParties(weddingId) : []
  );
  const [activeGuest, setActiveGuest] = useState<GuestParty | undefined>(undefined);
  const [portalEvents, setPortalEvents] = useState<WeddingEvent[]>(() =>
    weddingStorage.getEvents(weddingId)
  );
  const [portalAnnouncements, setPortalAnnouncements] = useState<Announcement[]>(() =>
    weddingStorage.getAnnouncements(weddingId).filter(a => a.isPublished)
  );
  const [portalRsvps, setPortalRsvps] = useState<EventRSVP[]>(() =>
    weddingStorage.getRSVPs(weddingId)
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(() => weddingStorage.isLoading());

  const [activeTab, setActiveTab] = useState<'details' | 'events' | 'announcements' | 'rsvp'>(
    'details'
  );
  const [rsvpEvent, setRsvpEvent] = useState<WeddingEvent | null>(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState<WeddingEvent | null>(null);

  useEffect(() => {
    const syncPortalState = () => {
      const w = weddingStorage.getWeddingById(weddingId);
      const evts = weddingStorage.getEvents(weddingId);
      const anns = weddingStorage.getAnnouncements(weddingId).filter(a => a.isPublished);
      const rsvpList = weddingStorage.getRSVPs(weddingId);
      const parties = weddingStorage.getGuestParties(weddingId);

      setWedding(w);
      setPortalEvents(evts);
      setPortalAnnouncements(anns);
      setPortalRsvps(rsvpList);
      setIsSyncing(weddingStorage.isLoading());

      if (isPreviewFromAdmin) {
        setGuestParties(parties);
        setActiveGuest(prev => {
          if (prev && prev.id !== '__preview__') {
            const matched = parties.find(g => g.id === prev.id);
            if (matched) return matched;
          }
          if (parties.length > 0) return parties[0];
          return {
            id: '__preview__',
            weddingId,
            primaryName: 'Guest Preview',
            phone: '',
            maxAttendees: 4,
            invitationToken: '',
            inviteStatus: 'created',
            invitedEventIds: evts.filter(e => e.isPublished).map(e => e.id),
            createdAt: new Date().toISOString(),
          };
        });
      } else {
        const currentGuest = weddingStorage.getGuestPartyForCurrentUser(weddingId) || parties[0];
        setActiveGuest(currentGuest);
      }
    };

    syncPortalState();
    window.addEventListener('vows_database_change', syncPortalState);
    return () => window.removeEventListener('vows_database_change', syncPortalState);
  }, [weddingId, isPreviewFromAdmin]);

  if (isSyncing && !wedding) {
    return (
      <div className="min-h-screen bg-[#FFF5E6] flex items-center justify-center p-6 text-center">
        <div className="space-y-2">
          <p className="font-serif text-xl text-[#3B1620]">Opening Your Wedding Dashboard...</p>
          <p className="text-xs text-[#6E5056]">Fetching celebration schedule and RSVP details</p>
        </div>
      </div>
    );
  }

  if (!wedding || (!isPreviewFromAdmin && !activeGuest)) {
    return (
      <div className="min-h-screen bg-[#FFF5E6] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-[#FFFDF9] p-8 rounded-3xl border border-[#ECD8C4] space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#FDF0EB] border border-[#ECD8C4] text-[#C62828] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-2xl text-[#3B1620]">
            {isPreviewFromAdmin ? 'No Wedding Selected' : 'Guest Access Unavailable'}
          </h2>
          <p className="text-xs text-[#6E5056] leading-relaxed">
            {isPreviewFromAdmin
              ? 'Select a wedding workspace to preview the Guest Dashboard.'
              : 'You do not currently have an active guest profile for this celebration. Please join through the General Guest Invitation Link shared by the hosts.'}
          </p>
          {onExitGuestView && (
            <button
              type="button"
              onClick={onExitGuestView}
              className="px-5 py-2.5 bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold"
            >
              Return to Dashboard
            </button>
          )}
        </div>
      </div>
    );
  }

  const effectiveGuest: GuestParty = activeGuest!;
  const isSyntheticPreview = effectiveGuest.id === '__preview__';

  const invitedEvents = portalEvents.filter(
    e =>
      e.isPublished &&
      (effectiveGuest.invitedEventIds.length === 0 ||
        effectiveGuest.invitedEventIds.includes(e.id))
  );
  const invitedEventIdSet = new Set(invitedEvents.map(e => e.id));
  const rsvps = portalRsvps;
  const announcements = portalAnnouncements.filter(
    a => a.isPublished && (!a.eventId || invitedEventIdSet.has(a.eventId))
  );

  const getEventSections = (evtId: string) => weddingStorage.getSections(evtId);

  return (
    <div className="min-h-screen bg-[#FFF5E6] text-[#2D1A1E] font-sans pb-16">
      {/* Top Bar */}
      <div className="bg-[#FFFDF9] border-b border-[#ECD8C4] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-serif tracking-[0.18em] text-[#C62828] font-semibold uppercase text-[11px]">
            VOWS Guest Dashboard
          </span>
          <span className="text-[#6E5056]">·</span>
          <span className="text-[#3B1620] font-semibold">{effectiveGuest.primaryName}</span>
          {isPreviewFromAdmin && isSyntheticPreview && (
            <span className="text-[11px] text-[#781B32] bg-[#FDF0EB] border border-[#ECD8C4] px-2 py-0.5 rounded-md">
              Preview Mode (No Guests Joined Yet)
            </span>
          )}
          {isPreviewFromAdmin && guestParties.length > 1 && (
            <select
              value={effectiveGuest.id}
              onChange={e => {
                const selected = guestParties.find(g => g.id === e.target.value);
                if (selected) setActiveGuest(selected);
              }}
              className="ml-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-lg px-2 py-1 text-[11px] font-medium text-[#3B1620] outline-none"
            >
              {guestParties.map(g => (
                <option key={g.id} value={g.id}>
                  Switch Preview: {g.primaryName}
                </option>
              ))}
            </select>
          )}
        </div>

        {onExitGuestView && (
          <button
            type="button"
            onClick={onExitGuestView}
            className="text-[#781B32] hover:text-[#C62828] underline text-xs font-medium whitespace-nowrap"
          >
            &larr; {isPreviewFromAdmin ? 'Back to Admin Suite' : 'Back to Your Weddings'}
          </button>
        )}
      </div>

      {/* Main Indian Wedding Invitation Hero Frame */}
      <div className="max-w-xl mx-auto px-4 pt-6">
        <div className="relative rounded-3xl overflow-hidden border border-[#ECD8C4] shadow-xl bg-[#FFFDF9] text-center">
          <div className="relative aspect-[16/10] overflow-hidden bg-[#781B32]">
            <img
              src={wedding.coverImage}
              alt={wedding.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <JharokhaArchOverlay
              className="absolute inset-x-0 top-0 w-full h-20 opacity-90"
              strokeColor="#F5C542"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#3B1620]/90 via-[#3B1620]/25 to-transparent flex flex-col justify-end p-6 text-[#FFFDF9] text-center">
              <span className="font-serif italic text-sm tracking-widest text-[#F5C542]">
                Together with their families
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#FFFDF9] font-medium mt-1 drop-shadow-sm">
                {wedding.brideName} &amp; {wedding.groomName}
              </h1>
              <p className="text-xs text-[#FFF5E6]/90 mt-1 flex items-center justify-center gap-1.5 font-light">
                <MapPin className="w-3.5 h-3.5 text-[#F5C542]" />
                <span>{wedding.location}</span>
                <span>·</span>
                <span>
                  {new Date(wedding.weddingDate).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </p>
            </div>
          </div>

          <div className="relative p-6 bg-[#FFFDF9] space-y-3">
            <FloralCornerFlourish position="top-left" className="absolute top-2.5 left-2.5 opacity-70" />
            <FloralCornerFlourish position="top-right" className="absolute top-2.5 right-2.5 opacity-70" />

            <span className="font-serif tracking-[0.18em] text-[#C62828] text-xs uppercase font-semibold block">
              Cordially Invited
            </span>
            <h2 className="font-serif text-2xl text-[#3B1620] font-semibold">
              {effectiveGuest.primaryName}
            </h2>
            <MarigoldDivider />
            <p className="text-xs text-[#6E5056] max-w-md mx-auto leading-relaxed">
              {wedding.story ||
                'We request the honor of your presence and blessings as we celebrate the auspicious union of our lives.'}
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-2 text-xs text-[#781B32] font-medium">
              <span>{invitedEvents.length} Celebrations</span>
              <span className="text-[#C99A45]">·</span>
              <span>Up to {effectiveGuest.maxAttendees} Guests Allowed</span>
            </div>
          </div>

          <div className="grid grid-cols-4 border-t border-[#ECD8C4] bg-[#FDF0EB] text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setActiveTab('details');
                setSelectedEventDetail(null);
              }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'details'
                  ? 'border-[#C62828] text-[#781B32] bg-[#FFFDF9] font-semibold'
                  : 'border-transparent text-[#6E5056] hover:text-[#3B1620]'
              }`}
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('events');
                setSelectedEventDetail(null);
              }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'events'
                  ? 'border-[#C62828] text-[#781B32] bg-[#FFFDF9] font-semibold'
                  : 'border-transparent text-[#6E5056] hover:text-[#3B1620]'
              }`}
            >
              Functions
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('announcements');
                setSelectedEventDetail(null);
              }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'announcements'
                  ? 'border-[#C62828] text-[#781B32] bg-[#FFFDF9] font-semibold'
                  : 'border-transparent text-[#6E5056] hover:text-[#3B1620]'
              }`}
            >
              Updates
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('rsvp');
                setSelectedEventDetail(null);
              }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'rsvp'
                  ? 'border-[#C62828] text-[#781B32] bg-[#FFFDF9] font-semibold'
                  : 'border-transparent text-[#C62828] hover:text-[#781B32] font-semibold'
              }`}
            >
              My RSVP
            </button>
          </div>
        </div>

        {/* ================= TAB 1: WEDDING DETAILS ================= */}
        {activeTab === 'details' && (
          <div className="mt-6 space-y-4 animate-in fade-in duration-150">
            <div className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#3B1620]">
                  Attendance &amp; Food Preferences
                </h3>
                <p className="text-xs text-[#6E5056]">
                  Kindly confirm your attendance and dietary choices to assist our culinary team.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('rsvp')}
                className="w-full py-2.5 bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Submit / Edit Your Household RSVP</span>
                <ChevronRight className="w-4 h-4 text-[#F5C542]" />
              </button>
            </div>

            <div className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-3">
              <h3 className="font-serif text-lg font-semibold text-[#3B1620]">
                Celebrations Schedule ({invitedEvents.length})
              </h3>
              {invitedEvents.length === 0 ? (
                <p className="text-xs text-[#6E5056] py-3">
                  Event schedules are being curated by the hosts and will appear here shortly.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {invitedEvents.map(evt => {
                    const rsvp = rsvps.find(
                      r => r.guestPartyId === effectiveGuest.id && r.eventId === evt.id
                    );
                    return (
                      <div
                        key={evt.id}
                        onClick={() => {
                          setSelectedEventDetail(evt);
                          setActiveTab('events');
                        }}
                        className="p-3 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4] hover:border-[#C62828]/50 transition-all cursor-pointer flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={evt.coverImage}
                            alt={evt.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover border border-[#ECD8C4]"
                          />
                          <div>
                            <p className="font-serif text-sm font-semibold text-[#3B1620]">
                              {evt.name}
                            </p>
                            <p className="text-[11px] text-[#6E5056]">
                              {evt.startTime} · {evt.venueName}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            rsvp?.status === 'attending'
                              ? 'bg-[#477A50]/15 text-[#477A50]'
                              : rsvp?.status === 'not_attending'
                              ? 'bg-[#C62828]/15 text-[#C62828]'
                              : 'bg-[#F4A51C]/20 text-[#781B32]'
                          }`}
                        >
                          {rsvp?.status === 'attending'
                            ? 'Attending'
                            : rsvp?.status === 'not_attending'
                            ? 'Declined'
                            : 'RSVP Pending'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 2: EVENTS & DETAILS ================= */}
        {activeTab === 'events' && (
          <div className="mt-6 space-y-4 animate-in fade-in duration-150">
            {selectedEventDetail ? (
              <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECD8C4] shadow-xs overflow-hidden space-y-5 p-6">
                <button
                  type="button"
                  onClick={() => setSelectedEventDetail(null)}
                  className="text-xs text-[#781B32] hover:text-[#C62828] font-medium"
                >
                  &larr; View All Invited Functions
                </button>

                <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#781B32]">
                  <img
                    src={selectedEventDetail.coverImage}
                    alt={selectedEventDetail.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <JharokhaArchOverlay
                    className="absolute inset-x-0 top-0 w-full h-16 opacity-85"
                    strokeColor="#F5C542"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#3B1620]/90 via-[#3B1620]/20 to-transparent flex flex-col justify-end p-5 text-[#FFFDF9]">
                    <span className="text-[10px] uppercase font-semibold text-[#F5C542] tracking-wider">
                      {selectedEventDetail.type.toUpperCase()} CELEBRATION
                    </span>
                    <h3 className="font-serif text-2xl font-medium text-[#FFFDF9]">
                      {selectedEventDetail.name}
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4]">
                    <span className="text-[#6E5056] text-[10px] uppercase">Date &amp; Timing</span>
                    <p className="font-semibold text-[#3B1620] mt-0.5">
                      {selectedEventDetail.startTime} – {selectedEventDetail.endTime}
                    </p>
                    <p className="text-[#6E5056]">
                      {new Date(selectedEventDetail.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4]">
                    <span className="text-[#6E5056] text-[10px] uppercase">Venue</span>
                    <p className="font-semibold text-[#3B1620] truncate mt-0.5">
                      {selectedEventDetail.venueName}
                    </p>
                    {selectedEventDetail.mapUrl && (
                      <a
                        href={selectedEventDetail.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#C62828] text-[11px] underline inline-flex items-center gap-1"
                      >
                        <span>Map Directions</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>

                {selectedEventDetail.dressCode && (
                  <div className="p-4 bg-[#FDF0EB] rounded-2xl border border-[#ECD8C4] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#D93672]">
                      <Shirt className="w-3.5 h-3.5" />
                      <span className="font-serif text-sm font-semibold text-[#3B1620]">
                        Dress Code &amp; Palette
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5056] leading-relaxed">
                      {selectedEventDetail.dressCode}
                    </p>
                  </div>
                )}

                {getEventSections(selectedEventDetail.id).map(sec => (
                  <div
                    key={sec.id}
                    className="p-4 bg-[#FFF5E6] rounded-2xl border border-[#ECD8C4] space-y-1 text-xs"
                  >
                    <h4 className="font-serif text-base font-semibold text-[#3B1620]">
                      {sec.title}
                    </h4>
                    <p className="text-[#6E5056] whitespace-pre-line leading-relaxed">
                      {sec.content}
                    </p>
                  </div>
                ))}

                {!isSyntheticPreview && (
                  <button
                    type="button"
                    onClick={() => setRsvpEvent(selectedEventDetail)}
                    className="w-full py-2.5 bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors"
                  >
                    Submit RSVP for This Event
                  </button>
                )}
              </div>
            ) : invitedEvents.length === 0 ? (
              <div className="p-10 text-center bg-[#FFFDF9] rounded-3xl border border-dashed border-[#ECD8C4] text-xs text-[#6E5056]">
                No published functions are visible yet.
              </div>
            ) : (
              invitedEvents.map(evt => {
                const rsvp = rsvps.find(
                  r => r.guestPartyId === effectiveGuest.id && r.eventId === evt.id
                );
                return (
                  <div
                    key={evt.id}
                    className="p-5 bg-[#FFFDF9] rounded-3xl border border-[#ECD8C4] shadow-xs space-y-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-[#C62828] tracking-wider">
                          {evt.type.toUpperCase()} RITUAL
                        </span>
                        <h4 className="font-serif text-xl font-semibold text-[#3B1620] mt-0.5">
                          {evt.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E5056] mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#F4A51C]" />
                            {evt.startTime}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#C62828]" />
                            {evt.venueName}
                          </span>
                        </div>
                      </div>

                      <img
                        src={evt.coverImage}
                        alt={evt.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover border border-[#ECD8C4]"
                      />
                    </div>

                    {evt.dressCode && (
                      <p className="text-xs text-[#6E5056] bg-[#FDF0EB] p-2.5 rounded-xl border border-[#ECD8C4]">
                        <strong className="text-[#3B1620]">Dress Code:</strong> {evt.dressCode}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-[#ECD8C4]">
                      <button
                        type="button"
                        onClick={() => setSelectedEventDetail(evt)}
                        className="text-xs text-[#781B32] hover:text-[#C62828] font-medium"
                      >
                        View Full Schedule &rarr;
                      </button>

                      {!isSyntheticPreview && (
                        <button
                          type="button"
                          onClick={() => setRsvpEvent(evt)}
                          className="py-1.5 px-3.5 bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold"
                        >
                          {rsvp ? 'Edit RSVP' : 'Submit RSVP'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ================= TAB 3: ANNOUNCEMENTS ================= */}
        {activeTab === 'announcements' && (
          <div className="mt-6 space-y-4 animate-in fade-in duration-150">
            {announcements.length === 0 ? (
              <div className="p-10 text-center bg-[#FFFDF9] rounded-3xl border border-dashed border-[#ECD8C4] text-xs text-[#6E5056]">
                No announcements published yet.
              </div>
            ) : (
              announcements.map(ann => (
                <div
                  key={ann.id}
                  className={`p-5 rounded-3xl border shadow-xs space-y-2 ${
                    ann.priority === 'pinned'
                      ? 'bg-[#FDF0EB] border-[#F4A51C]/60'
                      : 'bg-[#FFFDF9] border-[#ECD8C4]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-serif tracking-[0.18em] text-[#C62828] text-[10px] font-semibold uppercase">
                      {ann.priority === 'pinned' ? 'Pinned Announcement' : 'Wedding Broadcast'}
                    </span>
                    <span className="text-[10px] text-[#6E5056]">
                      {new Date(ann.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <h4 className="font-serif text-lg font-semibold text-[#3B1620]">{ann.title}</h4>
                  <p className="text-xs text-[#6E5056] leading-relaxed whitespace-pre-line">
                    {ann.message}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* ================= TAB 4: MY RSVP ================= */}
        {activeTab === 'rsvp' && (
          <div className="mt-6 space-y-4 animate-in fade-in duration-150">
            <div className="p-5 bg-[#FFFDF9] rounded-3xl border border-[#ECD8C4] shadow-xs space-y-2">
              <span className="font-serif tracking-[0.18em] text-[#C62828] text-[10px] font-semibold uppercase block">
                Household Attendance Roster
              </span>
              <h3 className="font-serif text-2xl font-semibold text-[#3B1620]">
                {effectiveGuest.primaryName}
              </h3>
              <p className="text-xs text-[#6E5056]">
                {isSyntheticPreview
                  ? 'Preview mode: share your General Guest Invitation Link from Invitations & Links so guests can register and submit live RSVPs.'
                  : 'Manage your attendance and culinary preferences for each celebration. Changes update live for the couple.'}
              </p>
            </div>

            <div className="space-y-3">
              {invitedEvents.map(evt => {
                const rsvp = rsvps.find(
                  r => r.guestPartyId === effectiveGuest.id && r.eventId === evt.id
                );
                return (
                  <div
                    key={evt.id}
                    className="p-5 bg-[#FFFDF9] rounded-3xl border border-[#ECD8C4] shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-serif text-lg font-semibold text-[#3B1620]">
                          {evt.name}
                        </h4>
                        <p className="text-xs text-[#6E5056]">
                          {evt.startTime} · {evt.venueName}
                        </p>
                      </div>

                      <span
                        className={`text-[10px] font-semibold px-2.5 py-1 rounded-md border ${
                          rsvp?.status === 'attending'
                            ? 'bg-[#477A50]/12 text-[#477A50] border-[#477A50]/30'
                            : rsvp?.status === 'not_attending'
                            ? 'bg-[#C62828]/10 text-[#C62828] border-[#C62828]/25'
                            : 'bg-[#F4A51C]/15 text-[#781B32] border-[#F4A51C]/35'
                        }`}
                      >
                        {rsvp?.status === 'attending'
                          ? `Attending (${rsvp.attendeeCount})`
                          : rsvp?.status === 'not_attending'
                          ? 'Declined'
                          : 'Pending'}
                      </span>
                    </div>

                    {rsvp?.status === 'attending' && rsvp.attendees.length > 0 && (
                      <div className="p-3 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4] space-y-1.5 text-xs">
                        <p className="text-[10px] uppercase tracking-wider text-[#6E5056] font-medium">
                          Registered Attendees:
                        </p>
                        {rsvp.attendees.map((att, i) => (
                          <div key={i} className="flex items-center justify-between">
                            <span className="font-medium text-[#3B1620]">{att.name}</span>
                            <span className="text-[#6E5056] text-[11px]">
                              {att.foodPreference === 'veg'
                                ? 'Vegetarian'
                                : att.foodPreference === 'non_veg'
                                ? 'Non-Veg'
                                : 'Special'}
                              {att.dietaryNotes && ` (${att.dietaryNotes})`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {!isSyntheticPreview && (
                      <button
                        type="button"
                        onClick={() => setRsvpEvent(evt)}
                        className="w-full py-2 bg-[#FDF0EB] hover:bg-[#F9E8D9] border border-[#ECD8C4] rounded-xl text-xs font-semibold text-[#781B32] transition-colors"
                      >
                        {rsvp ? 'Edit RSVP & Meal Preferences' : 'Submit RSVP'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* RSVP Submission Modal */}
      {rsvpEvent && !isSyntheticPreview && (
        <GuestRSVPModal
          isOpen={true}
          onClose={() => setRsvpEvent(null)}
          event={rsvpEvent}
          guestParty={effectiveGuest}
          existingRSVP={rsvps.find(
            r => r.guestPartyId === effectiveGuest.id && r.eventId === rsvpEvent.id
          )}
          onSubmitted={savedRsvp => {
            setPortalRsvps(prev => {
              const idx = prev.findIndex(
                r =>
                  r.guestPartyId === savedRsvp.guestPartyId && r.eventId === savedRsvp.eventId
              );
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = savedRsvp;
                return next;
              }
              return [...prev, savedRsvp];
            });
          }}
        />
      )}
    </div>
  );
}
