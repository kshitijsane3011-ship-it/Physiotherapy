import { apiRequest } from '@/services/api';

export interface PatientAccount {
  id: number;
  patientCode: string;
  fullName: string;
  mobileNumber: string;
}

export interface PatientLoginResponse {
  success: boolean;
  message: string;
  accessToken: string;
  mustChangePassword: boolean;
  patient: PatientAccount;
}

export interface PatientExercise {
  assignmentId: number;
  treatmentPlanId: number;
  planTitle: string;
  exerciseId: number;
  title: string;
  description: string | null;
  instructions: string | null;
  bodyRegion: string;
  scheduledDate: string;
  sets: number;
  reps: number | null;
  durationSeconds: number | null;
  restSeconds: number;
  sessionsPerDay: number;
  doctorInstructions: string | null;
  videoDurationSeconds: number;
  completedSessions: number;
  isCompleted: boolean;
  videoUrl: string;
  thumbnailUrl: string;
}

export interface PatientScheduleResponse {
  success: boolean;
  date: string;
  totalExercises: number;
  completedExercises: number;
  completionPercentage: number;
  exercises: PatientExercise[];
}

export function loginPatient(
  mobileNumber: string,
  password: string
): Promise<PatientSessionResponse> {

  return apiRequest<PatientSessionResponse>(
    '/api/auth/patient/login',
    {
      method: 'POST',
      body: JSON.stringify({
        mobileNumber,
        password
      })
    }
  );
}

export async function changePatientPassword(
  currentPassword: string,
  newPassword: string,
  token: string
): Promise<void> {

  await apiRequest(
    '/api/auth/patient/change-password',
    {
      method: 'POST',
      body: JSON.stringify({
        currentPassword,
        newPassword
      })
    },
    token
  );
}

export function getPatientSchedule(
  date: string,
  token: string
): Promise<PatientScheduleResponse> {

  const query = new URLSearchParams({ date });

  return apiRequest<PatientScheduleResponse>(
    `/api/patient/schedule?${query}`,
    {},
    token
  );
}

export interface CompletionInput {
  sessionNumber: number;
  completedSets: number;
  completedReps: number;
  actualDurationSeconds: number;
  painLevel?: number;
  patientFeedback?: string;
}

export async function completePatientExercise(
  assignmentId: number,
  input: CompletionInput,
  token: string
): Promise<void> {

  await apiRequest(
    `/api/patient/assignments/${assignmentId}/complete`,
    {
      method: 'POST',
      body: JSON.stringify(input)
    },
    token
  );
}


export interface PatientSessionResponse
    extends PatientLoginResponse {

    refreshToken: string | null;

    refreshTokenExpiresInDays: number | null;

}

export async function refreshPatientSession(
    refreshToken: string
): Promise<PatientSessionResponse> {

    return apiRequest<PatientSessionResponse>(
        '/api/auth/patient/refresh',
        {
            method: 'POST',
            body: JSON.stringify({ refreshToken })
        }
    );

}

export async function logoutPatientSession(
    refreshToken: string
): Promise<void> {

    await apiRequest(
        '/api/auth/patient/logout',
        {
            method: 'POST',
            body: JSON.stringify({ refreshToken })
        }
    );

}