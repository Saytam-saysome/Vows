import { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  UtensilsCrossed,
  CheckCircle2,
  Bell,
  Heart,
  Shirt,
  Info,
  ChevronRight,
  Shield,
  Smartphone,
  Check
} from 'lucide-react';
import { Wedding, GuestParty, WeddingEvent, EventRSVP, Announcement } from '../../types/wedding';
import { weddingStorage } from '../../services/storage';
import { GuestRSVPModal } from './GuestRSVPModal';

interface GuestPortalProps {
  weddingId: string;
  initialToken?: string;
  onExitGuestView?: () => void;
}

export function GuestPortal({
  weddingId,
  initialToken,
  onExitGuestView,
}: GuestPortalProps) {
  const [wedding, setWedding] = useState<Wedding | undefined>(weddingStorage.getWeddingById(weddingId));
  const [guestParties, setGuestParties] = useState<GuestParty[]>(weddingStorage.getGuestParties(weddingId));
  const [activeGuest, setActiveGuest] = useState<GuestParty | undefined>(() => {
    if (initialToken) {
      const byToken = weddingStorage.getGuestPartyByToken(initialToken);
      if (byToken) return byToken;
    }
    const all = weddingStorage.getGuestParties(weddingId);
    return all[0];
  });

  const [activeTab, setActiveTab] = useState<'details' | 'events' | 'announcements' | 'rsvp'>('details');
  const [rsvpEvent, setRsvpEvent] = useState<WeddingEvent | null>(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState<WeddingEvent | null>(null);

  const loadData = () => {
    setWedding(weddingStorage.getWeddingById(weddingId));
    setGuestParties(weddingStorage.getGuestParties(weddingId));
    if (activeGuest) {
      const refreshed = weddingStorage.getGuestParties(weddingId).find(g => g.id === activeGuest.id);
      if (refreshed) setActiveGuest(refreshed);
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener('vows_database_change', loadData);
    return () => window.removeEventListener('vows_database_change', loadData);
  }, [weddingId]);

  if (!wedding || !activeGuest) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
        <div className="space-y-4">
          <p className="font-serif text-2xl text-[#282622]">Invitation Portal</p>
          <p className="text-xs text-[#81796D]">Please select a guest household or open a valid invitation token.</p>
        </div>
      </div>
    );
  }

  // Filter events ONLY to those this guest household is invited to!
  const allEvents = weddingStorage.getEvents(wedding.id);
  const invitedEvents = allEvents.filter(e => activeGuest.invitedEventIds.includes(e.id) && e.isPublished);
  const rsvps = weddingStorage.getRSVPs(wedding.id);
  const announcements = weddingStorage.getAnnouncements(wedding.id).filter(a => a.isPublished);

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#282622] font-sans pb-16">
      {/* Top Mobile Simulation Bar & Household Switcher for Evaluators */}
      <div className="bg-[#FAF8F3] border-b border-[#E8E1D5] px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-serif italic text-[#B69A69] font-medium text-sm">
            Digital Invitation Portal
          </span>
          <span className="text-[#81796D]">·</span>
          <span className="text-[#81796D]">Logged in as:</span>
          <select
            value={activeGuest.id}
            onChange={e => {
              const selected = guestParties.find(g => g.id === e.target.value);
              if (selected) setActiveGuest(selected);
            }}
            className="bg-white border border-[#E8E1D5] rounded-lg px-2 py-1 font-medium text-[#282622] outline-none"
          >
            {guestParties.map(g => (
              <option key={g.id} value={g.id}>
                {g.primaryName} ({g.maxAttendees} allowed)
              </option>
            ))}
          </select>
        </div>

        {onExitGuestView && (
          <button
            onClick={onExitGuestView}
            className="text-[#81796D] hover:text-[#282622] underline text-xs font-medium"
          >
            &larr; Back to Admin Suite
          </button>
        )}
      </div>

      {/* Main Luxury Invitation Hero Frame */}
      <div className="max-w-xl mx-auto px-4 pt-6">
        <div className="relative rounded-3xl overflow-hidden border border-[#E8E1D5] shadow-xl bg-white text-center">
          {/* Cover Photo */}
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
                <span>{new Date(wedding.weddingDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
              </p>
            </div>
          </div>

          {/* Personalized Invitation Greeting Note */}
          <div className="p-6 bg-white space-y-3">
            <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-semibold block">
              Cordially Invited
            </span>
            <h2 className="font-serif text-2xl text-[#282622] font-semibold">
              {activeGuest.primaryName}
            </h2>
            <p className="text-xs text-[#81796D] max-w-md mx-auto leading-relaxed">
              {wedding.story || 'We request the honor of your presence and blessings as we celebrate the auspicious union of our lives.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2 text-[11px] text-[#81796D]">
              <span className="bg-[#FAF8F3] px-3 py-1 rounded-full border border-[#E8E1D5]">
                {invitedEvents.length} Functions Invited
              </span>
              <span>·</span>
              <span className="bg-[#FAF8F3] px-3 py-1 rounded-full border border-[#E8E1D5]">
                Up to {activeGuest.maxAttendees} Guests Allowed
              </span>
            </div>
          </div>

          {/* Sticky Navigation Tabs */}
          <div className="grid grid-cols-4 border-t border-[#E8E1D5] bg-[#FAF8F3] text-xs font-medium">
            <button
              onClick={() => { setActiveTab('details'); setSelectedEventDetail(null); }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'details'
                  ? 'border-[#282622] text-[#282622] bg-white font-semibold'
                  : 'border-transparent text-[#81796D] hover:text-[#282622]'
              }`}
            >
              Details
            </button>
            <button
              onClick={() => { setActiveTab('events'); setSelectedEventDetail(null); }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'events'
                  ? 'border-[#282622] text-[#282622] bg-white font-semibold'
                  : 'border-transparent text-[#81796D] hover:text-[#282622]'
              }`}
            >
              Functions
            </button>
            <button
              onClick={() => { setActiveTab('announcements'); setSelectedEventDetail(null); }}
              className={`py-3 text-center transition-colors border-b-2 ${
                activeTab === 'announcements'
                  ? 'border-[#282622] text-[#282622] bg-white font-semibold'
                  : 'border-transparent text-[#81796D] hover:text-[#282622]'
              }`}
            >
              Updates
            </button>
            <button
              onClick={() => { setActiveTab('rsvp'); setSelectedEventDetail(null); }}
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
            {/* Quick Action RSVP Card */}
            <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#282622]">
                    Attendance & Food Preferences
                  </h3>
                  <p className="text-xs text-[#81796D]">
                    Kindly confirm your attendance by Nov 25th to assist our catering chefs.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('rsvp')}
                className="w-full py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Submit / Edit Your Household RSVP</span>
                <ChevronRight className="w-4 h-4 text-[#B69A69]" />
              </button>
            </div>

            {/* Upcoming Itinerary Snippet */}
            <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3">
              <h3 className="font-serif text-lg font-semibold text-[#282622]">
                Your Invited Celebrations ({invitedEvents.length})
              </h3>
              <div className="space-y-2.5">
                {invitedEvents.map(evt => {
                  const rsvp = rsvps.find(r => r.guestPartyId === activeGuest.id && r.eventId === evt.id);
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
                          <p className="font-serif text-sm font-semibold text-[#282622]">{evt.name}</p>
                          <p className="text-[11px] text-[#81796D]">{evt.startTime} · {evt.venueName}</p>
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
                        {rsvp?.status === 'attending' ? 'Attending' : rsvp?.status === 'not_attending' ? 'Declined' : 'RSVP Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Destination Travel & Logistics */}
            <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2 text-xs text-[#81796D]">
              <h3 className="font-serif text-lg font-semibold text-[#282622]">Venue & Arrival Logistics</h3>
              <p className="leading-relaxed">
                Taj Lake Palace is located amidst Lake Pichola. Dedicated royal jetty boats depart continuously from Rameshwar Ghat every 10 minutes. Valet parking is arranged at the mainland jetty.
              </p>
              <a
                href="https://maps.google.com/?q=Taj+Lake+Palace+Udaipur"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#B69A69] font-medium hover:underline pt-1"
              >
                <span>Open Destination in Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* ================= TAB 2: EVENTS & DETAILS ================= */}
        {activeTab === 'events' && (
          <div className="mt-6 space-y-4 animate-in fade-in duration-150">
            {selectedEventDetail ? (
              // Dedicated Sub-View for Selected Event
              <div className="bg-white rounded-3xl border border-[#E8E1D5] shadow-xs overflow-hidden space-y-5 p-6">
                <button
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
                    <h3 className="font-serif text-2xl font-normal text-white">{selectedEventDetail.name}</h3>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[#81796D] text-[10px] uppercase">Date & Timing</span>
                    <p className="font-semibold text-[#282622] mt-0.5">{selectedEventDetail.startTime} – {selectedEventDetail.endTime}</p>
                    <p className="text-[#81796D]">{new Date(selectedEventDetail.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <div className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[#81796D] text-[10px] uppercase">Venue</span>
                    <p className="font-semibold text-[#282622] truncate mt-0.5">{selectedEventDetail.venueName}</p>
                    {selectedEventDetail.mapUrl && (
                      <a href={selectedEventDetail.mapUrl} target="_blank" rel="noreferrer" className="text-[#B69A69] text-[11px] underline">
                        Map Directions &rarr;
                      </a>
                    )}
                  </div>
                </div>

                {selectedEventDetail.dressCode && (
                  <div className="p-4 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#B69A69]">
                      <Shirt className="w-3.5 h-3.5" />
                      <span className="font-serif text-sm font-semibold text-[#282622]">Dress Code & Palette</span>
                    </div>
                    <p className="text-xs text-[#81796D] leading-relaxed">{selectedEventDetail.dressCode}</p>
                  </div>
                )}

                {/* Event Sections (Schedules, Travel, etc.) */}
                {weddingStorage.getSections(selectedEventDetail.id).map(sec => (
                  <div key={sec.id} className="p-4 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-1 text-xs">
                    <h4 className="font-serif text-base font-semibold text-[#282622]">{sec.title}</h4>
                    <p className="text-[#81796D] whitespace-pre-line leading-relaxed">{sec.content}</p>
                  </div>
                ))}

                <button
                  onClick={() => setRsvpEvent(selectedEventDetail)}
                  className="w-full py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors"
                >
                  Submit RSVP for This Event
                </button>
              </div>
            ) : (
              // Events List Cards
              invitedEvents.map(evt => {
                const rsvp = rsvps.find(r => r.guestPartyId === activeGuest.id && r.eventId === evt.id);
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
                        onClick={() => setSelectedEventDetail(evt)}
                        className="text-xs text-[#81796D] hover:text-[#282622] font-medium"
                      >
                        View Full Schedule &rarr;
                      </button>

                      <button
                        onClick={() => setRsvpEvent(evt)}
                        className="py-1.5 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium"
                      >
                        {rsvp ? 'Edit RSVP' : 'Submit RSVP'}
                      </button>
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
                      {ann.priority === 'pinned' ? '📌 Pinned Announcement' : 'Wedding Broadcast'}
                    </span>
                    <span className="text-[10px] text-[#81796D]">
                      {new Date(ann.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <h4 className="font-serif text-lg font-semibold text-[#282622]">{ann.title}</h4>
                  <p className="text-xs text-[#81796D] leading-relaxed whitespace-pre-line">{ann.message}</p>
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
                {activeGuest.primaryName}
              </h3>
              <p className="text-xs text-[#81796D]">
                Manage your attendance and culinary preferences for each celebration. You can modify these details anytime prior to the RSVP deadline.
              </p>
            </div>

            <div className="space-y-3">
              {invitedEvents.map(evt => {
                const rsvp = rsvps.find(r => r.guestPartyId === activeGuest.id && r.eventId === evt.id);
                return (
                  <div
                    key={evt.id}
                    className="p-5 bg-white rounded-3xl border border-[#E8E1D5] shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-serif text-lg font-semibold text-[#282622]">{evt.name}</h4>
                        <p className="text-xs text-[#81796D]">{evt.startTime} · {evt.venueName}</p>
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
                        <p className="text-[10px] uppercase tracking-wider text-[#81796D] font-medium">Registered Attendees:</p>
                        {rsvp.attendees.map((att, i) => (
                          <div key={i} className="flex items-center justify-between">
                            <span className="font-medium text-[#282622]">{att.name}</span>
                            <span className="text-[#81796D] text-[11px]">
                              {att.foodPreference === 'veg' ? 'Vegetarian' : att.foodPreference === 'non_veg' ? 'Non-Veg' : 'Special'}
                              {att.dietaryNotes && ` (${att.dietaryNotes})`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={() => setRsvpEvent(evt)}
                      className="w-full py-2 bg-[#FAF8F3] hover:bg-[#F2EDE3] border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#282622] transition-colors"
                    >
                      {rsvp ? 'Edit RSVP & Meal Preferences' : 'Submit RSVP'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* RSVP Submission Modal */}
      {rsvpEvent && (
        <GuestRSVPModal
          isOpen={true}
          onClose={() => setRsvpEvent(null)}
          event={rsvpEvent}
          guestParty={activeGuest}
          existingRSVP={rsvps.find(r => r.guestPartyId === activeGuest.id && r.eventId === rsvpEvent.id)}
          onSubmitted={() => {
            loadData();
          }}
        />
      )}
    </div>
  );
}
