import { useState } from 'react';
import {
  Users,
  Shield,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit2,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { Wedding, GuestParty, UserRole, FamilySide } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface PeopleTabProps {
  wedding: Wedding;
  onOpenGuestPreview?: (token: string) => void;
}

export function PeopleTab({ wedding, onOpenGuestPreview }: PeopleTabProps) {
  const [activeCategory, setActiveCategory] = useState<'admins' | 'guests'>('guests');
  const [searchQuery, setSearchQuery] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState<'all' | 'completed' | 'pending'>('all');

  const [confirmDeleteGuestId, setConfirmDeleteGuestId] = useState<string | null>(null);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);
  const [copiedGuestId, setCopiedGuestId] = useState<string | null>(null);

  const members = weddingStorage.getMembers(wedding.id);
  const guests = weddingStorage.getGuestParties(wedding.id);
  const events = weddingStorage.getEvents(wedding.id);
  const rsvps = weddingStorage.getRSVPs(wedding.id);

  // Modals
  const [isInvitingAdmin, setIsInvitingAdmin] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminRole, setAdminRole] = useState<UserRole>('admin');
  const [adminSide, setAdminSide] = useState<FamilySide>('bride');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isAddingGuest, setIsAddingGuest] = useState(false);
  const [editingGuest, setEditingGuest] = useState<GuestParty | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [maxAttendees, setMaxAttendees] = useState(2);
  const [guestNotes, setGuestNotes] = useState('');
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(events.map(e => e.id));

  // RSVP details drawer / modal
  const [inspectingGuest, setInspectingGuest] = useState<GuestParty | null>(null);

  // Invite Admin handler
  const handleInviteAdmin = async () => {
    if (!adminName.trim() || (!adminPhone.trim() && !adminEmail.trim()) || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await weddingStorage.addMember({
        weddingId: wedding.id,
        name: adminName.trim(),
        phone: adminPhone.trim(),
        email: adminEmail.trim() || undefined,
        role: adminRole,
        side: adminSide,
      });
      setAdminName('');
      setAdminPhone('');
      setAdminEmail('');
      setIsInvitingAdmin(false);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to add family administrator.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Change admin role
  const handleChangeRole = async (memberId: string, currentRole: UserRole) => {
    const nextRole: UserRole = currentRole === 'owner' ? 'admin' : currentRole === 'admin' ? 'event_manager' : 'owner';
    setActionError(null);
    try {
      await weddingStorage.updateMemberRole(memberId, nextRole);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update administrator role.');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    setActionError(null);
    try {
      await weddingStorage.removeMember(memberId);
      setConfirmDeleteMemberId(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to remove administrator.');
    }
  };

  // Add / Edit Guest handler
  const handleSaveGuest = async () => {
    if (!guestName.trim() || !guestPhone.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);

    try {
      if (editingGuest) {
        await weddingStorage.updateGuestParty(editingGuest.id, {
          primaryName: guestName.trim(),
          phone: guestPhone.trim(),
          maxAttendees,
          notes: guestNotes.trim(),
          invitedEventIds: selectedEventIds,
        });
        setEditingGuest(null);
      } else {
        await weddingStorage.addGuestParty({
          weddingId: wedding.id,
          primaryName: guestName.trim(),
          phone: guestPhone.trim(),
          maxAttendees,
          notes: guestNotes.trim(),
          inviteStatus: 'created',
          invitedEventIds: selectedEventIds,
        });
      }

      setIsAddingGuest(false);
      setGuestName('');
      setGuestPhone('');
      setMaxAttendees(2);
      setGuestNotes('');
      setSelectedEventIds(events.map(e => e.id));
    } catch (err: any) {
      setActionError(err?.message || 'Failed to save guest household.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEditGuest = (g: GuestParty) => {
    setEditingGuest(g);
    setGuestName(g.primaryName);
    setGuestPhone(g.phone);
    setMaxAttendees(g.maxAttendees);
    setGuestNotes(g.notes || '');
    setSelectedEventIds(g.invitedEventIds);
    setIsAddingGuest(true);
  };

  const handleDeleteGuest = async (gId: string) => {
    setActionError(null);
    try {
      await weddingStorage.removeGuestParty(gId);
      setConfirmDeleteGuestId(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete guest household.');
    }
  };

  const handleCopyGuestLink = (g: GuestParty) => {
    const url = `${window.location.origin}/?invite=${encodeURIComponent(g.invitationToken)}`;
    navigator.clipboard.writeText(url);
    setCopiedGuestId(g.id);
    setTimeout(() => setCopiedGuestId(null), 2000);
  };

  // Filtered lists
  const filteredAdmins = members.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.phone.includes(searchQuery) ||
    (m.email || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredGuests = guests.filter(g => {
    const matchSearch =
      g.primaryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.phone.includes(searchQuery);
    if (!matchSearch) return false;

    if (rsvpFilter === 'completed') return g.inviteStatus === 'rsvp_completed';
    if (rsvpFilter === 'pending') return g.inviteStatus !== 'rsvp_completed';
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header & Category Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E1D5]">
        <div>
          <h3 className="font-serif text-2xl text-[#282622] font-semibold">People & Access</h3>
          <p className="text-xs text-[#81796D]">
            Manage authorized family administrators and invited guest households with granular event access.
          </p>
        </div>

        {/* Category Segmented Control */}
        <div className="inline-flex p-1 bg-white rounded-xl border border-[#E8E1D5] shadow-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveCategory('guests')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
              activeCategory === 'guests'
                ? 'bg-[#282622] text-[#FAF8F3]'
                : 'text-[#81796D] hover:text-[#282622]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Guests ({guests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('admins')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
              activeCategory === 'admins'
                ? 'bg-[#282622] text-[#FAF8F3]'
                : 'text-[#81796D] hover:text-[#282622]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admins ({members.length})</span>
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

      {/* SEARCH & FILTERS BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#81796D] absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={activeCategory === 'guests' ? 'Search guests by name or phone...' : 'Search admins...'}
            className="w-full pl-8 pr-3 py-2 bg-white border border-[#E8E1D5] rounded-xl text-xs text-[#282622] focus:border-[#B69A69] outline-none"
          />
        </div>

        {activeCategory === 'guests' && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-1 bg-[#FAF8F3] p-1 rounded-xl border border-[#E8E1D5] text-xs">
              <button
                type="button"
                onClick={() => setRsvpFilter('all')}
                className={`px-2.5 py-1 rounded-lg ${rsvpFilter === 'all' ? 'bg-white font-medium shadow-xs text-[#282622]' : 'text-[#81796D]'}`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setRsvpFilter('completed')}
                className={`px-2.5 py-1 rounded-lg ${rsvpFilter === 'completed' ? 'bg-white font-medium shadow-xs text-[#83977B]' : 'text-[#81796D]'}`}
              >
                RSVP Done
              </button>
              <button
                type="button"
                onClick={() => setRsvpFilter('pending')}
                className={`px-2.5 py-1 rounded-lg ${rsvpFilter === 'pending' ? 'bg-white font-medium shadow-xs text-[#B69A69]' : 'text-[#81796D]'}`}
              >
                Pending
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingGuest(null);
                setGuestName('');
                setGuestPhone('');
                setMaxAttendees(2);
                setGuestNotes('');
                setSelectedEventIds(events.map(e => e.id));
                setIsAddingGuest(true);
              }}
              className="py-2 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#B69A69]" />
              <span>Add Guest Household</span>
            </button>
          </div>
        )}

        {activeCategory === 'admins' && (
          <button
            type="button"
            onClick={() => setIsInvitingAdmin(true)}
            className="py-2 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#B69A69]" />
            <span>Invite Admin</span>
          </button>
        )}
      </div>

      {/* ======================= GUESTS SECTION ======================= */}
      {activeCategory === 'guests' && (
        <div className="space-y-4">
          {isAddingGuest && (
            <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
                <h4 className="font-serif text-xl font-semibold text-[#282622]">
                  {editingGuest ? 'Edit Guest Household' : 'Add New Guest Household'}
                </h4>
                <span className="text-xs text-[#81796D]">Generates Unique Invite Link</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Household / Guest Name *</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={e => setGuestName(e.target.value)}
                    placeholder="e.g. The Sharma Family, Dr. Rajiv Verma"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Mobile Number (Admin-Only) *</label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={e => setGuestPhone(e.target.value)}
                    placeholder="+91 98200 45678"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Maximum Allowed Attendees</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={maxAttendees}
                    onChange={e => setMaxAttendees(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-medium text-[#81796D] mb-1">Private Admin Notes</label>
                  <input
                    type="text"
                    value={guestNotes}
                    onChange={e => setGuestNotes(e.target.value)}
                    placeholder="e.g. Bride's maternal uncle, traveling from Delhi, needs lake-view suite"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div className="sm:col-span-3 pt-2">
                  <label className="block font-medium text-[#81796D] mb-2 uppercase tracking-wider text-[11px]">
                    Assign Invited Functions
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {events.map(evt => {
                      const isSelected = selectedEventIds.includes(evt.id);
                      return (
                        <div
                          key={evt.id}
                          onClick={() => {
                            setSelectedEventIds(prev =>
                              isSelected ? prev.filter(id => id !== evt.id) : [...prev, evt.id]
                            );
                          }}
                          className={`p-2.5 rounded-xl border cursor-pointer text-xs transition-colors flex items-center justify-between ${
                            isSelected
                              ? 'bg-white border-[#B69A69] font-medium text-[#282622]'
                              : 'bg-[#FAF8F3] border-[#E8E1D5] text-[#81796D]'
                          }`}
                        >
                          <span className="truncate">{evt.name}</span>
                          <span className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center text-[10px] ${isSelected ? 'bg-[#B69A69] text-white border-[#B69A69]' : 'border-[#E8E1D5]'}`}>
                            {isSelected && '✓'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E1D5]">
                <button
                  type="button"
                  onClick={() => setIsAddingGuest(false)}
                  className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveGuest}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] disabled:opacity-60 rounded-xl text-xs font-medium"
                >
                  {isSubmitting ? 'Saving...' : editingGuest ? 'Update Household' : 'Save & Generate Invite Link'}
                </button>
              </div>
            </div>
          )}

          {/* Guests Table */}
          <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F3] text-[#81796D] border-b border-[#E8E1D5] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Household / Guest</th>
                    <th className="py-3 px-4 font-medium">Mobile (Admin Only)</th>
                    <th className="py-3 px-4 font-medium text-center">Invited / Confirmed</th>
                    <th className="py-3 px-4 font-medium">RSVP Status</th>
                    <th className="py-3 px-4 font-medium">Invited Functions</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E1D5]">
                  {filteredGuests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#81796D] italic">
                        No guest households matching criteria found.
                      </td>
                    </tr>
                  ) : (
                    filteredGuests.map(guest => {
                      const guestRSVPs = rsvps.filter(r => r.guestPartyId === guest.id);
                      let totalConfirmed = 0;
                      guestRSVPs.forEach(r => {
                        if (r.status === 'attending') totalConfirmed += r.attendeeCount;
                      });
                      const isConfirming = confirmDeleteGuestId === guest.id;

                      return (
                        <tr key={guest.id} className="hover:bg-[#FAF8F3]/50 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-[#282622]">
                            <p className="font-serif text-sm font-semibold">{guest.primaryName}</p>
                            {guest.notes && <p className="text-[11px] text-[#81796D] font-normal">{guest.notes}</p>}
                          </td>

                          <td className="py-3.5 px-4 text-[#81796D] tabular-nums font-mono">
                            {guest.phone}
                          </td>

                          <td className="py-3.5 px-4 text-center tabular-nums">
                            <span className="font-semibold text-[#83977B]">{totalConfirmed}</span>
                            <span className="text-[#81796D]"> / {guest.maxAttendees}</span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                                guest.inviteStatus === 'rsvp_completed'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : guest.inviteStatus === 'viewed'
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {guest.inviteStatus === 'rsvp_completed'
                                ? 'RSVP Confirmed'
                                : guest.inviteStatus === 'viewed'
                                ? 'Opened Link'
                                : 'Invite Sent'}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="text-xs text-[#282622] font-medium">
                              {guest.invitedEventIds.length} of {events.length} Functions
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopyGuestLink(guest)}
                                className="px-2 py-1 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-[11px] font-medium text-[#282622] inline-flex items-center gap-1"
                                title="Copy guest invitation link"
                              >
                                {copiedGuestId === guest.id ? <Check className="w-3 h-3 text-[#83977B]" /> : <Copy className="w-3 h-3 text-[#81796D]" />}
                                <span>{copiedGuestId === guest.id ? 'Copied' : 'Link'}</span>
                              </button>

                              {onOpenGuestPreview && (
                                <button
                                  type="button"
                                  onClick={() => onOpenGuestPreview(guest.invitationToken)}
                                  className="px-2 py-1 bg-[#FAF8F3] hover:bg-white border border-[#E8E1D5] rounded-lg text-[11px] font-medium text-[#282622] transition-colors inline-flex items-center gap-1"
                                  title="Open working invitation link"
                                >
                                  <ExternalLink className="w-3 h-3 text-[#B69A69]" />
                                  <span>Open</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setInspectingGuest(guest)}
                                className="px-2 py-1 bg-[#282622] text-white hover:bg-[#1F1E1B] rounded-lg text-[11px] font-medium transition-colors"
                              >
                                View RSVP
                              </button>

                              <button
                                type="button"
                                onClick={() => handleStartEditGuest(guest)}
                                className="p-1 text-[#81796D] hover:text-[#282622]"
                                title="Edit guest details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {isConfirming ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGuest(guest.id)}
                                    className="px-2 py-0.5 bg-red-600 text-white rounded text-[10px]"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteGuestId(null)}
                                    className="px-1.5 py-0.5 border border-[#E8E1D5] rounded text-[10px]"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGuestId(guest.id)}
                                  className="p-1 text-[#81796D] hover:text-red-600"
                                  title="Delete household"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================= ADMINS SECTION ======================= */}
      {activeCategory === 'admins' && (
        <div className="space-y-4">
          {isInvitingAdmin && (
            <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
                <h4 className="font-serif text-xl font-semibold text-[#282622]">Invite Family Administrator</h4>
                <span className="text-xs text-[#81796D]">Privileged Access</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={e => setAdminName(e.target.value)}
                    placeholder="e.g. Suresh Kapoor"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={e => setAdminEmail(e.target.value)}
                    placeholder="admin@family.com"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={adminPhone}
                    onChange={e => setAdminPhone(e.target.value)}
                    placeholder="+91 98200 11223"
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Role</label>
                  <select
                    value={adminRole}
                    onChange={e => setAdminRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  >
                    <option value="owner">Owner (Full Privilege)</option>
                    <option value="admin">Administrator (RSVP & Events)</option>
                    <option value="event_manager">Event Manager (Read & Check-in)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#81796D] mb-1">Wedding Side</label>
                  <select
                    value={adminSide}
                    onChange={e => setAdminSide(e.target.value as FamilySide)}
                    className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                  >
                    <option value="bride">Bride's Family</option>
                    <option value="groom">Groom's Family</option>
                    <option value="joint">Joint Coordinator</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E1D5]">
                <button
                  type="button"
                  onClick={() => setIsInvitingAdmin(false)}
                  className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInviteAdmin}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] disabled:opacity-60 rounded-xl text-xs font-medium"
                >
                  {isSubmitting ? 'Adding...' : 'Add Administrator'}
                </button>
              </div>
            </div>
          )}

          {/* Admins Table */}
          <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F3] text-[#81796D] border-b border-[#E8E1D5] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Administrator</th>
                    <th className="py-3 px-4 font-medium">Mobile Number</th>
                    <th className="py-3 px-4 font-medium">Role</th>
                    <th className="py-3 px-4 font-medium">Side</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E1D5]">
                  {filteredAdmins.map(admin => {
                    const isConfirming = confirmDeleteMemberId === admin.id;
                    return (
                      <tr key={admin.id} className="hover:bg-[#FAF8F3]/50 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-[#282622]">
                          <p className="font-serif text-sm font-semibold">{admin.name}</p>
                        </td>
                        <td className="py-3.5 px-4 text-[#81796D] font-mono tabular-nums">
                          <div>{admin.phone || '-'}</div>
                          {admin.email && <div className="text-[10px] font-sans text-[#81796D]">{admin.email}</div>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-semibold border ${
                              admin.role === 'owner'
                                ? 'bg-[#B69A69]/15 text-[#8a7246] border-[#B69A69]/30'
                                : 'bg-slate-100 text-slate-800 border-slate-200'
                            }`}
                          >
                            {admin.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 capitalize text-[#81796D]">
                          {admin.side}'s Side
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[#83977B] font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleChangeRole(admin.id, admin.role)}
                            className="px-2 py-1 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-[11px] font-medium text-[#282622] transition-colors"
                          >
                            Change Role
                          </button>

                          {isConfirming ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(admin.id)}
                                className="px-2 py-0.5 bg-red-600 text-white rounded text-[10px]"
                              >
                                Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMemberId(null)}
                                className="px-1.5 py-0.5 border border-[#E8E1D5] rounded text-[10px]"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMemberId(admin.id)}
                              className="p-1 text-[#81796D] hover:text-red-600 transition-colors"
                              title="Revoke access"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {/* Guest RSVP Inspection Modal */}
      {inspectingGuest && (
        <div className="fixed inset-0 z-50 bg-[#282622]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF8F3] border border-[#E8E1D5] w-full max-w-xl max-h-[85vh] rounded-2xl shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-[#E8E1D5] bg-white flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#B69A69] font-semibold uppercase tracking-wider">
                  Guest RSVP Dossier
                </span>
                <h4 className="font-serif text-xl font-semibold text-[#282622]">
                  {inspectingGuest.primaryName}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setInspectingGuest(null)}
                className="w-7 h-7 rounded-full border border-[#E8E1D5] flex items-center justify-center text-[#81796D] hover:bg-[#FAF8F3]"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="p-3 bg-white rounded-xl border border-[#E8E1D5] grid grid-cols-2 gap-2 text-[#81796D]">
                <div>Phone: <strong className="text-[#282622]">{inspectingGuest.phone}</strong></div>
                <div>Capacity: <strong className="text-[#282622]">{inspectingGuest.maxAttendees} Guests</strong></div>
                <div className="col-span-2">Private Notes: {inspectingGuest.notes || 'None'}</div>
              </div>

              <h5 className="font-serif text-base font-semibold text-[#282622] pt-2">
                Event-by-Event Responses
              </h5>

              {events
                .filter(e => inspectingGuest.invitedEventIds.includes(e.id))
                .map(evt => {
                  const rsvp = rsvps.find(r => r.guestPartyId === inspectingGuest.id && r.eventId === evt.id);
                  return (
                    <div key={evt.id} className="p-4 bg-white rounded-xl border border-[#E8E1D5] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-sm font-semibold text-[#282622]">{evt.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            rsvp?.status === 'attending'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : rsvp?.status === 'not_attending'
                              ? 'bg-red-50 text-red-800 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {rsvp?.status === 'attending'
                            ? `Attending (${rsvp.attendeeCount})`
                            : rsvp?.status === 'not_attending'
                            ? 'Declined'
                            : 'Pending Response'}
                        </span>
                      </div>

                      {rsvp?.status === 'attending' && rsvp.attendees.length > 0 && (
                        <div className="pt-2 border-t border-[#E8E1D5] space-y-1.5">
                          <p className="text-[10px] uppercase text-[#81796D] font-medium">Attendee Food Preferences:</p>
                          {rsvp.attendees.map((att, i) => (
                            <div key={i} className="flex items-center justify-between bg-[#FAF8F3] p-2 rounded-lg">
                              <span className="font-medium text-[#282622]">{att.name}</span>
                              <span className="text-[11px] text-[#B69A69] font-medium">
                                {att.foodPreference === 'veg' ? 'Vegetarian' : att.foodPreference === 'non_veg' ? 'Non-Vegetarian' : 'Special Dietary'}
                                {att.dietaryNotes && ` (${att.dietaryNotes})`}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            <div className="px-6 py-3 bg-[#F2EDE3] border-t border-[#E8E1D5] flex justify-end">
              <button
                type="button"
                onClick={() => setInspectingGuest(null)}
                className="px-4 py-1.5 bg-[#282622] text-white rounded-xl text-xs"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
