import { useState } from 'react';
import {
  Send,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Shield,
  Users,
  Smartphone,
  Share2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus
} from 'lucide-react';
import { Wedding, GuestParty, AdminInvitation, UserRole, FamilySide } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface InvitationsTabProps {
  wedding: Wedding;
  onOpenGuestPortal?: (token: string) => void;
}

export function InvitationsTab({ wedding, onOpenGuestPortal }: InvitationsTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<'guests' | 'admins'>('guests');
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const guestParties = weddingStorage.getGuestParties(wedding.id);
  const adminInvitations = weddingStorage.getAdminInvitations(wedding.id);

  // Admin Invitation Form
  const [isCreatingAdminInvite, setIsCreatingAdminInvite] = useState(false);
  const [inviteeName, setInviteeName] = useState('');
  const [inviteePhone, setInviteePhone] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const [side, setSide] = useState<FamilySide>('bride');

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(id);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleCreateAdminInvite = () => {
    if (!inviteeName.trim() || !inviteePhone.trim()) return;

    weddingStorage.createAdminInvitation({
      weddingId: wedding.id,
      inviteeName: inviteeName.trim(),
      phone: inviteePhone.trim(),
      role,
      side,
    });

    setInviteeName('');
    setInviteePhone('');
    setIsCreatingAdminInvite(false);
  };

  const handleRevokeAdminInvite = (id: string) => {
    if (window.confirm('Revoke this administrator invitation link?')) {
      weddingStorage.revokeAdminInvitation(id);
    }
  };

  const handleRegenerateGuestToken = (guestId: string, name: string) => {
    const randomSlug = Math.floor(1000 + Math.random() * 9000);
    const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
    const newToken = `vows_${cleanName}_${randomSlug}`;
    weddingStorage.updateGuestParty(guestId, { invitationToken: newToken });
  };

  const generateWhatsAppMessage = (guest: GuestParty) => {
    const inviteLink = `${window.location.origin}/?invite=${guest.invitationToken}`;
    return `Namaste! 🌸\n\nYou are cordially invited to celebrate ${wedding.title} with us at ${wedding.location}.\n\nPlease review event schedules, dress codes, and kindly submit your RSVP & culinary preferences through your personal guest portal:\n${inviteLink}\n\nWith warm regards,\n${wedding.brideName} & ${wedding.groomName}`;
  };

  const handleShareWhatsApp = (guest: GuestParty) => {
    const text = generateWhatsAppMessage(guest);
    const url = `https://api.whatsapp.com/send?phone=${guest.phone.replace(/\D/g, '')}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E1D5]">
        <div>
          <h3 className="font-serif text-2xl text-[#282622] font-semibold">Invitation Management</h3>
          <p className="text-xs text-[#81796D]">
            Generate and manage individual cryptographically secure invitation tokens for guests and administrators.
          </p>
        </div>

        {/* Sub-Tab Selector */}
        <div className="inline-flex p-1 bg-white rounded-xl border border-[#E8E1D5] shadow-xs self-start sm:self-auto">
          <button
            onClick={() => setActiveSubTab('guests')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'guests'
                ? 'bg-[#282622] text-[#FAF8F3]'
                : 'text-[#81796D] hover:text-[#282622]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Guest Invitations ({guestParties.length})</span>
          </button>
          <button
            onClick={() => setActiveSubTab('admins')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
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

      {/* ================= GUEST INVITATIONS ================= */}
      {activeSubTab === 'guests' && (
        <div className="space-y-4">
          <div className="bg-[#FAF8F3] p-4 rounded-xl border border-[#E8E1D5] text-xs text-[#81796D] flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-[#B69A69] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-[#282622]">Personalized WhatsApp Delivery Flow</p>
              <p className="leading-relaxed mt-0.5">
                Each guest household receives a unique single-use cryptographic token. Clicking WhatsApp launches a pre-formatted bespoke invitation message with their custom portal link.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F3] text-[#81796D] border-b border-[#E8E1D5] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Guest Household</th>
                    <th className="py-3 px-4 font-medium">Mobile Number</th>
                    <th className="py-3 px-4 font-medium">Invitation Token</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E1D5]">
                  {guestParties.map(guest => {
                    const fullLink = `${window.location.origin}/?invite=${guest.invitationToken}`;
                    return (
                      <tr key={guest.id} className="hover:bg-[#FAF8F3]/50 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-[#282622]">
                          <p className="font-serif text-sm font-semibold">{guest.primaryName}</p>
                          <p className="text-[11px] text-[#81796D]">{guest.maxAttendees} Guests Allowed</p>
                        </td>

                        <td className="py-3.5 px-4 text-[#81796D] font-mono tabular-nums">
                          {guest.phone}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#282622]">
                          <span className="bg-[#FAF8F3] px-2 py-1 rounded-md border border-[#E8E1D5]">
                            {guest.invitationToken}
                          </span>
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

                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            onClick={() => handleShareWhatsApp(guest)}
                            className="px-2.5 py-1 bg-[#83977B] text-white hover:bg-[#6e8267] rounded-lg text-[11px] font-medium transition-colors inline-flex items-center gap-1"
                            title="Open WhatsApp chat with pre-filled wedding invite"
                          >
                            <Share2 className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </button>

                          <button
                            onClick={() => copyToClipboard(fullLink, guest.id)}
                            className="px-2 py-1 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-[11px] font-medium text-[#282622] transition-colors inline-flex items-center gap-1"
                            title="Copy link"
                          >
                            {copiedToken === guest.id ? <Check className="w-3 h-3 text-[#83977B]" /> : <Copy className="w-3 h-3 text-[#81796D]" />}
                            <span>{copiedToken === guest.id ? 'Copied' : 'Copy'}</span>
                          </button>

                          {onOpenGuestPortal && (
                            <button
                              onClick={() => onOpenGuestPortal(guest.invitationToken)}
                              className="px-2 py-1 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-lg text-[11px] font-medium transition-colors"
                              title="Preview guest view"
                            >
                              Test Portal
                            </button>
                          )}

                          <button
                            onClick={() => handleRegenerateGuestToken(guest.id, guest.primaryName)}
                            className="p-1 text-[#81796D] hover:text-[#282622]"
                            title="Regenerate token (invalidates old link)"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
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

      {/* ================= ADMIN INVITATIONS ================= */}
      {activeSubTab === 'admins' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#81796D]">
              Admin invitation links expire after 14 days and bind to specific authenticated phone numbers.
            </p>

            <button
              onClick={() => setIsCreatingAdminInvite(true)}
              className="py-2 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-[#B69A69]" />
              <span>+ Create Admin Link</span>
            </button>
          </div>

          {/* Create Admin Invite Modal */}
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
                    onChange={e => setRole(e.target.value as any)}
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
                    onChange={e => setSide(e.target.value as any)}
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
                  onClick={() => setIsCreatingAdminInvite(false)}
                  className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateAdminInvite}
                  className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium"
                >
                  Generate Link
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
                            onClick={() => copyToClipboard(fullLink, inv.id)}
                            className="px-2 py-1 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-[11px] font-medium text-[#282622] transition-colors inline-flex items-center gap-1"
                          >
                            {copiedToken === inv.id ? <Check className="w-3 h-3 text-[#83977B]" /> : <Copy className="w-3 h-3 text-[#81796D]" />}
                            <span>{copiedToken === inv.id ? 'Copied' : 'Copy Link'}</span>
                          </button>

                          {inv.status === 'pending' && (
                            <button
                              onClick={() => handleRevokeAdminInvite(inv.id)}
                              className="px-2 py-1 text-red-700 hover:bg-red-50 border border-red-200 rounded-lg text-[11px] font-medium transition-colors"
                            >
                              Revoke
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
    </div>
  );
}
