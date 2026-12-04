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
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
        <div className="space-y-2">
          <p className="font-serif text-xl text-[#282622]">Opening Your Wedding Dashboard...</p>
          <p className="text-xs text-[#81796D]">Fetching celebration schedule and RSVP details</p>
        </div>
      </div>
    );
  }

  if (!wedding || (!isPreviewFromAdmin && !activeGuest)) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-[#E8E1D5] space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF8F3] border border-[#E8E1D5] text-[#B69A69] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-2xl text-[#282622]">
            {isPreviewFromAdmin ? 'No Wedding Selected' : 'Guest Access Unavailable'}
          </h2>
          <p className="text-xs text-[#81796D] leading-relaxed">
            {isPreviewFromAdmin
              ? 'Select a wedding workspace to preview the Guest Dashboard.'
              : 'You do not currently have an active guest profile for this celebration. Please join through the General Guest Invitation Link shared by the hosts.'}
          </p>
          {onExitGuestView && (
            <button
              type="button"
              onClick={onExitGuestView}
              className="px-5 py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium"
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
    <div className="min-h-screen bg-[#FAF8F3] text-[#282622] font-sans pb-16">
      {/* Top Bar */}
      <div className="bg-white border-b border-[#E8E1D5] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-serif tracking-widest text-[#B69A69] font-semibold uppercase text-[11px]">
            VOWS Guest Dashboard
          </span>
          <span className="text-[#81796D]">·</span>
          <span className="text-[#282622] font-medium">{effectiveGuest.primaryName}</span>
          {isPreviewFromAdmin && isSyntheticPreview && (
            <span className="text-[11px] text-[#81796D] bg-[#FAF8F3] border border-[#E8E1D5] px-2 py-0.5 rounded-md">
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
              className="ml-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-lg px-2 py-1 text-[11px] font-medium text-[#282622] outline-none"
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
            className="text-[#81796D] hover:text-[#282622] underline text-xs font-medium"
          >
            &larr; {isPreviewFromAdmin ? 'Back to Admin Suite' : 'Back to Your Weddings'}
          </button>
        )}
      </div>

      {/* Main Luxury Invitation Hero Frame */}
      <div className="max-w-xl mx-auto px-4 pt-6">
        <div className="relative rounded-3xl overflow-hidden border border-[#E8E1D5] shadow-xl bg-white text-center">
          <div className="relative aspect-[16/10] overflow-hidden bg-[#F2EDE3]">
            <img
              src={wedding.coverImage}
              alt={wedding.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-6 text-white text-center">
              <span className="font-serif italic text-sm tracking-widest text-[#FAF8F3]/90">
                Together with their families
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-white font-normal mt-1 drop-shadow-sm">
                {wedding.brideName} & {wedding.groomName}
              </h1>
              <p className="text-xs text-white/80 mt-1 flex items-center justify-center gap-1.5 font-light">
                <MapPin className="w-3.5 h-3.5 text-[#B69A69]" />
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

          <div className="p-6 bg-white space-y-3">
            <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-semibold block">
              Cordially Invited
            </span>
            <h2 className="font-serif text-2xl text-[#282622] font-semibold">
              {effectiveGuest.primaryName}
            </h2>
            <p className="text-xs text-[#81796D] max-w-md mx-auto leading-relaxed">
              {wedding.story ||
                'We request the honor of your presence and blessings as we celebrate the auspicious union of our lives.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2 text-[11px] text-[#81796D]">
              <span className="bg-[#FAF8F3] px-3 py-1 rounded-full border border-[#E8E1D5]">
                {invitedEvents.length} Celebrations
              </span>
              <span>·</span>
              <span className="bg-[#FAF8F3] px-3 py-1 rounded-full border border-[#E8E1D5]">
                Up to {effectiveGuest.maxAttendees} Guests Allowed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 border-t border-[#E8E1D5] bg-[#FAF8F3] text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setActiveTab('details');
                setSelectedEventDetail(null);
              }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'details'
                  ? 'border-[#282622] text-[#282622] bg-white font-semibold'
                  : 'border-transparent text-[#81796D] hover:text-[#282622]'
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
                  ? 'border-[#282622] text-[#282622] bg-white font-semibold'
                  : 'border-transparent text-[#81796D] hover:text-[#282622]'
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
                  ? 'border-[#282622] text-[#282622] bg-white font-semibold'
                  : 'border-transparent text-[#81796D] hover:text-[#282622]'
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
                  ? 'border-[#282622] text-[#282622] bg-white font-semibold'
                  : 'border-transparent text-[#B69A69] hover:text-[#282622] font-semibold'
              }`}
            >
              My RSVP
            </button>
          </div>
        </div>

        {/* ================= TAB 1: WEDDING DETAILS ================= */}
        {activeTab === 'details' && (
          <div className="mt-6 space-y-4 animate-in fade-in duration-150">
            <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#282622]">
                  Attendance & Food Preferences
                </h3>
                <p className="text-xs text-[#81796D]">
                  Kindly confirm your attendance and dietary choices to assist our culinary team.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('rsvp')}
                className="w-full py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Submit / Edit Your Household RSVP</span>
                <ChevronRight className="w-4 h-4 text-[#B69A69]" />
              </button>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3">
              <h3 className="font-serif text-lg font-semibold text-[#282622]">
                Celebrations Schedule ({invitedEvents.length})
              </h3>
              {invitedEvents.length === 0 ? (
                <p className="text-xs text-[#81796D] py-3">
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
                        className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5] hover:border-[#B69A69] transition-all cursor-pointer flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={evt.coverImage}
                            alt={evt.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-lg object-cover border border-[#E8E1D5]"
                          />
                          <div>
                            <p className="font-serif text-sm font-semibold text-[#282622]">
                              {evt.name}
                            </p>
                            <p className="text-[11px] text-[#81796D]">
                              {evt.startTime} · {evt.venueName}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            rsvp?.status === 'attending'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rsvp?.status === 'not_attending'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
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
              <div className="bg-white rounded-3xl border border-[#E8E1D5] shadow-xs overflow-hidden space-y-5 p-6">
                <button
                  type="button"
                  onClick={() => setSelectedEventDetail(null)}
                  className="text-xs text-[#81796D] hover:text-[#282622] font-medium"
                >
                  &larr; View All Invited Functions
                </button>

                <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#F2EDE3]">
                  <img
                    src={selectedEventDetail.coverImage}
                    alt={selectedEventDetail.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5 text-white">
                    <span className="text-[10px] uppercase font-semibold text-[#B69A69]">
                      {selectedEventDetail.type.toUpperCase()} CELEBRATION
                    </span>
                    <h3 className="font-serif text-2xl font-normal text-white">
                      {selectedEventDetail.name}
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[#81796D] text-[10px] uppercase">Date & Timing</span>
                    <p className="font-semibold text-[#282622] mt-0.5">
                      {selectedEventDetail.startTime} – {selectedEventDetail.endTime}
                    </p>
                    <p className="text-[#81796D]">
                      {new Date(selectedEventDetail.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[#81796D] text-[10px] uppercase">Venue</span>
                    <p className="font-semibold text-[#282622] truncate mt-0.5">
                      {selectedEventDetail.venueName}
                    </p>
                    {selectedEventDetail.mapUrl && (
                      <a
                        href={selectedEventDetail.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#B69A69] text-[11px] underline inline-flex items-center gap-1"
                      >
                        <span>Map Directions</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>

                {selectedEventDetail.dressCode && (
                  <div className="p-4 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#B69A69]">
                      <Shirt className="w-3.5 h-3.5" />
                      <span className="font-serif text-sm font-semibold text-[#282622]">
                        Dress Code & Palette
                      </span>
                    </div>
                    <p className="text-xs text-[#81796D] leading-relaxed">
                      {selectedEventDetail.dressCode}
                    </p>
                  </div>
                )}

                {getEventSections(selectedEventDetail.id).map(sec => (
                  <div
                    key={sec.id}
                    className="p-4 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-1 text-xs"
                  >
                    <h4 className="font-serif text-base font-semibold text-[#282622]">
                      {sec.title}
                    </h4>
                    <p className="text-[#81796D] whitespace-pre-line leading-relaxed">
                      {sec.content}
                    </p>
                  </div>
                ))}

                {!isSyntheticPreview && (
                  <button
                    type="button"
                    onClick={() => setRsvpEvent(selectedEventDetail)}
                    className="w-full py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors"
                  >
                    Submit RSVP for This Event
                  </button>
                )}
              </div>
            ) : invitedEvents.length === 0 ? (
              <div className="p-10 text-center bg-white rounded-3xl border border-dashed border-[#E8E1D5] text-xs text-[#81796D]">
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
                    className="p-5 bg-white rounded-3xl border border-[#E8E1D5] shadow-xs space-y-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-[#B69A69] tracking-wider">
                          {evt.type.toUpperCase()} RITUAL
                        </span>
                        <h4 className="font-serif text-xl font-semibold text-[#282622] mt-0.5">
                          {evt.name}
                        </h4>
                        <div className="flex items-center gap-3 text-xs text-[#81796D] mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#B69A69]" />
                            {evt.startTime}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#B69A69]" />
                            {evt.venueName}
                          </span>
                        </div>
                      </div>

                      <img
                        src={evt.coverImage}
                        alt={evt.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover border border-[#E8E1D5]"
                      />
                    </div>

                    {evt.dressCode && (
                      <p className="text-xs text-[#81796D] bg-[#FAF8F3] p-2.5 rounded-xl border border-[#E8E1D5]">
                        <strong className="text-[#282622]">Dress Code:</strong> {evt.dressCode}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-[#E8E1D5]">
                      <button
                        type="button"
                        onClick={() => setSelectedEventDetail(evt)}
                        className="text-xs text-[#81796D] hover:text-[#282622] font-medium"
                      >
                        View Full Schedule &rarr;
                      </button>

                      {!isSyntheticPreview && (
                        <button
                          type="button"
                          onClick={() => setRsvpEvent(evt)}
                          className="py-1.5 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium"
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
              <div className="p-10 text-center bg-white rounded-3xl border border-dashed border-[#E8E1D5] text-xs text-[#81796D]">
                No announcements published yet.
              </div>
            ) : (
              announcements.map(ann => (
                <div
                  key={ann.id}
                  className={`p-5 rounded-3xl border shadow-xs space-y-2 ${
                    ann.priority === 'pinned'
                      ? 'bg-amber-50/50 border-[#B69A69]'
                      : 'bg-white border-[#E8E1D5]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-serif tracking-widest text-[#B69A69] text-[10px] font-semibold uppercase">
                      {ann.priority === 'pinned' ? 'Pinned Announcement' : 'Wedding Broadcast'}
                    </span>
                    <span className="text-[10px] text-[#81796D]">
                      {new Date(ann.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <h4 className="font-serif text-lg font-semibold text-[#282622]">{ann.title}</h4>
                  <p className="text-xs text-[#81796D] leading-relaxed whitespace-pre-line">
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
            <div className="p-5 bg-white rounded-3xl border border-[#E8E1D5] shadow-xs space-y-2">
              <span className="font-serif tracking-widest text-[#B69A69] text-[10px] font-semibold uppercase block">
                Household Attendance Roster
              </span>
              <h3 className="font-serif text-2xl font-semibold text-[#282622]">
                {effectiveGuest.primaryName}
              </h3>
              <p className="text-xs text-[#81796D]">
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
                    className="p-5 bg-white rounded-3xl border border-[#E8E1D5] shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-serif text-lg font-semibold text-[#282622]">
                          {evt.name}
                        </h4>
                        <p className="text-xs text-[#81796D]">
                          {evt.startTime} · {evt.venueName}
                        </p>
                      </div>

                      <span
                        className={`text-[10px] font-semibold px-2.5 py-1 rounded-md border ${
                          rsvp?.status === 'attending'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : rsvp?.status === 'not_attending'
                            ? 'bg-red-50 text-red-800 border-red-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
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
                      <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5] space-y-1.5 text-xs">
                        <p className="text-[10px] uppercase tracking-wider text-[#81796D] font-medium">
                          Registered Attendees:
                        </p>
                        {rsvp.attendees.map((att, i) => (
                          <div key={i} className="flex items-center justify-between">
                            <span className="font-medium text-[#282622]">{att.name}</span>
                            <span className="text-[#81796D] text-[11px]">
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
                        className="w-full py-2 bg-[#FAF8F3] hover:bg-[#F2EDE3] border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#282622] transition-colors"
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
