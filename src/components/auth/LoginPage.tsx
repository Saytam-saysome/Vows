import { useState } from 'react';
import {
  Mail,
  Lock,
  Phone,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  User,
  Calendar,
  Users,
  UtensilsCrossed,
  Link2,
  CheckCircle2,
  Database,
} from 'lucide-react';
import { weddingStorage } from '../../services/storage';
import { isSupabaseConfigured, signInWithEmail, signUpWithEmail } from '../../lib/supabase';
import { WeddingMotionScene } from '../common/WeddingMotionScene';
import { HeroBackdrop } from '../common/HeroBackdrop';
import { FloralCornerFlourish, JharokhaArchOverlay, MarigoldDivider } from '../common/IndianMotifs';

interface LoginPageProps {
  onLoginSuccess: (
    target: 'couple' | 'admin' | 'guest',
    inviteToken?: string,
    inviteMode?: 'guest' | 'admin'
  ) => void;
  onExploreFeatures: () => void;
}

export function LoginPage({ onLoginSuccess, onExploreFeatures }: LoginPageProps) {
  const [authMode, setAuthMode] = useState<'planner' | 'invite'>('planner');
  const [plannerTab, setPlannerTab] = useState<'signin' | 'signup'>('signin');

  const [fullName, setFullName] = useState('');
  const [roleIntent, setRoleIntent] = useState<'bride' | 'groom' | 'family'>('bride');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Guest invite code mode
  const [inviteCode, setInviteCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSignIn = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      const { data, error: sbError } = await signInWithEmail(email, password);
      if (sbError || !data.session) {
        setError(sbError?.message || 'Unable to sign in. Please verify your email and password.');
        setLoading(false);
        return;
      }

      await weddingStorage.refreshState();
      setLoading(false);
      onLoginSuccess('couple');
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || 'Unable to connect to authentication service.');
    }
  };

  const handleSignUp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      const { data, error: sbError } = await signUpWithEmail(email, password, {
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
      });

      if (sbError) {
        setError(sbError.message || 'Unable to create account.');
        setLoading(false);
        return;
      }

      if (data.session) {
        await weddingStorage.syncProfile(fullName.trim(), phone.trim() || undefined);
        setLoading(false);
        onLoginSuccess('couple');
      } else {
        setLoading(false);
        setInfoMessage(
          'Account created! Please check your inbox to confirm your email address, then sign in.'
        );
        setPlannerTab('signin');
      }
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || 'Unable to create account.');
    }
  };

  const handleOpenInviteCode = async () => {
    setError(null);
    setInfoMessage(null);
    const raw = inviteCode.trim();
    if (!raw) {
      setError('Please enter a wedding invitation link or token.');
      return;
    }

    let token = raw;
    let detectedMode: 'guest' | 'admin' | undefined;

    if (raw.includes('guest_invite=') || raw.includes('admin_invite=') || raw.includes('invite=')) {
      try {
        const parsed = new URL(raw.startsWith('http') ? raw : `https://vows.local/${raw.replace(/^\/+/, '')}`);
        if (parsed.searchParams.get('admin_invite')) {
          token = parsed.searchParams.get('admin_invite')!;
          detectedMode = 'admin';
        } else if (parsed.searchParams.get('guest_invite')) {
          token = parsed.searchParams.get('guest_invite')!;
          detectedMode = 'guest';
        } else if (parsed.searchParams.get('invite')) {
          token = parsed.searchParams.get('invite')!;
          detectedMode = 'guest';
        }
      } catch {
        // Fallback string split below
      }
    }

    setLoading(true);
    try {
      const preview = await weddingStorage.fetchPublicInvitation(token, detectedMode);
      setLoading(false);
      onLoginSuccess(
        preview.inviteType === 'admin' ? 'admin' : 'guest',
        token,
        preview.inviteType
      );
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || 'Invitation link or token is invalid, revoked, or expired.');
    }
  };

  return (
    <section className="relative overflow-hidden py-14 md:py-24 border-b border-[#ECD8C4] bg-[#FFF5E6]">
      <HeroBackdrop />
      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
          {/* Left Column: Vibrant Indian Wedding Editorial Showcase */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-4">
              <span className="fade-in-up font-label tracking-[0.2em] text-[#C62828] text-xs font-semibold uppercase block">
                Shubh Vivah · Modern Indian Wedding Suite
              </span>
              <h1 className="fade-in-up [animation-delay:150ms] font-serif text-4xl sm:text-5xl lg:text-6xl text-[#3B1620] leading-[1.08] font-normal tracking-[0.005em]">
                Every Ritual. <br />
                Every Celebration. <br />
                <span className="italic text-[#C62828] gold-flourish">Joyfully Orchestrated.</span>
              </h1>
              <p className="fade-in-up [animation-delay:350ms] text-sm sm:text-base text-[#6E5056] leading-relaxed max-w-xl">
                VOWS unites brides, grooms, and extended families in one refined workspace to curate Haldi, Mehendi, Sangeet, and Pheras, share WhatsApp guest links, and track real-time headcounts and catering preferences without food wastage.
              </p>
            </div>

            {/* Atmospheric looping wedding scene (drift, light sweep, bokeh, petals) */}
            <div className="fade-in-up [animation-delay:550ms]">
            <WeddingMotionScene
              src="/src/assets/images/indian_mandap_hero_1796476584319.jpg"
              alt="Traditional Indian Hindu wedding mandap decorated with fresh marigold and rose garlands"
            >
              <JharokhaArchOverlay
                className="absolute inset-x-0 top-0 w-full h-24 opacity-90"
                strokeColor="#F5C542"
              />
              <div className="absolute inset-0 flex items-end justify-between p-5">
                <div>
                  <p className="font-serif text-4xl sm:text-5xl tracking-[0.28em] text-[#FFFDF9] font-semibold leading-none [text-shadow:0_2px_18px_rgba(59,22,32,0.7)]">
                    VOWS
                  </p>
                  <div className="mt-2 h-px w-16 bg-gradient-to-r from-[#F5C542] to-transparent" />
                  <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-[#F5C542] font-semibold">
                    Udaipur · Jaipur · Heritage Celebrations
                  </p>
                  <p className="font-serif text-sm sm:text-base text-[#FFFDF9]/95">
                    Crafted for Multi-Day Hindu Wedding Hospitality
                  </p>
                </div>
              </div>
            </WeddingMotionScene>
            </div>

            {/* Concise 4-Highlight Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="pop-card p-3.5 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4] flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FDF0EB] flex items-center justify-center text-[#C62828] shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#3B1620]">Multi-Ceremony Schedules</h3>
                  <p className="text-[11px] text-[#6E5056] mt-0.5">
                    Haldi, Mehendi, Sangeet, Pheras &amp; Reception details.
                  </p>
                </div>
              </div>

              <div className="pop-card p-3.5 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4] flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FDF0EB] flex items-center justify-center text-[#D93672] shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#3B1620]">Family Co-Planning</h3>
                  <p className="text-[11px] text-[#6E5056] mt-0.5">
                    Role-based access for parents &amp; coordinators.
                  </p>
                </div>
              </div>

              <div className="pop-card p-3.5 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4] flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FFF5E6] flex items-center justify-center text-[#F4A51C] shrink-0">
                  <Link2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#3B1620]">General Invite Links</h3>
                  <p className="text-[11px] text-[#6E5056] mt-0.5">
                    One WhatsApp guest link &amp; owner admin link.
                  </p>
                </div>
              </div>

              <div className="pop-card p-3.5 bg-[#FFFDF9] rounded-xl border border-[#ECD8C4] flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#477A50]/12 flex items-center justify-center text-[#477A50] shrink-0">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#3B1620]">Live Dietary Headcounts</h3>
                  <p className="text-[11px] text-[#6E5056] mt-0.5">
                    Veg, Non-Veg &amp; Jain tracking with CSV export.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-6 text-xs text-[#6E5056]">
              <button
                type="button"
                onClick={onExploreFeatures}
                className="text-[#781B32] font-semibold hover:text-[#C62828] underline underline-offset-4 transition-colors"
              >
                Explore platform features &amp; preview &darr;
              </button>
              <span className="flex items-center gap-1.5">
                <Database className={`w-3.5 h-3.5 ${isSupabaseConfigured ? 'text-[#477A50]' : 'text-[#F4A51C]'}`} />
                {isSupabaseConfigured ? 'Supabase PostgreSQL Connected' : 'Configure Supabase Keys in .env.local'}
              </span>
            </div>
          </div>

          {/* Right Column: Email/Password Login & Registration Card */}
          <div className="lg:col-span-6">
            <div className="relative bg-[#FFFDF9] border border-[#ECD8C4] rounded-2xl shadow-xl overflow-hidden max-w-lg mx-auto">
              <FloralCornerFlourish position="top-right" className="absolute top-2 right-2 opacity-75" />

              {/* Card Header & Mode Tabs */}
              <div className="px-6 pt-6 pb-4 border-b border-[#ECD8C4] bg-[#FDF0EB]/70">
                <div className="mb-4 pr-8">
                  <span className="font-label tracking-[0.2em] text-[#C62828] text-[11px] uppercase font-semibold">
                    Sign In or Register
                  </span>
                  <h2 className="font-serif text-2xl text-[#3B1620] font-medium mt-0.5">
                    {authMode === 'planner' ? 'Begin Planning Your Wedding' : 'Open Guest Invitation'}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F9E8D9] rounded-xl border border-[#ECD8C4] text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('planner');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className={`py-2 px-3 rounded-lg transition-colors whitespace-nowrap ${
                      authMode === 'planner'
                        ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs'
                        : 'text-[#6E5056] hover:text-[#3B1620]'
                    }`}
                  >
                    Bride / Groom / Family
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('invite');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className={`py-2 px-3 rounded-lg transition-colors whitespace-nowrap ${
                      authMode === 'invite'
                        ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs'
                        : 'text-[#6E5056] hover:text-[#3B1620]'
                    }`}
                  >
                    I Have a Guest Invite
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {error && (
                  <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {infoMessage && (
                  <div className="p-3 bg-[#477A50]/10 border border-[#477A50]/30 rounded-xl text-xs text-[#2D1A1E] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#477A50]" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                {authMode === 'planner' ? (
                  <form
                    onSubmit={plannerTab === 'signin' ? handleSignIn : handleSignUp}
                    className="space-y-4"
                  >
                    {/* Sign In / Create Account Switcher */}
                    <div className="flex items-center justify-between text-xs border-b border-[#ECD8C4] pb-3">
                      <div className="flex gap-5">
                        <button
                          type="button"
                          onClick={() => {
                            setPlannerTab('signin');
                            setError(null);
                          }}
                          className={`pb-1 font-medium border-b-2 transition-colors ${
                            plannerTab === 'signin'
                              ? 'border-[#C62828] text-[#781B32] font-semibold'
                              : 'border-transparent text-[#6E5056] hover:text-[#3B1620]'
                          }`}
                        >
                          Sign In
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPlannerTab('signup');
                            setError(null);
                          }}
                          className={`pb-1 font-medium border-b-2 transition-colors ${
                            plannerTab === 'signup'
                              ? 'border-[#C62828] text-[#781B32] font-semibold'
                              : 'border-transparent text-[#6E5056] hover:text-[#3B1620]'
                          }`}
                        >
                          Create Account
                        </button>
                      </div>
                    </div>

                    {plannerTab === 'signup' && (
                      <>
                        {/* Role Intent */}
                        <div>
                          <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1.5">
                            I am signing up as
                          </label>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            {(
                              [
                                { id: 'bride', label: 'Bride' },
                                { id: 'groom', label: 'Groom' },
                                { id: 'family', label: 'Family Admin' },
                              ] as const
                            ).map(r => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => setRoleIntent(r.id)}
                                className={`py-2 px-3 rounded-xl border font-medium transition-colors ${
                                  roleIntent === r.id
                                    ? 'bg-[#781B32] text-[#FFFDF9] border-[#781B32]'
                                    : 'bg-[#FFF5E6] text-[#3B1620] border-[#ECD8C4] hover:border-[#C62828]/50'
                                }`}
                              >
                                {r.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Full Name */}
                        <div>
                          <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1.5">
                            Your Full Name *
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3 pointer-events-none" />
                            <input
                              type="text"
                              value={fullName}
                              onChange={e => setFullName(e.target.value)}
                              placeholder={roleIntent === 'groom' ? 'e.g. Kabir Singhania' : 'e.g. Meera Kapoor'}
                              className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] focus:bg-[#FFFDF9] focus:border-[#C62828] outline-none"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* Email */}
                    <div>
                      <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1.5">
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3 pointer-events-none" />
                        <input
                          type="email"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          placeholder="meera@example.com"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] focus:bg-[#FFFDF9] focus:border-[#C62828] outline-none"
                        />
                      </div>
                    </div>

                    {plannerTab === 'signup' && (
                      <div>
                        <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1.5">
                          Mobile Number (Optional, for family invite matching)
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3 pointer-events-none" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            placeholder="+91 98201 44512"
                            className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] focus:bg-[#FFFDF9] focus:border-[#C62828] outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* Password */}
                    <div>
                      <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1.5">
                        Password *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3 pointer-events-none" />
                        <input
                          type="password"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] focus:bg-[#FFFDF9] focus:border-[#C62828] outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                    >
                      <span>
                        {loading
                          ? plannerTab === 'signin'
                            ? 'Signing In...'
                            : 'Creating Account...'
                          : plannerTab === 'signin'
                          ? 'Sign In to Wedding Hub'
                          : 'Create Account & Start Planning'}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#F5C542]" />
                    </button>

                    <MarigoldDivider className="pt-1" />

                    <div className="flex items-start gap-2 text-[11px] text-[#6E5056]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#477A50] shrink-0 mt-0.5" />
                      <span>
                        Secured with Supabase Email &amp; Password Authentication and PostgreSQL persistence.
                      </span>
                    </div>
                  </form>
                ) : (
                  /* Guest Invitation Code Entry */
                  <div className="space-y-4">
                    <p className="text-xs text-[#6E5056] leading-relaxed">
                      Received a wedding invitation link or token? Paste it below to view the wedding invitation and join the celebration.
                    </p>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1.5">
                        Invitation Link or Token
                      </label>
                      <input
                        type="text"
                        value={inviteCode}
                        onChange={e => setInviteCode(e.target.value)}
                        placeholder="Paste invite token or full URL..."
                        className="w-full px-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] focus:bg-[#FFFDF9] focus:border-[#C62828] outline-none"
                        onKeyDown={e => e.key === 'Enter' && handleOpenInviteCode()}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenInviteCode}
                      disabled={loading}
                      className="w-full py-3 px-4 bg-[#D93672] text-[#FFFDF9] hover:bg-[#B8275D] rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                    >
                      <span>{loading ? 'Checking Invitation...' : 'Open My Wedding Invitation'}</span>
                      <ArrowRight className="w-4 h-4 text-[#F5C542]" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
