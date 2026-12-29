import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DoctorShell } from '@/components/layout/DoctorShell';
import {
  Button,
  Card,
  EmptyState,
  ExerciseCard,
  Input,
  LoadingState,
  Modal,
  ProgressIndicator,
  StatusBadge,
} from '@/components/ui';

export interface DoctorRoutePageProps {
  title: string;
  subtitle: string;
}

export const DoctorRoutePage: React.FC<DoctorRoutePageProps> = ({ title, subtitle }) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [demoInput, setDemoInput] = useState('');

  return (
    <DoctorShell onSearchChange={setSearchFilter}>
      <section className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-sm mb-gutter-xs">
            <StatusBadge variant="teal">Doctor Theme Active</StatusBadge>
            <Link to="/" className="font-label text-label-md text-light-secondary hover:underline">
              Switch Portal
            </Link>
          </div>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-primary text-balance">
            {title}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs text-pretty">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Button variant="primary" leftIcon="person_add" onClick={() => setSampleModalOpen(true)}>
            Open Sample Modal
          </Button>
          <Link to="/patient/dashboard">
            <Button variant="outline" leftIcon="smartphone">
              Preview Patient Portal
            </Button>
          </Link>
        </div>
      </section>

      {searchFilter && (
        <Card variant="subtle" padding="sm">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Top search query captured by shell: <strong className="text-light-primary">{searchFilter}</strong>
          </p>
        </Card>
      )}

      {/* Phase 1 Component Verification Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
        <Card variant="elevated" padding="md" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-light-primary">Status &amp; Progress</h2>
            <StatusBadge variant="success">88% On Track</StatusBadge>
          </div>
          <ProgressIndicator value={88} variant="bar" label="Patient adherence" />
          <div className="flex flex-wrap gap-gutter-xs">
            <StatusBadge variant="primary">Primary</StatusBadge>
            <StatusBadge variant="secondary">Secondary</StatusBadge>
            <StatusBadge variant="warning">Attention</StatusBadge>
            <StatusBadge variant="error">Alert</StatusBadge>
          </div>
        </Card>

        <Card variant="elevated" padding="md" className="flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-light-primary">Form Input &amp; Actions</h2>
          <Input
            label="Fictional Patient Note"
            placeholder="Enter sample note..."
            leftIcon="edit_note"
            value={demoInput}
            onChange={(e) => setDemoInput(e.target.value)}
            hint="Supports validation errors and left/right adornments"
          />
          <div className="flex gap-gutter-sm">
            <Button variant="secondary" size="sm" leftIcon="check">
              Save
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDemoInput('')}>
              Clear
            </Button>
          </div>
        </Card>

        <ExerciseCard
          layout="library"
          title="Isometric Quad Sets"
          category="Knee & Leg"
          difficulty="Beginner"
          setsReps="3 sets x 10 reps"
          duration="4 mins"
          statusLabel="Library Sample"
          statusVariant="teal"
          actionLabel="Preview Component"
          onAction={() => setSampleModalOpen(true)}
        />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
        <LoadingState variant="skeleton" label="Sample loading state skeleton" lines={3} />
        <EmptyState
          icon="assignment"
          title="Phase 1 Screen Placeholder"
          description="Full clinical features, patient records, and dynamic API data for this route will be implemented in Phases 2 and 4."
        />
      </section>

      <Modal
        isOpen={sampleModalOpen}
        onClose={() => setSampleModalOpen(false)}
        title="Reusable Modal Component"
        description="This accessible dialog supports Escape-key dismissal, backdrop click, and Doctor/Patient theme scoping."
        footer={
          <div className="flex justify-end gap-gutter-sm">
            <Button variant="outline" onClick={() => setSampleModalOpen(false)}>
              Close
            </Button>
            <Button variant="primary" onClick={() => setSampleModalOpen(false)}>
              Confirm
            </Button>
          </div>
        }
      />
    </DoctorShell>
  );
};
