import { useState, useEffect } from 'react';
import {
  Clock,
  MapPin,
  ExternalLink,
  ChevronRight,
  Shirt,
  Phone,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  Wedding,
  GuestParty,
  WeddingEvent,
  EventSection,
  Announcement,
  EventRSVP,
} from '../../types/wedding';
import { weddingStorage } from '../../services/storage';
import { GuestRSVPModal } from './GuestRSVPModal';

interface GuestPortalProps {
  weddingId: string;
  initialToken?: string;
  initialEventId?: string;
  isPreviewFromAdmin?: boolean;
  onExitGuestView?: () => void;
}

export function GuestPortal({
  weddingId,
  initialToken,
  initialEventId,
  isPreviewFromAdmin = false,
  onExitGuestView,
}: GuestPortalProps) {
  const [loadingPortal, setLoadingPortal] = useState(!isPreviewFromAdmin && Boolean(initialToken || initialEventId));
  const [wedding, setWedding] = useState<Wedding | undefined>(() =>
    isPreviewFromAdmin ? weddingStorage.getWeddingById(weddingId) : undefined
  );
  const [guestParties, setGuestParties] = useState<GuestParty[]>(() =>
    isPreviewFromAdmin ? weddingStorage.getGuestParties(weddingId) : []
  );
  const [activeGuest, setActiveGuest] = useState<GuestParty | undefined>(undefined);
  const [portalEvents, setPortalEvents] = useState<WeddingEvent[]>(() =>
    isPreviewFromAdmin ? weddingStorage.getEvents(weddingId) : []
  );
  const [portalSections, setPortalSections] = useState<EventSection[]>([]);
  const [portalAnnouncements, setPortalAnnouncements] = useState<Announcement[]>(() =>
    isPreviewFromAdmin ? weddingStorage.getAnnouncements(weddingId).filter(a => a.isPublished) : []
  );
  const [portalRsvps, setPortalRsvps] = useState<EventRSVP[]>(() =>
    isPreviewFromAdmin ? weddingStorage.getRSVPs(weddingId) : []
  );
  const [phoneLast4Hint, setPhoneLast4Hint] = useState<string>('');

  // 1-step phone confirmation gate (No SMS OTP)
  const [isVerified, setIsVerified] = useState<boolean>(isPreviewFromAdmin);
  const [verifyPhone, setVerifyPhone] = useState('');
  const [verifyName, setVerifyName] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'details' | 'events' | 'announcements' | 'rsvp'>(
    initialEventId ? 'events' : 'details'
  );
  const [rsvpEvent, setRsvpEvent] = useState<WeddingEvent | null>(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState<WeddingEvent | null>(null);

  useEffect(() => {
    let active = true;

    const hydratePortal = async () => {
      if (isPreviewFromAdmin) {
        const w = weddingStorage.getWeddingById(weddingId);
        const parties = weddingStorage.getGuestParties(weddingId);
        const evts = weddingStorage.getEvents(weddingId);
        const anns = weddingStorage.getAnnouncements(weddingId).filter(a => a.isPublished);
        const rsvpList = weddingStorage.getRSVPs(weddingId);

        setWedding(w);
        setGuestParties(parties);
        setPortalEvents(evts);
        setPortalAnnouncements(anns);
        setPortalRsvps(rsvpList);
        setIsVerified(true);

        if (initialToken) {
          setActiveGuest(parties.find(g => g.invitationToken === initialToken) || parties[0]);
        } else if (parties.length > 0) {
          setActiveGuest(parties[0]);
        }

        if (initialEventId) {
          const matchedEvt = evts.find(e => e.id === initialEventId);
          if (matchedEvt) {
            setSelectedEventDetail(matchedEvt);
            setActiveTab('events');
          }
        }
        setLoadingPortal(false);
        return;
      }

      setLoadingPortal(true);
      setVerifyError(null);

      try {
        if (initialToken) {
          const bundle = await weddingStorage.fetchInviteByToken(initialToken);
          if (!active) return;
          setWedding(bundle.wedding);
          setActiveGuest(bundle.guestParty);
          setPortalEvents(bundle.events);
          setPortalSections(bundle.sections);
          setPortalAnnouncements(bundle.announcements);
          setPortalRsvps(bundle.rsvps);
          setPhoneLast4Hint(bundle.phoneLast4 || '');
          if (initialEventId) {
            const matchedEvt = bundle.events.find(e => e.id === initialEventId);
            if (matchedEvt) {
              setSelectedEventDetail(matchedEvt);
              setActiveTab('events');
            }
          }
        } else if (initialEventId) {
          const bundle = await weddingStorage.fetchEventLink(initialEventId);
          if (!active) return;
          setWedding(bundle.wedding);
          setPortalEvents([bundle.event]);
          setPortalSections(bundle.sections);
          setPortalAnnouncements(bundle.announcements);
          setSelectedEventDetail(bundle.event);
          setActiveTab('events');
        }
      } catch (err: any) {
        if (!active) return;
        setVerifyError(err?.message || 'Invitation link not found or expired');
      } finally {
        if (active) setLoadingPortal(false);
      }
    };

    hydratePortal();
    return () => {
      active = false;
    };
  }, [weddingId, initialToken, initialEventId, isPreviewFromAdmin]);

  // Sync admin preview updates from storage
  useEffect(() => {
    if (!isPreviewFromAdmin) return;
    const syncPreview = () => {
      setWedding(weddingStorage.getWeddingById(weddingId));
      const parties = weddingStorage.getGuestParties(weddingId);
      setGuestParties(parties);
      setPortalEvents(weddingStorage.getEvents(weddingId));
      setPortalAnnouncements(weddingStorage.getAnnouncements(weddingId).filter(a => a.isPublished));
      setPortalRsvps(weddingStorage.getRSVPs(weddingId));
      if (activeGuest) {
        const refreshed = parties.find(g => g.id === activeGuest.id);
        if (refreshed) setActiveGuest(refreshed);
      }
    };
    window.addEventListener('vows_database_change', syncPreview);
    return () => window.removeEventListener('vows_database_change', syncPreview);
  }, [isPreviewFromAdmin, weddingId, activeGuest?.id]);

  // 1-step confirmation without Phone OTP
  const handleConfirmInvitation = async () => {
    setVerifyError(null);
    const clean = verifyPhone.replace(/\D/g, '');
    if (clean.length < 4) {
      setVerifyError('Please enter your registered mobile number.');
      return;
    }

    setVerifyLoading(true);
    try {
      if (initialToken) {
        const bundle = await weddingStorage.verifyInviteToken(initialToken, verifyPhone);
        setWedding(bundle.wedding);
        setActiveGuest(bundle.guestParty);
        setPortalEvents(bundle.events);
        setPortalSections(bundle.sections);
        setPortalAnnouncements(bundle.announcements);
        setPortalRsvps(bundle.rsvps);
        setIsVerified(true);
      } else if (initialEventId) {
        if (!verifyName.trim()) {
          setVerifyError('Please enter your name or family name to continue.');
          setVerifyLoading(false);
          return;
        }
        const bundle = await weddingStorage.registerGuestForEventLink(
          initialEventId,
          verifyName.trim(),
          verifyPhone.trim()
        );
        setWedding(bundle.wedding);
        setActiveGuest(bundle.guestParty);
        setPortalEvents(bundle.events);
        setPortalSections(bundle.sections);
        setPortalAnnouncements(bundle.announcements);
        setPortalRsvps(bundle.rsvps);
        setIsVerified(true);
      }
    } catch (err: any) {
      setVerifyError(err?.message || 'Could not confirm your invitation.');
    } finally {
      setVerifyLoading(false);
    }
  };

  if (loadingPortal) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
        <div className="space-y-2">
          <p className="font-serif text-xl text-[#282622]">Opening Your Invitation...</p>
          <p className="text-xs text-[#81796D]">Fetching celebration schedule and RSVP details</p>
        </div>
      </div>
    );
  }

  if (!wedding) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-[#E8E1D5] space-y-4">
          <h2 className="font-serif text-2xl text-[#282622]">
            {isPreviewFromAdmin ? 'No Wedding Selected' : 'Invitation Link Not Found'}
          </h2>
          <p className="text-xs text-[#81796D]">
            {verifyError ||
              'This wedding invitation link may have been revoked or expired. Please contact the couple or family coordinator for an updated link.'}
          </p>
          {onExitGuestView && (
            <button
              type="button"
              onClick={onExitGuestView}
              className="px-4 py-2 bg-[#282622] text-white rounded-xl text-xs"
            >
              Return Home
            </button>
          )}
        </div>
      </div>
    );
  }

  if (isPreviewFromAdmin && !activeGuest) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-[#E8E1D5] space-y-4">
          <h2 className="font-serif text-2xl text-[#282622]">No Guest Households Yet</h2>
          <p className="text-xs text-[#81796D]">
            Add a guest household in People &amp; Access or Invitations &amp; Links first to preview the personalized guest portal.
          </p>
          {onExitGuestView && (
            <button
              type="button"
              onClick={onExitGuestView}
              className="px-4 py-2 bg-[#282622] text-white rounded-xl text-xs"
            >
              &larr; Back to Admin Suite
            </button>
          )}
        </div>
      </div>
    );
  }

  // Gate: 1-step Guest Invitation Confirmation (No Phone OTP)
  if (!isVerified || !activeGuest) {
    const targetEvent = initialEventId ? portalEvents.find(e => e.id === initialEventId) : null;

    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8E1D5] shadow-xl overflow-hidden">
          <div className="relative aspect-[16/10] bg-[#F2EDE3]">
            <img
              src={targetEvent?.coverImage || wedding.coverImage}
              alt={wedding.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-6 text-white text-center">
              <span className="font-serif italic text-xs tracking-widest text-[#FAF8F3]/90">
                You Are Cordially Invited
              </span>
              <h1 className="font-serif text-3xl text-white font-normal mt-1">
                {wedding.brideName} & {wedding.groomName}
              </h1>
              {targetEvent ? (
                <p className="text-xs text-[#B69A69] mt-1 font-medium">
                  {targetEvent.name} · {targetEvent.startTime}
                </p>
              ) : (
                <p className="text-xs text-white/80 mt-1">
                  {wedding.location} ·{' '}
                  {new Date(wedding.weddingDate).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              )}
            </div>
          </div>

          <div className="p-6 space-y-4 text-xs">
            {activeGuest && (
              <div className="text-center pb-3 border-b border-[#E8E1D5]">
                <p className="text-[11px] uppercase tracking-wider text-[#B69A69] font-semibold">
                  Personal Invitation For
                </p>
                <p className="font-serif text-xl text-[#282622] font-semibold mt-0.5">
                  {activeGuest.primaryName}
                </p>
              </div>
            )}

            {verifyError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{verifyError}</span>
              </div>
            )}

            <div className="space-y-3">
              {!activeGuest && (
                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Your Name / Family Name</label>
                  <input
                    type="text"
                    value={verifyName}
                    onChange={e => setVerifyName(e.target.value)}
                    placeholder="e.g. Aarav & Tanvi Kapoor"
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block font-medium text-[#81796D] mb-1">
                  {activeGuest && phoneLast4Hint
                    ? `Confirm Your Mobile Number (ending in ${phoneLast4Hint})`
                    : 'Enter Your Mobile Number to Open Invitation'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#81796D] absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    value={verifyPhone}
                    onChange={e => setVerifyPhone(e.target.value)}
                    placeholder="+91 98200 45678"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] outline-none"
                    onKeyDown={e => e.key === 'Enter' && handleConfirmInvitation()}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmInvitation}
                disabled={verifyLoading}
                className="w-full py-3 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{verifyLoading ? 'Verifying Invitation...' : 'Open My Wedding Invitation'}</span>
                <ArrowRight className="w-4 h-4 text-[#B69A69]" />
              </button>
            </div>

            {onExitGuestView && (
              <div className="pt-3 border-t border-[#E8E1D5] flex items-center justify-end text-[11px] text-[#81796D]">
                <button
                  type="button"
                  onClick={onExitGuestView}
                  className="text-[#81796D] hover:text-[#282622] underline"
                >
                  Exit
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Filter events ONLY to those this guest household is invited to
  const invitedEvents = portalEvents.filter(
    e => e.isPublished && (activeGuest.invitedEventIds.includes(e.id) || e.id === initialEventId)
  );
  const rsvps = isPreviewFromAdmin ? weddingStorage.getRSVPs(wedding.id) : portalRsvps;
  const announcements = portalAnnouncements.filter(a => a.isPublished);

  const getEventSections = (evtId: string) =>
    isPreviewFromAdmin
      ? weddingStorage.getSections(evtId)
      : portalSections.filter(s => s.eventId === evtId);

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#282622] font-sans pb-16">
      {/* Top Bar */}
      <div className="bg-white border-b border-[#E8E1D5] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-serif tracking-widest text-[#B69A69] font-semibold uppercase text-[11px]">
            VOWS Invitation
          </span>
          <span className="text-[#81796D]">·</span>
          <span className="text-[#282622] font-medium">{activeGuest.primaryName}</span>
          {isPreviewFromAdmin && guestParties.length > 1 && (
            <select
              value={activeGuest.id}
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
            &larr; {isPreviewFromAdmin ? 'Back to Admin Suite' : 'Exit Invitation'}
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
              {activeGuest.primaryName}
            </h2>
            <p className="text-xs text-[#81796D] max-w-md mx-auto leading-relaxed">
              {wedding.story ||
                'We request the honor of your presence and blessings as we celebrate the auspicious union of our lives.'}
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
                    <h3 className="font-serif text-2xl font-normal text-white">{selectedEventDetail.name}</h3>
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
                    <p className="text-xs text-[#81796D] leading-relaxed">{selectedEventDetail.dressCode}</p>
                  </div>
                )}

                {getEventSections(selectedEventDetail.id).map(sec => (
                  <div
                    key={sec.id}
                    className="p-4 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-1 text-xs"
                  >
                    <h4 className="font-serif text-base font-semibold text-[#282622]">{sec.title}</h4>
                    <p className="text-[#81796D] whitespace-pre-line leading-relaxed">{sec.content}</p>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setRsvpEvent(selectedEventDetail)}
                  className="w-full py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors"
                >
                  Submit RSVP for This Event
                </button>
              </div>
            ) : (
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
                        type="button"
                        onClick={() => setSelectedEventDetail(evt)}
                        className="text-xs text-[#81796D] hover:text-[#282622] font-medium"
                      >
                        View Full Schedule &rarr;
                      </button>

                      <button
                        type="button"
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
                      {ann.priority === 'pinned' ? 'Pinned Announcement' : 'Wedding Broadcast'}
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
              <h3 className="font-serif text-2xl font-semibold text-[#282622]">{activeGuest.primaryName}</h3>
              <p className="text-xs text-[#81796D]">
                Manage your attendance and culinary preferences for each celebration. Changes update live for the couple.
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

                    <button
                      type="button"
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
          onSubmitted={savedRsvp => {
            setPortalRsvps(prev => {
              const idx = prev.findIndex(
                r => r.guestPartyId === savedRsvp.guestPartyId && r.eventId === savedRsvp.eventId
              );
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = savedRsvp;
                return next;
              }
              return [...prev, savedRsvp];
            });
            if (isPreviewFromAdmin) {
              setPortalRsvps(weddingStorage.getRSVPs(wedding.id));
            }
          }}
        />
      )}
    </div>
  );
}
