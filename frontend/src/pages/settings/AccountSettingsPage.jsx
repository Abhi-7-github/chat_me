import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import SettingsShell from './SettingsShell';

export default function AccountSettingsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const addToast = useChatStore((s) => s.addToast);

  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwords.next || passwords.next !== passwords.confirm) {
      addToast('New passwords do not match', 'info');
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    addToast('Password updated (frontend demo)', 'success');
  };

  return (
    <SettingsShell
      title="Account Settings"
      subtitle="Personal information, password management, and account controls."
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5"
      >
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h3 className="font-heading text-base font-semibold">Personal Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)]">
              <div className="text-xs text-[var(--text-secondary)]">Account Name</div>
              <div className="font-semibold mt-0.5">{user.fullName}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)]">
              <div className="text-xs text-[var(--text-secondary)]">Email</div>
              <div className="font-semibold mt-0.5">{user.email}</div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handlePasswordSubmit}
          className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3.5"
        >
          <h3 className="font-heading text-base font-semibold">Change Password</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              placeholder="Current password"
              value={passwords.current}
              onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
              className="px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            />
            <input
              type="password"
              placeholder="New password"
              value={passwords.next}
              onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
              className="px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={passwords.confirm}
              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
              className="px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white"
            >
              Update Password
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-heading text-base font-semibold">Account Management</h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Sign out of this browser or manage your active session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-500/15 text-red-400 hover:bg-red-500 hover:text-white transition-colors"
          >
            Sign Out
          </button>
        </div>
      </motion.div>
    </SettingsShell>
  );
}
