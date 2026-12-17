import { useEffect, useState } from 'react';
import { User, LogOut, Menu, X } from 'lucide-react';
import { UserProfile } from '../../types/wedding';

interface HeaderProps {
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNavigateHome: () => void;
  onNavigateFeatures: () => void;
  onNavigateHowItWorks: () => void;
  onNavigateDashboard: () => void;
}

const NAV_LINKS = [
  { id: 'ceremonies', label: 'Ceremonies' },
  { id: 'features', label: 'How It Works' },
  { id: 'past-events', label: 'Past Weddings' },
  { id: 'reviews', label: 'Reviews' },
];

export function Header({
  currentUser,
  onOpenAuth,
  onLogout,
  onNavigateHome,
  onNavigateDashboard,
}: HeaderProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Highlight the nav link for the section currently in view
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) setActiveId(e.target.id);
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    NAV_LINKS.forEach(l => {
      const el = document.getElementById(l.id);
      if (el) observer.observe(el);
    });
    const onScroll = () => {
      if (window.scrollY < 200) setActiveId(null);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const goTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#ECD8C4] transition-all">
      <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={onNavigateHome}
          className="text-2xl font-serif tracking-[0.2em] text-[#781B32] hover:text-[#C62828] transition-colors whitespace-nowrap shrink-0 text-left font-semibold"
        >
          VOWS
        </button>

        {/* Zone 2: Section navigation (scrolls to each part of the page) */}
        <nav className="hidden md:flex items-center gap-8 text-xs uppercase tracking-widest text-[#6E5056] font-medium">
          {NAV_LINKS.map(l => (
            <button
              key={l.id}
              onClick={() => goTo(l.id)}
              aria-current={activeId === l.id ? 'true' : undefined}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#C62828] after:absolute after:left-0 after:-bottom-0.5 after:h-px after:bg-[#C99A45] after:transition-all after:duration-300 ${
                activeId === l.id ? 'text-[#C62828] after:w-full' : 'after:w-0 hover:after:w-full'
              }`}
            >
              {l.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {currentUser ? (
            <div className="flex items-center gap-2">
              <button
                onClick={onNavigateDashboard}
                className="flex items-center gap-2 py-2 px-4 rounded-xl bg-[#781B32] text-[#FFFDF9] hover:bg-[#5E1426] transition-colors text-xs font-medium whitespace-nowrap shrink-0 shadow-xs"
              >
                <User className="w-3.5 h-3.5 text-[#F5C542]" />
                <span>{currentUser.fullName}</span>
              </button>
              <button
                onClick={onLogout}
                className="p-2 rounded-xl border border-[#ECD8C4] text-[#6E5056] hover:text-[#C62828] hover:bg-[#FDF0EB] transition-colors"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="py-2 px-5 rounded-xl btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] transition-all text-xs font-medium tracking-wide whitespace-nowrap shrink-0 shadow-xs"
            >
              Sign In
            </button>
          )}
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="md:hidden p-2 rounded-xl border border-[#ECD8C4] text-[#781B32] hover:bg-[#FDF0EB] transition-colors"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="md:hidden absolute top-full inset-x-0 shadow-lg border-t border-[#ECD8C4] bg-[#FFFDF9] px-6 py-3 flex flex-col text-xs uppercase tracking-widest font-medium">
          {NAV_LINKS.map(l => (
            <button
              key={l.id}
              onClick={() => goTo(l.id)}
              className={`text-left py-3 border-b border-[#ECD8C4]/60 last:border-b-0 ${
                activeId === l.id ? 'text-[#C62828]' : 'text-[#6E5056]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
