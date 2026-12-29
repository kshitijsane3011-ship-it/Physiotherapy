import { getDoctorPatientProgress, currentDate, shiftDate } from '@/services/progressService';
import { createServerPlan, assignServerExercise, publishServerPlan, updateServerPlan, removeServerAssignment } from '@/services/treatmentPlanService';
import { apiRequest, fetchProtectedMedia } from '@/services/api';

import React, { createContext, useCallback, useContext, useMemo, useState, useEffect } from 'react';
import {
  INITIAL_DOCTOR_PREFERENCES,
  INITIAL_DOCTOR_PROFILE,
  INITIAL_EXERCISES,
  INITIAL_PATIENTS,
} from '@/services/doctorRepository';
import type {
  ActivityFeedItem,
  CompletionRecord,
  DoctorNotification,
  DoctorPreferences,
  DoctorProfile,
  DoctorSessionInfo,
  ExerciseItem,
  PatientRecord,
  PatientRegistrationInput,
  ReminderLog,
  ScheduledExerciseItem,
  TreatmentPlan,
  WeeklyBarPoint,
} from '@/types/doctor';

interface DemoAuthState {
  isSignedIn: boolean;
  demoEmail: string;
}

export interface DoctorStoreValue {
  // Demo Auth (in-memory only ÃƒÆ’Ã‚Â¢Ãƒ¢â€Å¡Ã‚Â¬Ãƒ¢€ no localStorage credentials)
  auth: DemoAuthState; doctorToken: string;
  signInDemo: (email: string, password: string) => Promise<void>;
  signOutDemo: () => void;

  // Core Entities
  doctorProfile: DoctorProfile;
  sessions: DoctorSessionInfo[];
  preferences: DoctorPreferences;
  patients: PatientRecord[];
  exercises: ExerciseItem[];
  treatmentPlans: TreatmentPlan[];
  completionRecords: CompletionRecord[];
  notifications: DoctorNotification[];
  reminderLogs: ReminderLog[];
  activityFeed: ActivityFeedItem[];
  weeklyBars: WeeklyBarPoint[];

  patientAuth: { id: string; firstLogin: boolean } | null;
  patientSignIn: (mobile: string, password: string) => boolean;
  patientSignOut: () => void;
  patientChangePassword: (id: string, password: string) => void;
  demoCredentials: Record<string, { password: string; firstLogin: boolean }>;
  recordPatientCompletion: (patientId: string, date: string, item: ScheduledExerciseItem, session: number, feedback: string, pain?: number) => void;
  // Patient Actions
  registerPatient: (input: PatientRegistrationInput) => Promise<PatientRecord>;
  updatePatientDetails: (patientId: string, patch: Partial<PatientRecord>) => void;
  addMedicalNote: (patientId: string, title: string, summary: string) => void;
  addPatientDocument: (patientId: string, fileName: string, fileSize: string) => void;

  // Exercise Library Actions (starts empty; temporary frontend memory storage)
  addExercise: (exercise: Omit<ExerciseItem, 'id' | 'createdAt'>) => Promise<ExerciseItem>;
  updateExercise: (exerciseId: string, patch: Partial<ExerciseItem>) => void;
  deleteExercise: (exerciseId: string) => void;

  // Treatment Plan & Assignment Actions
  saveTreatmentPlan: (plan: TreatmentPlan) => Promise<void>;
  assignExercisesToPatient: (params: {
    patientId: string;
    items: ScheduledExerciseItem[];
    dates: string[];
    mergeIntoExistingPlan: boolean;
    planName?: string;
  }) => Promise<void>;

  removeAssignedExercise: (planId: string, exerciseId: string, onlyDate?: string) => Promise<number>;

  // Progress & Notifications Actions
  addProgressNote: (patientId: string, note: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  sendReminder: (patientId: string, reminderType: string, message: string) => void;
  updateDoctorProfile: (patch: Partial<DoctorProfile>) => void;
  updatePreferences: (patch: Partial<DoctorPreferences>) => void;
  revokeOtherSessions: () => void;
}

const DoctorStoreContext = createContext<DoctorStoreValue | null>(null);

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const DoctorStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [auth, setAuth] = useState<DemoAuthState>({
    isSignedIn: false,
    demoEmail: INITIAL_DOCTOR_PROFILE.email,
  });
  const [doctorToken, setDoctorToken] = useState('');
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile>(INITIAL_DOCTOR_PROFILE);
  const [sessions, setSessions] = useState<DoctorSessionInfo[]>([]);
  const [preferences, setPreferences] = useState<DoctorPreferences>(INITIAL_DOCTOR_PREFERENCES);
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>(INITIAL_EXERCISES);
  const [treatmentPlans, setTreatmentPlans] = useState<TreatmentPlan[]>([]);
  const [completionRecords, setCompletionRecords] =
    useState<CompletionRecord[]>([]);
  const [notifications, setNotifications] = useState<DoctorNotification[]>([]);
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>([]);
  const [activityFeed, setActivityFeed] = useState<ActivityFeedItem[]>([]);

  // In-memory test accounts only; replace with server-side authentication before real use.
  const [demoCredentials, setDemoCredentials] = useState<Record<string, {password: string; firstLogin: boolean}>>(() => Object.fromEntries(INITIAL_PATIENTS.map(p => [p.id, {password: 'Demo1234', firstLogin: true}])));
  const [patientAuth, setPatientAuth] = useState<{id: string; firstLogin: boolean} | null>(null);
  const patientSignIn = useCallback((mobile: string, password: string) => {
    const p = patients.find(x => x.mobile.replace(/\D/g, '').slice(-10) === mobile);
    if (!p || demoCredentials[p.id]?.password !== password) return false;
    setPatientAuth({id: p.id, firstLogin: demoCredentials[p.id].firstLogin});
    return true;
  }, [patients, demoCredentials]);
  const patientSignOut = useCallback(() => setPatientAuth(null), []);
  const patientChangePassword = useCallback((id: string, password: string) => {
    setDemoCredentials(prev => ({...prev, [id]: {password, firstLogin: false}}));
    setPatientAuth(prev => prev?.id === id ? {...prev, firstLogin: false} : prev);
  }, []);
  const recordPatientCompletion = useCallback((patientId: string, date: string, item: ScheduledExerciseItem, session: number, feedback: string, pain?: number) => {
    if (patientAuth?.id !== patientId || patientAuth.firstLogin || date > new Date().toLocaleDateString('en-CA')) return;
    const id = `${patientId}:${date}:${item.id}:${session}`;
    const patient = patients.find(p => p.id === patientId);
    const valid = treatmentPlans.some(p => p.patientId === patientId && p.status === 'Active' && p.days[date]?.exercises.some(x => x.id === item.id && session >= 1 && session <= x.sessionsPerDay));
    if (!patient || !valid || completionRecords.some(r => r.id === id)) return;
    const record: CompletionRecord = {id, patientId, date, dateLabel: date, exerciseName: item.exerciseName, prescribed: `${item.sets} sets ÃƒÆ’Ã†â€™Ãƒ¢€” ${item.reps} reps`, duration: `${item.durationMinutes} min prescribed`, status: 'Completed', completionTime: new Date().toLocaleTimeString(), patientFeedback: feedback || 'No feedback provided', painScore: pain, doctorNote: ''};
    setCompletionRecords(prev => prev.some(r => r.id === id) ? prev : [record, ...prev]);
    const slots = treatmentPlans.filter(p => p.patientId === patientId && p.status === 'Active').flatMap(p => Object.entries(p.days).flatMap(([d, day]) => day.exercises.flatMap(x => Array.from({length: Math.max(1,x.sessionsPerDay)}, (_, i) => `${patientId}:${d}:${x.id}:${i+1}`))));
    const done = new Set([...completionRecords.filter(r => r.status === 'Completed').map(r => r.id), id]);
    const percent = slots.length ? Math.round(slots.filter(x => done.has(x)).length / slots.length * 100) : 0;
    setPatients(prev => prev.map(p => p.id === patientId ? {...p, completionPercent: percent, completionDelta: 'Patient-reported', lastActivityLabel: 'Just now', lastActivityDetail: item.exerciseName} : p));
    setActivityFeed(prev => [{id: `act-${id}`, patientId, patientName: patient.fullName, summary: 'reported exercise completion', detail: item.exerciseName, timeLabel: 'Just now', tone: 'teal'}, ...prev]);
    setNotifications(prev => [{id: `notif-${id}`, type: 'completed', label: 'Exercise Completed', patientId, patientName: patient.fullName, message: `${item.exerciseName} ÃƒÆ’â€Å¡Ãƒ‚· ${feedback || 'No feedback'}`, timeLabel: 'Just now', unread: true}, ...prev]);
  }, [patientAuth, patients, treatmentPlans, completionRecords]);

  const signInDemo = useCallback(async (email: string, password: string) => {

    const result = await apiRequest<{
      success: boolean;
      accessToken: string;
      doctor: {
        id: number;
        fullName: string;
        email: string;
        specialization?: string;
        clinicName?: string;
      };
    }>('/api/auth/doctor/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    if (!result.success || !result.accessToken) {
      throw new Error('Login failed.');
    }

    const token = result.accessToken;

    const response = await apiRequest<{
      patients: Array<{
        id: number;
        patientCode: string;
        fullName: string;
        mobileNumber: string;
        email: string | null;
        dateOfBirth: string | null;
        gender: string | null;
        diagnosis: string | null;
        createdAt: string;
      }>;
    }>('/api/patients', {}, token);

    const mappedPatients: PatientRecord[] = response.patients.map(p => {
      const dob = p.dateOfBirth?.slice(0, 10) || '';

      return {
        id: String(p.id),
        fullName: p.fullName,
        initials: makeInitials(p.fullName),
        avatarTone: 'navy',
        age: dob
          ? Math.max(0, Math.floor(
              (Date.now() - new Date(dob).getTime()) / 31556952000
            ))
          : 0,
        dob,
        gender: p.gender || '',
        mobile: p.mobileNumber,
        email: p.email || undefined,
        treatmentCategory: p.diagnosis || '',
        assignedPlanName: null,
        status: 'Active',
        completionPercent: 0,
        completionDelta: 'Progress not loaded',
        lastActivityLabel: 'Not loaded',
        lastActivityDetail: '',
        registeredAt: p.createdAt?.slice(0, 10) || '',
        chiefComplaint: p.diagnosis || '',
        primaryDiagnosis: p.diagnosis || '',
        treatmentStartDate: '',
        existingConditions: '',
        previousSurgeries: '',
        currentMedications: '',
        clinicalNotes: '',
        medicalHistorySummary: '',
        timeline: [],
        documents: []
      };
    });

        const library = await apiRequest<{
      exercises: Array<{
        id: number;
        title: string;
        bodyRegion: string;
        description: string | null;
        instructions: string | null;
        durationSeconds: number;
        sizeBytes: number;
        difficulty: string;
        createdAt: string;
        processingStatus: string;
        videoUrl: string;
        thumbnailUrl: string;
      }>
    }>('/api/exercises', {}, token);

    const loadedExercises: ExerciseItem[] = await Promise.all(
      library.exercises.map(async e => ({
        id: String(e.id),
        name: e.title,
        category: e.bodyRegion as ExerciseItem['category'],
        exerciseType: 'Mobility' as const,
        difficulty: (
          e.difficulty.charAt(0).toUpperCase() +
          e.difficulty.slice(1)
        ) as ExerciseItem['difficulty'],
        description: e.description || '',
        sets: 1,
        reps: 1,
        durationMinutes: Math.floor(e.durationSeconds / 60),
        durationSeconds: e.durationSeconds % 60,
        restSeconds: 0,
        instructions: (e.instructions || '').split('\n').filter(Boolean),
        precautions: '',
        therapistNotes: '',
        videoUrl: e.videoUrl,
        thumbnailUrl: await fetchProtectedMedia(
          e.thumbnailUrl, token
        ).catch(() => undefined),
        videoFileSizeLabel:
          `${(e.sizeBytes / 1024 / 1024).toFixed(2)} MB`,
        isDraft: e.processingStatus !== 'ready',
        createdAt: e.createdAt
      }))
    );

    type ServerPlan = {
      id: number;
      patientId: number;
      title: string;
      description: string | null;
      planType: string;
      startDate: string;
      endDate: string;
      doctorNotes: string | null;
      status: string;
    };

    type ServerAssignment = {
      assignmentId: number;
      exerciseId: number;
      exerciseTitle: string;
      scheduledDate: string;
      sets: number;
      reps: number | null;
      durationSeconds: number | null;
      restSeconds: number;
      sessionsPerDay: number;
      doctorInstructions: string | null;
      completedSessions: number;
      status: string;
    };

    const planList = await apiRequest<{
      treatmentPlans: ServerPlan[];
    }>('/api/treatment-plans', {}, token);

    const loadedPlans: TreatmentPlan[] = await Promise.all(
      planList.treatmentPlans
        .filter(p => ['active', 'draft'].includes(p.status))
        .map(async p => {

          const detail = await apiRequest<{
            assignments: ServerAssignment[];
          }>(`/api/treatment-plans/${p.id}`, {}, token);

          const days: TreatmentPlan['days'] = {};

          for (const a of detail.assignments) {

            if (a.status !== 'assigned') continue;

            const exercise = loadedExercises.find(
              e => e.id === String(a.exerciseId)
            );

            const date = a.scheduledDate;

            if (!days[date]) {
              days[date] = {
                date,
                label: date,
                isRestDay: false,
                exercises: []
              };
            }

            days[date].exercises.push({
              id: String(a.assignmentId),
              exerciseId: String(a.exerciseId),
              exerciseName: a.exerciseTitle,
              category: exercise?.category || 'Full Body',
              thumbnailUrl: exercise?.thumbnailUrl,
              sets: a.sets,
              reps: a.reps ?? 0,
              durationMinutes: (a.durationSeconds ?? 0) / 60,
              restSeconds: a.restSeconds,
              sessionsPerDay: a.sessionsPerDay,
              doctorNotes: a.doctorInstructions || '',
              status: Number(a.completedSessions) >= a.sessionsPerDay
                ? 'Completed Today'
                : 'Pending Today'
            });
          }

          return {
            id: String(p.id),
            patientId: String(p.patientId),
            name: p.title,
            category: Object.values(days)[0]?.exercises[0]?.category
              || 'Full Body',
            cadence: p.planType === 'daily'
              ? 'Daily'
              : p.planType === 'monthly'
                ? 'Monthly'
                : 'Weekly',
            startDate: p.startDate,
            endDate: p.endDate,
            durationLabel: `${Object.keys(days).length} scheduled days`,
            objectives: p.description || '',
            instructions: p.doctorNotes || '',
            status: p.status === 'draft' ? 'Draft' : 'Active',
            days
          };
        })
    );

    setPatients(mappedPatients.map(patient => ({
      ...patient,
      assignedPlanName: loadedPlans.find(
        p => p.patientId === patient.id && p.status === 'Active'
      )?.name || null
    })));

    setExercises(loadedExercises);
    setTreatmentPlans(loadedPlans);
    setCompletionRecords([]);
    setNotifications([]);
    setReminderLogs([]);
    setActivityFeed([]);
    setDemoCredentials({});
    setPatientAuth(null);

    setDoctorProfile({
      id: String(result.doctor.id),
      name: result.doctor.fullName,
      email: result.doctor.email,
      specialization: result.doctor.specialization || '',
      clinicName: result.doctor.clinicName || '',
      mobile: '',
      qualification: '',
      roleTitle: 'Physiotherapist'
    });

    setDoctorToken(token);

    setAuth({
      isSignedIn: true,
      demoEmail: result.doctor.email
    });

  }, []);

  const signOutDemo = useCallback(() => {
    setDoctorToken('');
    setAuth({ isSignedIn: false, demoEmail: '' });
    setPatients([]);
    setExercises([]);
    setTreatmentPlans([]);
    setCompletionRecords([]);
    setNotifications([]);
    setReminderLogs([]);
    setActivityFeed([]);
    setDemoCredentials({});
    setPatientAuth(null);
  }, []);
  const registerPatient = useCallback(async (
    input: PatientRegistrationInput
  ): Promise<PatientRecord> => {

    if (!doctorToken) throw new Error('Please login again.');

    const result = await apiRequest<{
      patient: {
        id: number;
        patientCode: string;
        fullName: string;
        mobileNumber: string;
        temporaryPassword: string;
      }
    }>('/api/patients', {
      method: 'POST',
      body: JSON.stringify({
        fullName: input.fullName.trim(),
        mobileNumber: input.mobile,
        email: input.email || undefined,
        dateOfBirth: input.dob || undefined,
        gender: input.gender || undefined,
        diagnosis: input.chiefComplaint,
        medicalHistory: [
          input.medicalHistorySummary,
          input.existingConditions,
          input.previousSurgeries,
          input.clinicalNotes
        ].filter(Boolean).join('\n')
      })
    }, doctorToken);

    const p = result.patient;

    const patient: PatientRecord = {
      id: String(p.id),
      fullName: p.fullName,
      initials: makeInitials(p.fullName),
      avatarTone: 'navy',
      age: input.age,
      dob: input.dob,
      gender: input.gender,
      mobile: p.mobileNumber,
      email: input.email || undefined,
      treatmentCategory: input.chiefComplaint,
      assignedPlanName: null,
      status: 'Active',
      completionPercent: 0,
      completionDelta: 'New patient',
      lastActivityLabel: 'Just registered',
      lastActivityDetail: 'Awaiting treatment plan',
      registeredAt: new Date().toLocaleDateString(),
      chiefComplaint: input.chiefComplaint,
      primaryDiagnosis: input.chiefComplaint,
      treatmentStartDate: '',
      existingConditions: '',
      previousSurgeries: '',
      currentMedications: '',
      clinicalNotes: '',
      medicalHistorySummary: input.medicalHistorySummary || '',
      timeline: [],
      documents: []
    };

    setPatients(prev => [patient, ...prev]);

    window.alert(
      'Patient registered successfully!\n\n' +
      'Patient ID: ' + p.patientCode + '\n' +
      'Mobile: ' + p.mobileNumber + '\n' +
      'Temporary password: ' + p.temporaryPassword + '\n\n' +
      'Record these credentials securely. The password is shown only now.'
    );

    return patient;

  }, [doctorToken]);
  const updatePatientDetails = useCallback((patientId: string, patch: Partial<PatientRecord>) => {
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patientId
          ? {
              ...p,
              ...patch,
              initials: patch.fullName ? makeInitials(patch.fullName) : p.initials,
            }
          : p,
      ),
    );
  }, []);

  const addMedicalNote = useCallback((patientId: string, title: string, summary: string) => {
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patientId
          ? {
              ...p,
              clinicalNotes: summary,
              timeline: [
                {
                  id: `tl-${Date.now()}`,
                  date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                  title: title || 'Clinical Note Added',
                  summary,
                  tone: 'secondary',
                },
                ...p.timeline,
              ],
            }
          : p,
      ),
    );
  }, []);

  const addPatientDocument = useCallback(
    (patientId: string, fileName: string, fileSize: string) => {
      setPatients((prev) =>
        prev.map((p) =>
          p.id === patientId
            ? {
                ...p,
                documents: [
                  {
                    id: `doc-${Date.now()}`,
                    fileName,
                    uploadedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                    fileSize,
                    kind: 'notes',
                  },
                  ...p.documents,
                ],
              }
            : p,
        ),
      );
    },
    [],
  );

  const addExercise = useCallback(async (
    exercise: Omit<ExerciseItem, 'id' | 'createdAt'>
  ): Promise<ExerciseItem> => {

    if (!doctorToken) throw new Error('Please login again.');

    if (!exercise.videoUrl?.startsWith('blob:')) {
      throw new Error('Select a video file first.');
    }

    const regions = await apiRequest<{
      bodyRegions: Array<{id: number; name: string}>
    }>('/api/exercises/body-regions', {}, doctorToken);

    const region = regions.bodyRegions.find(
      r => r.name === exercise.category
    );

    if (!region) throw new Error('Invalid body category.');

    const source = await fetch(exercise.videoUrl);
    const video = await source.blob();

    const form = new FormData();

    form.append(
      'video',
      video,
      exercise.videoFileName || 'exercise.mp4'
    );

    form.append('title', exercise.name);
    form.append('bodyRegionId', String(region.id));
    form.append('description', exercise.description || '');

    form.append('instructions', [
      ...exercise.instructions,
      exercise.precautions,
      exercise.therapistNotes
    ].filter(Boolean).join('\n'));

    form.append(
      'difficulty',
      exercise.difficulty.toLowerCase()
    );

    const result = await apiRequest<{
      exercise: {
        id: number;
        durationSeconds: number;
        sizeBytes: number;
      }
    }>('/api/exercises/upload', {
      method: 'POST',
      body: form
    }, doctorToken);

    const id = String(result.exercise.id);

    const thumbnailUrl = await fetchProtectedMedia(
      `/api/exercises/${id}/thumbnail`,
      doctorToken
    ).catch(() => undefined);

    const created: ExerciseItem = {
      ...exercise,
      id,
      thumbnailUrl,
      createdAt: new Date().toISOString(),
      videoFileSizeLabel:
        `${(result.exercise.sizeBytes / 1024 / 1024).toFixed(2)} MB`
    };

    setExercises(prev => [created, ...prev]);

    return created;

  }, [doctorToken]);
  const updateExercise = useCallback((exerciseId: string, patch: Partial<ExerciseItem>) => {
    setExercises((prev) => prev.map((e) => (e.id === exerciseId ? { ...e, ...patch } : e)));
  }, []);

  const deleteExercise = useCallback((exerciseId: string) => {
    setExercises((prev) => prev.filter((e) => e.id !== exerciseId));
  }, []);

  const reloadServerPlans = useCallback(async (token: string) => {

    const response = await apiRequest<{
      treatmentPlans: Array<{
        id: number;
        patientId: number;
        title: string;
        description: string | null;
        planType: string;
        startDate: string;
        endDate: string;
        doctorNotes: string | null;
        status: string;
      }>
    }>('/api/treatment-plans', {}, token);

    const plans: TreatmentPlan[] = await Promise.all(
      response.treatmentPlans
        .filter(p => ['active', 'draft'].includes(p.status))
        .map(async p => {

          const detail = await apiRequest<{
            assignments: Array<{
              assignmentId: number;
              exerciseId: number;
              exerciseTitle: string;
              scheduledDate: string;
              sets: number;
              reps: number | null;
              durationSeconds: number | null;
              restSeconds: number;
              sessionsPerDay: number;
              doctorInstructions: string | null;
              completedSessions: number;
              status: string;
            }>
          }>(`/api/treatment-plans/${p.id}`, {}, token);

          const days: TreatmentPlan['days'] = {};

          for (const a of detail.assignments) {

            if (a.status !== 'assigned') continue;

            const date = a.scheduledDate.slice(0, 10);

            const exercise = exercises.find(
              e => e.id === String(a.exerciseId)
            );

            if (!days[date]) {
              days[date] = {
                date,
                label: date,
                isRestDay: false,
                exercises: []
              };
            }

            days[date].exercises.push({
              id: String(a.assignmentId),
              exerciseId: String(a.exerciseId),
              exerciseName: a.exerciseTitle,
              category: exercise?.category || 'Full Body',
              thumbnailUrl: exercise?.thumbnailUrl,
              sets: a.sets,
              reps: a.reps ?? 0,
              durationMinutes: (a.durationSeconds ?? 0) / 60,
              restSeconds: a.restSeconds,
              sessionsPerDay: a.sessionsPerDay,
              doctorNotes: a.doctorInstructions || '',
              status: Number(a.completedSessions) >= a.sessionsPerDay
                ? 'Completed Today'
                : 'Pending Today'
            });
          }

          return {
            id: String(p.id),
            patientId: String(p.patientId),
            name: p.title,
            category: Object.values(days)[0]?.exercises[0]?.category || 'Full Body',
            cadence: p.planType === 'daily'
              ? 'Daily'
              : p.planType === 'monthly'
                ? 'Monthly'
                : 'Weekly',
            startDate: p.startDate.slice(0, 10),
            endDate: p.endDate.slice(0, 10),
            durationLabel: `${Object.keys(days).length} scheduled days`,
            objectives: p.description || '',
            instructions: p.doctorNotes || '',
            status: p.status === 'draft' ? 'Draft' : 'Active',
            days
          };
        })
    );

    setTreatmentPlans(plans);

    setPatients(prev => prev.map(patient => ({
      ...patient,
      assignedPlanName: plans.find(
        p => p.patientId === patient.id && p.status === 'Active'
      )?.name || null
    })));

  }, [exercises]);

  const saveTreatmentPlan = useCallback(async (
    plan: TreatmentPlan
  ) => {

    if (!doctorToken) throw new Error('Please login again.');

    const existing = treatmentPlans.find(p => p.id === plan.id);

    if (existing) {

      if (
        plan.patientId !== existing.patientId ||
        plan.startDate !== existing.startDate ||
        plan.cadence !== existing.cadence
      ) {
        throw new Error(
          'Existing plan patient, start date and schedule type cannot be changed.'
        );
      }

      if (existing.status === 'Active' && plan.status === 'Draft') {
        throw new Error('An active plan cannot be changed back to draft.');
      }

      await updateServerPlan(existing.id, {
        title: plan.name,
        description: plan.objectives,
        doctorNotes: plan.instructions,
        endDate: plan.endDate
      }, doctorToken);

      if (existing.status === 'Draft' && plan.status === 'Active') {
        await publishServerPlan(existing.id, doctorToken);
      }

      await reloadServerPlans(doctorToken);
      return;
    }

    const planType =
      plan.cadence === 'Daily'
        ? 'daily'
        : plan.cadence === 'Monthly'
          ? 'monthly'
          : 'weekly';

    const id = await createServerPlan({
      patientId: plan.patientId,
      title: plan.name,
      description: plan.objectives,
      planType,
      startDate: plan.startDate,
      endDate: plan.endDate,
      doctorNotes: plan.instructions
    }, doctorToken);

    try {

      for (const [date, day] of Object.entries(plan.days)) {

        if (day.isRestDay) continue;

        for (const item of day.exercises) {

          await assignServerExercise(
            id, item, date, date, doctorToken
          );

        }
      }

      if (plan.status === 'Active') {
        await publishServerPlan(id, doctorToken);
      }

    } catch (error) {

      await reloadServerPlans(doctorToken).catch(() => {});

      throw new Error(
        `Plan ${id} was created but may be incomplete. ` +
        'Check existing plans before retrying. ' +
        (error instanceof Error ? error.message : '')
      );

    }

    await reloadServerPlans(doctorToken);

  }, [doctorToken, treatmentPlans, reloadServerPlans]);

  const assignExercisesToPatient = useCallback(async ({
    patientId,
    items,
    dates,
    mergeIntoExistingPlan,
    planName
  }: {
    patientId: string;
    items: ScheduledExerciseItem[];
    dates: string[];
    mergeIntoExistingPlan: boolean;
    planName?: string;
  }) => {

    if (!doctorToken) throw new Error('Please login again.');

    if (!dates.length || !items.length) {
      throw new Error('Select exercises and dates.');
    }

    const ordered = [...new Set(dates)].sort();

    const existing = mergeIntoExistingPlan
      ? treatmentPlans.find(
          p => p.patientId === patientId && p.status === 'Active'
        )
      : undefined;

    if (existing) {

      if (
        ordered[0] < existing.startDate ||
        ordered[ordered.length - 1] > existing.endDate
      ) {
        throw new Error(
          'Selected dates are outside the existing plan. Extend the plan end date or create a new plan.'
        );
      }

      for (const date of ordered) {
        for (const item of items) {

          if (existing.days[date]?.exercises.some(
            e => e.exerciseId === item.exerciseId
          )) {
            throw new Error(
              `${item.exerciseName} is already assigned on ${date}.`
            );
          }

        }
      }

      try {

        for (const date of ordered) {
          for (const item of items) {

            await assignServerExercise(
              existing.id, item, date, date, doctorToken
            );

          }
        }

      } catch (error) {

        await reloadServerPlans(doctorToken).catch(() => {});

        throw new Error(
          'Assignment may be partially saved. Check the plan before retrying. ' +
          (error instanceof Error ? error.message : '')
        );

      }

      await reloadServerPlans(doctorToken);
      return;
    }

    const days: TreatmentPlan['days'] = {};

    for (const date of ordered) {
      days[date] = {
        date,
        label: date,
        isRestDay: false,
        exercises: items
      };
    }

    await saveTreatmentPlan({
      id: `new-${crypto.randomUUID()}`,
      patientId,
      name: planName || 'Custom Exercise Assignment',
      category: items[0].category,
      cadence: 'Weekly',
      startDate: ordered[0],
      endDate: ordered[ordered.length - 1],
      durationLabel: `${ordered.length} scheduled days`,
      objectives: '',
      instructions: '',
      status: 'Active',
      days
    });

  }, [
    doctorToken,
    treatmentPlans,
    saveTreatmentPlan,
    reloadServerPlans
  ]);
  const removeAssignedExercise = useCallback(async (
    planId: string,
    exerciseId: string,
    onlyDate?: string
  ): Promise<number> => {

    if (!doctorToken) {
      throw new Error('Please login again.');
    }

    const plan = treatmentPlans.find(p => p.id === planId);

    if (!plan) {
      throw new Error('Treatment plan not found.');
    }

    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());

    const targets = Object.entries(plan.days)
      .filter(([date]) =>
        date >= today &&
        (!onlyDate || date === onlyDate)
      )
      .flatMap(([, day]) => day.exercises)
      .filter(item =>
        item.exerciseId === exerciseId &&
        item.status !== 'Completed Today'
      );

    if (!targets.length) return 0;

    let removed = 0;

    try {

      for (const item of targets) {

        await removeServerAssignment(
          planId,
          item.id,
          doctorToken
        );

        removed++;
      }

    } catch (error) {

      await reloadServerPlans(doctorToken).catch(() => {});

      throw new Error(
        `${removed} occurrence(s) removed before the request stopped. ` +
        (error instanceof Error ? error.message : 'Removal failed.')
      );
    }

    await reloadServerPlans(doctorToken);

    return removed;

  }, [doctorToken, treatmentPlans, reloadServerPlans]);
  const addProgressNote = useCallback(
    (patientId: string, note: string) => {
      const target = patients.find((p) => p.id === patientId);
      const record: CompletionRecord = {
        id: `cr-${Date.now()}`,
        patientId,
        date: new Date().toLocaleDateString('en-CA'),
        dateLabel: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        exerciseName: 'Clinical Progress Note',
        prescribed: 'ÃƒÆ’Ã‚Â¢Ãƒ¢â€Å¡Ã‚Â¬Ãƒ¢€',
        duration: 'ÃƒÆ’Ã‚Â¢Ãƒ¢â€Å¡Ã‚Â¬Ãƒ¢€',
        status: 'Completed',
        completionTime: 'Logged by Doctor',
        patientFeedback: 'ÃƒÆ’Ã‚Â¢Ãƒ¢â€Å¡Ã‚Â¬Ãƒ¢€',
        doctorNote: note,
      };
      setCompletionRecords((prev) => [record, ...prev]);
      if (target) {
        addMedicalNote(patientId, 'Progress Note', note);
      }
    },
    [patients, addMedicalNote],
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, unread: false } : n)),
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const sendReminder = useCallback(
    (patientId: string, reminderType: string, message: string) => {
      const patient = patients.find((p) => p.id === patientId);
      const entry: ReminderLog = {
        id: `rem-${Date.now()}`,
        patientId,
        patientName: patient?.fullName ?? patientId,
        reminderType,
        message,
        sentAtLabel: 'Just now',
        deliveryStatus: 'Delivered',
      };
      setReminderLogs((prev) => [entry, ...prev]);
    },
    [patients],
  );

  const updateDoctorProfile = useCallback((patch: Partial<DoctorProfile>) => {
    setDoctorProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<DoctorPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const revokeOtherSessions = useCallback(() => {
    setSessions((prev) => prev.filter((s) => s.isCurrent));
  }, []);

  const patientIds = patients.map(p => p.id).sort().join(',');

  useEffect(() => {

    if (!doctorToken || !auth.isSignedIn) return;

    let active = true;
    let loading = false;

    const ids = patientIds.split(',').filter(Boolean);

    if (!ids.length) return;

    async function refreshProgress() {

      if (loading || !active) return;

      loading = true;

      try {

        const to = currentDate();
        const from = shiftDate(to, -29);

        const results = await Promise.all(
          ids.map(id =>
            getDoctorPatientProgress(
              id, from, to, doctorToken
            )
          )
        );

        if (!active) return;

        const records: CompletionRecord[] = [];
        const activities: ActivityFeedItem[] = [];

        for (const result of results) {

          const patientId = String(result.patient.id);

          for (const h of result.history) {

            if (h.status !== 'completed') continue;

            const id =
              `${patientId}:${h.scheduledDate}:${h.assignmentId}:${h.sessionNumber}`;

            records.push({
              id,
              patientId,
              date: h.scheduledDate,
              dateLabel: h.scheduledDate,
              exerciseName: h.exerciseTitle,
              prescribed: `${h.completedSets} sets / ${h.completedReps} completed reps`,
              duration: `${h.actualDurationSeconds} sec`,
              status: 'Completed',
              completionTime: h.completedAt || '',
              patientFeedback: h.patientFeedback || '',
              painScore: h.painLevel ?? undefined,
              doctorNote: ''
            });

            activities.push({
              id: String(h.progressId),
              patientId,
              patientName: result.patient.fullName,
              summary: 'completed an exercise',
              detail: h.exerciseTitle,
              timeLabel: h.completedAt
                ? new Date(h.completedAt).toLocaleString('en-IN')
                : h.scheduledDate,
              tone: 'teal'
            });

          }
        }

        records.sort((a, b) =>
          b.completionTime.localeCompare(a.completionTime)
        );

        setCompletionRecords(records);

        setActivityFeed(
          records.slice(0, 10).map(r => ({
            id: r.id,
            patientId: r.patientId,
            patientName:
              results.find(p =>
                String(p.patient.id) === r.patientId
              )?.patient.fullName || 'Patient',
            summary: 'completed an exercise',
            detail: r.exerciseName,
            timeLabel: r.completionTime
              ? new Date(r.completionTime).toLocaleString('en-IN')
              : r.date,
            tone: 'teal'
          }))
        );

        setPatients(previous =>
          previous.map(patient => {

            const result = results.find(
              r => String(r.patient.id) === patient.id
            );

            if (!result) return patient;

            const last = records.find(
              r => r.patientId === patient.id
            );

            return {
              ...patient,
              completionPercent:
                result.summary.completionPercentage,
              completionDelta: 'Last 30 days',
              lastActivityLabel: last
                ? last.completionTime
                  ? new Date(last.completionTime).toLocaleString('en-IN')
                  : last.date
                : 'No recorded activity',
              lastActivityDetail:
                last?.exerciseName || ''
            };

          })
        );

      } catch (error) {

        if (active) {
          console.warn('Progress refresh failed.', error);
        }

      } finally {

        loading = false;

      }
    }

    void refreshProgress();

    const timer = window.setInterval(
      refreshProgress,
      30000
    );

    return () => {

      active = false;
      window.clearInterval(timer);

    };

  }, [doctorToken, auth.isSignedIn, patientIds]);

  const weeklyBars = useMemo<WeeklyBarPoint[]>(() => {
    const monday = new Date();
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
    const done = new Set(completionRecords.filter(r => r.status === 'Completed').map(r => r.id));
    return ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day, i) => {
      const date = new Date(monday); date.setDate(date.getDate()+i);
      const key = date.toLocaleDateString('en-CA');
      const ids = treatmentPlans.filter(p=>p.status==='Active').flatMap(p=>(p.days[key]?.exercises??[]).flatMap(x=>Array.from({length: Math.max(1,x.sessionsPerDay)},(_,j)=>`${p.patientId}:${key}:${x.id}:${j+1}`)));
      return {day, percent: ids.length ? Math.round(ids.filter(id=>done.has(id)).length/ids.length*100) : 0, highlight: key===new Date().toLocaleDateString('en-CA')};
    });
  }, [completionRecords, treatmentPlans]);

  const value = useMemo<DoctorStoreValue>(
    () => ({
      auth,
      doctorToken,
      signInDemo,
      signOutDemo,
      doctorProfile,
      sessions,
      preferences,
      patients,
      exercises,
      treatmentPlans,
      completionRecords,
      notifications,
      reminderLogs,
      activityFeed,
      weeklyBars,
      patientAuth, patientSignIn, patientSignOut, patientChangePassword, demoCredentials, recordPatientCompletion,
      registerPatient,
      updatePatientDetails,
      addMedicalNote,
      addPatientDocument,
      addExercise,
      updateExercise,
      deleteExercise,
      saveTreatmentPlan,
      assignExercisesToPatient,
      removeAssignedExercise,
      addProgressNote,
      markNotificationRead,
      markAllNotificationsRead,
      sendReminder,
      updateDoctorProfile,
      updatePreferences,
      revokeOtherSessions,
    }),
    [
      auth,
      doctorToken,
      signInDemo,
      signOutDemo,
      doctorProfile,
      sessions,
      preferences,
      patients,
      exercises,
      treatmentPlans,
      completionRecords,
      notifications,
      reminderLogs,
      activityFeed,
      weeklyBars,
      patientAuth, patientSignIn, patientSignOut, patientChangePassword, demoCredentials, recordPatientCompletion,
      registerPatient,
      updatePatientDetails,
      addMedicalNote,
      addPatientDocument,
      addExercise,
      updateExercise,
      deleteExercise,
      saveTreatmentPlan,
      assignExercisesToPatient,
      removeAssignedExercise,
      addProgressNote,
      markNotificationRead,
      markAllNotificationsRead,
      sendReminder,
      updateDoctorProfile,
      updatePreferences,
      revokeOtherSessions,
    ],
  );

  return <DoctorStoreContext.Provider value={value}>{children}</DoctorStoreContext.Provider>;
};

export function useDoctorStore(): DoctorStoreValue {
  const ctx = useContext(DoctorStoreContext);
  if (!ctx) {
    throw new Error('useDoctorStore must be used inside DoctorStoreProvider');
  }
  return ctx;
}
