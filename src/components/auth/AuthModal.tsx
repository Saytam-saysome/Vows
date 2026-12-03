import { useState, useEffect } from 'react';
import { X, Phone, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, User } from 'lucide-react';
import { weddingStorage } from '../../services/storage';
import { isSupabaseConfigured, sendSupabasePhoneOtp, verifySupabasePhoneOtp } from '../../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (target: 'couple' | 'admin' | 'guest', token?: string) => void;
}

const COUNTRY_CODES = [
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+1', country: 'USA/Canada', flag: '🇺🇸' },
  { code: '+44', country: 'UK', flag: '🇬🇧' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
];

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);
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

  if (!isOpen) return null;

  const handleSendOtp = async () => {
    const rawNumber = phoneNumber.replace(/\D/g, '');
    if (!fullName.trim()) {
      setError('Please enter your full name');
      return;
    }
    if (rawNumber.length < 8) {
      setError('Please enter a valid mobile number');
      return;
    }
    setError(null);
    setLoading(true);

    if (isSupabaseConfigured) {
      const { error: sbErr } = await sendSupabasePhoneOtp(`${countryCode}${rawNumber}`);
      setLoading(false);
      if (sbErr) {
        setError(sbErr.message);
        return;
      }
      setStep('otp');
      setCountdown(30);
      setCanResend(false);
      return;
    }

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
      setError('Please enter the full 6-digit verification code');
      return;
    }

    setLoading(true);
    setError(null);

    const rawNumber = phoneNumber.replace(/\D/g, '');
    const fullPhone = `${countryCode} ${phoneNumber}`.trim();

    if (isSupabaseConfigured) {
      const { data, error: sbErr } = await verifySupabasePhoneOtp(`${countryCode}${rawNumber}`, code);
      if (sbErr) {
        setLoading(false);
        setError(sbErr.message);
        return;
      }
      weddingStorage.loginOrRegisterUser(fullName, fullPhone, data?.user?.id);
      setLoading(false);
      onSuccess('couple');
      onClose();
      return;
    }

    setTimeout(() => {
      setLoading(false);
      const user = weddingStorage.loginOrRegisterUser(fullName, fullPhone);
      const activeWeddingId = weddingStorage.getActiveWeddingId();
      const guest = weddingStorage.getGuestPartyByPhone(phoneNumber, activeWeddingId);
      const members = weddingStorage.getMembers(activeWeddingId);
      const isMember = members.some(m => m.userId === user.id);

      if (guest && !isMember) {
        onSuccess('guest', guest.invitationToken);
      } else {
        onSuccess('couple');
      }
      onClose();
    }, 450);
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) val = val.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);
    if (val && index < 5) {
      document.getElementById(`otp-input-${index + 1}`)?.focus();
    }
  };

  const handleQuickLogin = (role: 'couple' | 'admin' | 'guest') => {
    setError(null);
    if (role === 'couple') {
      weddingStorage.loginOrRegisterUser('Meera Kapoor', '+91 98201 44512', 'usr_meera_kapoor');
      onSuccess('couple');
    } else if (role === 'admin') {
      weddingStorage.loginOrRegisterUser('Suresh Kapoor', '+91 98200 11223', 'usr_suresh_kapoor');
      onSuccess('admin');
    } else {
      onSuccess('guest', 'vows_sharma_7721');
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#282622]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F3] border border-[#E8E1D5] w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 pt-6 pb-4 border-b border-[#E8E1D5] flex items-center justify-between">
          <div>
            <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-medium">VOWS Authentication</span>
            <h3 className="font-serif text-2xl text-[#282622] font-normal mt-0.5">
              {step === 'phone' ? 'Sign In with Mobile' : 'Verify Mobile OTP'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#E8E1D5] flex items-center justify-center text-[#81796D] hover:text-[#282622] hover:bg-[#F2EDE3] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#F2EDE3] px-6 py-2.5 border-b border-[#E8E1D5] text-[11px] text-[#81796D] flex items-start gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[#B69A69] shrink-0 mt-0.5" />
          <span>
            {isSupabaseConfigured
              ? 'Supabase Phone OTP Authentication is active.'
              : 'Demo & Staging Mode: Use verification code 123456 or select a quick persona below.'}
          </span>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'phone' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#81796D] absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Meera Kapoor"
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-sm text-[#282622] outline-none focus:border-[#B69A69]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                  Mobile Number
                </label>
                <div className="flex rounded-xl border border-[#E8E1D5] bg-white overflow-hidden focus-within:border-[#B69A69] focus-within:ring-1 focus-within:ring-[#B69A69]">
                  <select
                    value={countryCode}
                    onChange={e => setCountryCode(e.target.value)}
                    className="bg-[#FAF8F3] px-3 py-2.5 text-xs text-[#282622] border-r border-[#E8E1D5] outline-none cursor-pointer"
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
                      className="w-full pl-9 pr-3 py-2.5 text-sm text-[#282622] bg-transparent outline-none placeholder:text-[#81796D]/50 font-sans"
                      onKeyDown={e => e.key === 'Enter' && handleSendOtp()}
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Sending Code...' : 'Send Verification OTP'}
                <ArrowRight className="w-4 h-4 text-[#B69A69]" />
              </button>

              <div className="pt-4 mt-4 border-t border-[#E8E1D5]">
                <p className="text-[11px] text-[#81796D] uppercase tracking-wider font-medium mb-2.5">
                  Instant Test Personas
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('couple')}
                    className="p-2 text-left rounded-lg border border-[#E8E1D5] bg-white hover:border-[#B69A69] hover:bg-[#FAF8F3] transition-all"
                  >
                    <p className="text-xs font-semibold text-[#282622]">Bride / Groom</p>
                    <p className="text-[10px] text-[#81796D]">Owner View</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin')}
                    className="p-2 text-left rounded-lg border border-[#E8E1D5] bg-white hover:border-[#B69A69] hover:bg-[#FAF8F3] transition-all"
                  >
                    <p className="text-xs font-semibold text-[#282622]">Family Admin</p>
                    <p className="text-[10px] text-[#81796D]">Admin Access</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('guest')}
                    className="p-2 text-left rounded-lg border border-[#E8E1D5] bg-white hover:border-[#B69A69] hover:bg-[#FAF8F3] transition-all"
                  >
                    <p className="text-xs font-semibold text-[#282622]">Guest</p>
                    <p className="text-[10px] text-[#81796D]">RSVP Portal</p>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-xs text-[#81796D]">Enter the 6-digit code sent to</p>
                <p className="text-sm font-medium text-[#282622]">
                  {countryCode} {phoneNumber}
                </p>
              </div>

              <div className="flex justify-center gap-2">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`otp-input-${idx}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpChange(idx, e.target.value)}
                    className="w-10 h-12 text-center text-lg font-semibold text-[#282622] bg-white border border-[#E8E1D5] rounded-lg focus:border-[#B69A69] focus:ring-1 focus:ring-[#B69A69] outline-none"
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-[#81796D] pt-1">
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
                    Resend Code
                  </button>
                ) : (
                  <span className="tabular-nums">Resend in {countdown}s</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
                <CheckCircle2 className="w-4 h-4 text-[#83977B]" />
              </button>

              <button
                type="button"
                onClick={() => setStep('phone')}
                className="w-full text-xs text-[#81796D] hover:text-[#282622] transition-colors text-center"
              >
                Change mobile number
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
