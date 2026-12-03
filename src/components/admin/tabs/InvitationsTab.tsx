import { useState } from 'react';
import {
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Shield,
  Users,
  Smartphone,
  Share2,
  Plus,
  Link2,
  Calendar
} from 'lucide-react';
import { Wedding, GuestParty, UserRole, FamilySide } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface InvitationsTabProps {
  wedding: Wedding;
  onOpenGuestPortal?: (token: string, eventId?: string) => void;
  onOpenEventLink?: (eventId: string) => void;
}

export function InvitationsTab({
  wedding,
  onOpenGuestPortal,
  onOpenEventLink,
}: InvitationsTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<'guests' | 'events' | 'admins'>('guests');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  const guestParties = weddingStorage.getGuestParties(wedding.id);
  const events = weddingStorage.getEvents(wedding.id);
  const adminInvitations = weddingStorage.getAdminInvitations(wedding.id);

  // Create Guest Invitation Link Form
  const [isCreatingGuestInvite, setIsCreatingGuestInvite] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [maxAttendees, setMaxAttendees] = useState(2);
  const [guestNotes, setGuestNotes] = useState('');
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(events.map(e => e.id));
  const [newlyCreatedGuest, setNewlyCreatedGuest] = useState<GuestParty | null>(null);

  // Admin Invitation Form
  const [isCreatingAdminInvite, setIsCreatingAdminInvite] = useState(false);
  const [inviteeName, setInviteeName] = useState('');
  const [inviteePhone, setInviteePhone] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const [side, setSide] = useState<FamilySide>('bride');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(id);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const buildGuestUrl = (token: string, eventId?: string) => {
    const base = window.location.origin;
    return eventId
      ? `${base}/?invite=${encodeURIComponent(token)}&event=${encodeURIComponent(eventId)}`
      : `${base}/?invite=${encodeURIComponent(token)}`;
  };

  const buildEventUrl = (eventId: string) => {
    return `${window.location.origin}/?event=${encodeURIComponent(eventId)}`;
  };

  const handleCreateGuestInvitation = async () => {
    if (!guestName.trim() || !guestPhone.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      const created = await weddingStorage.addGuestParty({
        weddingId: wedding.id,
        primaryName: guestName.trim(),
        phone: guestPhone.trim(),
        maxAttendees: Math.max(1, maxAttendees),
        notes: guestNotes.trim(),
        inviteStatus: 'sent',
        invitedEventIds: selectedEventIds.length > 0 ? selectedEventIds : events.map(e => e.id),
      });

      setNewlyCreatedGuest(created);
      setGuestName('');
      setGuestPhone('');
      setMaxAttendees(2);
      setGuestNotes('');
      setIsCreatingGuestInvite(false);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to generate guest invitation link.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAdminInvite = async () => {
    if (!inviteeName.trim() || !inviteePhone.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await weddingStorage.createAdminInvitation({
        weddingId: wedding.id,
        inviteeName: inviteeName.trim(),
        phone: inviteePhone.trim(),
        role,
        side,
      });

      setInviteeName('');
      setInviteePhone('');
      setIsCreatingAdminInvite(false);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to generate admin invitation link.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeAdminInvite = async (id: string) => {
    setActionError(null);
    try {
      await weddingStorage.revokeAdminInvitation(id);
      setConfirmRevokeId(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to revoke admin invitation.');
    }
  };

  const handleRegenerateGuestToken = async (guestId: string) => {
    setActionError(null);
    try {
      const updated = await weddingStorage.updateGuestParty(guestId, { regenerateToken: true });
      if (updated) {
        setNewlyCreatedGuest(updated);
      }
    } catch (err: any) {
      setActionError(err?.message || 'Failed to regenerate guest token.');
    }
  };

  const generateWhatsAppHref = (guest: GuestParty) => {
    const inviteLink = buildGuestUrl(guest.invitationToken);
    const text = `Namaste ${guest.primaryName}!\n\nYou are cordially invited to celebrate ${wedding.title} at ${wedding.location}.\n\nView event details, schedules, and submit your RSVP & food preferences through your personal invitation link:\n${inviteLink}\n\nWith warm regards,\n${wedding.brideName} & ${wedding.groomName}`;
    return `https://api.whatsapp.com/send?phone=${guest.phone.replace(/\D/g, '')}&text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E1D5]">
        <div>
          <h3 className="font-serif text-2xl text-[#282622] font-semibold">Invitations & Shareable Links</h3>
          <p className="text-xs text-[#81796D]">
            Generate unique working links for guest households, individual wedding functions, and family admins.
          </p>
        </div>

        {/* Sub-Tab Selector */}
        <div className="inline-flex p-1 bg-white rounded-xl border border-[#E8E1D5] shadow-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('guests')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'guests'
                ? 'bg-[#282622] text-[#FAF8F3]'
                : 'text-[#81796D] hover:text-[#282622]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Guest Links ({guestParties.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('events')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'events'
                ? 'bg-[#282622] text-[#FAF8F3]'
                : 'text-[#81796D] hover:text-[#282622]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Event Links ({events.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('admins')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'admins'
                ? 'bg-[#282622] text-[#FAF8F3]'
                : 'text-[#81796D] hover:text-[#282622]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin Links ({adminInvitations.length})</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* ================= GUEST INVITATIONS ================= */}
      {activeSubTab === 'guests' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF8F3] p-4 rounded-xl border border-[#E8E1D5]">
            <div className="flex items-start gap-3 text-xs text-[#81796D]">
              <Smartphone className="w-5 h-5 text-[#B69A69] shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[#282622]">Personalized Guest & Event Invitation Links</p>
                <p className="leading-relaxed mt-0.5">
                  Generate a bespoke link for any guest or family. Each link opens their personalized digital invitation, verifies their mobile number, and collects event-by-event RSVPs.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedEventIds(events.map(e => e.id));
                setIsCreatingGuestInvite(true);
              }}
              className="py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-xs whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-4 h-4 text-[#B69A69]" />
              <span>Generate Guest Link</span>
            </button>
          </div>

          {/* Newly Created Guest Banner */}
          {newlyCreatedGuest && (
            <div className="p-4 bg-emerald-50/70 border border-[#83977B] rounded-2xl space-y-2 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#282622]">
                  Link generated for {newlyCreatedGuest.primaryName}
                </span>
                <button
                  type="button"
                  onClick={() => setNewlyCreatedGuest(null)}
                  className="text-xs text-[#81796D] hover:text-[#282622]"
                >
                  Dismiss
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <code className="flex-1 bg-white px-3 py-2 rounded-lg border border-[#E8E1D5] text-xs font-mono text-[#282622] truncate">
                  {buildGuestUrl(newlyCreatedGuest.invitationToken)}
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(buildGuestUrl(newlyCreatedGuest.invitationToken), 'new_guest')}
                  className="px-3 py-2 bg-white border border-[#E8E1D5] rounded-lg text-xs font-medium text-[#282622] hover:border-[#B69A69]"
                >
                  {copiedToken === 'new_guest' ? 'Copied!' : 'Copy URL'}
                </button>
                {onOpenGuestPortal && (
                  <button
                    type="button"
                    onClick={() => onOpenGuestPortal(newlyCreatedGuest.invitationToken)}
                    className="px-3 py-2 bg-[#282622] text-[#FAF8F3] rounded-lg text-xs font-medium flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#B69A69]" />
                    <span>Open Link Now</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Create Guest Link Form */}
          {isCreatingGuestInvite && (
            <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
                <h4 className="font-serif text-xl font-semibold text-[#282622]">
                  Generate Personalized Guest Invitation Link
                </h4>
                <span className="text-xs text-[#81796D]">Unique Token</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Guest / Household Name *</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={e => setGuestName(e.target.value)}
                    placeholder="e.g. The Malhotra Family"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={e => setGuestPhone(e.target.value)}
                    placeholder="+91 98200 12345"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Max Allowed Guests</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={maxAttendees}
                    onChange={e => setMaxAttendees(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-medium text-[#81796D] mb-2 uppercase tracking-wider text-[11px]">
                    Select Functions This Guest Is Invited To
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {events.map(evt => {
                      const isSelected = selectedEventIds.includes(evt.id);
                      return (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() =>
                            setSelectedEventIds(prev =>
                              isSelected ? prev.filter(id => id !== evt.id) : [...prev, evt.id]
                            )
                          }
                          className={`p-2.5 rounded-xl border text-left text-xs transition-colors flex items-center justify-between ${
                            isSelected
                              ? 'bg-[#FAF8F3] border-[#B69A69] font-medium text-[#282622]'
                              : 'bg-white border-[#E8E1D5] text-[#81796D]'
                          }`}
                        >
                          <span className="truncate">{evt.name}</span>
                          <span
                            className={`w-4 h-4 rounded-sm border flex items-center justify-center text-[10px] shrink-0 ${
                              isSelected ? 'bg-[#B69A69] text-white border-[#B69A69]' : 'border-[#E8E1D5]'
                            }`}
                          >
                            {isSelected ? '✓' : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E1D5]">
                <button
                  type="button"
                  onClick={() => setIsCreatingGuestInvite(false)}
                  className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateGuestInvitation}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] disabled:opacity-60 rounded-xl text-xs font-medium flex items-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5 text-[#B69A69]" />
                  <span>{isSubmitting ? 'Creating...' : 'Create & Generate Link'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Guest Invitations Table */}
          <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F3] text-[#81796D] border-b border-[#E8E1D5] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Guest Household</th>
                    <th className="py-3 px-4 font-medium">Invitation Link</th>
                    <th className="py-3 px-4 font-medium">Invited Events</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E1D5]">
                  {guestParties.map(guest => {
                    const fullLink = buildGuestUrl(guest.invitationToken);
                    return (
                      <tr key={guest.id} className="hover:bg-[#FAF8F3]/50 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-[#282622]">
                          <p className="font-serif text-sm font-semibold">{guest.primaryName}</p>
                          <p className="text-[11px] text-[#81796D] font-mono tabular-nums">
                            {guest.phone} · Max {guest.maxAttendees}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#282622]">
                          <div className="flex items-center gap-1.5 max-w-[220px]">
                            <span className="bg-[#FAF8F3] px-2 py-1 rounded-md border border-[#E8E1D5] truncate">
                              /?invite={guest.invitationToken}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-[#81796D]">
                          {guest.invitedEventIds.length} of {events.length} Functions
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              guest.inviteStatus === 'rsvp_completed'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : guest.inviteStatus === 'viewed'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {guest.inviteStatus === 'rsvp_completed'
                              ? 'RSVP Submitted'
                              : guest.inviteStatus === 'viewed'
                              ? 'Portal Opened'
                              : 'Ready to Send'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <a
                              href={generateWhatsAppHref(guest)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 bg-[#83977B] text-white hover:bg-[#6e8267] rounded-lg text-[11px] font-medium transition-colors inline-flex items-center gap-1"
                              title="Send personalized invite via WhatsApp"
                            >
                              <Share2 className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => copyToClipboard(fullLink, guest.id)}
                              className="px-2 py-1 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-[11px] font-medium text-[#282622] transition-colors inline-flex items-center gap-1"
                              title="Copy working guest link"
                            >
                              {copiedToken === guest.id ? (
                                <Check className="w-3 h-3 text-[#83977B]" />
                              ) : (
                                <Copy className="w-3 h-3 text-[#81796D]" />
                              )}
                              <span>{copiedToken === guest.id ? 'Copied' : 'Copy'}</span>
                            </button>

                            {onOpenGuestPortal && (
                              <button
                                type="button"
                                onClick={() => onOpenGuestPortal(guest.invitationToken)}
                                className="px-2.5 py-1 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-lg text-[11px] font-medium transition-colors inline-flex items-center gap-1"
                                title="Open this actual guest link"
                              >
                                <ExternalLink className="w-3 h-3 text-[#B69A69]" />
                                <span>Open Link</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRegenerateGuestToken(guest.id)}
                              className="p-1 text-[#81796D] hover:text-[#282622]"
                              title="Regenerate token (invalidates old link)"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= DIRECT EVENT LINKS ================= */}
      {activeSubTab === 'events' && (
        <div className="space-y-4">
          <div className="bg-[#FAF8F3] p-4 rounded-xl border border-[#E8E1D5] text-xs text-[#81796D]">
            <p className="font-medium text-[#282622]">Direct Function & Event Links</p>
            <p className="mt-0.5 leading-relaxed">
              Every wedding function has its own direct shareable link. Guests opening an event link can verify their mobile number (or register their household if open) to view the schedule, venue map, dress code, and submit their RSVP for that event.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map(evt => {
              const eventUrl = buildEventUrl(evt.id);
              return (
                <div
                  key={evt.id}
                  className="bg-white p-5 rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={evt.coverImage}
                      alt={evt.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-[#E8E1D5]"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-[#B69A69]">
                        {evt.type}
                      </span>
                      <h4 className="font-serif text-lg font-semibold text-[#282622] truncate">
                        {evt.name}
                      </h4>
                      <p className="text-xs text-[#81796D] truncate">
                        {new Date(evt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · {evt.startTime} · {evt.venueName}
                      </p>
                    </div>
                  </div>

                  <div className="p-2.5 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5] flex items-center justify-between gap-2">
                    <code className="text-[11px] font-mono text-[#282622] truncate">
                      {eventUrl}
                    </code>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(eventUrl, `evt_${evt.id}`)}
                      className="flex-1 py-2 px-3 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-xl text-xs font-medium text-[#282622] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      {copiedToken === `evt_${evt.id}` ? (
                        <Check className="w-3.5 h-3.5 text-[#83977B]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#81796D]" />
                      )}
                      <span>{copiedToken === `evt_${evt.id}` ? 'Link Copied' : 'Copy Event Link'}</span>
                    </button>

                    {onOpenEventLink && (
                      <button
                        type="button"
                        onClick={() => onOpenEventLink(evt.id)}
                        className="flex-1 py-2 px-3 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#B69A69]" />
                        <span>Open Event Link</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= ADMIN INVITATIONS ================= */}
      {activeSubTab === 'admins' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#81796D]">
              Admin invitation links expire after 14 days and bind to specific authenticated phone numbers.
            </p>

            <button
              type="button"
              onClick={() => setIsCreatingAdminInvite(true)}
              className="py-2 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-[#B69A69]" />
              <span>Create Admin Link</span>
            </button>
          </div>

          {isCreatingAdminInvite && (
            <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
              <h4 className="font-serif text-xl font-semibold text-[#282622]">Generate Admin Invitation Token</h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Invitee Name *</label>
                  <input
                    type="text"
                    value={inviteeName}
                    onChange={e => setInviteeName(e.target.value)}
                    placeholder="e.g. Vikram Singhania"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Target Mobile *</label>
                  <input
                    type="tel"
                    value={inviteePhone}
                    onChange={e => setInviteePhone(e.target.value)}
                    placeholder="+91 98111 22334"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Assigned Role</label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  >
                    <option value="admin">Administrator</option>
                    <option value="owner">Co-Owner</option>
                    <option value="event_manager">Event Manager</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Family Side</label>
                  <select
                    value={side}
                    onChange={e => setSide(e.target.value as FamilySide)}
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  >
                    <option value="bride">Bride's Family</option>
                    <option value="groom">Groom's Family</option>
                    <option value="joint">Joint</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E1D5]">
                <button
                  type="button"
                  onClick={() => setIsCreatingAdminInvite(false)}
                  className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateAdminInvite}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] disabled:opacity-60 rounded-xl text-xs font-medium"
                >
                  {isSubmitting ? 'Generating...' : 'Generate Link'}
                </button>
              </div>
            </div>
          )}

          {/* Admin Invitations Table */}
          <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F3] text-[#81796D] border-b border-[#E8E1D5] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Invited Administrator</th>
                    <th className="py-3 px-4 font-medium">Authorized Phone</th>
                    <th className="py-3 px-4 font-medium">Role / Side</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E1D5]">
                  {adminInvitations.map(inv => {
                    const fullLink = `${window.location.origin}/?admin_invite=${inv.token}`;
                    const isConfirming = confirmRevokeId === inv.id;
                    return (
                      <tr key={inv.id} className="hover:bg-[#FAF8F3]/50 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-[#282622]">
                          <p className="font-serif text-sm font-semibold">{inv.inviteeName}</p>
                          <p className="text-[10px] text-[#81796D]">Created {new Date(inv.createdAt).toLocaleDateString()}</p>
                        </td>

                        <td className="py-3.5 px-4 text-[#81796D] font-mono tabular-nums">
                          {inv.phone}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="capitalize font-semibold text-[#282622]">{inv.role}</span>
                          <span className="text-[#81796D]"> ({inv.side})</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              inv.status === 'accepted'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : inv.status === 'revoked'
                                ? 'bg-red-50 text-red-800 border-red-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {inv.status.toUpperCase()}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(fullLink, inv.id)}
                            className="px-2 py-1 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-[11px] font-medium text-[#282622] transition-colors inline-flex items-center gap-1"
                          >
                            {copiedToken === inv.id ? <Check className="w-3 h-3 text-[#83977B]" /> : <Copy className="w-3 h-3 text-[#81796D]" />}
                            <span>{copiedToken === inv.id ? 'Copied' : 'Copy Link'}</span>
                          </button>

                          {inv.status === 'pending' &&
                            (isConfirming ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleRevokeAdminInvite(inv.id)}
                                  className="px-2 py-1 bg-red-600 text-white rounded-lg text-[11px] font-medium"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRevokeId(null)}
                                  className="px-2 py-1 border border-[#E8E1D5] rounded-lg text-[11px]"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRevokeId(inv.id)}
                                className="px-2 py-1 text-red-700 hover:bg-red-50 border border-red-200 rounded-lg text-[11px] font-medium transition-colors"
                              >
                                Revoke
                              </button>
                            ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
