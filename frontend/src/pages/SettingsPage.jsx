import { useState } from 'react';
import { LockIcon, ShieldCheckIcon } from '../components/Icons';

export default function SettingsPage({ user, theme, onToggleTheme, onLogout }) {
  const [offlineSync, setOfflineSync] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [readReceipts, setReadReceipts] = useState(true);

  return (
    <div className="page-scroll">
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1>Settings</h1>
            <p>Manage your Lee Chat profile, E2EE cryptographic identity, and sync preferences.</p>
          </div>
        </div>

        <div className="settings-list">
          <section className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="avatar avatar-lg" style={{ backgroundColor: user.avatarColor }}>
                {user.initials}
              </div>
              <div>
                <h3 style={{ margin: '0 0 2px 0' }}>{user.name}</h3>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {user.handle} · {user.email}
                </div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                <ShieldCheckIcon size={14} />
                <span>Primary Cryptographic Identity Key</span>
              </div>
              <div className="mono-box">{user.identityKey}</div>
            </div>
          </section>

          <section className="card">
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Messaging &amp; Sync</h3>

            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Dark Mode</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Switch between dark and light interface themes.
                </div>
              </div>
              <button
                type="button"
                className={`toggle ${theme === 'dark' ? 'on' : ''}`}
                onClick={onToggleTheme}
                aria-label="Toggle dark mode"
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Persistent Offline Message Queue</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Buffer and sync missed messages automatically when this device reconnects.
                </div>
              </div>
              <button
                type="button"
                className={`toggle ${offlineSync ? 'on' : ''}`}
                onClick={() => setOfflineSync((v) => !v)}
                aria-label="Toggle offline message queue"
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Push Notifications (FCM / Web)</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Receive real-time alerts for new encrypted messages and WebRTC calls.
                </div>
              </div>
              <button
                type="button"
                className={`toggle ${pushNotifications ? 'on' : ''}`}
                onClick={() => setPushNotifications((v) => !v)}
                aria-label="Toggle push notifications"
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Read Receipts</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Show double-checkmarks when messages are read across your devices.
                </div>
              </div>
              <button
                type="button"
                className={`toggle ${readReceipts ? 'on' : ''}`}
                onClick={() => setReadReceipts((v) => !v)}
                aria-label="Toggle read receipts"
              >
                <span className="toggle-thumb" />
              </button>
            </div>
          </section>

          <section className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.95rem' }}>
                  <LockIcon size={15} />
                  <span>Session Security</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Signed in as <strong>{user.currentDeviceName}</strong> using JWT + refresh token rotation.
                </div>
              </div>
              <button type="button" className="btn btn-danger" onClick={onLogout}>
                Sign out this device
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
