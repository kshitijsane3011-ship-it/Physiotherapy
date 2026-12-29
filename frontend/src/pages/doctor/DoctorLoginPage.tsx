import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import doctorHeroImg from '@/assets/images/doctor-login-hero.png';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button, Modal } from '@/components/ui';
import { useDoctorStore } from '@/context/DoctorStoreContext';

export const DoctorLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { signInDemo } = useDoctorStore();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setErrorMsg('Please enter your registered email or mobile number.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Please enter your password.');
      return;
    }
    setErrorMsg('');
    try {
      await signInDemo(identifier.trim(), password);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Login failed.');
      return;
    }
    navigate('/doctor/dashboard');
  };

  return (
    <div
      data-portal="doctor"
      className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-background text-light-on-surface font-body"
    >
      {/* Left Brand & Illustration Section (Desktop Split-Screen) */}
      <aside
        aria-label="PhysioApp Clinical Overview"
        className="hidden lg:flex lg:col-span-6 min-h-screen bg-light-primary-container p-gutter-xl flex-col justify-between"
      >
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-secondary text-light-on-secondary">
              <svg
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v18" />
                <path d="M5 9c3.5 0 5-2 7-2s3.5 2 7 2" />
                <path d="M7 15c2.5 0 3.5-1.5 5-1.5s2.5 1.5 5 1.5" />
              </svg>
            </span>
            <span className="font-headline text-headline-md text-light-on-primary">PhysioApp</span>
          </Link>
        </div>

        <div className="max-w-lg mx-auto w-full flex flex-col gap-gutter-lg my-auto py-gutter-xl">
          <div className="bg-light-surface-container-lowest rounded-lg p-gutter-md border border-light-outline-variant">
            <img
              src={doctorHeroImg}
              alt="Physiotherapist guiding a patient through shoulder and posture rehabilitation"
              className="w-full h-72 object-cover rounded"
            />
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-display text-display-md text-light-on-primary text-balance">
              Simplifying Rehabilitation, Empowering Recovery.
            </h2>
            <p className="font-body text-body-lg text-light-on-primary-container text-pretty">
              Coordinate personalized treatment plans, assign guided home exercises, and monitor
              patient adherence from one clinical workspace.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm text-light-on-primary-container">
          <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
            verified_user
          </span>
          <span className="font-label text-label-md">
            Enterprise Physiotherapy Management Platform
          </span>
        </div>
      </aside>

      {/* Right Section: Doctor Login Form */}
      <main className="lg:col-span-6 min-h-screen flex flex-col justify-center items-center p-gutter-md sm:p-gutter-lg lg:p-gutter-xl bg-light-background">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          <section
            aria-label="Doctor Sign In"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <header className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <Link to="/">
                  <BrandLogo />
                </Link>
                <span className="px-gutter-sm py-0.5 rounded-full bg-teal-soft text-on-teal-soft font-label text-label-sm">
                  Doctor Portal
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-primary">Doctor Login</h1>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Sign in to manage your patients and treatment plans.
                </p>
              </div>
            </header>

            <div className="rounded bg-navy-soft border border-light-outline-variant px-gutter-md py-gutter-sm text-body-sm text-on-navy-soft">
              Sign in using your registered doctor credentials.

            </div>

            <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit} noValidate>
              {/* Email or Mobile Number */}
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="doctor-identifier"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Registered Email
                </label>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-body-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    mail
                  </span>
                  <input
                    id="doctor-identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    required
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Enter registered email"
                    className="w-full pl-10 pr-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-state-change ease-state-change"
                  />
                </div>
              </div>

              {/* Password Field with Show/Hide Toggle */}
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="doctor-password"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-body-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="doctor-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none transition-colors duration-state-change ease-state-change"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-colors duration-state-change ease-state-change"
                  >
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded-sm border-light-outline text-light-secondary focus:ring-light-secondary"
                  />
                  <span className="font-body text-body-sm text-light-on-surface">Remember me</span>
                </label>

                <Link
                  to="/doctor/forgot-password"
                  className="font-label text-label-md text-light-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded"
                >
                  Forgot Password?
                </Link>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded px-gutter-md py-gutter-sm bg-light-error-container border border-light-error text-light-on-error-container font-body text-body-sm"
                >
                  {errorMsg}
                </div>
              )}

              <Button type="submit" variant="primary" size="md" fullWidth className="mt-gutter-xs">
                Sign In
              </Button>
            </form>

            <footer className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-center gap-gutter-xs text-light-secondary">
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  encrypted
                </span>
                <span className="font-label text-label-md">
                  JWT authenticated login
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant text-center">
                Need account assistance?{' '}
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(true)}
                  className="font-label text-label-md text-light-primary hover:underline ml-1"
                >
                  Contact Administrator
                </button>
              </p>
            </footer>
          </section>

          <p className="lg:hidden font-body text-body-sm text-light-on-surface-variant text-center">
            Simplifying Rehabilitation, Empowering Recovery.
          </p>
        </div>
      </main>

      <Modal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        title="Clinic Administrator Support"
        description="Doctor accounts are provisioned by your physiotherapy clinic administrator. Contact clinic IT support to update your registered email or reset clinical portal access."
        footer={
          <div className="flex justify-end">
            <Button variant="primary" onClick={() => setAdminModalOpen(false)}>
              Got It
            </Button>
          </div>
        }
      />
    </div>
  );
};
