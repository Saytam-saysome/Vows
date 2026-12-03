interface FooterProps {
  onNavigateHome: () => void;
  onNavigateFeatures: () => void;
  onNavigateHowItWorks: () => void;
  onOpenAuth: () => void;
}

export function Footer({
  onNavigateHome,
  onNavigateFeatures,
  onNavigateHowItWorks,
  onOpenAuth,
}: FooterProps) {
  return (
    <footer className="bg-[#FAF8F3] border-t border-[#E8E1D5] py-16 text-[#81796D]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <span className="font-serif text-3xl tracking-widest text-[#282622] font-semibold block">
              VOWS
            </span>
            <p className="text-xs text-[#81796D] leading-relaxed max-w-xs">
              The premier wedding management platform for couples and families crafting unforgettable, meticulously coordinated celebrations.
            </p>
            <p className="text-xs text-[#B69A69] italic font-serif">
              Designed with love for modern Indian weddings.
            </p>
          </div>

          {/* Platform Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#282622]">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={onNavigateHome} className="hover:text-[#282622] transition-colors">
                  Home
                </button>
              </li>
              <li>
                <button onClick={onNavigateFeatures} className="hover:text-[#282622] transition-colors">
                  Features & Functions
                </button>
              </li>
              <li>
                <button onClick={onNavigateHowItWorks} className="hover:text-[#282622] transition-colors">
                  How It Works
                </button>
              </li>
              <li>
                <button onClick={onOpenAuth} className="hover:text-[#282622] transition-colors">
                  Sign In / Create Account
                </button>
              </li>
            </ul>
          </div>

          {/* Experiences */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#282622]">Experiences</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <span className="text-[#282622]">Couple Planning Suite</span>
              </li>
              <li>
                <span className="text-[#282622]">Family Administration Hub</span>
              </li>
              <li>
                <span className="text-[#282622]">Guest Mobile Portal & RSVP</span>
              </li>
              <li>
                <span className="text-[#282622]">Dietary & Food Analytics</span>
              </li>
            </ul>
          </div>

          {/* Contact & Concierge */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#282622]">Concierge & Contact</h4>
            <p className="text-xs leading-relaxed">
              Curated hospitality and technical support for bespoke destination weddings.
            </p>
            <div className="text-xs space-y-1">
              <p className="text-[#282622]">concierge@vows-luxury.com</p>
              <p>+91 (0294) 243-1200 · Udaipur, Rajasthan</p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-[#E8E1D5] pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#81796D] gap-4">
          <p>© 2026 VOWS Wedding Platform. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-[#282622] cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#282622] cursor-pointer">Terms of Service</span>
            <span className="hover:text-[#282622] cursor-pointer">Security Standards</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
