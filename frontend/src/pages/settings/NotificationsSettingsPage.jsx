import { motion } from 'framer-motion';
import { useChatStore } from '../../store/useChatStore';
import { useThemeStore } from '../../store/useThemeStore';
import SettingsShell from './SettingsShell';

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full relative transition-colors ${
        checked ? 'bg-[#FF7A18]' : 'bg-[#F5F6FA] border border-[#E2E8F0]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function NotificationsSettingsPage() {
  const { settings, updateSettings, addToast } = useChatStore();
  const { fontSize, setFontSize, wallpaper, setWallpaper } = useThemeStore();

  return (
    <SettingsShell
      title="Notifications & Appearance"
      subtitle="Customize alerts, sound preferences, typography scale, and chat surface."
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5"
      >
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 space-y-4">
          <h3 className="font-heading text-base font-semibold text-[#071D70]">Notifications</h3>

          {[
            { key: 'messageNotifications', label: 'Message Notifications', desc: 'Alert on new direct messages.' },
            { key: 'groupNotifications', label: 'Group Notifications', desc: 'Alert on mentions and group replies.' },
            { key: 'soundEnabled', label: 'Sound Preferences', desc: 'Play subtle chime on incoming messages.' },
            { key: 'desktopNotifications', label: 'Desktop Notifications', desc: 'Show browser notifications when minimized.' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-[#172554]">{item.label}</div>
                <div className="text-xs text-[#64748B]">{item.desc}</div>
              </div>
              <Toggle
                checked={settings[item.key]}
                onChange={(v) => {
                  updateSettings({ [item.key]: v });
                  addToast(`${item.label} ${v ? 'enabled' : 'disabled'}`, 'info');
                }}
              />
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 space-y-4">
          <h3 className="font-heading text-base font-semibold text-[#071D70]">Appearance</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Chat Canvas Surface
              </label>
              <select
                value={wallpaper}
                onChange={(e) => setWallpaper(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-[#F8FAFC] border border-[#E2E8F0] text-[#172554]"
              >
                <option value="pure-white">Pure White (Default)</option>
                <option value="soft-grey">Soft Grey Minimal</option>
                <option value="subtle-dots">Subtle Light Dots</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#64748B] mb-1.5">
                Font Size
              </label>
              <select
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-[#F8FAFC] border border-[#E2E8F0] text-[#172554]"
              >
                <option value="small">Small</option>
                <option value="medium">Medium (Default)</option>
                <option value="large">Large</option>
              </select>
            </div>
          </div>
        </div>
      </motion.div>
    </SettingsShell>
  );
}
