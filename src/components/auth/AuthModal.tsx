import { useState, useEffect } from 'react';
import { X, Phone, Lock, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { weddingStorage } from '../../services/storage';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (target: 'couple' | 'admin' | 'guest') => void;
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
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Countdown timer for resend
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'otp' && countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  if (!isOpen) return null;

  const handleSendOtp = (overridePhone?: string) => {
    const rawNumber = overridePhone || phoneNumber.trim();
    if (!rawNumber || rawNumber.replace(/\D/g, '').length < 8) {
      setError('Please enter a valid mobile number');
      return;
    }
    setError(null);
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      setStep('otp');
      setCountdown(30);
      setCanResend(false);
      // Pre-fill dummy OTP 123456 for effortless demo testing
      setOtp(['1', '2', '3', '4', '5', '6']);
    }, 600);
  };

  const handleVerifyOtp = () => {
    const code = otp.join('');
    if (code.length < 6) {
      setError('Please enter the full 6-digit verification code');
      return;
    }

    setLoading(true);
    setError(null);

    setTimeout(() => {
      setLoading(false);
      const fullPhone = `${countryCode} ${phoneNumber}`.trim();
      const currentUser = weddingStorage.getCurrentUser();

      // Check if this phone belongs to a known guest or admin
      const activeWeddingId = weddingStorage.getActiveWeddingId();
      const guest = weddingStorage.getGuestPartyByPhone(phoneNumber, activeWeddingId);
      const members = weddingStorage.getMembers(activeWeddingId);
      const member = members.find(m => m.phone.includes(phoneNumber.slice(-8)));

      if (guest && !member) {
        onSuccess('guest');
      } else if (member && member.role === 'admin') {
        onSuccess('admin');
      } else {
        weddingStorage.setCurrentUser({
          ...currentUser,
          phone: fullPhone || currentUser.phone,
        });
        onSuccess('couple');
      }
      onClose();
    }, 700);
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) {
      val = val.slice(-1);
    }
    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);

    // Auto-advance
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleQuickLogin = (role: 'couple' | 'admin' | 'guest') => {
    setError(null);
    if (role === 'couple') {
      weddingStorage.setCurrentUser({
        id: 'usr_meera_kapoor',
        fullName: 'Meera Kapoor',
        phone: '+91 98201 44512',
        createdAt: new Date().toISOString(),
      });
      onSuccess('couple');
    } else if (role === 'admin') {
      weddingStorage.setCurrentUser({
        id: 'usr_suresh_kapoor',
        fullName: 'Suresh Kapoor',
        phone: '+91 98200 11223',
        createdAt: new Date().toISOString(),
      });
      onSuccess('admin');
    } else {
      onSuccess('guest');
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#282622]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F3] border border-[#E8E1D5] w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[#E8E1D5] flex items-center justify-between">
          <div>
            <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-medium">VOWS Authentication</span>
            <h3 className="font-serif text-2xl text-[#282622] font-normal mt-0.5">
              {step === 'phone' ? 'Sign In with Mobile' : 'Verify Mobile OTP'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#E8E1D5] flex items-center justify-center text-[#81796D] hover:text-[#282622] hover:bg-[#F2EDE3] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Development / Demo Mode Note */}
        <div className="bg-[#F2EDE3] px-6 py-2.5 border-b border-[#E8E1D5] text-[11px] text-[#81796D] flex items-start gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[#B69A69] shrink-0 mt-0.5" />
          <span>
            <strong>Demo & Staging Mode:</strong> In production, Supabase Auth sends live SMS via Twilio/MessageBird. In this environment, use instant verification code <strong>123456</strong> or quick 1-click profiles below.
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
                      autoFocus
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#81796D] mt-1.5">
                  We will send a one-time passcode for secure access.
                </p>
              </div>

              <button
                onClick={() => handleSendOtp()}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Sending Code...' : 'Send Verification OTP'}
                <ArrowRight className="w-4 h-4 text-[#B69A69]" />
              </button>

              {/* Fast 1-Click Persona Access */}
              <div className="pt-4 mt-4 border-t border-[#E8E1D5]">
                <p className="text-[11px] text-[#81796D] uppercase tracking-wider font-medium mb-2.5">
                  Instant Test Personas
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleQuickLogin('couple')}
                    className="p-2 text-left rounded-lg border border-[#E8E1D5] bg-white hover:border-[#B69A69] hover:bg-[#FAF8F3] transition-all"
                  >
                    <p className="text-xs font-semibold text-[#282622]">Bride / Groom</p>
                    <p className="text-[10px] text-[#81796D]">Owner View</p>
                  </button>
                  <button
                    onClick={() => handleQuickLogin('admin')}
                    className="p-2 text-left rounded-lg border border-[#E8E1D5] bg-white hover:border-[#B69A69] hover:bg-[#FAF8F3] transition-all"
                  >
                    <p className="text-xs font-semibold text-[#282622]">Family Admin</p>
                    <p className="text-[10px] text-[#81796D]">Admin Access</p>
                  </button>
                  <button
                    onClick={() => handleQuickLogin('guest')}
                    className="p-2 text-left rounded-lg border border-[#E8E1D5] bg-white hover:border-[#B69A69] hover:bg-[#FAF8F3] transition-all"
                  >
                    <p className="text-xs font-semibold text-[#282622]">Guest Household</p>
                    <p className="text-[10px] text-[#81796D]">RSVP Portal</p>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-xs text-[#81796D]">
                  Enter the 6-digit code sent to
                </p>
                <p className="text-sm font-medium text-[#282622]">
                  {countryCode} {phoneNumber || '98201 44512'}
                </p>
              </div>

              {/* 6 Digit Input Boxes */}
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
                onClick={handleVerifyOtp}
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
                <CheckCircle2 className="w-4 h-4 text-[#83977B]" />
              </button>

              <button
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
