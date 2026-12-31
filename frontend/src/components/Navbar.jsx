import {
  DevicesIcon,
  MessageIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  UsersIcon,
} from './Icons';

export default function Navbar({
  activePage,
  onNavigate,
  unreadTotal,
  devicesCount,
  theme,
  onToggleTheme,
  user,
  onLogout,
}) {
  const navItems = [
    { id: 'chats', label: 'Chats', icon: MessageIcon, badge: unreadTotal },
    { id: 'groups', label: 'Groups', icon: UsersIcon },
    { id: 'devices', label: 'Devices', icon: DevicesIcon, badge: devicesCount },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <div className="brand-logo" aria-hidden="true">
          <MessageIcon size={18} />
        </div>
        <span>Lee Chat</span>
        <span className="brand-badge">Multi-Device</span>
      </div>

      <nav className="navbar-links" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={17} />
              <span className="nav-label">{item.label}</span>
              {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
            </button>
          );
        })}
      </nav>

      <div className="navbar-right">
        <div className="sync-pill" title="Real-time Socket.IO & multi-device sync connected">
          <span className="sync-dot" />
          <span>Socket.IO Live</span>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
        </button>

        <div className="user-chip" title={`${user.name} (${user.currentDeviceName})`}>
          <div className="avatar" style={{ backgroundColor: user.avatarColor }}>
            {user.initials}
            <span className="online-dot" />
          </div>
          <span className="user-chip-name" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
            {user.name}
          </span>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
          Sign out
        </button>
      </div>
    </header>
  );
}
