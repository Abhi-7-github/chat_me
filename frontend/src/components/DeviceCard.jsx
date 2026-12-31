import { ShieldCheckIcon } from './Icons';

export default function DeviceCard({ device, onRevoke }) {
  return (
    <article className="card">
      <div className="card-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>{device.name}</h3>
            {device.isCurrent && (
              <span className="brand-badge">This Device</span>
            )}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {device.platform}
          </div>
        </div>

        <span className={`status-pill ${device.online ? 'online' : 'offline'}`}>
          {device.online ? 'Online' : 'Offline'}
        </span>
      </div>

      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div>Session: <strong style={{ color: 'var(--text-primary)' }}>{device.lastActive}</strong></div>
        <div>Location: {device.location}</div>
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
          <ShieldCheckIcon size={14} />
          <span>Device E2EE Identity Key Fingerprint</span>
        </div>
        <div className="mono-box">{device.keyFingerprint}</div>
      </div>

      {!device.isCurrent && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onRevoke(device.id)}
          >
            Revoke Device Session
          </button>
        </div>
      )}
    </article>
  );
}
