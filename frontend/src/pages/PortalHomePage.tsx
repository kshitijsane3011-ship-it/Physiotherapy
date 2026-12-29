import React from 'react';
import { Link } from 'react-router-dom';
import doctorHeroImg from '@/assets/images/doctor-login-hero.png';
import patientHeroImg from '@/assets/images/patient-login-hero.png';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button, Card, StatusBadge } from '@/components/ui';

export const PortalHomePage: React.FC = () => {
  return (
    <div
      data-portal="doctor"
      className="min-h-screen bg-light-background text-light-on-surface font-body flex flex-col justify-between p-gutter-md md:p-gutter-xl safe-top safe-bottom"
    >
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-gutter-sm">
        <BrandLogo />
        <StatusBadge variant="teal">Phase 1 · Design System Foundation</StatusBadge>
      </header>

      <main className="max-w-5xl w-full mx-auto my-auto py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-primary text-balance">
            PhysioApp Frontend Foundation
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Choose a portal below to inspect the scoped design themes, bundled typography &amp;
            icons, reusable UI components, and responsive shells.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <Card variant="elevated" padding="lg" className="flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <div className="w-full h-44 rounded bg-light-surface-container-low border border-light-outline-variant overflow-hidden">
                <img
                  src={doctorHeroImg}
                  alt="Physiotherapist guiding a patient through shoulder rehabilitation"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-primary">Doctor Portal</h2>
                <StatusBadge variant="navy">Clinical Workspace</StatusBadge>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Red Hat Display + Commissioner typography, `#00152A` / `#006A61` clinical palette,
                256px sidebar + sticky top bar shell.
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
              <Link to="/doctor/dashboard" className="flex-1 min-w-[160px]">
                <Button variant="primary" fullWidth leftIcon="dashboard">
                  Open Doctor Shell
                </Button>
              </Link>
              <Link to="/doctor/login">
                <Button variant="outline" leftIcon="login">
                  Login Route
                </Button>
              </Link>
            </div>
          </Card>

          <Card variant="elevated" padding="lg" className="flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <div className="w-full h-44 rounded bg-light-surface-container-low border border-light-outline-variant overflow-hidden">
                <img
                  src={patientHeroImg}
                  alt="Physiotherapist helping a patient with gentle arm stretch"
                  className="w-full h-full object-contain bg-light-surface-bright"
                />
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-primary">
                  Patient Application
                </h2>
                <StatusBadge variant="teal">Mobile-First</StatusBadge>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Poppins + Lato accessible typography, `#0F2942` / `#00696D` cool-blue surfaces,
                440px shell + safe-area sticky bottom navigation.
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
              <Link to="/patient/dashboard" className="flex-1 min-w-[160px]">
                <Button variant="secondary" fullWidth leftIcon="smartphone">
                  Open Patient Shell
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" leftIcon="login">
                  Login Route
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm text-body-sm text-light-on-surface-variant">
        <span>PhysioApp · React + Vite + TypeScript + Tailwind CSS</span>
        <span>All sample patient &amp; clinician records are strictly fictional</span>
      </footer>
    </div>
  );
};
