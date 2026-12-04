import { useState } from 'react';
import {
  Calendar,
  Users,
  Bell,
  UtensilsCrossed,
  ArrowRight,
  Sparkles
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
}: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<'couple' | 'admin' | 'guest'>('couple');

  return (
    <div className="bg-[#FAF8F3] text-[#282622] font-sans selection:bg-[#B69A69]/20 selection:text-[#282622]">
      {/* 4 Core Features Section */}
      <section id="features" className="py-16 md:py-24 max-w-7xl mx-auto px-6">
        <div className="max-w-2xl mb-14 space-y-3">
          <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
            How VOWS Works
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
          </div>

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
          </div>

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
                Share one general invitation link on WhatsApp for effortless guest registration. Broadcast critical updates, weather advisories, venue gate changes, or shuttle timings straight to your guests&apos; mobile portal.
              </p>
            </div>
          </div>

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
          </div>
        </div>
      </section>

      {/* Interactive Dashboard Preview */}
      <section className="py-16 md:py-20 bg-[#F2EDE3]/60 border-t border-b border-[#E8E1D5]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
              Platform Experiences
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#282622] font-normal">
              Three Dedicated Portals. One Harmonious System.
            </h2>

            <div className="inline-flex p-1 bg-white rounded-xl border border-[#E8E1D5] shadow-xs mt-4">
              <button
                type="button"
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
                type="button"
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
                type="button"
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

          <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xl overflow-hidden p-6 sm:p-8">
            {activeTab === 'couple' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8E1D5] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#282622] font-medium">Your Weddings</h4>
                    <p className="text-xs text-[#81796D]">Sign in to manage your ongoing celebrations and co-planned weddings</p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartPlanning}
                    className="py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] text-xs font-medium self-start sm:self-auto"
                  >
                    Sign In to Start Planning
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-[#E8E1D5] rounded-xl p-5 bg-[#FAF8F3] space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#B69A69] font-medium">Co-Owner Access</span>
                        <h5 className="font-serif text-xl font-semibold text-[#282622] mt-0.5">Meera & Kabir</h5>
                        <p className="text-xs text-[#81796D]">Taj Lake Palace, Udaipur · Dec 18, 2026</p>
                      </div>
                      <span className="text-xs text-[#83977B] font-medium">Active Planning</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E8E1D5] text-xs text-[#81796D]">
                      <div><strong className="text-[#282622]">5</strong> Events</div>
                      <div><strong className="text-[#282622]">4</strong> Admins</div>
                      <div><strong className="text-[#282622]">13</strong> Invited</div>
                    </div>
                  </div>

                  <div className="border border-dashed border-[#E8E1D5] rounded-xl p-6 flex flex-col items-center justify-center text-center space-y-3 bg-[#FAF8F3]/50">
                    <div className="w-10 h-10 rounded-full bg-white border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#282622]">Plan your own celebration</p>
                      <p className="text-xs text-[#81796D] max-w-xs mt-0.5">Sign in with your email and password to create your workspace.</p>
                    </div>
                    <button
                      type="button"
                      onClick={onStartPlanning}
                      className="text-xs text-[#B69A69] font-medium hover:underline"
                    >
                      Sign In & Create Wedding &rarr;
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admin' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8E1D5] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#282622] font-medium">Wedding Administration</h4>
                    <p className="text-xs text-[#81796D]">Real-time analytics for catering, family permissions, and RSVP completion</p>
                  </div>
                  <button
                    type="button"
                    onClick={onExploreWorkspace}
                    className="py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] text-xs font-medium self-start sm:self-auto"
                  >
                    Sign In for Admin Suite
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Event Management</span>
                    <p className="font-serif text-xl text-[#282622] font-semibold mt-1">Functions</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">Custom sections & maps</p>
                  </div>
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Streamlined Access</span>
                    <p className="font-serif text-xl text-[#83977B] font-semibold mt-1">General Links</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">Guest &amp; owner-only admin links</p>
                  </div>
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Food Precision</span>
                    <p className="font-serif text-xl text-[#282622] font-semibold mt-1">Veg / Non-Veg</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">Per-guest dietary tracking</p>
                  </div>
                  <div className="p-4 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5]">
                    <span className="text-[10px] text-[#81796D] uppercase tracking-wider">Data Persistence</span>
                    <p className="font-serif text-xl text-[#282622] font-semibold mt-1">Supabase</p>
                    <p className="text-[11px] text-[#81796D] mt-0.5">PostgreSQL + Realtime</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'guest' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E8E1D5] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#282622] font-medium">Digital Wedding Invitation</h4>
                    <p className="text-xs text-[#81796D]">Personalized mobile experience delivered via shareable links</p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenGuestPreview}
                    className="py-2 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] text-xs font-medium self-start sm:self-auto"
                  >
                    Open Guest Invite Lookup
                  </button>
                </div>

                <div className="max-w-md mx-auto bg-[#FAF8F3] border border-[#E8E1D5] rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="text-center space-y-1">
                    <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase">Welcome</span>
                    <h5 className="font-serif text-xl font-normal text-[#282622]">Personalized Guest Portal</h5>
                    <p className="text-xs text-[#81796D]">View wedding functions, schedule details, and submit meal preferences</p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenGuestPreview}
                    className="w-full py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors"
                  >
                    Enter Your Wedding Invite Link
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-16 md:py-20 max-w-5xl mx-auto px-6 text-center space-y-6">
        <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
          Begin Your Celebration
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl text-[#282622] font-normal leading-tight">
          Create a Wedding Experience Your Loved Ones Will Never Forget
        </h2>
        <div className="pt-2 flex justify-center gap-4">
          <button
            type="button"
            onClick={onStartPlanning}
            className="py-3 px-8 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-all text-sm font-medium tracking-wide shadow-md flex items-center gap-2"
          >
            <span>Sign In & Start Planning</span>
            <ArrowRight className="w-4 h-4 text-[#B69A69]" />
          </button>
        </div>
      </section>
    </div>
  );
}
