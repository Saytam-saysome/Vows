import { useState, useEffect } from 'react';
import {
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  Mail,
  Lock,
  User,
  Phone,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { PublicInvitationPreview, UserProfile, UserRole } from '../../types/wedding';
import { weddingStorage } from '../../services/storage';
import { signInWithEmail, signUpWithEmail } from '../../lib/supabase';
import { FloralCornerFlourish, JharokhaArchOverlay, MarigoldDivider } from '../common/IndianMotifs';

interface InvitationLandingPageProps {
  token: string;
  inviteMode: 'guest' | 'admin';
  currentUser: UserProfile | null;
  onJoined: (weddingId: string, role: UserRole) => void;
  onExit: () => void;
}

export function InvitationLandingPage({
  token,
  inviteMode,
  currentUser,
  onJoined,
  onExit,
}: InvitationLandingPageProps) {
  const [loadingInvite, setLoadingInvite] = useState(true);
  const [preview, setPreview] = useState<PublicInvitationPreview | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [showAuthStep, setShowAuthStep] = useState(false);
  const [authTab, setAuthTab] = useState<'signup' | 'signin'>('signup');
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoadingInvite(true);
    setInviteError(null);

    weddingStorage
      .fetchPublicInvitation(token, inviteMode)
      .then(data => {
        if (!mounted) return;
        setPreview(data);
      })
      .catch(err => {
        if (!mounted) return;
        setInviteError(err?.message || 'This invitation link is invalid, revoked, or expired.');
      })
      .finally(() => {
        if (mounted) setLoadingInvite(false);
      });

    return () => {
      mounted = false;
    };
  }, [token, inviteMode]);

  useEffect(() => {
    if (currentUser) {
      if (!fullName) setFullName(currentUser.fullName || '');
      if (!phone) setPhone(currentUser.phone || '');
    }
  }, [currentUser?.id]);

  const executeJoin = async (profileOverrides?: { fullName?: string; phone?: string }) => {
    setSubmitting(true);
    setFormError(null);
    try {
      if (inviteMode === 'guest') {
        const result = await weddingStorage.joinWeddingViaGuestInvite(token, profileOverrides);
        onJoined(result.weddingId, result.role);
      } else {
        const result = await weddingStorage.joinWeddingViaAdminInvite(token, profileOverrides);
        onJoined(result.weddingId, result.role);
      }
    } catch (err: any) {
      if (err?.needsProfileCompletion) {
        setNeedsProfileCompletion(true);
        setShowAuthStep(true);
      }
      setFormError(err?.message || 'Unable to join wedding. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrimaryJoinClick = async () => {
    setFormError(null);
    if (!currentUser) {
      setShowAuthStep(true);
      return;
    }

    const digits = (currentUser.phone || '').replace(/\D/g, '');
    if (inviteMode === 'guest' && (!currentUser.fullName?.trim() || digits.length < 7)) {
      setNeedsProfileCompletion(true);
      setShowAuthStep(true);
      return;
    }

    await executeJoin();
  };

  const handleCompleteProfileAndJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!fullName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (inviteMode === 'guest' && phone.replace(/\D/g, '').length < 7) {
      setFormError('Please enter a valid mobile number so the couple can coordinate your RSVP.');
      return;
    }
    await executeJoin({ fullName: fullName.trim(), phone: phone.trim() });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setInfoMessage(null);

    if (authTab === 'signup') {
      if (!fullName.trim()) {
        setFormError('Please enter your full name.');
        return;
      }
      if (inviteMode === 'guest' && phone.replace(/\D/g, '').length < 7) {
        setFormError('Please enter your mobile number.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setFormError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setFormError('Password must be at least 6 characters.');
        return;
      }

      setSubmitting(true);
      try {
        const { data, error } = await signUpWithEmail(
          email,
          password,
          {
            full_name: fullName.trim(),
            phone: phone.trim() || undefined,
          },
          window.location.href
        );
        if (error) {
          setFormError(error.message || 'Unable to create account.');
          setSubmitting(false);
          return;
        }

        if (data.session) {
          await executeJoin({ fullName: fullName.trim(), phone: phone.trim() || undefined });
        } else {
          setSubmitting(false);
          setInfoMessage(
            'Account created! Please check your email inbox to confirm your address, then sign in below to finish joining the wedding.'
          );
          setAuthTab('signin');
        }
      } catch (err: any) {
        setSubmitting(false);
        setFormError(err?.message || 'Unable to create account.');
      }
    } else {
      if (!email.trim() || !password) {
        setFormError('Please enter your email address and password.');
        return;
      }

      setSubmitting(true);
      try {
        const { data, error } = await signInWithEmail(email, password);
        if (error || !data.session) {
          setFormError(error?.message || 'Invalid email or password.');
          setSubmitting(false);
          return;
        }

        await weddingStorage.refreshState();
        const syncedUser = weddingStorage.getCurrentUser();
        const existingDigits = (syncedUser?.phone || '').replace(/\D/g, '');
        const passedDigits = phone.replace(/\D/g, '');

        if (
          inviteMode === 'guest' &&
          (!syncedUser?.fullName?.trim() || (existingDigits.length < 7 && passedDigits.length < 7))
        ) {
          setFullName(syncedUser?.fullName || fullName);
          setNeedsProfileCompletion(true);
          setSubmitting(false);
          return;
        }

        await executeJoin(
          fullName.trim() || phone.trim()
            ? {
                fullName: fullName.trim() || undefined,
                phone: phone.trim() || undefined,
              }
            : undefined
        );
      } catch (err: any) {
        setSubmitting(false);
        setFormError(err?.message || 'Sign in failed.');
      }
    }
  };

  if (loadingInvite) {
    return (
      <div className="min-h-screen bg-[#FFF5E6] flex items-center justify-center p-6 text-center">
        <div className="space-y-2">
          <p className="font-serif text-2xl text-[#3B1620]">Opening Wedding Invitation...</p>
          <p className="text-xs text-[#6E5056]">Verifying your invitation link</p>
        </div>
      </div>
    );
  }

  if (inviteError || !preview) {
    return (
      <div className="min-h-screen bg-[#FFF5E6] flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-[#FFFDF9] p-8 rounded-3xl border border-[#ECD8C4] shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-[#C62828]/30 text-[#C62828] flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-2xl text-[#3B1620]">Invitation Unavailable</h2>
          <p className="text-xs text-[#6E5056] leading-relaxed">
            {inviteError ||
              'This invitation link is invalid, revoked, or expired. Please request a fresh link from the hosts.'}
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors"
          >
            Return to VOWS Home
          </button>
        </div>
      </div>
    );
  }

  const { wedding, publicEvents } = preview;

  return (
    <div className="min-h-screen bg-[#FFF5E6] text-[#2D1A1E] font-sans py-8 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between text-xs px-1">
          <span className="font-label tracking-[0.2em] text-[#C62828] font-semibold uppercase">
            VOWS · {inviteMode === 'admin' ? 'Team Admin Invitation' : 'Wedding Invitation'}
          </span>
          <button
            type="button"
            onClick={onExit}
            className="text-[#6E5056] hover:text-[#C62828] underline"
          >
            Exit
          </button>
        </div>

        {/* Art-Directed Hindu Wedding Invitation Card */}
        <div className="relative bg-[#FFFDF9] rounded-3xl border border-[#ECD8C4] shadow-xl overflow-hidden">
          <div className="relative aspect-[16/10] bg-[#781B32]">
            <img
              src={wedding.coverImage}
              alt={wedding.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <JharokhaArchOverlay
              className="absolute inset-x-0 top-0 w-full h-20 opacity-90"
              strokeColor="#F5C542"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#3B1620]/90 via-[#3B1620]/30 to-transparent flex flex-col justify-end p-6 text-[#FFFDF9] text-center">
              <span className="font-serif italic text-xs tracking-widest text-[#F5C542]">
                {inviteMode === 'admin'
                  ? 'You Are Invited to Co-Manage'
                  : 'Together With Their Families'}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#FFFDF9] font-medium mt-1 drop-shadow-sm">
                {wedding.brideName} &amp; {wedding.groomName}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#FFF5E6]/90 mt-2">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F5C542]" />
                  {wedding.location}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#F5C542]" />
                  {new Date(wedding.weddingDate).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="relative p-6 sm:p-8 space-y-6">
            <FloralCornerFlourish position="top-left" className="absolute top-3 left-3 opacity-70" />
            <FloralCornerFlourish position="top-right" className="absolute top-3 right-3 opacity-70" />

            <div className="text-center space-y-2 pt-1">
              <span className="font-label tracking-[0.2em] text-[#C62828] text-[11px] uppercase font-semibold block">
                {wedding.title}
              </span>
              <MarigoldDivider />
              <p className="text-xs sm:text-sm text-[#6E5056] leading-relaxed max-w-md mx-auto pt-1">
                {wedding.story ||
                  'We request the honor of your presence and blessings as we celebrate the auspicious union of our lives.'}
              </p>
            </div>

            {inviteMode === 'guest' && publicEvents.length > 0 && (
              <div className="bg-[#FDF0EB] rounded-2xl border border-[#ECD8C4] p-4 space-y-2.5">
                <p className="text-[11px] uppercase tracking-wider text-[#781B32] font-semibold">
                  Celebrations Lineup ({publicEvents.length})
                </p>
                <div className="space-y-2">
                  {publicEvents.slice(0, 4).map(evt => (
                    <div
                      key={evt.id}
                      className="flex items-center justify-between text-xs bg-[#FFFDF9] px-3 py-2 rounded-xl border border-[#ECD8C4]"
                    >
                      <span className="font-serif font-semibold text-[#3B1620]">{evt.name}</span>
                      <span className="text-[11px] text-[#6E5056] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#F4A51C]" />
                        {new Date(evt.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        · {evt.startTime}
                      </span>
                    </div>
                  ))}
                  {publicEvents.length > 4 && (
                    <p className="text-[11px] text-center text-[#6E5056]">
                      + {publicEvents.length - 4} more functions inside your Guest Dashboard
                    </p>
                  )}
                </div>
              </div>
            )}

            {inviteMode === 'admin' && (
              <div className="p-4 bg-[#FDF0EB] rounded-2xl border border-[#ECD8C4] text-xs text-[#6E5056] flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-[#F4A51C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#3B1620]">Wedding Administration Invitation</p>
                  <p className="mt-0.5 leading-relaxed">
                    Accepting this invitation grants you Administrator access to coordinate functions, announcements, and guest RSVPs for {wedding.brideName} &amp; {wedding.groomName}.
                  </p>
                </div>
              </div>
            )}

            {/* Primary CTA or Auth Flow */}
            {!showAuthStep ? (
              <div className="space-y-3">
                {formError && (
                  <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {currentUser && (
                  <div className="p-3 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#6E5056] flex items-center justify-between">
                    <span>
                      Signed in as <strong className="text-[#3B1620]">{currentUser.fullName}</strong>
                    </span>
                    <span className="text-[11px]">{currentUser.email}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePrimaryJoinClick}
                  disabled={submitting}
                  className="w-full py-3.5 px-6 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <span>
                    {submitting
                      ? 'Joining Wedding...'
                      : inviteMode === 'admin'
                      ? 'Join as Wedding Admin'
                      : 'Join Wedding'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#F5C542]" />
                </button>
              </div>
            ) : needsProfileCompletion && currentUser ? (
              <form
                onSubmit={handleCompleteProfileAndJoin}
                className="space-y-4 pt-4 border-t border-[#ECD8C4]"
              >
                <div>
                  <h3 className="font-serif text-xl text-[#3B1620] font-semibold">
                    Complete Your Guest Profile
                  </h3>
                  <p className="text-xs text-[#6E5056]">
                    Enter your name and mobile number so the couple can track your RSVP.
                  </p>
                </div>

                {formError && (
                  <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="e.g. Aarav & Tanvi Kapoor"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+91 98200 45678"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <span>{submitting ? 'Joining Wedding...' : 'Save & Open Guest Dashboard'}</span>
                  <ArrowRight className="w-4 h-4 text-[#F5C542]" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4 pt-4 border-t border-[#ECD8C4]">
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F9E8D9] rounded-xl border border-[#ECD8C4] text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signup');
                      setFormError(null);
                    }}
                    className={`py-2 px-3 rounded-lg transition-colors ${
                      authTab === 'signup' ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs' : 'text-[#6E5056]'
                    }`}
                  >
                    Create New Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signin');
                      setFormError(null);
                    }}
                    className={`py-2 px-3 rounded-lg transition-colors ${
                      authTab === 'signin' ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs' : 'text-[#6E5056]'
                    }`}
                  >
                    Existing Account Sign In
                  </button>
                </div>

                {formError && (
                  <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {infoMessage && (
                  <div className="p-3 bg-[#477A50]/10 border border-[#477A50]/30 rounded-xl text-xs text-[#2D1A1E] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#477A50]" />
                    <span>{infoMessage}</span>
                  </div>
                )}

                {authTab === 'signup' && (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={e => setFullName(e.target.value)}
                          placeholder="e.g. Rohan Malhotra"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1">
                        Mobile Number {inviteMode === 'guest' ? '*' : '(Optional)'}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={e => setPhone(e.target.value)}
                          placeholder="+91 98200 12345"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6E5056] uppercase tracking-wider mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6E5056] absolute left-3.5 top-3" />
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>
                    {submitting
                      ? 'Completing Registration...'
                      : authTab === 'signup'
                      ? inviteMode === 'admin'
                        ? 'Create Account & Join as Admin'
                        : 'Create Account & Join Wedding'
                      : inviteMode === 'admin'
                      ? 'Sign In & Join as Admin'
                      : 'Sign In & Join Wedding'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#F5C542]" />
                </button>

                <div className="pt-2 flex items-center gap-2 text-[11px] text-[#6E5056]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#477A50] shrink-0" />
                  <span>Protected by Supabase Auth &amp; encrypted invitation validation.</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
