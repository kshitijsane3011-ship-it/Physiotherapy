import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import doctorHeroImg from '@/assets/images/doctor-login-hero.png';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui';

export const DoctorForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMsg('Please enter a valid registered clinic email address.');
      return;
    }
    setErrorMsg('');
    setSubmitted(true);
  };

  return (
    <div
      data-portal="doctor"
      className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-background text-light-on-surface font-body"
    >
      {/* Left Brand & Illustration Section */}
      <aside
        aria-label="PhysioApp Clinical Overview"
        className="hidden lg:flex lg:col-span-6 min-h-screen bg-light-primary-container p-gutter-xl flex-col justify-between"
      >
        <div>
          <Link
            to="/doctor/login"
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
              Account Recovery for Clinicians.
            </h2>
            <p className="font-body text-body-lg text-light-on-primary-container text-pretty">
              Verify your clinic email to initiate password recovery. Live email delivery will be
              connected during backend integration.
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

      {/* Right Recovery Form */}
      <main className="lg:col-span-6 min-h-screen flex flex-col justify-center items-center p-gutter-md sm:p-gutter-lg lg:p-gutter-xl bg-light-background">
        <div className="w-full max-w-md flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <BrandLogo />
                <Link
                  to="/doctor/login"
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-secondary hover:underline"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Back to Login</span>
                </Link>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-primary">
                  Forgot Password
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Enter your registered clinician email address to request a reset link.
                </p>
              </div>
            </header>

            {submitted ? (
              <div className="flex flex-col gap-gutter-md">
                <div
                  role="status"
                  className="rounded-md bg-success-container border border-success p-gutter-md flex items-start gap-gutter-sm text-on-success-container"
                >
                  <span className="material-symbols-outlined text-headline-sm shrink-0" aria-hidden="true">
                    mark_email_read
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <p className="font-label text-label-lg">Demo Recovery Request Recorded</p>
                    <p className="font-body text-body-sm">
                      No email was sent in this frontend-only phase. When Node.js + AWS SES/SMTP
                      is connected, recovery instructions will be delivered to{' '}
                      <strong>{email}</strong>.
                    </p>
                  </div>
                </div>
                <Link to="/doctor/login">
                  <Button variant="primary" fullWidth>
                    Return to Doctor Login
                  </Button>
                </Link>
              </div>
            ) : (
              <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit} noValidate>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="recovery-email"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Registered Clinic Email
                  </label>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-body-lg text-light-on-surface-variant absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    >
                      mail
                    </span>
                    <input
                      id="recovery-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="claire.vance@physioapp.clinic"
                      className="w-full pl-10 pr-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:bg-light-surface-container-lowest focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded px-gutter-md py-gutter-sm bg-light-error-container border border-light-error text-light-on-error-container font-body text-body-sm"
                  >
                    {errorMsg}
                  </div>
                )}

                <Button type="submit" variant="primary" fullWidth rightIcon="arrow_forward">
                  Send Recovery Instructions
                </Button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
