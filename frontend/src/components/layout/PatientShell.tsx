import React from 'react';
import { NavLink } from 'react-router-dom';
import { BrandLogo } from '@/components/shared/BrandLogo';

export interface PatientShellProps {
  children: React.ReactNode;
  headerSlot?: React.ReactNode;
  title?: string;
  hideBottomNav?: boolean;
}

const BOTTOM_NAV_ITEMS = [
  { to: '/patient/dashboard', label: 'Home', icon: 'home' },
  { to: '/patient/schedule', label: 'Schedule', icon: 'calendar_month' },
  { to: '/patient/progress', label: 'Progress', icon: 'monitoring' },
  { to: '/patient/profile', label: 'Profile', icon: 'person' },
];

export const PatientShell: React.FC<PatientShellProps> = ({
  children,
  headerSlot,
  title,
  hideBottomNav = false,
}) => {
  return (
    <div
      data-portal="patient"
      className="min-h-screen w-full flex flex-col items-center bg-light-surface text-light-on-surface font-body"
    >
      {/* Top Sticky Header */}
      <header className="w-full bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-30 safe-top">
        <div className="w-full max-w-[440px] mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
          {headerSlot ?? (
            <div className="flex items-center justify-between w-full gap-gutter-sm">
              <BrandLogo size="sm" />
              {title && (
                <h1 className="font-headline text-title-md text-light-primary truncate">
                  {title}
                </h1>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Mobile-First Centered Content */}
      <main className="w-full max-w-[440px] px-page-margin pt-gutter-lg pb-gutter-xl flex flex-col gap-gutter-lg flex-1">
        {children}
      </main>

      {/* Persistent Sticky Bottom Navigation Bar with Mobile Safe-Area Support */}
      {!hideBottomNav && (
        <nav
          aria-label="Bottom navigation"
          className="sticky bottom-0 w-full z-40 bg-light-surface-container-lowest border-t border-light-outline-variant safe-bottom"
        >
          <div className="w-full max-w-[440px] mx-auto grid grid-cols-4">
            {BOTTOM_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    'flex flex-col items-center justify-center min-h-[60px] py-1.5 transition-colors duration-state-change ease-state-change',
                    isActive
                      ? 'text-light-primary border-t-2 border-light-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary border-t-2 border-transparent',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`material-symbols-outlined text-[24px] ${
                        isActive ? 'material-symbols-filled' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span className="font-label text-label-sm">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
};
