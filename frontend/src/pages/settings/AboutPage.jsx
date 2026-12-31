import { motion } from 'framer-motion';
import BrandLogo from '../../components/common/BrandLogo';
import SettingsShell from './SettingsShell';

export default function AboutPage() {
  return (
    <SettingsShell
      title="About Lee Chat"
      subtitle="Connect Without Limits."
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-5"
      >
        <BrandLogo showText showTagline size="lg" />

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Lee Chat is a cross-platform real-time messaging platform engineered for independent
          multi-device synchronization across React Web and Flutter Mobile, powered by a shared
          Node.js, Express, MongoDB, and Socket.IO architecture.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)]">
            <div className="text-[var(--text-secondary)]">Version</div>
            <div className="font-semibold text-sm mt-0.5">1.0.0 Web</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)]">
            <div className="text-[var(--text-secondary)]">Frontend Stack</div>
            <div className="font-semibold text-sm mt-0.5">React · Tailwind · Zustand</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)]">
            <div className="text-[var(--text-secondary)]">Sync Target</div>
            <div className="font-semibold text-sm mt-0.5">Socket.IO + REST</div>
          </div>
        </div>
      </motion.div>
    </SettingsShell>
  );
}
