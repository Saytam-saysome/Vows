import { MarigoldDivider } from '../common/IndianMotifs';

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
    <footer className="bg-[#FDF0EB] border-t border-[#ECD8C4] py-16 text-[#6E5056]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-12">
          <MarigoldDivider />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-14">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <span className="font-serif text-3xl tracking-[0.2em] text-[#781B32] font-semibold block">
              VOWS
            </span>
            <p className="text-xs text-[#6E5056] leading-relaxed max-w-xs">
              The premier wedding management platform for couples and families crafting joyous, meticulously coordinated celebrations.
            </p>
            <p className="text-xs text-[#C62828] italic font-serif">
              Crafted with warmth for modern Indian weddings.
            </p>
          </div>

          {/* Platform Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B1620]">Platform</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={onNavigateHome} className="hover:text-[#C62828] transition-colors">
                  Home
                </button>
              </li>
              <li>
                <button onClick={onNavigateFeatures} className="hover:text-[#C62828] transition-colors">
                  Features &amp; Functions
                </button>
              </li>
              <li>
                <button onClick={onNavigateHowItWorks} className="hover:text-[#C62828] transition-colors">
                  How It Works
                </button>
              </li>
              <li>
                <button onClick={onOpenAuth} className="hover:text-[#C62828] transition-colors">
                  Sign In / Create Account
                </button>
              </li>
            </ul>
          </div>

          {/* Experiences */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B1620]">Experiences</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <span className="text-[#3B1620]">Couple Planning Suite</span>
              </li>
              <li>
                <span className="text-[#3B1620]">Family Administration Hub</span>
              </li>
              <li>
                <span className="text-[#3B1620]">Guest Mobile Portal &amp; RSVP</span>
              </li>
              <li>
                <span className="text-[#3B1620]">Dietary &amp; Food Analytics</span>
              </li>
            </ul>
          </div>

          {/* Contact & Concierge */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B1620]">Concierge &amp; Contact</h4>
            <p className="text-xs leading-relaxed">
              Curated hospitality and technical support for bespoke destination weddings.
            </p>
            <div className="text-xs space-y-1">
              <p className="text-[#3B1620]">concierge@vows-celebrations.com</p>
              <p>+91 (0294) 243-1200 · Udaipur, Rajasthan</p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-[#ECD8C4] pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#6E5056] gap-4">
          <p>© 2026 VOWS Wedding Platform. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-[#3B1620] cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#3B1620] cursor-pointer">Terms of Service</span>
            <span className="hover:text-[#3B1620] cursor-pointer">Security Standards</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
