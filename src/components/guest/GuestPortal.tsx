import { useState, useEffect } from 'react';
import {
  Clock,
  MapPin,
  ExternalLink,
  ChevronRight,
  Shirt,
  ShieldCheck,
  Phone,
  ArrowRight,
  CheckCircle2,
  UserPlus
} from 'lucide-react';
import { Wedding, GuestParty, WeddingEvent } from '../../types/wedding';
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
  const [resolvedWeddingId, setResolvedWeddingId] = useState(weddingId);
  const [wedding, setWedding] = useState<Wedding | undefined>(() => weddingStorage.getWeddingById(weddingId));
  const [guestParties, setGuestParties] = useState<GuestParty[]>(() => weddingStorage.getGuestParties(weddingId));
  const [activeGuest, setActiveGuest] = useState<GuestParty | undefined>(undefined);

  // Verification gate state when opening via real URL (?invite= or ?event=)
  const [isVerified, setIsVerified] = useState<boolean>(isPreviewFromAdmin);
  const [verifyPhone, setVerifyPhone] = useState('');
  const [verifyName, setVerifyName] = useState('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('123456');

  const [activeTab, setActiveTab] = useState<'details' | 'events' | 'announcements' | 'rsvp'>(
    initialEventId ? 'events' : 'details'
  );
  const [rsvpEvent, setRsvpEvent] = useState<WeddingEvent | null>(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState<WeddingEvent | null>(null);

  // Resolve token or eventId across ALL weddings (not just activeWeddingId)
  useEffect(() => {
    const resolveFromServerOrLocal = async () => {
      let targetWeddingId = weddingId;
      let matchedGuest: GuestParty | undefined;
      let matchedEvent: WeddingEvent | undefined;

      if (initialToken) {
        matchedGuest = weddingStorage.getGuestPartyByToken(initialToken);
        if (!matchedGuest) {
          try {
            const res = await fetch(`/api/invite/${encodeURIComponent(initialToken)}`);
            if (res.ok) {
              const data = await res.json();
              matchedGuest = data.guestParty;
            }
          } catch {
            // ignore
          }
        }
        if (matchedGuest) {
          targetWeddingId = matchedGuest.weddingId;
          weddingStorage.updateGuestParty(matchedGuest.id, {
            inviteStatus: matchedGuest.inviteStatus === 'rsvp_completed' ? 'rsvp_completed' : 'viewed',
          });
        }
      }

      if (initialEventId) {
        matchedEvent = weddingStorage.getEventById(initialEventId);
        if (!matchedEvent) {
          try {
            const res = await fetch(`/api/event-link/${encodeURIComponent(initialEventId)}`);
            if (res.ok) {
              const data = await res.json();
              matchedEvent = data.event;
            }
          } catch {
            // ignore
          }
        }
        if (matchedEvent) {
          targetWeddingId = matchedEvent.weddingId;
          setSelectedEventDetail(matchedEvent);
          setActiveTab('events');
        }
      }

      setResolvedWeddingId(targetWeddingId);
      setWedding(weddingStorage.getWeddingById(targetWeddingId));
      const parties = weddingStorage.getGuestParties(targetWeddingId);
      setGuestParties(parties);

      if (matchedGuest) {
        setActiveGuest(matchedGuest);
      } else if (isPreviewFromAdmin && parties.length > 0) {
        setActiveGuest(parties[0]);
      }
    };

    resolveFromServerOrLocal();
  }, [weddingId, initialToken, initialEventId, isPreviewFromAdmin]);

  const loadData = () => {
    setWedding(weddingStorage.getWeddingById(resolvedWeddingId));
    const parties = weddingStorage.getGuestParties(resolvedWeddingId);
    setGuestParties(parties);
    if (activeGuest) {
      const refreshed = parties.find(g => g.id === activeGuest.id);
      if (refreshed) setActiveGuest(refreshed);
    }
  };

  useEffect(() => {
    window.addEventListener('vows_database_change', loadData);
    return () => window.removeEventListener('vows_database_change', loadData);
  }, [resolvedWeddingId, activeGuest?.id]);

  // Verify guest mobile & enter portal
  const handleSendGuestOtp = () => {
    setVerifyError(null);
    const clean = verifyPhone.replace(/\D/g, '');
    if (clean.length < 8) {
      setVerifyError('Please enter your 10-digit mobile number.');
      return;
    }

    if (activeGuest) {
      const expectedClean = activeGuest.phone.replace(/\D/g, '').slice(-8);
      if (!clean.endsWith(expectedClean)) {
        setVerifyError(`Please enter the mobile number registered on this invitation (ending in ${expectedClean.slice(-4)}).`);
        return;
      }
    }
    setOtpSent(true);
  };

  const handleConfirmGuestOtp = () => {
    setVerifyError(null);
    if (otpCode.trim().length < 4) {
      setVerifyError('Enter the verification code.');
      return;
    }

    // If opened via direct event link without a guest token, find or register household
    if (!activeGuest) {
      const existing = weddingStorage.getGuestPartyByPhone(verifyPhone, resolvedWeddingId);
      if (existing) {
        setActiveGuest(existing);
      } else {
        if (!verifyName.trim()) {
          setVerifyError('Please enter your name or family name to RSVP.');
          return;
        }
        const created = weddingStorage.addGuestParty({
          weddingId: resolvedWeddingId,
          primaryName: verifyName.trim(),
          phone: verifyPhone.trim(),
          maxAttendees: 4,
          notes: 'Registered via direct event invitation link',
          inviteStatus: 'viewed',
          invitedEventIds: initialEventId
            ? [initialEventId]
            : weddingStorage.getEvents(resolvedWeddingId).map(e => e.id),
        });
        setActiveGuest(created);
      }
    }

    setIsVerified(true);
  };

  const handleDemoBypass = () => {
    if (!activeGuest) {
      const parties = weddingStorage.getGuestParties(resolvedWeddingId);
      if (parties.length > 0) {
        setActiveGuest(parties[0]);
      } else {
        const created = weddingStorage.addGuestParty({
          weddingId: resolvedWeddingId,
          primaryName: 'Guest Family',
          phone: '+91 98000 11111',
          maxAttendees: 4,
          inviteStatus: 'viewed',
          invitedEventIds: weddingStorage.getEvents(resolvedWeddingId).map(e => e.id),
        });
        setActiveGuest(created);
      }
    }
    setIsVerified(true);
  };

  if (!wedding) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-[#E8E1D5] space-y-4">
          <h2 className="font-serif text-2xl text-[#282622]">Invitation Link Not Found</h2>
          <p className="text-xs text-[#81796D]">
            This wedding invitation link may have been revoked or expired. Please contact the couple or family coordinator for an updated link.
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

  // Gate: Guest Invitation Verification Screen (Step 1–6 of §8)
  if (!isVerified || !activeGuest) {
    const targetEvent = initialEventId ? weddingStorage.getEventById(initialEventId) : null;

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
                  {wedding.location} · {new Date(wedding.weddingDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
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
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700">
                {verifyError}
              </div>
            )}

            {!otpSent ? (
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
                    {activeGuest
                      ? `Confirm Mobile Number (ending in ${activeGuest.phone.replace(/\D/g, '').slice(-4)})`
                      : 'Enter Your Mobile Number to Continue'}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#81796D] absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      value={verifyPhone}
                      onChange={e => setVerifyPhone(e.target.value)}
                      placeholder={activeGuest ? activeGuest.phone : '+91 98200 45678'}
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSendGuestOtp}
                  className="w-full py-3 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center justify-center gap-2"
                >
                  <span>Verify Invitation & View Details</span>
                  <ArrowRight className="w-4 h-4 text-[#B69A69]" />
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-center text-[#81796D]">
                  Enter OTP sent to <strong className="text-[#282622]">{verifyPhone}</strong> (Demo OTP: 123456)
                </p>
                <input
                  type="text"
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value)}
                  className="w-full text-center tracking-[0.5em] py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-base font-semibold text-[#282622] outline-none"
                />
                <button
                  type="button"
                  onClick={handleConfirmGuestOtp}
                  className="w-full py-3 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#83977B]" />
                  <span>Enter Wedding Portal</span>
                </button>
              </div>
            )}

            {/* Demo Preview Shortcut */}
            <div className="pt-3 border-t border-[#E8E1D5] flex items-center justify-between text-[11px] text-[#81796D]">
              <button
                type="button"
                onClick={handleDemoBypass}
                className="text-[#B69A69] font-medium hover:underline flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Demo Mode: Verify Instantly</span>
              </button>

              {onExitGuestView && (
                <button
                  type="button"
                  onClick={onExitGuestView}
                  className="text-[#81796D] hover:text-[#282622] underline"
                >
                  Exit
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Filter events ONLY to those this guest household is invited to
  const allEvents = weddingStorage.getEvents(wedding.id);
  const invitedEvents = allEvents.filter(
    e => e.isPublished && (activeGuest.invitedEventIds.includes(e.id) || e.id === initialEventId)
  );
  const rsvps = weddingStorage.getRSVPs(wedding.id);
  const announcements = weddingStorage.getAnnouncements(wedding.id).filter(a => a.isPublished);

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
                    <p className="font-semibold text-[#282622] truncate mt-0.5">{selectedEventDetail.venueName}</p>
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
                      <span className="font-serif text-sm font-semibold text-[#282622]">Dress Code & Palette</span>
                    </div>
                    <p className="text-xs text-[#81796D] leading-relaxed">{selectedEventDetail.dressCode}</p>
                  </div>
                )}

                {weddingStorage.getSections(selectedEventDetail.id).map(sec => (
                  <div key={sec.id} className="p-4 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-1 text-xs">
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
              <h3 className="font-serif text-2xl font-semibold text-[#282622]">
                {activeGuest.primaryName}
              </h3>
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
          onSubmitted={() => {
            loadData();
          }}
        />
      )}
    </div>
  );
}
