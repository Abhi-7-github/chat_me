import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, Loader2 } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { authService } from '../../services/authService';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.fullName.trim() || !form.username.trim() || !form.email.trim()) {
      setError('Please complete all required profile fields.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.acceptedTerms) {
      setError('Please accept the Terms and Conditions to continue.');
      return;
    }

    setLoading(true);
    try {
      await authService.register(form);
      navigate('/verify-otp', { state: { destination: form.email || form.phone, fullName: form.fullName } });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F5F6FA] text-[#172554]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-sm"
      >
        <BrandLogo showText showTagline size="sm" />
        <h1 className="font-heading text-2xl font-bold text-[#071D70] mt-4">Create your account</h1>
        <p className="text-sm text-[#64748B] mt-1">
          One Lee Chat identity across all your browsers and phones.
        </p>

        {error && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="flex items-center gap-4">
            <label className="relative w-16 h-16 rounded-full bg-[var(--bg-active)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer overflow-hidden shrink-0">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Profile preview" className="w-full h-full object-cover" />
              ) : (
                <Camera size={20} className="text-[#FF7A18]" />
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </label>
            <div className="text-xs text-[var(--text-secondary)]">
              <div className="font-semibold text-[var(--text-primary)]">Profile photo</div>
              <div>Optional · PNG or JPG</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Alex Lee"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="@alexlee"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alex@leechat.dev"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Confirm Password</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Repeat password"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={form.acceptedTerms}
              onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })}
              className="accent-[#FF7A18]"
            />
            <span>I agree to the Lee Chat Terms of Service and Privacy Policy.</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#FF7A18] text-white font-semibold text-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            <span>{loading ? 'Creating account...' : 'Create Account'}</span>
          </button>
        </form>

        <p className="text-center text-xs text-[var(--text-secondary)] mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-[#FF7A18] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
