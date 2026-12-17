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
    <div className="fixed inset-0 z-50 bg-[#3B1620]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFFDF9] border border-[#ECD8C4] w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 pt-6 pb-4 border-b border-[#ECD8C4] flex items-center justify-between bg-[#FDF0EB]/60">
          <div>
            <span className="font-label tracking-[0.2em] text-[#C62828] text-xs uppercase font-semibold">
              VOWS Authentication
            </span>
            <h3 className="font-serif text-2xl text-[#3B1620] font-medium mt-0.5">
              {mode === 'signin' ? 'Sign In to VOWS' : 'Create Planner Account'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#ECD8C4] flex items-center justify-center text-[#6E5056] hover:text-[#C62828] hover:bg-[#FFF5E6] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#FFF5E6] px-6 py-2.5 border-b border-[#ECD8C4] text-[11px] text-[#6E5056] flex items-start gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[#477A50] shrink-0 mt-0.5" />
          <span>Authenticated with Supabase Email &amp; Password and PostgreSQL persistence.</span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F9E8D9] rounded-xl border border-[#ECD8C4] text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`py-1.5 rounded-lg transition-colors ${
                mode === 'signin' ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs' : 'text-[#6E5056]'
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
                mode === 'signup' ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs' : 'text-[#6E5056]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-lg text-xs text-[#C62828] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-3 bg-[#477A50]/10 border border-[#477A50]/30 rounded-lg text-xs text-[#2D1A1E] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#477A50]" />
              <span>{infoMessage}</span>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#6E5056] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Meera Kapoor"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#6E5056] absolute left-3 top-3 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="meera@example.com"
                className="w-full pl-9 pr-3 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                Mobile Number (Optional)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#6E5056] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98201 44512"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6E5056] absolute left-3 top-3 pointer-events-none" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-sm text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs"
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
            <ArrowRight className="w-4 h-4 text-[#F5C542]" />
          </button>
        </form>
      </div>
    </div>
  );
}
