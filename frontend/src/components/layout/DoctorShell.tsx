import React, { useState } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import fallbackDoctorAvatar from '@/assets/images/fallback-doctor.svg';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { SearchBar } from '@/components/ui/SearchBar';
import { useDoctorStore } from '@/context/DoctorStoreContext';

export interface DoctorShellProps {
  children: React.ReactNode;
  searchValue?: string;
  searchPlaceholder?: string;
  onSearchChange?: (query: string) => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: string;
  badge?: number;
}

export const DoctorShell: React.FC<DoctorShellProps> = ({
  children,
  searchValue,
  searchPlaceholder = 'Search patients, IDs, or plans...',
  onSearchChange,
}) => {
  const navigate = useNavigate();
  const { doctorProfile, notifications, signOutDemo, auth } = useDoctorStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [internalSearch, setInternalSearch] = useState('');

  const unreadCount = notifications.filter((n) => n.unread).length;
  const currentSearch = searchValue !== undefined ? searchValue : internalSearch;

  const navItems: NavItem[] = [
    { to: '/doctor/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/doctor/patients', label: 'Patients', icon: 'groups' },
    { to: '/doctor/exercise-library', label: 'Exercise Library', icon: 'fitness_center' },
    { to: '/doctor/treatment-planner', label: 'Treatment Plans', icon: 'assignment' },
    { to: '/doctor/patient-progress', label: 'Patient Progress', icon: 'monitoring' },
    {
      to: '/doctor/notifications-settings',
      label: 'Notifications',
      icon: 'notifications',
      badge: unreadCount,
    },
    { to: '/doctor/settings', label: 'Settings', icon: 'settings' },
  ];

  const handleSearchChange = (value: string) => {
    if (searchValue === undefined) {
      setInternalSearch(value);
    }
    onSearchChange?.(value);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSearchChange && currentSearch.trim()) {
      navigate(`/doctor/patients?q=${encodeURIComponent(currentSearch.trim())}`);
    }
  };

  const handleLogout = () => {
    setSidebarOpen(false);
    signOutDemo();
    navigate('/doctor/login');
  };

  if (!auth.isSignedIn) return <Navigate to="/doctor/login" replace />;

  return (
    <div
      data-portal="doctor"
      className="min-h-screen flex flex-col lg:flex-row bg-light-background text-light-on-surface font-body"
    >
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-light-scrim/40 z-30 lg:hidden"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        aria-label="Primary Navigation"
        className={[
          'fixed inset-y-0 left-0 z-40 w-64 min-h-screen bg-light-surface-container-lowest border-r border-light-outline-variant',
          'flex flex-col justify-between transform transition-transform duration-surface-enter ease-surface-enter',
          'lg:translate-x-0 lg:static safe-top safe-bottom',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex flex-col">
          {/* Sidebar Brand Header */}
          <div className="h-16 px-gutter-lg border-b border-light-outline-variant flex items-center justify-between">
            <Link
              to="/doctor/dashboard"
              onClick={() => setSidebarOpen(false)}
              className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary"
            >
              <BrandLogo />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Primary Nav Links */}
          <nav className="p-gutter-md flex flex-col gap-gutter-xs">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  [
                    'flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded font-label text-label-lg transition-colors duration-state-change ease-state-change',
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-gutter-sm">
                      <span
                        className={`material-symbols-outlined text-headline-sm ${
                          isActive ? 'material-symbols-filled' : ''
                        }`}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="inline-flex items-center justify-center px-gutter-sm py-0.5 rounded-full bg-teal-soft text-on-teal-soft font-label text-label-md tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Logout Action */}
        <div className="p-gutter-md border-t border-light-outline-variant">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container font-label text-label-lg transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              logout
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 min-h-[64px] bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md md:px-gutter-lg flex items-center justify-between gap-gutter-md safe-top">
          <div className="flex items-center gap-gutter-md flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                menu
              </span>
            </button>

            <div className="flex lg:hidden items-center">
              <BrandLogo size="sm" />
            </div>

            <form onSubmit={handleSearchSubmit} className="hidden sm:flex w-full max-w-md">
              <SearchBar
                value={currentSearch}
                onValueChange={handleSearchChange}
                placeholder={searchPlaceholder}
                aria-label="Search patients, IDs, or treatment plans"
              />
            </form>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            <Link
              to="/doctor/notifications-settings"
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                notifications
              </span>
              {unreadCount > 0 && (
                <span
                  className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-light-secondary"
                  aria-hidden="true"
                />
              )}
            </Link>

            <div className="h-6 w-px bg-light-outline-variant hidden sm:block" aria-hidden="true" />

            <Link
              to="/doctor/settings"
              className="flex items-center gap-gutter-sm rounded hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary"
            >
              <img
                src={doctorProfile.avatarUrl || fallbackDoctorAvatar}
                alt={doctorProfile.name}
                className="w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0"
              />
              <div className="hidden md:flex flex-col">
                <span className="font-label text-label-lg text-light-on-surface leading-tight">
                  {doctorProfile.name}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant leading-tight">
                  {doctorProfile.roleTitle}
                </span>
              </div>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-gutter-md md:p-gutter-lg max-w-[1440px] w-full mx-auto flex flex-col gap-section safe-bottom">
          {children}
        </main>
      </div>
    </div>
  );
};
