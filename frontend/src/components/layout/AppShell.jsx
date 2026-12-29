import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MailPlus,
  User,
  Shield,
  Lock,
  LogOut,
  HeartHandshake,
  Palette,
  MessageCircle,
} from 'lucide-react';
import { BrandMark } from '../common/BrandMark.jsx';
import { Avatar } from '../common/Avatar.jsx';
import { ThemeMenuButton } from '../common/ThemeMenuButton.jsx';
import { useAuthStore } from '../../store/useAuthStore.js';
import { toast } from '../../store/useToastStore.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/chat', label: 'Private chat', icon: MessageCircle },
  { to: '/setup', label: 'Our Space', icon: HeartHandshake },
  { to: '/invitations', label: 'Invite', icon: MailPlus },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings/appearance', label: 'Themes', icon: Palette },
  { to: '/settings/privacy', label: 'Privacy', icon: Shield },
  { to: '/settings/security', label: 'Security', icon: Lock },
];

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/setup', label: 'Space', icon: HeartHandshake },
  { to: '/invitations', label: 'Invite', icon: MailPlus },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings/security', label: 'Security', icon: Lock },
];

export function AppShell() {
  const { user, couple, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('You have signed out of your HideOUT.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-obsidian text-ivory flex">
      {/* Compact Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-hairline bg-surface sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-hairline">
          <BrandMark size="sm" />
          {couple && (
            <p className="text-xs text-ivory-subtle mt-3 truncate">{couple.spaceName}</p>
          )}
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-burgundy-subtle text-ivory border border-burgundy/50'
                    : 'text-ivory-muted hover:text-ivory hover:bg-elevated border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-hairline space-y-3">
          <ThemeMenuButton align="up" fullWidth />
          <div className="flex items-center gap-3 px-2">
            <Avatar name={user?.displayName} url={user?.avatarUrl} size="sm" accent="rose" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ivory truncate">{user?.displayName}</p>
              <p className="text-xs text-ivory-subtle truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-ghost w-full justify-start text-xs text-ivory-muted hover:text-rose-dusty"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-hairline bg-surface/95 backdrop-blur-sm">
          <BrandMark size="sm" />
          <div className="flex items-center gap-1">
            <NavLink
              to="/settings/appearance"
              className="p-2 rounded-md text-ivory-muted hover:text-rose-dusty hover:bg-elevated"
              aria-label="Themes"
            >
              <Palette className="w-4 h-4" />
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-md text-ivory-muted hover:text-rose-dusty hover:bg-elevated"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Distinct Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-sm border-t border-hairline"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-rose-dusty' : 'text-ivory-subtle hover:text-ivory-muted'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
