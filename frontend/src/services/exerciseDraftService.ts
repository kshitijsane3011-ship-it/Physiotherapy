import {
  Capacitor,
  registerPlugin
} from '@capacitor/core';

export interface ExerciseDraft {
  phase: 'exercise' | 'rest' | 'finished';
  completedSets: number;
  remaining: number;
  elapsed: number;
  started: boolean;
  pain: string;
  feedback: string;
  updatedAt: number;
}

interface ExerciseDraftPlugin {

  saveDraft(options: {
    key: string;
    data: string;
  }): Promise<void>;

  getDraft(options: {
    key: string;
  }): Promise<{
    data: string;
  }>;

  clearDraft(options: {
    key: string;
  }): Promise<void>;

}

const SecureSession =
  registerPlugin<ExerciseDraftPlugin>(
    'SecureSession'
  );

const browserDrafts =
  new Map<string, ExerciseDraft>();

export function createDraftKey(
  patientId: number,
  assignmentId: number,
  sessionNumber: number,
  scheduledDate: string
): string {

  return [
    'v1',
    patientId,
    assignmentId,
    sessionNumber,
    scheduledDate
  ].join('_');

}

export async function saveExerciseDraft(
  key: string,
  draft: ExerciseDraft
): Promise<void> {

  if (Capacitor.getPlatform() === 'android') {

    await SecureSession.saveDraft({
      key,
      data: JSON.stringify(draft)
    });

  } else if (!Capacitor.isNativePlatform()) {

    browserDrafts.set(key, { ...draft });

  } else {

    throw new Error(
      'Secure exercise storage unavailable.'
    );

  }
}

export async function getExerciseDraft(
  key: string
): Promise<ExerciseDraft | null> {

  if (Capacitor.getPlatform() === 'android') {

    const result =
      await SecureSession.getDraft({ key });

    if (!result.data) return null;

    const draft = JSON.parse(result.data);

    if (
      !['exercise', 'rest', 'finished']
        .includes(draft.phase) ||
      !Number.isInteger(draft.completedSets) ||
      draft.completedSets < 0 ||
      !Number.isFinite(draft.remaining) ||
      draft.remaining < 0 ||
      !Number.isFinite(draft.elapsed) ||
      draft.elapsed < 0 ||
      typeof draft.started !== 'boolean' ||
      typeof draft.pain !== 'string' ||
      typeof draft.feedback !== 'string' ||
      !Number.isFinite(draft.updatedAt)
    ) {
      throw new Error('Invalid saved exercise progress.');
    }

    return draft as ExerciseDraft;

  }

  return browserDrafts.get(key) || null;

}

export async function clearExerciseDraft(
  key: string
): Promise<void> {

  browserDrafts.delete(key);

  if (Capacitor.getPlatform() === 'android') {

    await SecureSession.clearDraft({ key });

  }

}
