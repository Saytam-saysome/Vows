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
} from 'lucide-react';
import { weddingStorage } from '../../services/storage';
import { isSupabaseConfigured, signInWithEmail, signUpWithEmail } from '../../lib/supabase';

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
    <section className="relative overflow-hidden py-10 md:py-16 border-b border-[#E8E1D5] bg-[#FAF8F3]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Brief Editorial Intro about the Website */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <span className="font-serif tracking-widest text-[#B69A69] text-xs font-semibold uppercase block">
                VOWS · Luxury Wedding Management
              </span>
              <h1 className="font-serif text-4xl sm:text-5xl text-[#282622] leading-[1.1] font-normal tracking-tight [text-wrap:balance]">
                Every Wedding. <br />
                Every Moment. <br />
                <span className="italic text-[#B69A69]">Beautifully Managed.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#81796D] leading-relaxed max-w-xl">
                VOWS brings brides, grooms, and families into one serene workspace to plan multi-day ceremonies, send personalized WhatsApp guest invitations, and track real-time attendance and dietary preferences without spreadsheets or food wastage.
              </p>
            </div>

            {/* Brief Website Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-white rounded-xl border border-[#E8E1D5] space-y-1.5">
                <div className="flex items-center gap-2 text-[#B69A69]">
                  <Calendar className="w-4 h-4" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#282622]">
                    Celebration Planning
                  </h3>
                </div>
                <p className="text-xs text-[#81796D] leading-relaxed">
                  Organize Haldi, Mehendi, Sangeet, Pheras & Reception with custom dress codes, venues & timelines.
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-[#E8E1D5] space-y-1.5">
                <div className="flex items-center gap-2 text-[#B69A69]">
                  <Users className="w-4 h-4" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#282622]">
                    Family Co-Planning
                  </h3>
                </div>
                <p className="text-xs text-[#81796D] leading-relaxed">
                  Invite parents & coordinators as co-owners or admins with role-based permissions.
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-[#E8E1D5] space-y-1.5">
                <div className="flex items-center gap-2 text-[#B69A69]">
                  <Link2 className="w-4 h-4" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#282622]">
                    General Invite Links
                  </h3>
                </div>
                <p className="text-xs text-[#81796D] leading-relaxed">
                  Share one general guest link via WhatsApp for self-signup RSVPs and a separate owner-controlled admin link.
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-[#E8E1D5] space-y-1.5">
                <div className="flex items-center gap-2 text-[#B69A69]">
                  <UtensilsCrossed className="w-4 h-4" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#282622]">
                    Live Dietary Headcounts
                  </h3>
                </div>
                <p className="text-xs text-[#81796D] leading-relaxed">
                  Collect per-guest Veg, Non-Veg & special dietary counts in real time and export CSV for caterers.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-6 text-xs text-[#81796D]">
              <button
                type="button"
                onClick={onExploreFeatures}
                className="text-[#282622] font-medium hover:text-[#B69A69] underline underline-offset-4 transition-colors"
              >
                Explore platform features & preview &darr;
              </button>
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isSupabaseConfigured ? 'bg-[#83977B]' : 'bg-amber-500'}`} />
                {isSupabaseConfigured ? 'Supabase PostgreSQL Connected' : 'Configure Supabase Keys in .env.local'}
              </span>
            </div>
          </div>

          {/* Right Column: Email/Password Login & Registration Card */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-[#E8E1D5] rounded-2xl shadow-xl overflow-hidden max-w-lg mx-auto">
              {/* Card Header & Mode Tabs */}
              <div className="px-6 pt-6 pb-4 border-b border-[#E8E1D5] bg-[#FAF8F3]/60">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="font-serif tracking-widest text-[#B69A69] text-[11px] uppercase font-semibold">
                      Sign In or Register
                    </span>
                    <h2 className="font-serif text-2xl text-[#282622] font-normal">
                      {authMode === 'planner' ? 'Begin Planning Your Wedding' : 'Open Guest Invitation'}
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2EDE3] rounded-xl border border-[#E8E1D5] text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('planner');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className={`py-2 px-3 rounded-lg transition-colors ${
                      authMode === 'planner'
                        ? 'bg-white text-[#282622] shadow-xs'
                        : 'text-[#81796D] hover:text-[#282622]'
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
                    className={`py-2 px-3 rounded-lg transition-colors ${
                      authMode === 'invite'
                        ? 'bg-white text-[#282622] shadow-xs'
                        : 'text-[#81796D] hover:text-[#282622]'
                    }`}
                  >
                    I Have a Guest Invite
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {infoMessage && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#83977B]" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                {authMode === 'planner' ? (
                  <form
                    onSubmit={plannerTab === 'signin' ? handleSignIn : handleSignUp}
                    className="space-y-4"
                  >
                    {/* Sign In / Create Account Switcher */}
                    <div className="flex items-center justify-between text-xs border-b border-[#E8E1D5] pb-3">
                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            setPlannerTab('signin');
                            setError(null);
                          }}
                          className={`pb-1 font-medium border-b-2 transition-colors ${
                            plannerTab === 'signin'
                              ? 'border-[#282622] text-[#282622]'
                              : 'border-transparent text-[#81796D] hover:text-[#282622]'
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
                              ? 'border-[#282622] text-[#282622]'
                              : 'border-transparent text-[#81796D] hover:text-[#282622]'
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
                          <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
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
                                    ? 'bg-[#282622] text-[#FAF8F3] border-[#282622]'
                                    : 'bg-[#FAF8F3] text-[#282622] border-[#E8E1D5] hover:border-[#B69A69]'
                                }`}
                              >
                                {r.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Full Name */}
                        <div>
                          <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                            Your Full Name *
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-[#81796D] absolute left-3.5 top-3 pointer-events-none" />
                            <input
                              type="text"
                              value={fullName}
                              onChange={e => setFullName(e.target.value)}
                              placeholder={roleIntent === 'groom' ? 'e.g. Kabir Singhania' : 'e.g. Meera Kapoor'}
                              className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] focus:bg-white focus:border-[#B69A69] outline-none"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* Email */}
                    <div>
                      <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#81796D] absolute left-3.5 top-3 pointer-events-none" />
                        <input
                          type="email"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          placeholder="meera@example.com"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] focus:bg-white focus:border-[#B69A69] outline-none"
                        />
                      </div>
                    </div>

                    {plannerTab === 'signup' && (
                      <div>
                        <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                          Mobile Number (Optional, for family invite matching)
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-[#81796D] absolute left-3.5 top-3 pointer-events-none" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            placeholder="+91 98201 44512"
                            className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] focus:bg-white focus:border-[#B69A69] outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* Password */}
                    <div>
                      <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                        Password *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#81796D] absolute left-3.5 top-3 pointer-events-none" />
                        <input
                          type="password"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] focus:bg-white focus:border-[#B69A69] outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium tracking-wide transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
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
                      <ArrowRight className="w-4 h-4 text-[#B69A69]" />
                    </button>

                    <div className="pt-3 border-t border-[#E8E1D5] flex items-start gap-2 text-[11px] text-[#81796D]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#B69A69] shrink-0 mt-0.5" />
                      <span>
                        Secured with Supabase Email & Password Authentication and PostgreSQL persistence.
                      </span>
                    </div>
                  </form>
                ) : (
                  /* Guest Invitation Code Entry */
                  <div className="space-y-4">
                    <p className="text-xs text-[#81796D] leading-relaxed">
                      Received a wedding invitation link or token? Paste it below to view the wedding invitation and join the celebration.
                    </p>

                    <div>
                      <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                        Invitation Link or Token
                      </label>
                      <input
                        type="text"
                        value={inviteCode}
                        onChange={e => setInviteCode(e.target.value)}
                        placeholder="Paste invite token or full URL..."
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] focus:bg-white focus:border-[#B69A69] outline-none"
                        onKeyDown={e => e.key === 'Enter' && handleOpenInviteCode()}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenInviteCode}
                      disabled={loading}
                      className="w-full py-3 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>{loading ? 'Checking Invitation...' : 'Open My Wedding Invitation'}</span>
                      <ArrowRight className="w-4 h-4 text-[#B69A69]" />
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
