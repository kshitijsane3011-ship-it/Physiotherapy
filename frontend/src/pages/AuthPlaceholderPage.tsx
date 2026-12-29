import React from 'react';
import { Link } from 'react-router-dom';
import doctorHeroImg from '@/assets/images/doctor-login-hero.png';
import patientHeroImg from '@/assets/images/patient-login-hero.png';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button, Card, Input } from '@/components/ui';

export interface AuthPlaceholderPageProps {
  portal: 'doctor' | 'patient';
  title: string;
  subtitle: string;
}

export const AuthPlaceholderPage: React.FC<AuthPlaceholderPageProps> = ({
  portal,
  title,
  subtitle,
}) => {
  const isDoctor = portal === 'doctor';
  const heroImg = isDoctor ? doctorHeroImg : patientHeroImg;
  const targetRoute = isDoctor ? '/doctor/dashboard' : '/patient/dashboard';

  return (
    <div
      data-portal={portal}
      className="min-h-screen w-full flex flex-col items-center justify-center p-gutter-md md:p-gutter-xl safe-top safe-bottom"
    >
      <div className="w-full max-w-md flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            to={isDoctor ? '/login' : '/doctor/login'}
            className="font-label text-label-md text-light-secondary hover:underline"
          >
            {isDoctor ? 'Patient Login' : 'Doctor Login'}
          </Link>
        </div>

        <Card variant="elevated" padding="lg" className="flex flex-col gap-gutter-md">
          <div className="w-full h-36 rounded bg-light-surface-container-low border border-light-outline-variant overflow-hidden">
            <img
              src={heroImg}
              alt={`${title} illustration`}
              className={`w-full h-full ${isDoctor ? 'object-cover' : 'object-contain bg-light-surface-bright'}`}
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-primary">{title}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">{subtitle}</p>
          </div>

          <Input
            label={isDoctor ? 'Email Address' : 'Registered Mobile Number'}
            prefixText={isDoctor ? undefined : '+91'}
            leftIcon={isDoctor ? 'mail' : undefined}
            placeholder={isDoctor ? 'clinician@example.com' : '98765 43210'}
            readOnly
          />

          <Link to={targetRoute}>
            <Button variant="primary" size="lg" fullWidth rightIcon="arrow_forward">
              Continue to {isDoctor ? 'Doctor Shell' : 'Patient Shell'}
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
};
