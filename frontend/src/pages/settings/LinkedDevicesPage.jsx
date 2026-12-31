import { useState } from 'react';
import { motion } from 'framer-motion';
import { Laptop, LogOut, Plus, QrCode, Smartphone } from 'lucide-react';
import Modal from '../../components/common/Modal';
import { useChatStore } from '../../store/useChatStore';
import SettingsShell from './SettingsShell';

export default function LinkedDevicesPage() {
  const { devices, linkDemoDevice, removeDevice } = useChatStore();
  const [qrOpen, setQrOpen] = useState(false);
  const [demoName, setDemoName] = useState('Safari on iPad Air');
  const [demoOs, setDemoOs] = useState('iPadOS 18');

  const currentDevice = devices.find((d) => d.isCurrent);
  const mobileDevices = devices.filter((d) => !d.isCurrent && d.category === 'mobile');
  const browserDevices = devices.filter((d) => !d.isCurrent && d.category === 'browser');

  const handleDemoLink = (e) => {
    e.preventDefault();
    if (!demoName.trim()) return;
    linkDemoDevice({
      name: demoName.trim(),
      os: demoOs.trim() || 'Cross-platform',
      category: demoName.toLowerCase().includes('phone') || demoName.toLowerCase().includes('ipad')
        ? 'mobile'
        : 'browser',
    });
    setQrOpen(false);
  };

  const renderDeviceRow = (device) => {
    const Icon = device.category === 'mobile' ? Smartphone : Laptop;
    return (
      <div
        key={device.id}
        className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[var(--bg-active)] flex items-center justify-center text-[#FF7A18] shrink-0">
            <Icon size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold truncate">{device.name}</span>
              {device.isCurrent && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF7A18]/15 text-[#FF7A18]">
                  Current Device
                </span>
              )}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {device.os} · Last active: {device.lastActive}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              device.online
                ? 'bg-[#22C55E]/15 text-[#22C55E]'
                : 'bg-[var(--bg-main)] text-[var(--text-secondary)] border border-[var(--border-color)]'
            }`}
          >
            {device.status}
          </span>

          {!device.isCurrent && (
            <button
              type="button"
              onClick={() => removeDevice(device.id)}
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Log out device"
              aria-label={`Remove ${device.name}`}
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <SettingsShell
      title="Linked Devices"
      subtitle="Your account, connected across your devices."
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="rounded-2xl border border-[#FF7A18]/30 bg-[var(--bg-surface)] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-base font-bold">
              Your account, connected across your devices.
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xl">
              Each browser and mobile installation operates as an independent authenticated session,
              keeping your messages synchronized even when your primary phone is offline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#FF7A18] text-white text-xs font-semibold flex items-center gap-2 hover:opacity-95"
          >
            <Plus size={16} />
            <span>Link a New Device</span>
          </button>
        </div>

        {currentDevice && (
          <div className="space-y-2.5">
            <h3 className="font-heading text-xs uppercase tracking-wider font-semibold text-[var(--text-secondary)]">
              Current Device
            </h3>
            {renderDeviceRow(currentDevice)}
          </div>
        )}

        <div className="space-y-2.5">
          <h3 className="font-heading text-xs uppercase tracking-wider font-semibold text-[var(--text-secondary)]">
            Linked Mobile Devices ({mobileDevices.length})
          </h3>
          <div className="space-y-2.5">
            {mobileDevices.length > 0 ? (
              mobileDevices.map(renderDeviceRow)
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">No mobile devices linked.</p>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="font-heading text-xs uppercase tracking-wider font-semibold text-[var(--text-secondary)]">
            Linked Browsers ({browserDevices.length})
          </h3>
          <div className="space-y-2.5">
            {browserDevices.length > 0 ? (
              browserDevices.map(renderDeviceRow)
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">No other browsers linked.</p>
            )}
          </div>
        </div>
      </motion.div>

      <Modal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Link a New Device"
        subtitle="Frontend demonstration of QR-code device pairing"
      >
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-white text-[#071D70] flex flex-col items-center justify-center border border-[var(--border-color)]">
            <QrCode size={128} strokeWidth={1.5} />
            <span className="text-[11px] font-semibold mt-2 text-[#64748B]">
              Demo Pairing QR Code (UI Preview Only)
            </span>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            In production, scanning this code exchanges a signed device session token with the
            Lee Chat backend. Below, you can simulate adding a linked device to test the UI:
          </p>

          <form onSubmit={handleDemoLink} className="space-y-3">
            <input
              type="text"
              value={demoName}
              onChange={(e) => setDemoName(e.target.value)}
              placeholder="Device name"
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            />
            <input
              type="text"
              value={demoOs}
              onChange={(e) => setDemoOs(e.target.value)}
              placeholder="Operating System"
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--border-color)] focus:outline-none focus:border-[#FF7A18]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-color)]"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF7A18] text-white"
              >
                Simulate Link Device
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </SettingsShell>
  );
}
