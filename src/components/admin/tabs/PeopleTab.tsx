import { useState } from 'react';
import {
  Users,
  Shield,
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Edit2,
} from 'lucide-react';
import { Wedding, GuestParty, UserRole, FamilySide } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface PeopleTabProps {
  wedding: Wedding;
  onNavigateInvitations?: () => void;
}

export function PeopleTab({ wedding, onNavigateInvitations }: PeopleTabProps) {
  const [activeCategory, setActiveCategory] = useState<'admins' | 'guests'>('guests');
  const [searchQuery, setSearchQuery] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState<'all' | 'completed' | 'pending'>('all');

  const [confirmDeleteGuestId, setConfirmDeleteGuestId] = useState<string | null>(null);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);

  const currentUserRole = weddingStorage.getUserRoleForWedding(wedding.id);
  const isOwner = currentUserRole === 'owner';

  const allMembers = weddingStorage.getMembers(wedding.id);
  const staffMembers = allMembers.filter(m => m.role !== 'guest');
  const guests = weddingStorage.getGuestParties(wedding.id);
  const events = weddingStorage.getEvents(wedding.id);
  const rsvps = weddingStorage.getRSVPs(wedding.id);

  // Add Admin Modal (direct add by owner/admin)
  const [isInvitingAdmin, setIsInvitingAdmin] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminRole, setAdminRole] = useState<UserRole>('admin');
  const [adminSide, setAdminSide] = useState<FamilySide>('bride');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Edit Joined Guest modal
  const [editingGuest, setEditingGuest] = useState<GuestParty | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [maxAttendees, setMaxAttendees] = useState(2);
  const [guestNotes, setGuestNotes] = useState('');
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(events.map(e => e.id));

  // RSVP details drawer / modal
  const [inspectingGuest, setInspectingGuest] = useState<GuestParty | null>(null);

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

  const handleChangeRole = async (memberId: string, currentRole: UserRole) => {
    const nextRole: UserRole =
      currentRole === 'admin' ? 'event_manager' : currentRole === 'event_manager' ? 'admin' : 'admin';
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

  const handleSaveGuest = async () => {
    if (!editingGuest || !guestName.trim() || !guestPhone.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);

    try {
      await weddingStorage.updateGuestParty(editingGuest.id, {
        primaryName: guestName.trim(),
        phone: guestPhone.trim(),
        maxAttendees,
        notes: guestNotes.trim(),
        invitedEventIds: selectedEventIds,
      });
      setEditingGuest(null);
      setGuestName('');
      setGuestPhone('');
      setMaxAttendees(2);
      setGuestNotes('');
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update guest details.');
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
  };

  const handleDeleteGuest = async (gId: string) => {
    setActionError(null);
    try {
      await weddingStorage.removeGuestParty(gId);
      setConfirmDeleteGuestId(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to remove guest.');
    }
  };

  const filteredAdmins = staffMembers.filter(m =>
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECD8C4]">
        <div>
          <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">People &amp; Access</h3>
          <p className="text-xs text-[#6E5056]">
            View registered wedding guests, adjust function access, and manage wedding team administrators.
          </p>
        </div>

        {/* Category Segmented Control */}
        <div className="inline-flex p-1 bg-[#F9E8D9] rounded-xl border border-[#ECD8C4] shadow-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveCategory('guests')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeCategory === 'guests'
                ? 'bg-[#781B32] text-[#FFFDF9]'
                : 'text-[#6E5056] hover:text-[#3B1620]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Guests ({guests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('admins')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeCategory === 'admins'
                ? 'bg-[#781B32] text-[#FFFDF9]'
                : 'text-[#6E5056] hover:text-[#3B1620]'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admins ({staffMembers.length})</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* SEARCH & FILTERS BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#6E5056] absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={activeCategory === 'guests' ? 'Search guests by name or phone...' : 'Search admins...'}
            className="w-full pl-8 pr-3 py-2 bg-[#FFFDF9] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] focus:border-[#C62828] outline-none"
          />
        </div>

        {activeCategory === 'guests' && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-1 bg-[#F9E8D9] p-1 rounded-xl border border-[#ECD8C4] text-xs">
              <button
                type="button"
                onClick={() => setRsvpFilter('all')}
                className={`px-2.5 py-1 rounded-lg ${rsvpFilter === 'all' ? 'bg-[#FFFDF9] font-semibold shadow-xs text-[#3B1620]' : 'text-[#6E5056]'}`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setRsvpFilter('completed')}
                className={`px-2.5 py-1 rounded-lg ${rsvpFilter === 'completed' ? 'bg-[#FFFDF9] font-semibold shadow-xs text-[#477A50]' : 'text-[#6E5056]'}`}
              >
                RSVP Done
              </button>
              <button
                type="button"
                onClick={() => setRsvpFilter('pending')}
                className={`px-2.5 py-1 rounded-lg ${rsvpFilter === 'pending' ? 'bg-[#FFFDF9] font-semibold shadow-xs text-[#C62828]' : 'text-[#6E5056]'}`}
              >
                Pending
              </button>
            </div>

            {onNavigateInvitations && (
              <button
                type="button"
                onClick={onNavigateInvitations}
                className="py-2 px-3.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs whitespace-nowrap"
              >
                <span>Share General Guest Link</span>
              </button>
            )}
          </div>
        )}

        {activeCategory === 'admins' && (currentUserRole === 'owner' || currentUserRole === 'admin') && (
          <button
            type="button"
            onClick={() => setIsInvitingAdmin(true)}
            className="py-2 px-3.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#F5C542]" />
            <span>Add Team Member</span>
          </button>
        )}
      </div>

      {/* ======================= GUESTS SECTION ======================= */}
      {activeCategory === 'guests' && (
        <div className="space-y-4">
          {editingGuest && (
            <div className="p-6 bg-[#FFFDF9] rounded-2xl border border-[#C99A45] shadow-lg space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-[#ECD8C4]">
                <h4 className="font-serif text-xl font-semibold text-[#3B1620]">
                  Edit Guest Settings
                </h4>
                <span className="text-xs text-[#6E5056]">{editingGuest.primaryName}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Guest Name *</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={e => setGuestName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={e => setGuestPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Maximum Allowed Attendees</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={maxAttendees}
                    onChange={e => setMaxAttendees(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-medium text-[#6E5056] mb-1">Private Admin Notes</label>
                  <input
                    type="text"
                    value={guestNotes}
                    onChange={e => setGuestNotes(e.target.value)}
                    placeholder="e.g. Bride's maternal uncle, traveling from Delhi"
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                  />
                </div>

                <div className="sm:col-span-3 pt-2">
                  <label className="block font-medium text-[#6E5056] mb-2 uppercase tracking-wider text-[11px]">
                    Permitted Functions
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
                              ? 'bg-[#FDF0EB] border-[#C62828] font-medium text-[#3B1620]'
                              : 'bg-[#FFF5E6] border-[#ECD8C4] text-[#6E5056]'
                          }`}
                        >
                          <span className="truncate">{evt.name}</span>
                          <span
                            className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center text-[10px] ${
                              isSelected ? 'bg-[#C62828] text-[#FFFDF9] border-[#C62828]' : 'border-[#ECD8C4]'
                            }`}
                          >
                            {isSelected && '✓'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#ECD8C4]">
                <button
                  type="button"
                  onClick={() => setEditingGuest(null)}
                  className="px-4 py-2 border border-[#ECD8C4] rounded-xl text-xs font-medium text-[#6E5056]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveGuest}
                  disabled={isSubmitting}
                  className="px-5 py-2 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold"
                >
                  {isSubmitting ? 'Saving...' : 'Update Guest'}
                </button>
              </div>
            </div>
          )}

          {/* Guests Table */}
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FDF0EB] text-[#6E5056] border-b border-[#ECD8C4] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Guest</th>
                    <th className="py-3 px-4 font-semibold">Mobile</th>
                    <th className="py-3 px-4 font-semibold text-center">Confirmed / Max</th>
                    <th className="py-3 px-4 font-semibold">RSVP Status</th>
                    <th className="py-3 px-4 font-semibold">Functions Access</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECD8C4]">
                  {filteredGuests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#6E5056] italic">
                        No guests have joined yet. Share your General Guest Invitation Link from Invitations &amp; Links.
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
                        <tr key={guest.id} className="hover:bg-[#FFF5E6]/70 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-[#3B1620]">
                            <p className="font-serif text-sm font-semibold">{guest.primaryName}</p>
                            {guest.notes && <p className="text-[11px] text-[#6E5056] font-normal">{guest.notes}</p>}
                          </td>

                          <td className="py-3.5 px-4 text-[#6E5056] tabular-nums font-mono">
                            {guest.phone}
                          </td>

                          <td className="py-3.5 px-4 text-center tabular-nums">
                            <span className="font-semibold text-[#477A50]">{totalConfirmed}</span>
                            <span className="text-[#6E5056]"> / {guest.maxAttendees}</span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                                guest.inviteStatus === 'rsvp_completed'
                                  ? 'bg-[#477A50]/12 text-[#477A50] border-[#477A50]/30'
                                  : guest.inviteStatus === 'viewed'
                                  ? 'bg-[#D93672]/10 text-[#D93672] border-[#D93672]/25'
                                  : 'bg-[#F4A51C]/15 text-[#781B32] border-[#F4A51C]/35'
                              }`}
                            >
                              {guest.inviteStatus === 'rsvp_completed'
                                ? 'RSVP Confirmed'
                                : guest.inviteStatus === 'viewed'
                                ? 'Joined Wedding'
                                : 'Pending'}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="text-xs text-[#3B1620] font-medium">
                              {guest.invitedEventIds.length} of {events.length} Functions
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectingGuest(guest)}
                                className="px-2.5 py-1 bg-[#781B32] text-[#FFFDF9] hover:bg-[#5E1426] rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap"
                              >
                                View RSVP
                              </button>

                              <button
                                type="button"
                                onClick={() => handleStartEditGuest(guest)}
                                className="p-1 text-[#6E5056] hover:text-[#3B1620]"
                                title="Edit guest details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {isConfirming ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGuest(guest.id)}
                                    className="px-2 py-0.5 bg-[#C62828] text-[#FFFDF9] rounded text-[10px]"
                                  >
                                    Remove
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteGuestId(null)}
                                    className="px-1.5 py-0.5 border border-[#ECD8C4] rounded text-[10px]"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGuestId(guest.id)}
                                  className="p-1 text-[#6E5056] hover:text-[#C62828]"
                                  title="Remove guest"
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
            <div className="p-6 bg-[#FFFDF9] rounded-2xl border border-[#C99A45] shadow-lg space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-[#ECD8C4]">
                <h4 className="font-serif text-xl font-semibold text-[#3B1620]">Add Family Administrator</h4>
                <span className="text-xs text-[#6E5056]">Privileged Access</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={e => setAdminName(e.target.value)}
                    placeholder="e.g. Suresh Kapoor"
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={e => setAdminEmail(e.target.value)}
                    placeholder="admin@family.com"
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={adminPhone}
                    onChange={e => setAdminPhone(e.target.value)}
                    placeholder="+91 98200 11223"
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Role</label>
                  <select
                    value={adminRole}
                    onChange={e => setAdminRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                  >
                    {isOwner && <option value="owner">Owner (Full Privilege)</option>}
                    <option value="admin">Administrator (RSVP &amp; Events)</option>
                    <option value="event_manager">Event Manager (Events &amp; Check-in)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#6E5056] mb-1">Wedding Side</label>
                  <select
                    value={adminSide}
                    onChange={e => setAdminSide(e.target.value as FamilySide)}
                    className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                  >
                    <option value="bride">Bride&apos;s Family</option>
                    <option value="groom">Groom&apos;s Family</option>
                    <option value="joint">Joint Coordinator</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#ECD8C4]">
                <button
                  type="button"
                  onClick={() => setIsInvitingAdmin(false)}
                  className="px-4 py-2 border border-[#ECD8C4] rounded-xl text-xs font-medium text-[#6E5056]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInviteAdmin}
                  disabled={isSubmitting}
                  className="px-5 py-2 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold"
                >
                  {isSubmitting ? 'Adding...' : 'Add Administrator'}
                </button>
              </div>
            </div>
          )}

          {/* Admins Table */}
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FDF0EB] text-[#6E5056] border-b border-[#ECD8C4] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Administrator</th>
                    <th className="py-3 px-4 font-semibold">Contact</th>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Side</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECD8C4]">
                  {filteredAdmins.map(admin => {
                    const isConfirming = confirmDeleteMemberId === admin.id;
                    const canModifyRow = admin.role !== 'owner' && (isOwner || currentUserRole === 'admin');
                    return (
                      <tr key={admin.id} className="hover:bg-[#FFF5E6]/70 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-[#3B1620]">
                          <p className="font-serif text-sm font-semibold">{admin.name}</p>
                        </td>
                        <td className="py-3.5 px-4 text-[#6E5056] font-mono tabular-nums">
                          <div>{admin.phone || '-'}</div>
                          {admin.email && <div className="text-[10px] font-sans text-[#6E5056]">{admin.email}</div>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-semibold border ${
                              admin.role === 'owner'
                                ? 'bg-[#F4A51C]/18 text-[#781B32] border-[#C99A45]/45'
                                : 'bg-[#FDF0EB] text-[#781B32] border-[#ECD8C4]'
                            }`}
                          >
                            {admin.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 capitalize text-[#6E5056]">
                          {admin.side}&apos;s Side
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[#477A50] font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          {canModifyRow ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleChangeRole(admin.id, admin.role)}
                                className="px-2 py-1 bg-[#FFFDF9] border border-[#ECD8C4] hover:border-[#C62828] rounded-lg text-[11px] font-medium text-[#3B1620] transition-colors"
                              >
                                Switch Role
                              </button>

                              {isConfirming ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveMember(admin.id)}
                                    className="px-2 py-0.5 bg-[#C62828] text-[#FFFDF9] rounded text-[10px]"
                                  >
                                    Remove
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteMemberId(null)}
                                    className="px-1.5 py-0.5 border border-[#ECD8C4] rounded text-[10px]"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMemberId(admin.id)}
                                  className="p-1 text-[#6E5056] hover:text-[#C62828] transition-colors"
                                  title="Remove administrator"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-[11px] text-[#6E5056]">Primary Owner</span>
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
        <div className="fixed inset-0 z-50 bg-[#3B1620]/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFF5E6] border border-[#ECD8C4] w-full max-w-xl max-h-[85vh] rounded-2xl shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-[#ECD8C4] bg-[#FFFDF9] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#C62828] font-semibold uppercase tracking-wider">
                  Guest RSVP Dossier
                </span>
                <h4 className="font-serif text-xl font-semibold text-[#3B1620]">
                  {inspectingGuest.primaryName}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setInspectingGuest(null)}
                className="w-7 h-7 rounded-full border border-[#ECD8C4] flex items-center justify-center text-[#6E5056] hover:bg-[#FDF0EB]"
              >
                &times;
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="p-3 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4] grid grid-cols-2 gap-2 text-[#6E5056]">
                <div>Phone: <strong className="text-[#3B1620]">{inspectingGuest.phone}</strong></div>
                <div>Capacity: <strong className="text-[#3B1620]">{inspectingGuest.maxAttendees} Guests</strong></div>
                <div className="col-span-2">Private Notes: {inspectingGuest.notes || 'None'}</div>
              </div>

              <h5 className="font-serif text-base font-semibold text-[#3B1620] pt-2">
                Event-by-Event Responses
              </h5>

              {events
                .filter(e => inspectingGuest.invitedEventIds.includes(e.id))
                .map(evt => {
                  const rsvp = rsvps.find(r => r.guestPartyId === inspectingGuest.id && r.eventId === evt.id);
                  return (
                    <div key={evt.id} className="p-4 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-sm font-semibold text-[#3B1620]">{evt.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            rsvp?.status === 'attending'
                              ? 'bg-[#477A50]/12 text-[#477A50] border border-[#477A50]/30'
                              : rsvp?.status === 'not_attending'
                              ? 'bg-[#C62828]/10 text-[#C62828] border border-[#C62828]/25'
                              : 'bg-[#F4A51C]/15 text-[#781B32] border border-[#F4A51C]/35'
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
                        <div className="pt-2 border-t border-[#ECD8C4] space-y-1.5">
                          <p className="text-[10px] uppercase text-[#6E5056] font-medium">Attendee Food Preferences:</p>
                          {rsvp.attendees.map((att, i) => (
                            <div key={i} className="flex items-center justify-between bg-[#FFF5E6] p-2 rounded-lg">
                              <span className="font-medium text-[#3B1620]">{att.name}</span>
                              <span className="text-[11px] text-[#C62828] font-medium">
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

            <div className="px-6 py-3 bg-[#FDF0EB] border-t border-[#ECD8C4] flex justify-end">
              <button
                type="button"
                onClick={() => setInspectingGuest(null)}
                className="px-4 py-1.5 bg-[#C62828] text-[#FFFDF9] rounded-xl text-xs font-semibold"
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
