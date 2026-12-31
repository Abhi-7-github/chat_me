import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { authService } from '../../services/authService';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await authService.requestPasswordReset({ email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F5F6FA] text-[#172554]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-sm"
      >
        <BrandLogo showText size="sm" />
        <h1 className="font-heading text-2xl font-bold text-[#071D70] mt-5">Reset password</h1>
        <p className="text-sm text-[#64748B] mt-1">
          Enter your account email and we will send password reset instructions.
        </p>

        {error && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
            {error}
          </div>
        )}

        {sent ? (
          <div className="mt-5 p-4 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/30 text-sm text-[var(--text-primary)] flex items-start gap-3">
            <CheckCircle2 size={18} className="text-[#22C55E] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Reset link sent</div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Check <strong>{email}</strong> for instructions to reset your Lee Chat password.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@leechat.dev"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-[#FF7A18] text-white font-semibold text-sm hover:opacity-95 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              <span>{loading ? 'Sending...' : 'Send Reset Instructions'}</span>
            </button>
          </form>
        )}

        <p className="text-center text-xs text-[var(--text-secondary)] mt-6">
          Remembered your password?{' '}
          <Link to="/login" className="text-[#FF7A18] font-semibold hover:underline">
            Back to Login
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
