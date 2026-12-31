import { NavLink } from 'react-router-dom';
import {
  Bell,
  Info,
  Laptop,
  ShieldCheck,
  User,
  UserCog,
} from 'lucide-react';

const SETTINGS_LINKS = [
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Account', icon: UserCog, end: true },
  { to: '/settings/privacy', label: 'Privacy & Security', icon: ShieldCheck },
  { to: '/settings/devices', label: 'Linked Devices', icon: Laptop },
  { to: '/settings/notifications', label: 'Notifications & Theme', icon: Bell },
  { to: '/about', label: 'About Lee Chat', icon: Info },
];

export default function SettingsShell({ title, subtitle, children }) {
  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-8">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[230px_1fr] gap-6">
        <aside className="space-y-1">
          <h2 className="font-heading text-xs uppercase tracking-wider font-semibold text-[var(--text-secondary)] px-3 mb-2">
            Settings
          </h2>
          <div className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {SETTINGS_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-active)] text-[var(--text-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover-subtle)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={16} className={isActive ? 'text-[#FF7A18]' : ''} />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </aside>

        <section className="space-y-5 min-w-0">
          <div>
            <h1 className="font-heading text-2xl font-bold">{title}</h1>
            {subtitle && (
              <p className="text-sm text-[var(--text-secondary)] mt-1">{subtitle}</p>
            )}
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}
