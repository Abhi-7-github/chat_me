import { motion } from 'framer-motion';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';
import SettingsShell from './SettingsShell';

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full relative transition-colors ${
        checked ? 'bg-[#FF7A18]' : 'bg-[var(--bg-main)] border border-[var(--border-color)]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function PrivacySecurityPage() {
  const { settings, updateSettings, devices, addToast } = useChatStore();

  return (
    <SettingsShell
      title="Privacy & Security"
      subtitle="Control visibility, two-factor authentication, and active sessions."
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5"
      >
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h3 className="font-heading text-base font-semibold">Privacy</h3>

          {[
            { key: 'lastSeen', label: 'Last Seen Visibility' },
            { key: 'onlineVisibility', label: 'Online Status Visibility' },
            { key: 'profilePhotoVisibility', label: 'Profile Photo Visibility' },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-4">
              <span className="text-sm">{row.label}</span>
              <select
                value={settings[row.key]}
                onChange={(e) => {
                  updateSettings({ [row.key]: e.target.value });
                  addToast('Privacy preference updated', 'success');
                }}
                className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none"
              >
                <option value="Everyone">Everyone</option>
                <option value="My Contacts">My Contacts</option>
                <option value="Nobody">Nobody</option>
              </select>
            </div>
          ))}

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--border-color)]">
            <div>
              <div className="text-sm font-medium">Read Receipts</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Allow contacts to see when you read their messages.
              </div>
            </div>
            <Toggle
              checked={settings.readReceipts}
              onChange={(v) => updateSettings({ readReceipts: v })}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[#FF7A18]" />
            <h3 className="font-heading text-base font-semibold">Security</h3>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">Two-Factor Authentication</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Require a verification step when linking a new browser or phone.
              </div>
            </div>
            <Toggle
              checked={settings.twoFactorEnabled}
              onChange={(v) => updateSettings({ twoFactorEnabled: v })}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">Security Notifications</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Alert when a new device signs into your Lee Chat account.
              </div>
            </div>
            <Toggle
              checked={settings.securityNotifications}
              onChange={(v) => updateSettings({ securityNotifications: v })}
            />
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs flex items-center justify-between">
            <span>Active authenticated sessions</span>
            <strong className="text-[#FF7A18]">{devices.length} devices</strong>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert size={16} className="text-[var(--text-secondary)]" />
            <h3 className="font-heading text-base font-semibold">Blocked Users</h3>
          </div>
          {settings.blockedUsers.map((blocked) => (
            <div
              key={blocked}
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs"
            >
              <span>{blocked}</span>
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    blockedUsers: settings.blockedUsers.filter((b) => b !== blocked),
                  })
                }
                className="text-[#FF7A18] font-semibold hover:underline"
              >
                Unblock
              </button>
            </div>
          ))}
        </div>
      </motion.div>
    </SettingsShell>
  );
}
