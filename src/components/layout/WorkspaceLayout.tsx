import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  History,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Moon,
  Play,
  Settings,
  Shield,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

const candidateLinks = [
  { to: '/dashboard', label: 'Notebook', icon: LayoutDashboard },
  { to: '/interview/setup', label: 'New interview', icon: Play },
  { to: '/interviews/history', label: 'Past sessions', icon: History },
  { to: '/analytics', label: 'Progress log', icon: BarChart3 },
  { to: '/profile', label: 'Profile & PDF', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const adminLinks = [
  { to: '/admin', label: 'Overview', icon: Shield, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/questions', label: 'Question bank', icon: BookOpen },
  { to: '/admin/templates', label: 'Templates', icon: Layers },
  { to: '/admin/analytics', label: 'Platform stats', icon: BarChart3 },
];

export function WorkspaceLayout({
  title,
  breadcrumb,
  actions,
  children,
}: {
  title: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout, theme, toggleTheme } = useAuthStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 border-b-[1.5px] border-dashed border-stone-300 dark:border-stone-700 pb-3">
          <Link
            to="/dashboard"
            className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8] whitespace-nowrap"
          >
            InterviewIQ
          </Link>
          <button
            type="button"
            className="md:hidden p-1.5 rounded-lg text-[#292524] dark:text-stone-300"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Candidate navigation">
          <p className="px-2.5 pb-1 font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
            your notebook
          </p>
          {candidateLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              style={{ borderRadius: '8px 3px 7px 4px / 4px 7px 3px 8px' }}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FEF9C3]/75 text-[#1C1917] border-[1.5px] border-[#292524] shadow-[2px_2px_0px_rgba(28,25,23,0.16)] dark:bg-orange-950/45 dark:text-[#F5F0E8] dark:border-orange-500/70'
                    : 'text-[#44403C] border border-transparent hover:bg-[#F0ECE2]/80 hover:text-[#1C1917] dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <nav
          className="space-y-1 border-t-[1.5px] border-dashed border-stone-300 dark:border-stone-700 pt-4"
          aria-label="Admin navigation"
        >
          <p className="px-2.5 pb-1 font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
            admin desk
          </p>
          {user?.role === 'admin' ? (
            adminLinks.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                style={{ borderRadius: '8px 3px 7px 4px / 4px 7px 3px 8px' }}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#DBEAFE]/65 text-[#1C1917] border-[1.5px] border-[#292524] shadow-[2px_2px_0px_rgba(28,25,23,0.16)] dark:bg-stone-800 dark:text-[#F5F0E8] dark:border-stone-400'
                      : 'text-[#44403C] border border-transparent hover:bg-[#F0ECE2]/80 hover:text-[#1C1917] dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))
          ) : (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F0ECE2]/80 hover:text-[#1C1917] dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-100 whitespace-nowrap"
            >
              <Shield className="h-4 w-4 shrink-0" />
              <span>Admin portal</span>
            </NavLink>
          )}
        </nav>
      </div>

      <div className="space-y-3 border-t-[1.5px] border-dashed border-stone-300 dark:border-stone-700 pt-4">
        <div className="px-2">
          <p className="truncate font-note text-lg leading-tight text-[#1C1917] dark:text-[#F5F0E8]">
            {user?.name || 'Candidate'}
          </p>
          <p className="truncate font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
            {user?.role === 'admin' ? 'administrator' : user?.targetRole || 'candidate'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-1">
          <button
            type="button"
            onClick={toggleTheme}
            style={{ borderRadius: '7px 3px 6px 4px' }}
            className="flex flex-1 items-center justify-center gap-1.5 border-[1.5px] border-[#44403C] dark:border-stone-600 bg-[#FAFAF5] dark:bg-stone-800 px-2.5 py-1.5 font-typewriter text-[11px] text-[#292524] dark:text-stone-200 hover:bg-[#FEF9C3]/50 dark:hover:bg-stone-700 transition-colors"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{theme === 'dark' ? 'Paper' : 'Desk'}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            style={{ borderRadius: '7px 3px 6px 4px' }}
            className="flex flex-1 items-center justify-center gap-1.5 border-[1.5px] border-[#44403C] dark:border-stone-600 bg-[#FAFAF5] dark:bg-stone-800 px-2.5 py-1.5 font-typewriter text-[11px] text-[#292524] dark:text-stone-200 hover:bg-[#FEE2E2]/50 dark:hover:bg-stone-700 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] text-[#1C1917] dark:text-[#F5F0E8] flex">
      {/* Desktop Notebook Sidebar */}
      <aside className="no-print hidden md:block w-60 shrink-0 border-r-[1.5px] border-[#292524]/75 dark:border-stone-700 bg-[#FFF9F0] dark:bg-[#221F1C] sticky top-0 h-screen overflow-y-auto">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-64 bg-[#FFF9F0] dark:bg-[#221F1C] border-r-2 border-[#292524] dark:border-stone-600 h-full overflow-y-auto">
            {navContent}
          </div>
          <div
            className="flex-1 bg-[#1C1917]/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Page Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b-[1.5px] border-[#292524]/75 dark:border-stone-700 bg-[#FAFAF5]/95 dark:bg-[#1A1816]/95 backdrop-blur-sm px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-lg text-[#292524] dark:text-stone-300 hover:bg-[#F0ECE2] dark:hover:bg-stone-800"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {breadcrumb && (
                <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 truncate">
                  {breadcrumb}
                </p>
              )}
              <h1 className="font-hand text-2xl sm:text-3xl font-bold leading-none text-[#1C1917] dark:text-[#F5F0E8] truncate">
                {title}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">{actions}</div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-6xl w-full mx-auto animate-paper-in print-container">
          {children}
        </main>
      </div>
    </div>
  );
}
