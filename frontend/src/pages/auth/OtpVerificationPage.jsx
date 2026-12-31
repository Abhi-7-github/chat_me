import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2 } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/useAuthStore';

export default function OtpVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginSuccess = useAuthStore((s) => s.loginSuccess);

  const destination = location.state?.destination || 'alex@leechat.dev';
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const inputsRef = useRef([]);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleDigitChange = (idx, value) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (clean && idx < 5) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    const code = digits.join('');
    if (code.length < 6) {
      setError('Please enter all 6 digits.');
      return;
    }

    setLoading(true);
    try {
      await authService.verifyOtp({ code });
      setVerified(true);
      setTimeout(() => {
        loginSuccess({ fullName: location.state?.fullName || 'Alex Lee', email: destination });
        navigate('/chats');
      }, 900);
    } catch (err) {
      setError(err.message || 'Invalid OTP code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F5F6FA] text-[#172554]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-sm text-center"
      >
        <div className="flex justify-center">
          <BrandLogo showText size="sm" />
        </div>
        <h1 className="font-heading text-2xl font-bold text-[#071D70] mt-5">Verify your account</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Enter the 6-digit code sent to <strong className="text-[var(--text-primary)]">{destination}</strong>
        </p>

        {error && (
          <div className="mt-4 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
            {error}
          </div>
        )}

        {verified && (
          <div className="mt-4 px-3 py-2 rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 text-[#22C55E] text-xs font-medium flex items-center justify-center gap-2">
            <CheckCircle2 size={15} />
            <span>Verified! Launching Lee Chat...</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-5">
          <div className="flex items-center justify-center gap-2.5">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputsRef.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="w-11 h-12 text-center font-heading text-lg font-bold rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || verified}
            className="w-full py-2.5 rounded-xl bg-[#FF7A18] text-white font-semibold text-sm hover:opacity-95 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            <span>{loading ? 'Verifying...' : 'Verify Code'}</span>
          </button>
        </form>

        <div className="mt-5 text-xs text-[var(--text-secondary)]">
          {countdown > 0 ? (
            <span>Resend code in {countdown}s</span>
          ) : (
            <button
              type="button"
              onClick={() => setCountdown(30)}
              className="text-[#FF7A18] font-semibold hover:underline"
            >
              Resend OTP
            </button>
          )}
        </div>

        <div className="mt-4">
          <Link to="/login" className="text-xs text-[var(--text-secondary)] hover:underline">
            Back to Login
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
