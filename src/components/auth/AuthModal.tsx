import { useState } from 'react';
import { X, Mail, Lock, Phone, ArrowRight, ShieldCheck, AlertCircle, User, CheckCircle2 } from 'lucide-react';
import { weddingStorage } from '../../services/storage';
import { signInWithEmail, signUpWithEmail } from '../../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (target: 'couple' | 'admin' | 'guest', token?: string) => void;
}

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { data, error: sbErr } = await signInWithEmail(email, password);
        if (sbErr || !data.session) {
          setError(sbErr?.message || 'Invalid email or password.');
          setLoading(false);
          return;
        }
        await weddingStorage.refreshState();
        setLoading(false);
        onSuccess('couple');
        onClose();
      } else {
        const { data, error: sbErr } = await signUpWithEmail(email, password, {
          full_name: fullName.trim(),
          phone: phone.trim() || undefined,
        });
        if (sbErr) {
          setError(sbErr.message || 'Unable to create account.');
          setLoading(false);
          return;
        }
        if (data.session) {
          await weddingStorage.syncProfile(fullName.trim(), phone.trim() || undefined);
          setLoading(false);
          onSuccess('couple');
          onClose();
        } else {
          setLoading(false);
          setInfoMessage('Account created! Please confirm your email address, then sign in.');
          setMode('signin');
        }
      }
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || 'Authentication failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#282622]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F3] border border-[#E8E1D5] w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 pt-6 pb-4 border-b border-[#E8E1D5] flex items-center justify-between">
          <div>
            <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-medium">
              VOWS Authentication
            </span>
            <h3 className="font-serif text-2xl text-[#282622] font-normal mt-0.5">
              {mode === 'signin' ? 'Sign In to VOWS' : 'Create Planner Account'}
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
          <span>Authenticated with Supabase Email & Password and PostgreSQL persistence.</span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2EDE3] rounded-xl border border-[#E8E1D5] text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`py-1.5 rounded-lg transition-colors ${
                mode === 'signin' ? 'bg-white text-[#282622] shadow-xs' : 'text-[#81796D]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-1.5 rounded-lg transition-colors ${
                mode === 'signup' ? 'bg-white text-[#282622] shadow-xs' : 'text-[#81796D]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#83977B]" />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                Full Name *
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
          )}

          <div>
            <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#81796D] absolute left-3 top-3 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="meera@example.com"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-sm text-[#282622] outline-none focus:border-[#B69A69]"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                Mobile Number (Optional)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#81796D] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98201 44512"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-sm text-[#282622] outline-none focus:border-[#B69A69]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#81796D] absolute left-3 top-3 pointer-events-none" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-sm text-[#282622] outline-none focus:border-[#B69A69]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>
              {loading
                ? mode === 'signin'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : mode === 'signin'
                ? 'Sign In & Continue'
                : 'Create Account'}
            </span>
            <ArrowRight className="w-4 h-4 text-[#B69A69]" />
          </button>
        </form>
      </div>
    </div>
  );
}
