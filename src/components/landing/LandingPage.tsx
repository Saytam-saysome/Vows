import { useState } from 'react';
import {
  Calendar,
  Users,
  Bell,
  UtensilsCrossed,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Wedding } from '../../types/wedding';
import { Reveal } from '../common/Reveal';
import { PastEventsShowcase } from './PastEventsShowcase';
import { ReviewsMarquee } from './ReviewsMarquee';
import { MarigoldDivider, ScallopedBorderBand, JharokhaArchOverlay } from '../common/IndianMotifs';

interface LandingPageProps {
  onStartPlanning: () => void;
  onExploreWorkspace: () => void;
  onOpenGuestInvite: () => void;
  sampleWedding?: Wedding;
}

const CEREMONY_SHOWCASE = [
  {
    name: 'Haldi & Phoolon Ki Holi',
    subtitle: 'Turmeric rituals & sunlit marigold showers',
    image: '/src/assets/images/haldi_courtyard_cover_1796476583901.jpg',
    accent: 'text-[#F4A51C]',
  },
  {
    name: 'Sangeet & Mehendi',
    subtitle: 'Rani pink drapes, henna & festive folk dances',
    image: '/src/assets/images/sangeet_mehendi_cover_1796476584292.jpg',
    accent: 'text-[#D93672]',
  },
  {
    name: 'Sacred Mandap Pheras',
    subtitle: 'Vedic vows beneath vermilion & marigold blooms',
    image: '/src/assets/images/hindu_pheras_ceremony_1796476582967.jpg',
    accent: 'text-[#C62828]',
  },
  {
    name: 'Grand Reception',
    subtitle: 'Candlelit courtyard banquets & warm hospitality',
    image: '/src/assets/images/indian_reception_cover_1796476583754.jpg',
    accent: 'text-[#C99A45]',
  },
];

export function LandingPage({
  onStartPlanning,
  onExploreWorkspace,
  onOpenGuestInvite,
}: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<'couple' | 'admin' | 'guest'>('couple');

  return (
    <div className="bg-[#FFF5E6] text-[#2D1A1E] font-sans selection:bg-[#C62828]/15 selection:text-[#3B1620]">
      {/* Ceremonies Showcase Strip */}
      <section id="ceremonies" className="scroll-mt-16 py-14 max-w-7xl mx-auto px-6">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-2xl">
            <span className="font-label tracking-[0.2em] text-[#C62828] text-xs font-semibold uppercase block">
              Curated Ceremony Journeys
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#3B1620] font-medium leading-tight">
              Every Function Has Its Own Mood, Dress Code &amp; Feast
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#6E5056] max-w-sm">
            Tailor schedules, venues, maps, and headcounts across every ritual from Haldi morning to Reception night.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CEREMONY_SHOWCASE.map((item, idx) => (
            <Reveal key={item.name} delay={idx * 100}>
            <div
              className="pop-card group h-full bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] overflow-hidden shadow-xs"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#FDF0EB]">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
                <JharokhaArchOverlay
                  className="absolute inset-x-0 top-0 w-full h-14 opacity-85"
                  strokeColor="#F5C542"
                />
              </div>
              <div className="p-4 space-y-1">
                <h3 className="font-serif text-lg font-semibold text-[#3B1620]">{item.name}</h3>
                <p className="text-xs text-[#6E5056] leading-relaxed">{item.subtitle}</p>
              </div>
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6">
        <MarigoldDivider />
      </div>

      {/* 4 Core Features Section */}
      <section id="features" className="scroll-mt-16 py-16 md:py-20 max-w-7xl mx-auto px-6">
        <Reveal className="max-w-2xl mb-12 space-y-3">
          <span className="font-label tracking-[0.2em] text-[#C62828] text-xs font-semibold uppercase block">
            How VOWS Works
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#3B1620] font-medium leading-tight">
            Designed for the Grandeur and Precision of Indian Weddings
          </h2>
          <p className="text-sm sm:text-base text-[#6E5056] leading-relaxed">
            Replace chaotic spreadsheets, fragmented WhatsApp groups, and last-minute catering guesswork with calm coordination.
          </p>
        </Reveal>

        {/* Feature Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Reveal delay={0}><div className="pop-card h-full bg-[#FFFDF9] p-8 rounded-2xl border border-[#ECD8C4] space-y-5  shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#FDF0EB] border border-[#ECD8C4] flex items-center justify-center text-[#C62828]">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#C99A45] font-semibold block">
                01 · Multi-Event Architecture
              </span>
              <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">
                Plan Every Celebration
              </h3>
              <p className="text-sm text-[#6E5056] leading-relaxed">
                Configure Haldi, Mehendi, Engagement, Sangeet, Wedding Ceremony (Pheras), and Grand Reception with distinct venues, dress codes, Google Maps directions, and ritual timings.
              </p>
            </div>
          </div></Reveal>

          <Reveal delay={120}><div className="pop-card h-full bg-[#FFFDF9] p-8 rounded-2xl border border-[#ECD8C4] space-y-5  shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#FDF0EB] border border-[#ECD8C4] flex items-center justify-center text-[#D93672]">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#C99A45] font-semibold block">
                02 · Family Coordination
              </span>
              <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">
                Bring Your Family Together
              </h3>
              <p className="text-sm text-[#6E5056] leading-relaxed">
                Invite parents, siblings, and key coordinators as co-owners or administrators with clear role-based permissions so everyone collaborates seamlessly.
              </p>
            </div>
          </div></Reveal>

          <Reveal delay={0}><div className="pop-card h-full bg-[#FFFDF9] p-8 rounded-2xl border border-[#ECD8C4] space-y-5  shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#FFF5E6] border border-[#ECD8C4] flex items-center justify-center text-[#F4A51C]">
              <Bell className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#C99A45] font-semibold block">
                03 · Frictionless Communication
              </span>
              <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">
                Keep Every Guest Informed
              </h3>
              <p className="text-sm text-[#6E5056] leading-relaxed">
                Share one general invitation link on WhatsApp for effortless guest registration. Broadcast critical updates, baraat departure timings, or venue gate notices straight to guests.
              </p>
            </div>
          </div></Reveal>

          <Reveal delay={120}><div className="pop-card h-full bg-[#FFFDF9] p-8 rounded-2xl border border-[#ECD8C4] space-y-5  shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#477A50]/10 border border-[#477A50]/25 flex items-center justify-center text-[#477A50]">
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#C99A45] font-semibold block">
                04 · Real-Time Headcounts &amp; Dietary
              </span>
              <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">
                Know Your Numbers Before the Big Day
              </h3>
              <p className="text-sm text-[#6E5056] leading-relaxed">
                Collect exact attendance per function. Track individual attendee names, Pure Vegetarian vs Non-Veg preferences, and Jain or allergy notes so caterers serve with zero wastage.
              </p>
            </div>
          </div></Reveal>
        </div>
      </section>

      {/* Interactive Dashboard Preview */}
      <ScallopedBorderBand />
      <section className="py-16 md:py-20 bg-[#FDF0EB] border-b border-[#ECD8C4]">
        <div className="max-w-7xl mx-auto px-6">
          <Reveal className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="font-label tracking-[0.2em] text-[#C62828] text-xs font-semibold uppercase block">
              Platform Experiences
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#3B1620] font-medium">
              Three Dedicated Portals. One Harmonious Celebration.
            </h2>

            <div className="inline-flex p-1 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4] shadow-xs mt-4">
              <button
                type="button"
                onClick={() => setActiveTab('couple')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === 'couple'
                    ? 'bg-[#781B32] text-[#FFFDF9]'
                    : 'text-[#6E5056] hover:text-[#3B1620]'
                }`}
              >
                Couple Dashboard
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'bg-[#781B32] text-[#FFFDF9]'
                    : 'text-[#6E5056] hover:text-[#3B1620]'
                }`}
              >
                Wedding Administration
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('guest')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === 'guest'
                    ? 'bg-[#781B32] text-[#FFFDF9]'
                    : 'text-[#6E5056] hover:text-[#3B1620]'
                }`}
              >
                Guest Mobile Invitation
              </button>
            </div>
          </Reveal>

          <Reveal variant="scale" className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xl overflow-hidden p-6 sm:p-8">
            {activeTab === 'couple' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#ECD8C4] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#3B1620] font-medium">Your Weddings</h4>
                    <p className="text-xs text-[#6E5056]">
                      Sign in to manage your celebrations and family-hosted events
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartPlanning}
                    className="py-2 px-4 rounded-xl btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] text-xs font-semibold self-start sm:self-auto whitespace-nowrap transition-colors"
                  >
                    Sign In to Start Planning
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-[#ECD8C4] rounded-xl p-5 bg-[#FFF5E6] space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[#C62828] font-semibold">
                          Co-Owner Access
                        </span>
                        <h5 className="font-serif text-xl font-semibold text-[#3B1620] mt-0.5">
                          Meera &amp; Kabir
                        </h5>
                        <p className="text-xs text-[#6E5056]">Taj Lake Palace, Udaipur · Dec 18, 2026</p>
                      </div>
                      <span className="text-xs text-[#477A50] font-semibold">Active Planning</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#ECD8C4] text-xs text-[#6E5056] tabular-nums">
                      <div><strong className="text-[#3B1620]">5</strong> Functions</div>
                      <div><strong className="text-[#3B1620]">4</strong> Admins</div>
                      <div><strong className="text-[#3B1620]">13</strong> Invited</div>
                    </div>
                  </div>

                  <div className="border border-dashed border-[#C99A45]/60 rounded-xl p-6 flex flex-col items-center justify-center text-center space-y-3 bg-[#FFF5E6]/60">
                    <div className="w-10 h-10 rounded-full bg-[#FDF0EB] border border-[#ECD8C4] flex items-center justify-center text-[#F4A51C]">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#3B1620]">Plan your own celebration</p>
                      <p className="text-xs text-[#6E5056] max-w-xs mt-0.5">
                        Sign in with your email and password to launch your workspace.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onStartPlanning}
                      className="text-xs text-[#C62828] font-semibold hover:underline"
                    >
                      Sign In &amp; Create Wedding &rarr;
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admin' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#ECD8C4] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#3B1620] font-medium">Wedding Administration</h4>
                    <p className="text-xs text-[#6E5056]">
                      Real-time analytics for catering, family permissions, and RSVP completion
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onExploreWorkspace}
                    className="py-2 px-4 rounded-xl btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] text-xs font-semibold self-start sm:self-auto whitespace-nowrap transition-colors"
                  >
                    Sign In for Admin Suite
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4]">
                    <span className="text-[10px] text-[#6E5056] uppercase tracking-wider">Event Management</span>
                    <p className="font-serif text-xl text-[#3B1620] font-semibold mt-1">Functions</p>
                    <p className="text-[11px] text-[#6E5056] mt-0.5">Custom sections &amp; maps</p>
                  </div>
                  <div className="p-4 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4]">
                    <span className="text-[10px] text-[#6E5056] uppercase tracking-wider">Streamlined Access</span>
                    <p className="font-serif text-xl text-[#477A50] font-semibold mt-1">General Links</p>
                    <p className="text-[11px] text-[#6E5056] mt-0.5">Guest &amp; owner-only admin links</p>
                  </div>
                  <div className="p-4 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4]">
                    <span className="text-[10px] text-[#6E5056] uppercase tracking-wider">Food Precision</span>
                    <p className="font-serif text-xl text-[#C62828] font-semibold mt-1">Veg / Non-Veg</p>
                    <p className="text-[11px] text-[#6E5056] mt-0.5">Per-guest dietary tracking</p>
                  </div>
                  <div className="p-4 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4]">
                    <span className="text-[10px] text-[#6E5056] uppercase tracking-wider">Data Persistence</span>
                    <p className="font-serif text-xl text-[#D93672] font-semibold mt-1">Supabase</p>
                    <p className="text-[11px] text-[#6E5056] mt-0.5">PostgreSQL + Realtime</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'guest' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#ECD8C4] gap-4">
                  <div>
                    <h4 className="font-serif text-2xl text-[#3B1620] font-medium">Digital Wedding Invitation</h4>
                    <p className="text-xs text-[#6E5056]">
                      Personalized mobile experience delivered via shareable links
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenGuestInvite}
                    className="py-2 px-4 rounded-xl bg-[#D93672] text-[#FFFDF9] hover:bg-[#B8275D] text-xs font-semibold self-start sm:self-auto whitespace-nowrap transition-colors"
                  >
                    Open Guest Invite Lookup
                  </button>
                </div>

                <div className="max-w-md mx-auto bg-[#FFF5E6] border border-[#ECD8C4] rounded-2xl p-6 shadow-sm space-y-4 text-center">
                  <div className="space-y-1">
                    <span className="font-label tracking-[0.2em] text-[#C62828] text-xs uppercase font-semibold">
                      Atithi Devo Bhava
                    </span>
                    <h5 className="font-serif text-xl font-medium text-[#3B1620]">
                      Personalized Guest Portal
                    </h5>
                    <p className="text-xs text-[#6E5056]">
                      View wedding functions, schedule details, and submit meal preferences
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenGuestInvite}
                    className="w-full py-2.5 bg-[#781B32] text-[#FFFDF9] hover:bg-[#5E1426] rounded-xl text-xs font-semibold transition-colors"
                  >
                    Enter Your Wedding Invite Link
                  </button>
                </div>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      <PastEventsShowcase />

      <ReviewsMarquee />

      {/* Final Call to Action — Rich Deep Maroon Celebration Band */}
      <section className="py-20 md:py-28 bg-gradient-to-br from-[#781B32] via-[#5E1426] to-[#3B1620] text-[#FFFDF9] relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(245,197,66,0.22), transparent 60%)' }} aria-hidden="true" />
        <div className="relative max-w-4xl mx-auto px-6 text-center space-y-6">
          <MarigoldDivider tone="dark" />
          <span className="font-label tracking-[0.22em] text-[#F5C542] text-xs font-semibold uppercase block">
            Begin Your Celebration
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#FFFDF9] font-medium leading-tight">
            Craft a Wedding Experience Your Loved Ones Will Cherish Forever
          </h2>
          <p className="text-sm text-[#FFF5E6]/85 max-w-xl mx-auto">
            Bring the warmth of traditional Indian hospitality together with effortless modern coordination.
          </p>
          <div className="pt-2 flex justify-center gap-4">
            <button
              type="button"
              onClick={onStartPlanning}
              className="py-3 px-8 rounded-xl bg-[#F4A51C] text-[#3B1620] hover:bg-[#F5C542] transition-all text-sm font-semibold tracking-wide shadow-md flex items-center gap-2"
            >
              <span>Sign In &amp; Start Planning</span>
              <ArrowRight className="w-4 h-4 text-[#781B32]" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
