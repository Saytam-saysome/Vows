import { User, LogOut, Database } from 'lucide-react';
import { UserProfile } from '../../types/wedding';

interface HeaderProps {
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNavigateHome: () => void;
  onNavigateFeatures: () => void;
  onNavigateHowItWorks: () => void;
  onNavigateDashboard: () => void;
  onOpenSupabaseModal: () => void;
}

export function Header({
  currentUser,
  onOpenAuth,
  onLogout,
  onNavigateHome,
  onNavigateFeatures,
  onNavigateHowItWorks,
  onNavigateDashboard,
  onOpenSupabaseModal,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F3]/95 backdrop-blur-md border-b border-[#E8E1D5] transition-all">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={onNavigateHome}
          className="text-2xl font-serif tracking-widest text-[#282622] hover:text-[#B69A69] transition-colors whitespace-nowrap shrink-0 text-left font-medium"
        >
          VOWS
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-8 text-xs uppercase tracking-widest text-[#81796D] font-medium">
          <button
            onClick={onNavigateHome}
            className="hover:text-[#282622] transition-colors whitespace-nowrap shrink-0"
          >
            Home
          </button>
          <button
            onClick={onNavigateHowItWorks}
            className="hover:text-[#282622] transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </button>
          <button
            onClick={onNavigateFeatures}
            className="hover:text-[#282622] transition-colors whitespace-nowrap shrink-0"
          >
            Features
          </button>
          <button
            onClick={onOpenSupabaseModal}
            className="hover:text-[#282622] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5 text-[#B69A69]" />
            <span>Supabase</span>
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {currentUser ? (
            <div className="flex items-center gap-2">
              <button
                onClick={onNavigateDashboard}
                className="flex items-center gap-2 py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-colors text-xs font-medium whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 text-[#B69A69]" />
                <span>{currentUser.fullName}</span>
              </button>
              <button
                onClick={onLogout}
                className="p-2 rounded-xl border border-[#E8E1D5] text-[#81796D] hover:text-[#282622] hover:bg-white transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="py-2 px-5 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-all text-xs font-medium tracking-wide whitespace-nowrap shrink-0 shadow-xs"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
