import { useState, useEffect } from 'react';
import { X, Database, Check, Copy, Shield, Server, AlertCircle } from 'lucide-react';
import { weddingStorage, ServerHealthStatus } from '../../services/storage';
import { isSupabaseConfigured } from '../../lib/supabase';

interface SupabaseInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SupabaseInfoModal({ isOpen, onClose }: SupabaseInfoModalProps) {
  const [copied, setCopied] = useState(false);
  const [health, setHealth] = useState<ServerHealthStatus | null>(null);
  const activeWedding = weddingStorage.getWeddingById(weddingStorage.getActiveWeddingId());
  const stats = activeWedding ? weddingStorage.getWeddingStats(activeWedding.id) : null;

  useEffect(() => {
    if (isOpen) {
      weddingStorage.checkHealth().then(setHealth);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const sqlNote = `-- Run /supabase/schema.sql (fresh DB) or /supabase/migration_email_auth_rls.sql (existing DB) in your Supabase SQL Editor
-- Connected Tables: profiles, weddings, wedding_members, events, event_sections,
-- announcements, guest_parties, guest_invitations, event_guest_access,
-- event_rsvps, rsvp_attendees, activity_logs`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlNote);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isFullyConnected = Boolean(isSupabaseConfigured && health?.databaseConnected);

  return (
    <div className="fixed inset-0 z-50 bg-[#3B1620]/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFF5E6] border border-[#ECD8C4] w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#ECD8C4] flex items-center justify-between bg-[#FFFDF9]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDF0EB] border border-[#ECD8C4] flex items-center justify-center text-[#F4A51C]">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl text-[#3B1620] font-semibold">
                Supabase PostgreSQL &amp; Auth Status
              </h3>
              <p className="text-xs text-[#6E5056]">
                12-table PostgreSQL relational database, Email/Password Auth, and Realtime sync
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#ECD8C4] flex items-center justify-center text-[#6E5056] hover:text-[#C62828] hover:bg-[#FDF0EB] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Status Banner */}
          <div className="p-4 rounded-xl border border-[#ECD8C4] bg-[#FDF0EB] flex items-start gap-3">
            {isFullyConnected ? (
              <Server className="w-5 h-5 text-[#477A50] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#F4A51C] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-[#3B1620] uppercase tracking-wider">
                {isFullyConnected
                  ? 'Connected: Supabase PostgreSQL + Email Auth + Realtime'
                  : health?.serviceRoleConfigured === false
                  ? 'Server Key Needed: Set SUPABASE_SERVICE_ROLE_KEY'
                  : 'Checking Supabase Connection'}
              </h4>
              <p className="text-xs text-[#6E5056] leading-relaxed">
                {isFullyConnected
                  ? 'All weddings, events, announcements, guest invitations, and RSVPs are persisted directly in your Supabase PostgreSQL database.'
                  : health?.error ||
                    'Ensure VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and server-side SUPABASE_SERVICE_ROLE_KEY are configured in .env.local.'}
              </p>
            </div>
          </div>

          {/* Live Data Summary */}
          {activeWedding && stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4]">
                <p className="text-[10px] text-[#6E5056] uppercase tracking-wider">Active Wedding</p>
                <p className="text-xs font-semibold text-[#3B1620] truncate mt-0.5">
                  {activeWedding.brideName} &amp; {activeWedding.groomName}
                </p>
              </div>
              <div className="p-3 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4]">
                <p className="text-[10px] text-[#6E5056] uppercase tracking-wider">Events Configured</p>
                <p className="text-xs font-semibold text-[#3B1620] tabular-nums mt-0.5">
                  {stats.eventsCount} Functions
                </p>
              </div>
              <div className="p-3 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4]">
                <p className="text-[10px] text-[#6E5056] uppercase tracking-wider">Guest Households</p>
                <p className="text-xs font-semibold text-[#3B1620] tabular-nums mt-0.5">
                  {stats.totalGuestHouseholds} Parties
                </p>
              </div>
              <div className="p-3 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4]">
                <p className="text-[10px] text-[#6E5056] uppercase tracking-wider">Confirmed Attendees</p>
                <p className="text-xs font-semibold text-[#477A50] tabular-nums mt-0.5">
                  {stats.totalConfirmedAttendees} Guests
                </p>
              </div>
            </div>
          )}

          {/* Setup Steps */}
          <div className="space-y-2 border-t border-[#ECD8C4] pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#3B1620] uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#C62828]" />
                Required Environment &amp; Schema
              </h4>
              <button
                type="button"
                onClick={handleCopy}
                className="px-2.5 py-1 text-xs rounded-lg border border-[#ECD8C4] bg-[#FFFDF9] hover:border-[#C62828] text-[#3B1620] flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-[#477A50]" /> : <Copy className="w-3 h-3 text-[#6E5056]" />}
                <span>{copied ? 'Copied' : 'Copy Note'}</span>
              </button>
            </div>
            <ol className="list-decimal list-inside text-xs text-[#6E5056] space-y-1.5 leading-relaxed pl-1">
              <li>
                Run <code className="bg-[#FFFDF9] px-1 py-0.5 rounded border border-[#ECD8C4] text-[#3B1620]">/supabase/migration_email_auth_rls.sql</code> (or <code className="bg-[#FFFDF9] px-1 py-0.5 rounded border border-[#ECD8C4] text-[#3B1620]">/supabase/schema.sql</code> on a fresh project) in Supabase SQL Editor.
              </li>
              <li>Enable Email provider under Supabase Authentication &rarr; Providers.</li>
              <li>
                Set <code className="bg-[#FFFDF9] px-1 py-0.5 rounded border border-[#ECD8C4] text-[#3B1620]">VITE_SUPABASE_URL</code>,{' '}
                <code className="bg-[#FFFDF9] px-1 py-0.5 rounded border border-[#ECD8C4] text-[#3B1620]">VITE_SUPABASE_ANON_KEY</code>, and server-only{' '}
                <code className="bg-[#FFFDF9] px-1 py-0.5 rounded border border-[#ECD8C4] text-[#3B1620]">SUPABASE_SERVICE_ROLE_KEY</code> in <code className="bg-[#FFFDF9] px-1 py-0.5 rounded border border-[#ECD8C4] text-[#3B1620]">.env.local</code>.
              </li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FDF0EB] border-t border-[#ECD8C4] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
