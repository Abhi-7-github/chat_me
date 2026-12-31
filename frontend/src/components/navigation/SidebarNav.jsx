import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  Laptop,
  LogOut,
  MessageSquare,
  Phone,
  Settings,
  Star,
  User,
  Users,
  UsersRound,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import Avatar from '../common/Avatar';
import BrandLogo from '../common/BrandLogo';

export default function SidebarNav() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const conversations = useChatStore((s) => s.conversations);

  const [menuOpen, setMenuOpen] = useState(false);

  const unreadCount = conversations
    .filter((c) => !c.archived)
    .reduce((sum, c) => sum + c.unreadCount, 0);

  const navItems = [
    { to: '/chats', label: 'Chats', icon: MessageSquare, badge: unreadCount },
    { to: '/contacts', label: 'Contacts', icon: Users },
    { to: '/groups', label: 'Groups', icon: UsersRound },
    { to: '/calls', label: 'Calls', icon: Phone },
    { to: '/archived', label: 'Archived', icon: Archive },
    { to: '/starred', label: 'Starred', icon: Star },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Desktop & Tablet Left Navigation Sidebar */}
      <aside className="hidden md:flex flex-col justify-between w-[74px] lg:w-[232px] shrink-0 h-full bg-[#FFFFFF] border-r border-[#E2E8F0] py-4 px-2.5 lg:px-3.5">
        <div className="flex flex-col gap-5">
          <div className="px-1.5 flex items-center justify-center lg:justify-start">
            <div className="lg:hidden">
              <BrandLogo showText={false} size="sm" />
            </div>
            <div className="hidden lg:block">
              <BrandLogo showText size="sm" />
            </div>
          </div>

          <nav className="flex flex-col gap-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `group relative flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F1F5FF] text-[#071D70] font-semibold'
                        : 'text-[#64748B] hover:bg-[#F5F6FA] hover:text-[#172554]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#FF7A18]" />
                      )}
                      <Icon
                        size={19}
                        className={isActive ? 'text-[#FF7A18]' : 'text-[#071D70]'}
                      />
                      <span className="hidden lg:inline flex-1">{item.label}</span>
                      {item.badge > 0 && (
                        <span className="hidden lg:inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold bg-[#FF7A18] text-white">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile Menu */}
        <div className="relative pt-3 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="w-full flex items-center justify-center lg:justify-start gap-2.5 p-2 rounded-xl hover:bg-[#F5F6FA] transition-colors text-left"
          >
            <Avatar
              initials={user.initials}
              color={user.avatarColor}
              size="sm"
              online
            />
            <div className="hidden lg:block min-w-0 flex-1">
              <div className="text-sm font-semibold text-[#172554] truncate">
                {user.fullName}
              </div>
              <div className="text-[11px] text-[#22C55E] font-medium truncate">
                {user.status || 'Online'}
              </div>
            </div>
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.14 }}
                className="absolute bottom-16 left-1 lg:left-0 w-52 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-lg p-1.5 z-40"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/profile');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#172554] hover:bg-[#F5F6FA]"
                >
                  <User size={15} className="text-[#071D70]" />
                  <span>My Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/settings/devices');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#172554] hover:bg-[#F5F6FA]"
                >
                  <Laptop size={15} className="text-[#071D70]" />
                  <span>Linked Devices</span>
                </button>

                <div className="my-1 border-t border-[#E2E8F0]" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#FFFFFF] border-t border-[#E2E8F0] flex items-center justify-around px-2"
        aria-label="Mobile navigation"
      >
        {[
          { to: '/chats', label: 'Chats', icon: MessageSquare, badge: unreadCount },
          { to: '/contacts', label: 'Contacts', icon: Users },
          { to: '/groups', label: 'Groups', icon: UsersRound },
          { to: '/calls', label: 'Calls', icon: Phone },
          { to: '/settings', label: 'Settings', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
                  isActive ? 'text-[#FF7A18]' : 'text-[#071D70]'
                }`
              }
            >
              <Icon size={20} />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FF7A18] text-white text-[10px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
