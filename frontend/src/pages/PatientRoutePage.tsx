import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import fallbackPatientAvatar from '@/assets/images/fallback-patient.svg';
import shieldImg from '@/assets/images/patient-security-shield.png';
import { PatientShell } from '@/components/layout/PatientShell';
import {
  Button,
  Card,
  EmptyState,
  ExerciseCard,
  LoadingState,
  Modal,
  ProgressIndicator,
  StatusBadge,
} from '@/components/ui';

export interface PatientRoutePageProps {
  title: string;
  subtitle: string;
  hideBottomNav?: boolean;
}

export const PatientRoutePage: React.FC<PatientRoutePageProps> = ({
  title,
  subtitle,
  hideBottomNav = false,
}) => {
  const [modalOpen, setModalOpen] = useState(false);

  const headerContent = (
    <div className="flex items-center justify-between w-full gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm min-w-0">
        <img
          src={fallbackPatientAvatar}
          alt="Fictional patient profile avatar"
          className="w-11 h-11 rounded-full object-cover border border-light-outline-variant shrink-0"
        />
        <div className="flex flex-col min-w-0">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Sample Patient · Fictional Data
          </span>
          <h1 className="font-headline text-title-md text-light-primary truncate">{title}</h1>
        </div>
      </div>

      <Link
        to="/doctor/dashboard"
        aria-label="Preview Doctor Portal"
        className="inline-flex items-center justify-center px-gutter-sm py-1.5 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container shrink-0"
      >
        Doctor View
      </Link>
    </div>
  );

  return (
    <PatientShell headerSlot={headerContent} hideBottomNav={hideBottomNav}>
      <Card variant="elevated" padding="md" className="flex items-center gap-gutter-md">
        <ProgressIndicator value={33} variant="ring" label="Today's completion" />
        <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
          <div className="flex items-center justify-between gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-primary">Patient Theme Active</h2>
            <StatusBadge variant="secondary">8 mins left</StatusBadge>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            {subtitle}
          </p>
        </div>
      </Card>

      <ExerciseCard
        layout="compact"
        title="Standing Shoulder Raise"
        category="Shoulder"
        setsReps="2 sets x 12 reps"
        duration="4 mins"
        statusLabel="Pending"
        statusVariant="secondary"
        actionLabel="Start Exercise"
        onAction={() => setModalOpen(true)}
      />

      <Card variant="subtle" padding="md" className="flex items-center gap-gutter-md">
        <img
          src={shieldImg}
          alt="Security shield illustration"
          className="w-16 h-16 rounded object-contain bg-light-surface-bright border border-light-outline-variant shrink-0"
        />
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-md text-light-primary">
            Extracted Local Assets &amp; Safe Areas
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Poppins + Lato fonts, bundled icons, and sticky bottom nav with safe-area padding.
          </span>
        </div>
      </Card>

      <LoadingState variant="skeleton" label="Sample patient skeleton" lines={2} />

      <EmptyState
        icon="self_improvement"
        tone="teal"
        title="Phase 1 Route Foundation"
        description="Full patient schedule, video player, feedback, and progress features will be wired in Phases 2 and 3."
        actionLabel="Back to Portal Selector"
        onAction={() => setModalOpen(true)}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Patient Component Preview"
        description="This modal uses the Patient Application theme (#0F2942 / #00696D, Poppins & Lato, mobile-friendly touch targets)."
        footer={
          <div className="flex flex-col gap-gutter-sm">
            <Link to="/">
              <Button variant="primary" size="lg" fullWidth>
                Go to Portal Selector
              </Button>
            </Link>
            <Button variant="outline" size="md" fullWidth onClick={() => setModalOpen(false)}>
              Stay Here
            </Button>
          </div>
        }
      />
    </PatientShell>
  );
};
