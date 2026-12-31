import { useState } from 'react';
import { LockIcon, MessageIcon } from '../components/Icons';

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('Alex Lee');
  const [email, setEmail] = useState('alex@leechat.dev');
  const [password, setPassword] = useState('••••••••••••');
  const [deviceName, setDeviceName] = useState('Chrome on Windows Laptop');

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin({
      name: name.trim() || 'Alex Lee',
      email: email.trim() || 'alex@leechat.dev',
      deviceName: deviceName.trim() || 'Web Browser Session',
    });
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="brand-logo" style={{ width: '42px', height: '42px' }}>
            <MessageIcon size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem' }}>Lee Chat</h1>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Independent Multi-Device Messaging
            </div>
          </div>
        </div>

        <div className="filter-tabs">
          <button
            type="button"
            className={`filter-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => setMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`filter-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => setMode('register')}
          >
            Create Account
          </button>
        </div>

        {mode === 'register' && (
          <div className="form-group">
            <label className="form-label" htmlFor="auth-name">Full Name</label>
            <input
              id="auth-name"
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            className="form-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            className="form-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="auth-device">Device Session Name</label>
          <input
            id="auth-device"
            type="text"
            className="form-input"
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
          {mode === 'login' ? 'Sign In & Sync Device' : 'Create Account & Link Device'}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <LockIcon size={13} />
          <span>JWT + Refresh Token · Per-Device E2EE Identity</span>
        </div>
      </form>
    </main>
  );
}
