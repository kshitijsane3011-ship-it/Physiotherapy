import { apiRequest } from '@/services/api';
import type { ScheduledExerciseItem } from '@/types/doctor';

interface CreatePlanInput {
  patientId: string;
  title: string;
  description?: string;
  planType: 'daily' | 'weekly' | 'monthly' | 'custom';
  startDate: string;
  endDate: string;
  doctorNotes?: string;
}

interface CreatePlanResponse {
  success: boolean;
  treatmentPlan?: { id: number };
  plan?: { id: number };
  planId?: number;
}

export async function createServerPlan(
  input: CreatePlanInput,
  token: string
): Promise<string> {

  const response = await apiRequest<CreatePlanResponse>(
    '/api/treatment-plans',
    {
      method: 'POST',
      body: JSON.stringify({
        ...input,
        patientId: Number(input.patientId)
      })
    },
    token
  );

  const id =
    response.treatmentPlan?.id ??
    response.plan?.id ??
    response.planId;

  if (!id) {
    throw new Error(
      'Plan may have been created, but its ID was not returned. Check existing plans before retrying.'
    );
  }

  return String(id);
}

export async function assignServerExercise(
  planId: string,
  item: ScheduledExerciseItem,
  startDate: string,
  endDate: string,
  token: string
): Promise<void> {

  await apiRequest(
    `/api/treatment-plans/${planId}/assignments`,
    {
      method: 'POST',
      body: JSON.stringify({
        exerciseId: Number(item.exerciseId),
        startDate,
        endDate,
        sets: item.sets,
        reps: item.reps > 0 ? item.reps : undefined,
        durationSeconds: item.durationMinutes > 0
          ? Math.round(item.durationMinutes * 60)
          : undefined,
        restSeconds: item.restSeconds,
        sessionsPerDay: item.sessionsPerDay,
        doctorInstructions: item.doctorNotes
      })
    },
    token
  );
}

export async function publishServerPlan(
  planId: string,
  token: string
): Promise<void> {

  await apiRequest(
    `/api/treatment-plans/${planId}/publish`,
    { method: 'POST' },
    token
  );
}

export async function updateServerPlan(
  planId: string,
  patch: {
    title?: string;
    description?: string;
    doctorNotes?: string;
    endDate?: string;
  },
  token: string
): Promise<void> {

  await apiRequest(
    `/api/treatment-plans/${planId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch)
    },
    token
  );
}

export async function removeServerAssignment(
  planId: string,
  assignmentId: string,
  token: string
): Promise<void> {

  await apiRequest(
    `/api/treatment-plans/${planId}/assignments/${assignmentId}`,
    { method: 'DELETE' },
    token
  );
}
