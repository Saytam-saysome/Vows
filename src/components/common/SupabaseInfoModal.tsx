import { useState } from 'react';
import { X, Database, Check, Copy, Shield, Server, FileText } from 'lucide-react';
import { weddingStorage } from '../../services/storage';

interface SupabaseInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SupabaseInfoModal({ isOpen, onClose }: SupabaseInfoModalProps) {
  const [copied, setCopied] = useState(false);
  const weddings = weddingStorage.getWeddings();
  const activeWedding = weddingStorage.getWeddingById(weddingStorage.getActiveWeddingId());
  const stats = activeWedding ? weddingStorage.getWeddingStats(activeWedding.id) : null;

  if (!isOpen) return null;

  const sqlSchema = `-- ==========================================
-- VOWS PLATFORM: POSTGRESQL / SUPABASE SCHEMA
-- ==========================================

-- 1. Profiles (User Identity)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Weddings
CREATE TABLE IF NOT EXISTS public.weddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  bride_name TEXT NOT NULL,
  groom_name TEXT NOT NULL,
  wedding_date DATE NOT NULL,
  location TEXT NOT NULL,
  venue_city TEXT NOT NULL,
  cover_image TEXT,
  story TEXT,
  status TEXT DEFAULT 'planning' CHECK (status IN ('planning', 'in_progress', 'completed')),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Wedding Members & Roles (RBAC)
CREATE TABLE IF NOT EXISTS public.wedding_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID REFERENCES public.weddings(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'event_manager')),
  side TEXT DEFAULT 'joint' CHECK (side IN ('bride', 'groom', 'joint')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'invited', 'declined')),
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  joined_at TIMESTAMPTZ
);

-- 4. Events / Functions (Haldi, Mehendi, Sangeet, Wedding, Reception)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID REFERENCES public.weddings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  venue_name TEXT NOT NULL,
  venue_address TEXT NOT NULL,
  map_url TEXT,
  cover_image TEXT,
  dress_code TEXT,
  is_published BOOLEAN DEFAULT true,
  sort_order INT DEFAULT 0
);

-- 5. Event Information Sections
CREATE TABLE IF NOT EXISTS public.event_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  content TEXT NOT NULL,
  media_url TEXT,
  link_url TEXT,
  sort_order INT DEFAULT 0
);

-- 6. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID REFERENCES public.weddings(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  author_name TEXT NOT NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent', 'pinned')),
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Guest Parties (Households)
CREATE TABLE IF NOT EXISTS public.guest_parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID REFERENCES public.weddings(id) ON DELETE CASCADE,
  primary_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  max_attendees INT NOT NULL DEFAULT 1,
  notes TEXT,
  invitation_token TEXT UNIQUE NOT NULL,
  invite_status TEXT DEFAULT 'created' CHECK (invite_status IN ('created', 'sent', 'viewed', 'rsvp_completed', 'revoked')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Event Guest Access
CREATE TABLE IF NOT EXISTS public.event_guest_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_party_id UUID REFERENCES public.guest_parties(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  UNIQUE(guest_party_id, event_id)
);

-- 9. Event RSVPs
CREATE TABLE IF NOT EXISTS public.event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_party_id UUID REFERENCES public.guest_parties(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('attending', 'not_attending', 'maybe')),
  attendee_count INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(guest_party_id, event_id)
);

-- 10. RSVP Individual Attendees & Dietary Preferences
CREATE TABLE IF NOT EXISTS public.rsvp_attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rsvp_id UUID REFERENCES public.event_rsvps(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  food_preference TEXT NOT NULL CHECK (food_preference IN ('veg', 'non_veg', 'special')),
  dietary_notes TEXT,
  is_child BOOLEAN DEFAULT false
);

-- 11. Activity Logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID REFERENCES public.weddings(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security (RLS) Policies
ALTER TABLE public.weddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rsvp_attendees ENABLE ROW LEVEL SECURITY;
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#282622]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F3] border border-[#E8E1D5] w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E8E1D5] flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F2EDE3] border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl text-[#282622] font-semibold">
                Database Architecture & Supabase Integration
              </h3>
              <p className="text-xs text-[#81796D]">
                Relational schema, Row-Level Security, and persistence status
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#E8E1D5] flex items-center justify-center text-[#81796D] hover:text-[#282622] hover:bg-[#F2EDE3] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Status Banner */}
          <div className="p-4 rounded-xl border border-[#E8E1D5] bg-[#F2EDE3]/50 flex items-start gap-3">
            <Server className="w-5 h-5 text-[#83977B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-[#282622] uppercase tracking-wider">
                Current Engine: Reactive LocalStorage Store with Realtime Bus
              </h4>
              <p className="text-xs text-[#81796D] leading-relaxed">
                All models adhere strictly to PostgreSQL relational rules. Any changes in the UI (creating events, adding guests, submitting RSVPs with dietary preferences) are saved persistently and reactively update stats in real-time.
              </p>
            </div>
          </div>

          {/* Live Data Summary */}
          {activeWedding && stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-white rounded-xl border border-[#E8E1D5]">
                <p className="text-[10px] text-[#81796D] uppercase tracking-wider">Active Wedding</p>
                <p className="text-xs font-semibold text-[#282622] truncate mt-0.5">{activeWedding.brideName} & {activeWedding.groomName}</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#E8E1D5]">
                <p className="text-[10px] text-[#81796D] uppercase tracking-wider">Events Configured</p>
                <p className="text-xs font-semibold text-[#282622] tabular-nums mt-0.5">{stats.eventsCount} Functions</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#E8E1D5]">
                <p className="text-[10px] text-[#81796D] uppercase tracking-wider">Guest Households</p>
                <p className="text-xs font-semibold text-[#282622] tabular-nums mt-0.5">{stats.totalGuestHouseholds} Parties</p>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#E8E1D5]">
                <p className="text-[10px] text-[#81796D] uppercase tracking-wider">Confirmed Attendees</p>
                <p className="text-xs font-semibold text-[#83977B] tabular-nums mt-0.5">{stats.totalConfirmedAttendees} Guests</p>
              </div>
            </div>
          )}

          {/* Supabase PostgreSQL Schema */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#282622] flex items-center gap-1.5 uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5 text-[#B69A69]" />
                PostgreSQL Relational Schema (12 Tables)
              </span>
              <button
                onClick={handleCopy}
                className="px-2.5 py-1 text-xs rounded-lg border border-[#E8E1D5] bg-white hover:border-[#B69A69] text-[#282622] flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-[#83977B]" /> : <Copy className="w-3 h-3 text-[#81796D]" />}
                <span>{copied ? 'Copied SQL' : 'Copy DDL'}</span>
              </button>
            </div>
            <pre className="p-4 bg-[#282622] text-[#FAF8F3]/90 rounded-xl text-xs font-mono overflow-x-auto max-h-60 leading-relaxed border border-[#3D3A34]">
              {sqlSchema}
            </pre>
          </div>

          {/* Production Configuration Steps */}
          <div className="space-y-2 border-t border-[#E8E1D5] pt-4">
            <h4 className="text-xs font-semibold text-[#282622] uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#B69A69]" />
              Production Deployment Blueprint
            </h4>
            <ol className="list-decimal list-inside text-xs text-[#81796D] space-y-1.5 leading-relaxed pl-1">
              <li>Deploy this application to Vercel or Cloud Run.</li>
              <li>Execute the SQL migration above in Supabase SQL Editor.</li>
              <li>In Supabase Authentication &rarr; Providers, enable Phone OTP (via Twilio, MessageBird or Vonage).</li>
              <li>Add <code className="bg-white px-1 py-0.5 rounded border border-[#E8E1D5] text-[#282622]">VITE_SUPABASE_URL</code> and <code className="bg-white px-1 py-0.5 rounded border border-[#E8E1D5] text-[#282622]">VITE_SUPABASE_ANON_KEY</code> to environment variables.</li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F2EDE3] border-t border-[#E8E1D5] flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors"
          >
            Close Overview
          </button>
        </div>
      </div>
    </div>
  );
}
