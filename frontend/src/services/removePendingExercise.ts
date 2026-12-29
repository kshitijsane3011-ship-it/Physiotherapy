import type { CompletionRecord, TreatmentPlan } from '@/types/doctor';

// Remove only untouched scheduled occurrences; never erase clinical records.
export function removePendingExercise(plan: TreatmentPlan, records: CompletionRecord[], exerciseId: string, fromDate: string, onlyDate?: string) {
  let removed = 0;
  const days = { ...plan.days };
  for (const [date, day] of Object.entries(plan.days)) {
    if (date < fromDate || (onlyDate && date !== onlyDate)) continue;
    const exercises = day.exercises.filter(item => {
      if (item.exerciseId !== exerciseId) return true;
      // Keep an occurrence if any session has already been completed.
      const prefix = `${plan.patientId}:${date}:${item.id}:`;
      if (records.some(r => r.patientId === plan.patientId && r.status === 'Completed' && r.id.startsWith(prefix))) return true;
      removed++;
      return false;
    });
    if (exercises.length !== day.exercises.length) days[date] = { ...day, exercises };
  }
  return { plan: { ...plan, days }, removed };
}
