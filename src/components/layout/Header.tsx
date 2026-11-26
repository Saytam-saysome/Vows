import { User } from 'lucide-react';
import { UserProfile } from '../../types/wedding';

interface HeaderProps {
  currentUser?: UserProfile | null;
  onOpenAuth: () => void;
  onNavigateHome: () => void;
  onNavigateFeatures: () => void;
  onNavigateHowItWorks: () => void;
  onNavigateDashboard: () => void;
}

export function Header({
  currentUser,
  onOpenAuth,
  onNavigateHome,
  onNavigateFeatures,
  onNavigateHowItWorks,
  onNavigateDashboard,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F3]/90 backdrop-blur-md border-b border-[#E8E1D5] transition-all">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={onNavigateHome}
          className="text-2xl font-serif tracking-widest text-[#282622] hover:text-[#B69A69] transition-colors whitespace-nowrap shrink-0 text-left font-medium"
        >
          VOWS
        </button>

        {/* Zone 2: 4–5 clean single-line text navigation links */}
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
            onClick={onNavigateDashboard}
            className="hover:text-[#282622] transition-colors whitespace-nowrap shrink-0"
          >
            Couple Hub
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {currentUser ? (
            <button
              onClick={onNavigateDashboard}
              className="flex items-center gap-2 py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-colors text-xs font-medium whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5 text-[#B69A69]" />
              <span>{currentUser.fullName}</span>
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="py-2 px-5 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-all text-xs font-medium tracking-wide whitespace-nowrap shrink-0 shadow-xs"
            >
              Get Started
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
