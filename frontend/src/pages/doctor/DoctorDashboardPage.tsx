import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DoctorShell } from '@/components/layout/DoctorShell';
import { EmptyState, ProgressIndicator } from '@/components/ui';
import { useDoctorStore } from '@/context/DoctorStoreContext';

const AVATAR_TONES: Record<'navy' | 'teal' | 'warning', string> = {
  navy: 'bg-navy-soft text-on-navy-soft',
  teal: 'bg-teal-soft text-on-teal-soft',
  warning: 'bg-warning-container text-on-warning-container',
};

export const DoctorDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { doctorProfile, patients, treatmentPlans, completionRecords, activityFeed, weeklyBars } =
    useDoctorStore();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.treatmentCategory.toLowerCase().includes(q) ||
        (p.assignedPlanName ?? '').toLowerCase().includes(q),
    );
  }, [patients, searchQuery]);

  const activePlansCount = treatmentPlans.filter((tp) => tp.status === 'Active').length;
  const completedTodayCount = completionRecords.filter((r) => r.status === 'Completed' && r.exerciseName !== 'Clinical Progress Note' && r.date === new Date().toLocaleDateString('en-CA')).length;
  const attentionCount = patients.filter((p) => p.status === 'Needs Attention').length;

  return (
    <DoctorShell searchValue={searchQuery} onSearchChange={setSearchQuery}>
      {/* 1. Page Title & Quick Action Buttons */}
      <section
        aria-label="Dashboard Header and Quick Actions"
        className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-gutter-md"
      >
        <div>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-primary text-balance">
            Doctor Dashboard
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-xs text-pretty">
            Active caseload overview, daily exercise adherence, and patients requiring clinical
            follow-up.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link
            to="/doctor/patients/new"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              person_add
            </span>
            <span>Add New Patient</span>
          </Link>

          <Link
            to="/doctor/exercise-assignment"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              exercise
            </span>
            <span>Assign Exercise</span>
          </Link>

          <Link
            to="/doctor/treatment-planner"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-lg hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              playlist_add
            </span>
            <span>Create Treatment Plan</span>
          </Link>

          <Link
            to="/doctor/exercise-upload"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-lg hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
              video_call
            </span>
            <span>Upload Exercise Video</span>
          </Link>
        </div>
      </section>

      {/* 2. Dashboard Overview Cards (4 KPI Cards) */}
      <section
        aria-label="Caseload Overview"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
      >
        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Total Patients
            </h2>
            <div className="flex items-center justify-between gap-gutter-xs">
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {patients.length}
              </p>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-navy-soft text-on-navy-soft shrink-0">
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  groups
                </span>
              </span>
            </div>
          </header>
          <div className="flex items-center gap-gutter-xs">
            <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-teal-soft text-on-teal-soft font-label text-label-md tabular-nums shrink-0">
              Active
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              registered in caseload
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Active Treatment Plans
            </h2>
            <div className="flex items-center justify-between gap-gutter-xs">
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {activePlansCount}
              </p>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-teal-soft text-on-teal-soft shrink-0">
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  assignment_turned_in
                </span>
              </span>
            </div>
          </header>
          <div className="flex items-center gap-gutter-xs">
            <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-teal-soft text-on-teal-soft font-label text-label-md tabular-nums shrink-0">
              Demo
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              weekly schedule metric pending
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Exercises Completed Today
            </h2>
            <div className="flex items-center justify-between gap-gutter-xs">
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {completedTodayCount}
              </p>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-navy-soft text-on-navy-soft shrink-0">
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  check_circle
                </span>
              </span>
            </div>
          </header>
          <div className="flex items-center gap-gutter-xs">
            <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md tabular-nums shrink-0">
              Logged
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              patient-reported sessions
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Patients Requiring Attention
            </h2>
            <div className="flex items-center justify-between gap-gutter-xs">
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                {attentionCount}
              </p>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-warning-container text-on-warning-container shrink-0">
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  warning
                </span>
              </span>
            </div>
          </header>
          <div className="flex items-center gap-gutter-xs">
            <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md tabular-nums shrink-0">
              2+ missed
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              or awaiting plan
            </p>
          </div>
        </article>
      </section>

      {/* 3. Patient Management Table */}
      <section
        aria-label="Patient Management Table"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden"
      >
        <div className="p-gutter-lg border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-sm text-light-primary">Patient Management</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Active caseload assigned to {doctorProfile.name}
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md tabular-nums">
              Showing {filteredPatients.length} of {patients.length} patients
            </span>
            <Link
              to="/doctor/patients"
              className="font-label text-label-md text-light-secondary hover:underline"
            >
              View Directory
            </Link>
          </div>
        </div>

        {filteredPatients.length === 0 ? (
          <div className="p-gutter-lg">
            <EmptyState
              icon="person_search"
              title="No matching patients found"
              description="Try clearing the search query or register a new patient."
              actionLabel="Clear Search"
              onAction={() => setSearchQuery('')}
            />
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                    Patient ID
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                    Patient Name
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                    Age
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                    Treatment Category
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                    Assigned Plan
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                    Completion Progress
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                    Last Activity
                  </th>
                  <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredPatients.map((patient) => {
                  const needsAttention = patient.status === 'Needs Attention';
                  return (
                    <tr
                      key={patient.id}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
                    >
                      <td className="px-gutter-md py-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {patient.id}
                      </td>
                      <td className="px-gutter-md py-gutter-md">
                        <div className="flex items-center gap-gutter-sm">
                          <span
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-label text-label-md shrink-0 ${AVATAR_TONES[patient.avatarTone]}`}
                          >
                            {patient.initials}
                          </span>
                          <span className="font-label text-label-lg text-light-on-surface">
                            {patient.fullName}
                          </span>
                        </div>
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface tabular-nums">
                        {patient.age}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant">
                        {patient.treatmentCategory}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                        {patient.assignedPlanName ?? (
                          <span className="text-light-on-surface-variant italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-gutter-md py-gutter-md">
                        <div className="w-36">
                          <ProgressIndicator
                            value={patient.completionPercent}
                            variant="bar"
                            tone={needsAttention ? 'warning' : 'secondary'}
                            label={`${patient.fullName} completion`}
                          />
                        </div>
                      </td>
                      <td
                        className={`px-gutter-md py-gutter-md font-body text-body-sm tabular-nums ${
                          needsAttention ? 'text-on-warning-container' : 'text-light-on-surface-variant'
                        }`}
                      >
                        {patient.lastActivityLabel}
                      </td>
                      <td className="px-gutter-md py-gutter-md text-right">
                        <div className="inline-flex items-center gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() => navigate(`/doctor/patients/${patient.id}`)}
                            className="px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-md hover:bg-light-surface-container-low"
                          >
                            View Profile
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/doctor/treatment-planner?patientId=${patient.id}`)
                            }
                            className="px-gutter-sm py-gutter-xs rounded bg-navy-soft text-on-navy-soft font-label text-label-md hover:opacity-90"
                          >
                            Edit Plan
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. Lower Section: Weekly Exercise Completion & Recent Patient Activity */}
      <section
        aria-label="Patient Progress Visualization"
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch"
      >
        {/* Weekly Exercise Completion Chart (6 cols) */}
        <article className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-light-primary">
              Weekly Exercise Completion
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Prescribed vs. completed (Mon–Sun)
              </p>
              <div className="flex items-center gap-gutter-md shrink-0">
                <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant">
                  <span className="w-2.5 h-2.5 rounded-sm bg-light-secondary" aria-hidden="true" />
                  <span>Completed</span>
                </span>
                <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant">
                  <span
                    className="w-2.5 h-2.5 rounded-sm bg-light-surface-variant"
                    aria-hidden="true"
                  />
                  <span>Target</span>
                </span>
              </div>
            </div>
          </header>

          <div className="w-full pt-gutter-sm">
            <div className="grid grid-cols-7 gap-gutter-sm items-end h-44 border-b border-light-outline-variant pb-gutter-sm">
              {weeklyBars.map((bar) => (
                <div
                  key={bar.day}
                  className="flex flex-col items-center gap-gutter-xs h-full justify-end"
                >
                  <span className="font-label text-label-md text-light-on-surface tabular-nums">
                    {bar.percent}%
                  </span>
                  <div className="w-full max-w-[32px] h-32 bg-light-surface-container rounded-sm flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-sm ${
                        bar.highlight ? 'bg-light-primary' : 'bg-light-secondary'
                      }`}
                      style={{ height: `${bar.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-gutter-sm pt-gutter-xs text-center">
              {weeklyBars.map((bar) => (
                <span
                  key={bar.day}
                  className="font-label text-label-md text-light-on-surface-variant"
                >
                  {bar.day}
                </span>
              ))}
            </div>
          </div>
        </article>

        {/* Recent Patient Activity (6 cols) */}
        <article className="lg:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-light-primary">
                Recent Patient Activity
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Latest logged sessions &amp; alerts
              </p>
            </div>
            <Link
              to="/doctor/patient-progress"
              className="font-label text-label-md text-light-secondary hover:underline"
            >
              View All
            </Link>
          </header>

          <ul className="divide-y divide-light-outline-variant flex flex-col">
            {activityFeed.slice(0, 4).map((item) => {
              const iconBg =
                item.tone === 'warning'
                  ? 'bg-warning-container text-on-warning-container'
                  : item.tone === 'navy'
                    ? 'bg-navy-soft text-on-navy-soft'
                    : 'bg-teal-soft text-on-teal-soft';
              const iconName = item.tone === 'warning' ? 'priority_high' : 'check';

              return (
                <li
                  key={item.id}
                  className="py-gutter-sm first:pt-0 last:pb-0 flex items-start justify-between gap-gutter-sm"
                >
                  <div className="flex items-start gap-gutter-sm">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full shrink-0 mt-0.5 ${iconBg}`}
                    >
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        {iconName}
                      </span>
                    </span>
                    <div>
                      <p className="font-body text-body-md text-light-on-surface">
                        <Link
                          to={`/doctor/patients/${item.patientId}`}
                          className="font-semibold hover:underline"
                        >
                          {item.patientName}
                        </Link>{' '}
                        {item.summary}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <span className="font-label text-label-md text-light-on-surface-variant tabular-nums shrink-0">
                    {item.timeLabel}
                  </span>
                </li>
              );
            })}
          </ul>
        </article>
      </section>
    </DoctorShell>
  );
};
