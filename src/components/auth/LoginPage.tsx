import { useState, useEffect } from 'react';
import {
  Phone,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  User,
  Calendar,
  Users,
  UtensilsCrossed,
  Sparkles,
  Link2
} from 'lucide-react';
import { weddingStorage } from '../../services/storage';
import { isSupabaseConfigured, sendSupabasePhoneOtp, verifySupabasePhoneOtp } from '../../lib/supabase';

interface LoginPageProps {
  onLoginSuccess: (target: 'couple' | 'admin' | 'guest', guestToken?: string) => void;
  onExploreFeatures: () => void;
}

const COUNTRY_CODES = [
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+1', country: 'USA/Canada', flag: '🇺🇸' },
  { code: '+44', country: 'UK', flag: '🇬🇧' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
];

export function LoginPage({ onLoginSuccess, onExploreFeatures }: LoginPageProps) {
  const [authMode, setAuthMode] = useState<'planner' | 'invite'>('planner');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');

  const [fullName, setFullName] = useState('');
  const [roleIntent, setRoleIntent] = useState<'bride' | 'groom' | 'family'>('bride');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);

  // Guest invite code mode
  const [inviteCode, setInviteCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (step === 'otp' && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  const handleSendOtp = async () => {
    const cleanNum = phoneNumber.replace(/\D/g, '');
    if (cleanNum.length < 8) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!fullName.trim()) {
      setError('Please enter your name so we can personalize your wedding workspace.');
      return;
    }

    setError(null);
    setLoading(true);

    const fullPhone = `${countryCode}${cleanNum}`;

    if (isSupabaseConfigured) {
      const { error: sbError } = await sendSupabasePhoneOtp(fullPhone);
      setLoading(false);
      if (sbError) {
        setError(sbError.message || 'Unable to send OTP via Supabase.');
        return;
      }
      setStep('otp');
      setCountdown(30);
      setCanResend(false);
      return;
    }

    // Staging / Preview mode when Supabase SMS credentials are not configured
    setTimeout(() => {
      setLoading(false);
      setStep('otp');
      setCountdown(30);
      setCanResend(false);
      setOtp(['1', '2', '3', '4', '5', '6']);
    }, 450);
  };

  const handleVerifyOtp = async () => {
    const code = otp.join('');
    if (code.length < 6) {
      setError('Please enter the full 6-digit OTP.');
      return;
    }

    setLoading(true);
    setError(null);

    const cleanNum = phoneNumber.replace(/\D/g, '');
    const fullPhone = `${countryCode} ${phoneNumber.trim()}`;

    if (isSupabaseConfigured) {
      const { data, error: sbError } = await verifySupabasePhoneOtp(`${countryCode}${cleanNum}`, code);
      if (sbError) {
        setLoading(false);
        setError(sbError.message || 'Invalid verification code.');
        return;
      }
      weddingStorage.loginOrRegisterUser(fullName, fullPhone, data?.user?.id);
      setLoading(false);
      onLoginSuccess('couple');
      return;
    }

    setTimeout(() => {
      setLoading(false);
      const user = weddingStorage.loginOrRegisterUser(fullName, fullPhone);

      // Check if user is an existing admin or guest
      const activeWeddingId = weddingStorage.getActiveWeddingId();
      const guest = weddingStorage.getGuestPartyByPhone(phoneNumber, activeWeddingId);
      const members = weddingStorage.getMembers(activeWeddingId);
      const isMember = members.some(m => m.userId === user.id);

      if (guest && !isMember) {
        onLoginSuccess('guest', guest.invitationToken);
      } else {
        onLoginSuccess('couple');
      }
    }, 450);
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) val = val.slice(-1);
    const next = [...otp];
    next[index] = val;
    setOtp(next);
    if (val && index < 5) {
      document.getElementById(`login-otp-${index + 1}`)?.focus();
    }
  };

  const handleQuickDemoPersona = (name: string, phone: string, id: string, target: 'couple' | 'admin') => {
    weddingStorage.loginOrRegisterUser(name, phone, id);
    onLoginSuccess(target);
  };

  const handleOpenInviteCode = () => {
    setError(null);
    let token = inviteCode.trim();
    if (!token) {
      setError('Please enter an invitation token or link.');
      return;
    }
    if (token.includes('invite=')) {
      try {
        const parsed = new URL(token);
        token = parsed.searchParams.get('invite') || token;
      } catch {
        token = token.split('invite=')[1]?.split('&')[0] || token;
      }
    }
    const found = weddingStorage.getGuestPartyByToken(token);
    if (!found) {
      setError('Invitation link or code not found. Try e.g. vows_sharma_7721');
      return;
    }
    onLoginSuccess('guest', found.invitationToken);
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
                    Working Event Links
                  </h3>
                </div>
                <p className="text-xs text-[#81796D] leading-relaxed">
                  Generate unique guest & event links for WhatsApp so guests only view functions they are invited to.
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
                onClick={onExploreFeatures}
                className="text-[#282622] font-medium hover:text-[#B69A69] underline underline-offset-4 transition-colors"
              >
                Explore platform features & preview &darr;
              </button>
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isSupabaseConfigured ? 'bg-[#83977B]' : 'bg-[#B69A69]'}`} />
                {isSupabaseConfigured ? 'Supabase Cloud Connected' : 'Server & Supabase-Ready Storage'}
              </span>
            </div>
          </div>

          {/* Right Column: Login & Registration Card */}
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

                {authMode === 'planner' ? (
                  step === 'phone' ? (
                    <div className="space-y-4">
                      {/* Role Intent */}
                      <div>
                        <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                          I am signing in as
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
                          Your Full Name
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

                      {/* Mobile Number */}
                      <div>
                        <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                          Mobile Number
                        </label>
                        <div className="flex rounded-xl border border-[#E8E1D5] bg-[#FAF8F3] overflow-hidden focus-within:bg-white focus-within:border-[#B69A69]">
                          <select
                            value={countryCode}
                            onChange={e => setCountryCode(e.target.value)}
                            className="bg-transparent px-3 py-2.5 text-xs text-[#282622] border-r border-[#E8E1D5] outline-none cursor-pointer"
                          >
                            {COUNTRY_CODES.map(c => (
                              <option key={c.code} value={c.code}>
                                {c.flag} {c.code}
                              </option>
                            ))}
                          </select>
                          <div className="relative flex-1 flex items-center">
                            <Phone className="w-4 h-4 text-[#81796D] absolute left-3 pointer-events-none" />
                            <input
                              type="tel"
                              value={phoneNumber}
                              onChange={e => setPhoneNumber(e.target.value)}
                              placeholder="98201 44512"
                              className="w-full pl-9 pr-3 py-2.5 text-sm text-[#282622] bg-transparent outline-none"
                              onKeyDown={e => e.key === 'Enter' && handleSendOtp()}
                            />
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={loading}
                        className="w-full py-3 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium tracking-wide transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                      >
                        <span>{loading ? 'Sending OTP...' : 'Continue with Mobile OTP'}</span>
                        <ArrowRight className="w-4 h-4 text-[#B69A69]" />
                      </button>

                      {/* Mode Disclosure + Demo Personas */}
                      <div className="pt-4 border-t border-[#E8E1D5] space-y-3">
                        <div className="flex items-start gap-2 text-[11px] text-[#81796D]">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#B69A69] shrink-0 mt-0.5" />
                          <span>
                            {isSupabaseConfigured
                              ? 'Live Supabase Phone OTP active.'
                              : 'Demo/Preview Mode: Data saves to the local backend & Supabase schema. Use OTP 123456 or test an existing couple profile:'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickDemoPersona('Meera Kapoor', '+91 98201 44512', 'usr_meera_kapoor', 'couple')
                            }
                            className="p-2.5 text-left rounded-xl border border-[#E8E1D5] bg-[#FAF8F3] hover:bg-white hover:border-[#B69A69] transition-all"
                          >
                            <p className="text-xs font-semibold text-[#282622]">Sign in as Meera (Bride)</p>
                            <p className="text-[10px] text-[#81796D]">Existing Udaipur wedding</p>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleQuickDemoPersona('Kabir Singhania', '+91 98112 39910', 'usr_kabir_singhania', 'couple')
                            }
                            className="p-2.5 text-left rounded-xl border border-[#E8E1D5] bg-[#FAF8F3] hover:bg-white hover:border-[#B69A69] transition-all"
                          >
                            <p className="text-xs font-semibold text-[#282622]">Sign in as Kabir (Groom)</p>
                            <p className="text-[10px] text-[#81796D]">Co-owner workspace</p>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-center space-y-1">
                        <p className="text-xs text-[#81796D]">
                          Enter the 6-digit verification code sent to
                        </p>
                        <p className="text-sm font-semibold text-[#282622]">
                          {countryCode} {phoneNumber}
                        </p>
                        {!isSupabaseConfigured && (
                          <p className="text-[11px] text-[#B69A69]">
                            Demo OTP pre-filled: 123456
                          </p>
                        )}
                      </div>

                      <div className="flex justify-center gap-2">
                        {otp.map((digit, idx) => (
                          <input
                            key={idx}
                            id={`login-otp-${idx}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={e => handleOtpChange(idx, e.target.value)}
                            className="w-10 h-12 text-center text-lg font-semibold text-[#282622] bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl focus:bg-white focus:border-[#B69A69] outline-none"
                          />
                        ))}
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#81796D]">
                        <span>Didn't receive code?</span>
                        {canResend ? (
                          <button
                            type="button"
                            onClick={() => {
                              setCountdown(30);
                              setCanResend(false);
                            }}
                            className="text-[#B69A69] font-medium hover:underline"
                          >
                            Resend OTP
                          </button>
                        ) : (
                          <span className="tabular-nums">Resend in {countdown}s</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={loading}
                        className="w-full py-3 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2"
                      >
                        <span>{loading ? 'Verifying...' : 'Verify & Enter Wedding Hub'}</span>
                        <CheckCircle2 className="w-4 h-4 text-[#83977B]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setStep('phone')}
                        className="w-full text-xs text-[#81796D] hover:text-[#282622] text-center"
                      >
                        &larr; Edit Name or Mobile Number
                      </button>
                    </div>
                  )
                ) : (
                  /* Guest Invitation Code Entry */
                  <div className="space-y-4">
                    <p className="text-xs text-[#81796D] leading-relaxed">
                      Received a personalized wedding link or token via WhatsApp? Paste it below to view your celebration itinerary and submit your RSVP.
                    </p>

                    <div>
                      <label className="block text-[11px] font-medium text-[#81796D] uppercase tracking-wider mb-1.5">
                        Invitation Link or Token
                      </label>
                      <input
                        type="text"
                        value={inviteCode}
                        onChange={e => setInviteCode(e.target.value)}
                        placeholder="e.g. vows_sharma_7721"
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-sm text-[#282622] focus:bg-white focus:border-[#B69A69] outline-none"
                        onKeyDown={e => e.key === 'Enter' && handleOpenInviteCode()}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenInviteCode}
                      className="w-full py-3 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <span>Open My Wedding Invitation</span>
                      <ArrowRight className="w-4 h-4 text-[#B69A69]" />
                    </button>

                    <div className="pt-3 border-t border-[#E8E1D5] text-xs text-[#81796D] flex items-center justify-between">
                      <span>Sample guest invite token:</span>
                      <button
                        type="button"
                        onClick={() => setInviteCode('vows_sharma_7721')}
                        className="font-mono text-[#B69A69] hover:underline font-medium"
                      >
                        vows_sharma_7721
                      </button>
                    </div>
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
