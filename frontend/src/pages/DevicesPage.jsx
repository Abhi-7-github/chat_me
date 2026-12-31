import { useState } from 'react';
import DeviceCard from '../components/DeviceCard';
import { DevicesIcon, PlusIcon } from '../components/Icons';

export default function DevicesPage({ devices, onLinkDevice, onRevokeDevice }) {
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [deviceName, setDeviceName] = useState('');
  const [platform, setPlatform] = useState('Android (Flutter + Riverpod)');

  const handleLinkSubmit = (e) => {
    e.preventDefault();
    const trimmed = deviceName.trim();
    if (!trimmed) return;
    onLinkDevice({ name: trimmed, platform });
    setDeviceName('');
    setShowLinkModal(false);
  };

  return (
    <div className="page-scroll">
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1>Linked Devices</h1>
            <p>
              Every browser and mobile installation is an independent authenticated device with its own cryptographic identity.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowLinkModal(true)}
          >
            <PlusIcon size={16} />
            <span>Link New Device</span>
          </button>
        </div>

        <div className="banner-card">
          <div className="banner-card-content">
            <div className="brand-logo" style={{ width: '40px', height: '40px' }}>
              <DevicesIcon size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '2px' }}>
                Independent Multi-Device Sync Active
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Your web session stays connected and receives Socket.IO &amp; offline-queued messages even when your primary phone is offline.
              </div>
            </div>
          </div>
          <span className="status-pill online">JWT + Refresh Active</span>
        </div>

        <div className="cards-grid">
          {devices.map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              onRevoke={onRevokeDevice}
            />
          ))}
        </div>
      </div>

      {showLinkModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Link New Device">
          <form className="modal-card" onSubmit={handleLinkSubmit}>
            <h3 style={{ margin: 0 }}>Link Independent Device</h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Register a new Web or Flutter mobile session with its own E2EE keypair and JWT refresh token.
            </p>
            <div className="form-group">
              <label className="form-label" htmlFor="device-name">Device Name</label>
              <input
                id="device-name"
                type="text"
                className="form-input"
                placeholder="e.g. iPad Air or Firefox on Linux"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="device-platform">Client Platform</label>
              <select
                id="device-platform"
                className="form-input"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
              >
                <option value="Android (Flutter + Riverpod)">Android (Flutter + Riverpod)</option>
                <option value="iOS (Flutter + Riverpod)">iOS (Flutter + Riverpod)</option>
                <option value="Web (React + Socket.IO)">Web (React + Socket.IO)</option>
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowLinkModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Generate Session
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
