import { useEffect, useState } from 'react';
import { LockIcon, PhoneIcon, VideoIcon } from './Icons';

export default function CallModal({ call, onEndCall }) {
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!call) return undefined;
    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [call]);

  if (!call) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="WebRTC Call">
      <div className="modal-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <div className="e2ee-pill">
          <LockIcon size={12} />
          <span>WebRTC Encrypted {call.mode === 'video' ? 'Video' : 'Voice'} Call</span>
        </div>

        <div
          className="avatar avatar-lg"
          style={{
            backgroundColor: call.conversation.avatarColor,
            width: '72px',
            height: '72px',
            fontSize: '1.4rem',
            marginTop: '8px',
          }}
        >
          {call.conversation.initials}
        </div>

        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.2rem' }}>{call.conversation.name}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            {seconds < 2 ? 'Connecting peer-to-peer via WebRTC...' : `Connected · ${mins}:${secs}`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setMuted((m) => !m)}
          >
            {call.mode === 'video' ? <VideoIcon size={16} /> : <PhoneIcon size={16} />}
            <span>{muted ? 'Unmute' : 'Mute'}</span>
          </button>
          <button type="button" className="btn btn-danger" onClick={onEndCall}>
            End Call
          </button>
        </div>
      </div>
    </div>
  );
}
