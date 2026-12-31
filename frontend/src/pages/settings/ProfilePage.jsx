import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Mail, Phone, User } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import SettingsShell from './SettingsShell';

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const addToast = useChatStore((s) => s.addToast);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    fullName: user.fullName,
    username: user.username,
    about: user.about,
    email: user.email,
    phone: user.phone,
  });

  const handleSave = (e) => {
    e.preventDefault();
    updateProfile(form);
    setEditing(false);
    addToast('Profile updated', 'success');
  };

  return (
    <SettingsShell title="User Profile" subtitle="Manage your public Lee Chat identity.">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar initials={user.initials} color={user.avatarColor} size="xl" online />
            <div>
              <h2 className="font-heading text-xl font-bold">{user.fullName}</h2>
              <p className="text-sm text-[var(--text-secondary)]">{user.username}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Username</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">About / Status</label>
              <input
                type="text"
                value={form.about}
                onChange={(e) => setForm({ ...form, about: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#22C55E] text-white flex items-center gap-1.5"
              >
                <Check size={15} />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-color)] text-sm">
            <div className="flex items-start gap-3">
              <User size={16} className="text-[#FF7A18] mt-0.5" />
              <div>
                <div className="text-xs text-[var(--text-secondary)]">About</div>
                <div className="font-medium mt-0.5">{user.about}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail size={16} className="text-[#FF7A18] mt-0.5" />
              <div>
                <div className="text-xs text-[var(--text-secondary)]">Email</div>
                <div className="font-medium mt-0.5">{user.email}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone size={16} className="text-[#FF7A18] mt-0.5" />
              <div>
                <div className="text-xs text-[var(--text-secondary)]">Phone</div>
                <div className="font-medium mt-0.5">{user.phone}</div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </SettingsShell>
  );
}
