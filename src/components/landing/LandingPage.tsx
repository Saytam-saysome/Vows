import { useState } from 'react';
import {
  Calendar,
  Users,
  Bell,
  UtensilsCrossed,
  ArrowRight,
  Sparkles,
  MapPin,
  CheckCircle2,
  Clock,
  Shield,
  Send
} from 'lucide-react';
import { Wedding } from '../../types/wedding';

interface LandingPageProps {
  onStartPlanning: () => void;
  onExploreWorkspace: () => void;
  onOpenGuestPreview: () => void;
  sampleWedding?: Wedding;
}

export function LandingPage({
  onStartPlanning,
  onExploreWorkspace,
  onOpenGuestPreview,
  sampleWedding,
}: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<'couple' | 'admin' | 'guest'>('couple');

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#282622] font-sans selection:bg-[#B69A69]/20 selection:text-[#282622]">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-20 md:pt-16 md:pb-28 border-b border-[#E8E1D5]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Editorial Proposition */}
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-4">
                <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
                  The Luxury Wedding Platform
                </span>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#282622] leading-[1.1] font-normal tracking-tight [text-wrap:balance]">
                  Every Wedding. <br />
                  Every Moment. <br />
                  <span className="italic text-[#B69A69]">Beautifully Managed.</span>
                </h1>
                <p className="text-base sm:text-lg text-[#81796D] leading-relaxed max-w-xl font-light">
                  One beautiful space to plan your celebrations, coordinate your loved ones, and make every wedding moment unforgettable.
                </p>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={onStartPlanning}
                  className="py-3 px-8 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-all text-sm font-medium tracking-wide shadow-md hover:shadow-lg flex items-center gap-2"
                >
                  <span>Start Planning</span>
                  <ArrowRight className="w-4 h-4 text-[#B69A69]" />
                </button>

                <button
                  onClick={onExploreWorkspace}
                  className="py-3 px-6 rounded-xl border border-[#E8E1D5] bg-white text-[#282622] hover:bg-[#F2EDE3] hover:border-[#B69A69] transition-all text-sm font-medium"
                >
                  Explore Features
                </button>
              </div>

              {/* Trust Indicators */}
              <div className="pt-6 border-t border-[#E8E1D5]/70 grid grid-cols-3 gap-6 text-xs text-[#81796D]">
                <div>
                  <p className="font-serif text-xl sm:text-2xl text-[#282622] font-semibold tabular-nums">100%</p>
                  <p className="mt-0.5">Real-time RSVP sync</p>
                </div>
                <div>
                  <p className="font-serif text-xl sm:text-2xl text-[#282622] font-semibold tabular-nums">0%</p>
                  <p className="mt-0.5">Food wastage on waste</p>
                </div>
                <div>
                  <p className="font-serif text-xl sm:text-2xl text-[#282622] font-semibold tabular-nums">Mobile</p>
                  <p className="mt-0.5">WhatsApp guest portal</p>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Visual Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden border border-[#E8E1D5] shadow-2xl bg-[#F2EDE3] aspect-[4/5] sm:aspect-[3/4]">
                <img
                  src="/src/assets/images/vows_hero_wedding_1794475510365.jpg"
                  alt="Luxury Indian Wedding Couple Walkway"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                  <span className="font-serif italic text-sm text-[#FAF8F3]/90">
                    The Udaipur Palace Wedding
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl text-white font-normal mt-1">
                    Meera & Kabir
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-white/80 mt-2">
                    <MapPin className="w-3.5 h-3.5 text-[#B69A69]" />
                    <span>Taj Lake Palace, Udaipur</span>
                    <span>·</span>
                    <span>Dec 2026</span>
                  </div>
                </div>
              </div>

              {/* Floating Quick Card */}
              <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl border border-[#E8E1D5] shadow-xl max-w-xs hidden sm:block">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FAF8F3] border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
                    <UtensilsCrossed className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#282622]">Precision Catering</p>
                    <p className="text-[11px] text-[#81796D]">184 Veg · 96 Non-Veg tracked</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Features Section */}
      <section id="features" className="py-20 md:py-28 max-w-7xl mx-auto px-6">
        <div className="max-w-2xl mb-16 space-y-3">
          <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
            Crafted for Celebrations
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#282622] font-normal leading-tight">
            Designed for the Complexity and Grandeur of Modern Weddings
          </h2>
          <p className="text-sm sm:text-base text-[#81796D] leading-relaxed">
            Eliminate chaotic spreadsheets, fragmented WhatsApp groups, and last-minute catering confusion.
          </p>
        </div>

        {/* Feature Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Feature 1 */}
          <div className="bg-white p-8 rounded-2xl border border-[#E8E1D5] space-y-6 hover:border-[#B69A69]/50 transition-all shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#FAF8F3] border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#81796D] font-medium block">
                01. Multi-Event Architecture
              </span>
              <h3 className="font-serif text-2xl text-[#282622] font-semibold">
                Plan Every Celebration
              </h3>
              <p className="text-sm text-[#81796D] leading-relaxed">
                Configure Haldi, Mehendi, Engagement, Sangeet, Wedding Ceremony (Pheras), and Imperial Reception. Provide distinct venues, curated dress codes, schedules, Google Maps directions, and personalized notes for each function.
              </p>
            </div>
            <div className="pt-4 border-t border-[#E8E1D5] flex items-center gap-4 text-xs text-[#81796D]">
              <span>Separate venue schedules</span>
              <span>·</span>
              <span>Dress code inspiration</span>
              <span>·</span>
              <span>Custom rituals</span>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="bg-white p-8 rounded-2xl border border-[#E8E1D5] space-y-6 hover:border-[#B69A69]/50 transition-all shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#FAF8F3] border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#81796D] font-medium block">
                02. Family Coordination
              </span>
              <h3 className="font-serif text-2xl text-[#282622] font-semibold">
                Bring Your Family Together
              </h3>
              <p className="text-sm text-[#81796D] leading-relaxed">
                Invite bride and groom parents, siblings, and key coordinators as administrators. Assign granular roles (Owner, Admin, Event Manager) so everyone stays aligned without stepping on each other's work.
              </p>
            </div>
            <div className="pt-4 border-t border-[#E8E1D5] flex items-center gap-4 text-xs text-[#81796D]">
              <span>Bride & Groom co-owners</span>
              <span>·</span>
              <span>Family roles</span>
              <span>·</span>
              <span>Secure permissions</span>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="bg-white p-8 rounded-2xl border border-[#E8E1D5] space-y-6 hover:border-[#B69A69]/50 transition-all shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#FAF8F3] border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <Bell className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#81796D] font-medium block">
                03. Frictionless Communication
              </span>
              <h3 className="font-serif text-2xl text-[#282622] font-semibold">
                Keep Every Guest Informed
              </h3>
              <p className="text-sm text-[#81796D] leading-relaxed">
                Share personalized digital invitation links over WhatsApp. Broadcast critical updates, weather advisories, venue gate changes, or shuttle timings straight to your guests' mobile dashboard without noisy chat groups.
              </p>
            </div>
            <div className="pt-4 border-t border-[#E8E1D5] flex items-center gap-4 text-xs text-[#81796D]">
              <span>WhatsApp-ready links</span>
              <span>·</span>
              <span>Pinned broadcasts</span>
              <span>·</span>
              <span>Event-targeted alerts</span>
            </div>
          </div>

          {/* Feature 4 */}
          <div className="bg-white p-8 rounded-2xl border border-[#E8E1D5] space-y-6 hover:border-[#B69A69]/50 transition-all shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#FAF8F3] border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#81796D] font-medium block">
                04. Real-Time Headcounts & Dietary
              </span>
              <h3 className="font-serif text-2xl text-[#282622] font-semibold">
                Know Your Numbers Before the Big Day
              </h3>
              <p className="text-sm text-[#81796D] leading-relaxed">
                Collect exact attendance per function. Track individual attendee names, vegetarian vs non-vegetarian preferences, and special dietary needs (Jain, gluten-free, allergies) so your caterers cook with pinpoint precision.
              </p>
            </div>
            <div className="pt-4 border-t border-[#E8E1D5] flex items-center gap-4 text-xs text-[#81796D]">
              <span>Individual guest dietary</span>
              <span>·</span>
              <span>Event-by-event RSVPs</span>
              <span>·</span>
              <span>One-click CSV export</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Dashboard Preview */}
      <section className="py-16 md:py-24 bg-[#F2EDE3]/60 border-t border-b border-[#E8E1D5]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
              Experience the Interface
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#282622] font-normal">
              Three Dedicated Portals. One Harmonious System.
            </h2>
            <p className="text-sm text-[#81796D]">
              Switch tabs below to preview the couple workspace, admin controls, or mobile guest invitation experience.
            </p>

            {/* Segmented Control */}
            <div className="inline-flex p-1 bg-white rounded-xl border border-[#E8E1D5] shadow-xs mt-4">
              <button
                onClick={() => setActiveTab('couple')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
                  activeTab === 'couple'
                    ? 'bg-[#282622] text-[#FAF8F3]'
                    : 'text-[#81796D] hover:text-[#282622]'
                }`}
              >
                Couple Dashboard
              </button>
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
                  activeTab === 'admin'
                    ? 'bg-[#282622] text-[#FAF8F3]'
                    : 'text-[#81796D] hover:text-[#282622]'
                }`}
              >
                Wedding Administration
              </button>
              <button
                onClick={() => setActiveTab('guest')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
                  activeTab === 'guest'
                    ? 'bg-[#282622] text-[#FAF8F3]'
                    : 'text-[#81796D] hover:text-[#282622]'
                }`}
              >
                Guest Mobile Invitation
              </button>
            </div>
          </div>

          {/* Interactive Screen Preview */}
          <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xl overflow-hidden p-6 sm:p-8">
            {activeTab === 'couple' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8E1D5] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#282622] font-medium">Your Weddings</h4>
                    <p className="text-xs text-[#81796D]">Manage your ongoing celebrations and co-planned weddings</p>
                  </div>
                  <button
                    onClick={onStartPlanning}
                    className="py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] text-xs font-medium flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <span>+ Create a New Wedding</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-[#E8E1D5] rounded-xl p-5 bg-[#FAF8F3] space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#B69A69] font-medium">Role: Co-Owner</span>
                        <h5 className="font-serif text-xl font-semibold text-[#282622] mt-0.5">Meera & Kabir</h5>
                        <p className="text-xs text-[#81796D]">Taj Lake Palace, Udaipur · Dec 18, 2026</p>
                      </div>
                      <span className="text-xs text-[#83977B] font-medium">Active Planning</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E8E1D5] text-xs text-[#81796D]">
                      <div><strong className="text-[#282622]">5</strong> Events</div>
                      <div><strong className="text-[#282622]">4</strong> Admins</div>
                      <div><strong className="text-[#282622]">280</strong> Invited</div>
                    </div>
                    <button
                      onClick={onExploreWorkspace}
                      className="w-full py-2 bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-xs font-medium text-[#282622] transition-colors"
                    >
                      Open Workspace &rarr;
                    </button>
                  </div>

                  <div className="border border-dashed border-[#E8E1D5] rounded-xl p-6 flex flex-col items-center justify-center text-center space-y-3 bg-[#FAF8F3]/50">
                    <div className="w-10 h-10 rounded-full bg-white border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#282622]">Plan another celebration?</p>
                      <p className="text-xs text-[#81796D] max-w-xs mt-0.5">Host an engagement, anniversary, or joint family wedding.</p>
                    </div>
                    <button
                      onClick={onStartPlanning}
                      className="text-xs text-[#B69A69] font-medium hover:underline"
                    >
                      Start New Setup &rarr;
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admin' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8E1D5] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#282622] font-medium">Taj Lake Palace Wedding Overview</h4>
                    <p className="text-xs text-[#81796D]">Real-time analytics for catering, family permissions, and RSVP completion</p>
                  </div>
                  <button
                    onClick={onExploreWorkspace}
                    className="py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] text-xs font-medium self-start sm:self-auto"
                  >
                    Open Live Admin Suite
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Total Invited Capacity</span>
                    <p className="font-serif text-2xl text-[#282622] font-semibold tabular-nums mt-1">280</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">Across 85 Households</p>
                  </div>
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Confirmed Attendees</span>
                    <p className="font-serif text-2xl text-[#83977B] font-semibold tabular-nums mt-1">224</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">80% response rate</p>
                  </div>
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Vegetarian Headcount</span>
                    <p className="font-serif text-2xl text-[#282622] font-semibold tabular-nums mt-1">146</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">Includes 18 Jain meals</p>
                  </div>
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Non-Vegetarian Headcount</span>
                    <p className="font-serif text-2xl text-[#282622] font-semibold tabular-nums mt-1">78</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">Gourmet coastal & kebabs</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'guest' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8E1D5] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#282622] font-medium">Digital Wedding Invitation</h4>
                    <p className="text-xs text-[#81796D]">Personalized mobile experience delivered seamlessly via WhatsApp</p>
                  </div>
                  <button
                    onClick={onOpenGuestPreview}
                    className="py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] text-xs font-medium self-start sm:self-auto"
                  >
                    Launch Interactive Guest View
                  </button>
                </div>

                <div className="max-w-md mx-auto bg-[#FAF8F3] border border-[#E8E1D5] rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="text-center space-y-1">
                    <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase">Welcome</span>
                    <h5 className="font-serif text-xl font-normal text-[#282622]">The Sharma Family</h5>
                    <p className="text-xs text-[#81796D]">You are warmly invited to 5 celebration functions</p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-[#E8E1D5] space-y-2 text-xs">
                    <div className="flex items-center justify-between font-medium">
                      <span>Haldi & Phoolon Ki Holi</span>
                      <span className="text-[#83977B]">Attending (3)</span>
                    </div>
                    <div className="flex items-center justify-between font-medium">
                      <span>Sangeet Night</span>
                      <span className="text-[#83977B]">Attending (4)</span>
                    </div>
                    <div className="flex items-center justify-between font-medium">
                      <span>Pheras & Wedding Dinner</span>
                      <span className="text-[#83977B]">Attending (4)</span>
                    </div>
                  </div>

                  <button
                    onClick={onOpenGuestPreview}
                    className="w-full py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors"
                  >
                    Manage RSVP & Dietary Preferences
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-20 md:py-28 max-w-5xl mx-auto px-6 text-center space-y-6">
        <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
          Begin Your Celebration
        </span>
        <h2 className="font-serif text-3xl sm:text-5xl text-[#282622] font-normal leading-tight">
          Create a Wedding Experience Your Loved Ones Will Never Forget
        </h2>
        <p className="text-base text-[#81796D] max-w-xl mx-auto font-light">
          From the first Haldi turmeric touch to the final champagne toast at the reception, coordinate every detail with effortless elegance.
        </p>
        <div className="pt-4 flex justify-center gap-4">
          <button
            onClick={onStartPlanning}
            className="py-3 px-8 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-all text-sm font-medium tracking-wide shadow-md hover:shadow-lg flex items-center gap-2"
          >
            <span>Start Planning for Free</span>
            <ArrowRight className="w-4 h-4 text-[#B69A69]" />
          </button>
        </div>
      </section>
    </div>
  );
}
