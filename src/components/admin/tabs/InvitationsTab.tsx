import { useState } from 'react';
import {
  Copy,
  Check,
  RefreshCw,
  Shield,
  Users,
  Share2,
  Link2,
  Trash2,
  Lock,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { Wedding } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface InvitationsTabProps {
  wedding: Wedding;
  onPreviewGuestLink?: (token: string) => void;
}

export function InvitationsTab({ wedding, onPreviewGuestLink }: InvitationsTabProps) {
  const userRole = weddingStorage.getUserRoleForWedding(wedding.id);
  const isOwner = userRole === 'owner';
  const canManageGuestLink = userRole === 'owner' || userRole === 'admin';

  const guestInvite = weddingStorage.getGeneralGuestInvitation(wedding.id);
  const adminInvite = isOwner ? weddingStorage.getGeneralAdminInvitation(wedding.id) : undefined;

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmRevokeType, setConfirmRevokeType] = useState<'guest' | 'admin' | null>(null);
  const [confirmRegenerateType, setConfirmRegenerateType] = useState<'guest' | 'admin' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const guestUrl = guestInvite
    ? `${window.location.origin}/?guest_invite=${encodeURIComponent(guestInvite.token)}`
    : '';
  const adminUrl = adminInvite
    ? `${window.location.origin}/?admin_invite=${encodeURIComponent(adminInvite.token)}`
    : '';

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleGenerateGuestLink = async () => {
    if (busyKey) return;
    setBusyKey('guest_gen');
    setActionError(null);
    try {
      await weddingStorage.generateGeneralGuestInvitation(wedding.id);
      setConfirmRegenerateType(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to generate general guest link.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRevokeGuestLink = async () => {
    if (busyKey) return;
    setBusyKey('guest_rev');
    setActionError(null);
    try {
      await weddingStorage.revokeGeneralGuestInvitation(wedding.id);
      setConfirmRevokeType(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to revoke general guest link.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleGenerateAdminLink = async () => {
    if (busyKey || !isOwner) return;
    setBusyKey('admin_gen');
    setActionError(null);
    try {
      await weddingStorage.generateGeneralAdminInvitation(wedding.id);
      setConfirmRegenerateType(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to generate general admin link.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRevokeAdminLink = async () => {
    if (busyKey || !isOwner) return;
    setBusyKey('admin_rev');
    setActionError(null);
    try {
      await weddingStorage.revokeGeneralAdminInvitation(wedding.id);
      setConfirmRevokeType(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to revoke general admin link.');
    } finally {
      setBusyKey(null);
    }
  };

  const whatsAppShareUrl = guestUrl
    ? `https://api.whatsapp.com/send?text=${encodeURIComponent(
        `Namaste!\n\nYou are warmly invited to celebrate ${wedding.title} (${wedding.brideName} & ${wedding.groomName}) at ${wedding.location}.\n\nJoin the wedding & submit your RSVP here:\n${guestUrl}`
      )}`
    : '';

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="pb-4 border-b border-[#ECD8C4]">
        <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">
          Wedding Invitation Links
        </h3>
        <p className="text-xs text-[#6E5056] mt-0.5">
          Share one general invitation link with wedding guests and a separate owner-controlled link for family administrators.
        </p>
      </div>

      {actionError && (
        <div className="p-3.5 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button type="button" onClick={() => setActionError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 1. GENERAL GUEST INVITATION LINK */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs overflow-hidden">
        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#FDF0EB] border border-[#ECD8C4] flex items-center justify-center text-[#D93672] shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-serif text-xl font-semibold text-[#3B1620]">
                    General Guest Invitation Link
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                      guestInvite
                        ? 'bg-[#477A50]/12 text-[#477A50] border-[#477A50]/30'
                        : 'bg-[#FFF5E6] text-[#6E5056] border-[#ECD8C4]'
                    }`}
                  >
                    {guestInvite ? 'ACTIVE' : 'NOT GENERATED'}
                  </span>
                </div>
                <p className="text-xs text-[#6E5056] leading-relaxed max-w-xl">
                  Anyone with this link can view your wedding invitation, create an account or sign in, and join as a Guest with access to published functions and RSVP tracking.
                </p>
              </div>
            </div>

            {canManageGuestLink && !guestInvite && (
              <button
                type="button"
                onClick={handleGenerateGuestLink}
                disabled={Boolean(busyKey)}
                className="py-2.5 px-4 bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs whitespace-nowrap self-start"
              >
                <Link2 className="w-4 h-4 text-[#F5C542]" />
                <span>{busyKey === 'guest_gen' ? 'Generating...' : 'Generate Guest Link'}</span>
              </button>
            )}
          </div>

          {!canManageGuestLink ? (
            <div className="p-4 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4] text-xs text-[#6E5056] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#C62828]" />
              <span>Only wedding owners and admins can generate or manage the General Guest Invitation Link.</span>
            </div>
          ) : guestInvite ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4] flex flex-col sm:flex-row sm:items-center gap-3">
                <code className="flex-1 text-xs font-mono text-[#3B1620] break-all select-all">
                  {guestUrl}
                </code>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(guestUrl, 'guest_url')}
                    className="px-3.5 py-2 bg-[#FFFDF9] border border-[#ECD8C4] hover:border-[#C62828] rounded-xl text-xs font-medium text-[#3B1620] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {copiedKey === 'guest_url' ? (
                      <Check className="w-3.5 h-3.5 text-[#477A50]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#6E5056]" />
                    )}
                    <span>{copiedKey === 'guest_url' ? 'Copied' : 'Copy Link'}</span>
                  </button>

                  <a
                    href={whatsAppShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-[#477A50] text-[#FFFDF9] hover:bg-[#3A6642] rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>

                  {onPreviewGuestLink && (
                    <button
                      type="button"
                      onClick={() => onPreviewGuestLink(guestInvite.token)}
                      className="px-3.5 py-2 bg-[#D93672] text-[#FFFDF9] hover:bg-[#B8275D] rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#F5C542]" />
                      <span>Open</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ECD8C4] text-xs">
                <span className="text-[#6E5056]">
                  Created {new Date(guestInvite.createdAt).toLocaleDateString()}
                  {guestInvite.expiresAt &&
                    ` · Valid until ${new Date(guestInvite.expiresAt).toLocaleDateString()}`}
                </span>

                <div className="flex items-center gap-2">
                  {confirmRegenerateType === 'guest' ? (
                    <span className="inline-flex items-center gap-1.5 bg-[#FFF5E6] px-2.5 py-1 rounded-lg border border-[#ECD8C4]">
                      <span className="text-[11px] text-[#3B1620]">Replace current link?</span>
                      <button
                        type="button"
                        onClick={handleGenerateGuestLink}
                        disabled={Boolean(busyKey)}
                        className="px-2 py-0.5 bg-[#C62828] text-[#FFFDF9] rounded text-[11px] font-medium"
                      >
                        {busyKey === 'guest_gen' ? 'Working...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRegenerateType(null)}
                        className="px-2 py-0.5 border border-[#ECD8C4] bg-[#FFFDF9] rounded text-[11px]"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRevokeType(null);
                        setConfirmRegenerateType('guest');
                      }}
                      className="px-3 py-1.5 bg-[#FFFDF9] border border-[#ECD8C4] hover:border-[#F4A51C] rounded-xl text-xs font-medium text-[#3B1620] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#F4A51C]" />
                      <span>Regenerate</span>
                    </button>
                  )}

                  {confirmRevokeType === 'guest' ? (
                    <span className="inline-flex items-center gap-1.5 bg-red-50 px-2.5 py-1 rounded-lg border border-[#C62828]/30">
                      <span className="text-[11px] text-[#C62828]">Disable link?</span>
                      <button
                        type="button"
                        onClick={handleRevokeGuestLink}
                        disabled={Boolean(busyKey)}
                        className="px-2 py-0.5 bg-[#C62828] text-[#FFFDF9] rounded text-[11px] font-medium"
                      >
                        {busyKey === 'guest_rev' ? 'Revoking...' : 'Revoke'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeType(null)}
                        className="px-2 py-0.5 border border-[#ECD8C4] bg-[#FFFDF9] rounded text-[11px]"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRegenerateType(null);
                        setConfirmRevokeType('guest');
                      }}
                      className="px-3 py-1.5 text-[#C62828] hover:bg-red-50 border border-[#C62828]/30 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Revoke Link</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center bg-[#FFF5E6] rounded-xl border border-dashed border-[#ECD8C4] text-xs text-[#6E5056]">
              No active General Guest Invitation Link. Click &ldquo;Generate Guest Link&rdquo; above to create one.
            </div>
          )}
        </div>
      </div>

      {/* 2. GENERAL ADMIN INVITATION LINK (OWNER ONLY) */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs overflow-hidden">
        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#FDF0EB] border border-[#ECD8C4] flex items-center justify-center text-[#781B32] shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-serif text-xl font-semibold text-[#3B1620]">
                    General Admin Invitation Link
                  </h4>
                  {isOwner && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                        adminInvite
                          ? 'bg-[#477A50]/12 text-[#477A50] border-[#477A50]/30'
                          : 'bg-[#FFF5E6] text-[#6E5056] border-[#ECD8C4]'
                      }`}
                    >
                      {adminInvite ? 'ACTIVE' : 'NOT GENERATED'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6E5056] leading-relaxed max-w-xl">
                  Owner-only invitation link for co-planners and family administrators. Anyone authenticating through this link receives Wedding Admin access to manage events, guests, and RSVPs.
                </p>
              </div>
            </div>

            {isOwner && !adminInvite && (
              <button
                type="button"
                onClick={handleGenerateAdminLink}
                disabled={Boolean(busyKey)}
                className="py-2.5 px-4 bg-[#781B32] text-[#FFFDF9] hover:bg-[#5E1426] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs whitespace-nowrap self-start"
              >
                <Shield className="w-4 h-4 text-[#F5C542]" />
                <span>{busyKey === 'admin_gen' ? 'Generating...' : 'Generate Admin Link'}</span>
              </button>
            )}
          </div>

          {!isOwner ? (
            <div className="p-4 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4] text-xs text-[#6E5056] flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-[#C62828] shrink-0" />
              <span>
                <strong>Restricted to Wedding Owners.</strong> Only the wedding owner can generate, view, copy, regenerate, or revoke the General Admin Invitation Link.
              </span>
            </div>
          ) : adminInvite ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4] flex flex-col sm:flex-row sm:items-center gap-3">
                <code className="flex-1 text-xs font-mono text-[#3B1620] break-all select-all">
                  {adminUrl}
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard(adminUrl, 'admin_url')}
                  className="px-3.5 py-2 bg-[#FFFDF9] border border-[#ECD8C4] hover:border-[#C62828] rounded-xl text-xs font-medium text-[#3B1620] inline-flex items-center gap-1.5 transition-colors shrink-0"
                >
                  {copiedKey === 'admin_url' ? (
                    <Check className="w-3.5 h-3.5 text-[#477A50]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#6E5056]" />
                  )}
                  <span>{copiedKey === 'admin_url' ? 'Copied' : 'Copy Admin Link'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ECD8C4] text-xs">
                <span className="text-[#6E5056]">
                  Expires {adminInvite.expiresAt ? new Date(adminInvite.expiresAt).toLocaleDateString() : 'in 14 days'} · Share privately with trusted coordinators only
                </span>

                <div className="flex items-center gap-2">
                  {confirmRegenerateType === 'admin' ? (
                    <span className="inline-flex items-center gap-1.5 bg-[#FFF5E6] px-2.5 py-1 rounded-lg border border-[#ECD8C4]">
                      <span className="text-[11px] text-[#3B1620]">Invalidate previous link?</span>
                      <button
                        type="button"
                        onClick={handleGenerateAdminLink}
                        disabled={Boolean(busyKey)}
                        className="px-2 py-0.5 bg-[#781B32] text-[#FFFDF9] rounded text-[11px] font-medium"
                      >
                        {busyKey === 'admin_gen' ? 'Working...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRegenerateType(null)}
                        className="px-2 py-0.5 border border-[#ECD8C4] bg-[#FFFDF9] rounded text-[11px]"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRevokeType(null);
                        setConfirmRegenerateType('admin');
                      }}
                      className="px-3 py-1.5 bg-[#FFFDF9] border border-[#ECD8C4] hover:border-[#F4A51C] rounded-xl text-xs font-medium text-[#3B1620] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#F4A51C]" />
                      <span>Regenerate</span>
                    </button>
                  )}

                  {confirmRevokeType === 'admin' ? (
                    <span className="inline-flex items-center gap-1.5 bg-red-50 px-2.5 py-1 rounded-lg border border-[#C62828]/30">
                      <span className="text-[11px] text-[#C62828]">Revoke admin link?</span>
                      <button
                        type="button"
                        onClick={handleRevokeAdminLink}
                        disabled={Boolean(busyKey)}
                        className="px-2 py-0.5 bg-[#C62828] text-[#FFFDF9] rounded text-[11px] font-medium"
                      >
                        {busyKey === 'admin_rev' ? 'Revoking...' : 'Revoke'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeType(null)}
                        className="px-2 py-0.5 border border-[#ECD8C4] bg-[#FFFDF9] rounded text-[11px]"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRegenerateType(null);
                        setConfirmRevokeType('admin');
                      }}
                      className="px-3 py-1.5 text-[#C62828] hover:bg-red-50 border border-[#C62828]/30 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Revoke Link</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center bg-[#FFF5E6] rounded-xl border border-dashed border-[#ECD8C4] text-xs text-[#6E5056]">
              No active General Admin Invitation Link. Click &ldquo;Generate Admin Link&rdquo; above when you are ready to invite co-admins.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
