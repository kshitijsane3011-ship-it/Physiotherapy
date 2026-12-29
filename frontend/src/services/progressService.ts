import { apiRequest } from '@/services/api';

export interface ServerProgress {
  success: boolean;

  patient: {
    id: number;
    patientCode: string;
    fullName: string;
    diagnosis: string | null;
  };

  from: string;
  to: string;

  summary: {
    totalExercises: number;
    completedExercises: number;
    pendingExercises: number;
    completionPercentage: number;
  };

  exercises: Array<{
    assignmentId: number;
    exerciseTitle: string;
    planTitle: string;
    scheduledDate: string;
    sets: number;
    reps: number | null;
    durationSeconds: number | null;
    sessionsPerDay: number;
    completedSessions: number;
    isCompleted: boolean;
  }>;

  history: Array<{
    progressId: number;
    assignmentId: number;
    exerciseTitle: string;
    sessionNumber: number;
    status: string;
    scheduledDate: string;
    completedSets: number;
    completedReps: number;
    actualDurationSeconds: number;
    painLevel: number | null;
    patientFeedback: string | null;
    completedAt: string | null;
  }>;
}

export function getDoctorPatientProgress(
  patientId: string,
  from: string,
  to: string,
  token: string
): Promise<ServerProgress> {

  const query = new URLSearchParams({ from, to });

  return apiRequest<ServerProgress>(
    `/api/doctor/patients/${patientId}/progress?${query}`,
    {},
    token
  );
}

export function currentDate(): string {

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const get = (name: string) =>
    parts.find(p => p.type === name)?.value || '';

  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function shiftDate(date: string, days: number): string {

  const value = new Date(`${date}T12:00:00Z`);

  value.setUTCDate(value.getUTCDate() + days);

  return value.toISOString().slice(0, 10);
}
