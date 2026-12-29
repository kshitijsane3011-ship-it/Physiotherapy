export type BodyCategory =
  | 'Neck'
  | 'Shoulder'
  | 'Upper Back'
  | 'Lower Back'
  | 'Hip'
  | 'Knee'
  | 'Elbow'
  | 'Wrist'
  | 'Ankle'
  | 'Full Body';

export type ExerciseType = 'Stretching' | 'Strengthening' | 'Mobility' | 'Balance';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type PatientStatus = 'Active' | 'Needs Attention' | 'Draft';

export type CompletionStatus = 'Completed' | 'Pending' | 'Missed' | 'Rest Day';

export interface DoctorProfile {
  id: string;
  name: string;
  email: string;
  mobile: string;
  qualification: string;
  specialization: string;
  clinicName: string;
  roleTitle: string;
  avatarUrl?: string;
}

export interface DoctorSessionInfo {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface DoctorPreferences {
  twoFactorEnabled: boolean;
  notifyExerciseCompleted: boolean;
  notifyMissedExercise: boolean;
  notifyPatientActivity: boolean;
  notifyPlanUpdates: boolean;
  notifyDailySummary: boolean;
  language: string;
  timeZone: string;
  dateFormat: string;
}

export interface MedicalTimelineEvent {
  id: string;
  date: string;
  title: string;
  summary: string;
  tone: 'secondary' | 'primary' | 'neutral';
}

export interface PatientDocument {
  id: string;
  fileName: string;
  uploadedAt: string;
  fileSize: string;
  kind: 'imaging' | 'notes' | 'prescription';
}

export interface PatientRecord {
  id: string;
  fullName: string;
  initials: string;
  avatarTone: 'navy' | 'teal' | 'warning';
  age: number;
  dob: string;
  gender: string;
  mobile: string;
  email?: string;
  address?: string;
  treatmentCategory: string;
  assignedPlanName: string | null;
  status: PatientStatus;
  completionPercent: number;
  completionDelta: string;
  lastActivityLabel: string;
  lastActivityDetail: string;
  registeredAt: string;
  chiefComplaint: string;
  primaryDiagnosis: string;
  treatmentStartDate: string;
  existingConditions: string;
  previousSurgeries: string;
  currentMedications: string;
  clinicalNotes: string;
  medicalHistorySummary: string;
  timeline: MedicalTimelineEvent[];
  documents: PatientDocument[];
}

export interface ExerciseItem {
  id: string;
  name: string;
  category: BodyCategory;
  exerciseType: ExerciseType;
  difficulty: DifficultyLevel;
  description: string;
  sets: number;
  reps: number;
  durationMinutes: number;
  durationSeconds: number;
  restSeconds: number;
  instructions: string[];
  precautions: string;
  therapistNotes: string;
  videoUrl?: string;
  videoFileName?: string;
  videoFileSizeLabel?: string;
  thumbnailUrl?: string;
  isDraft: boolean;
  createdAt: string;
}

export interface ScheduledExerciseItem {
  id: string;
  exerciseId: string;
  exerciseName: string;
  category: BodyCategory;
  thumbnailUrl?: string;
  sets: number;
  reps: number;
  durationMinutes: number;
  restSeconds: number;
  sessionsPerDay: number;
  doctorNotes: string;
  status: 'Completed Today' | 'Pending Today';
}

export interface DaySchedule {
  date: string;
  label: string;
  isRestDay: boolean;
  exercises: ScheduledExerciseItem[];
}

export interface TreatmentPlan {
  id: string;
  patientId: string;
  name: string;
  category: BodyCategory;
  cadence: 'Daily' | 'Weekly' | 'Monthly';
  startDate: string;
  endDate: string;
  durationLabel: string;
  objectives: string;
  instructions: string;
  status: 'Active' | 'Draft';
  days: Record<string, DaySchedule>;
}

export interface CompletionRecord {
  id: string;
  patientId: string;
  date: string;
  dateLabel: string;
  exerciseName: string;
  prescribed: string;
  duration: string;
  status: CompletionStatus;
  completionTime: string;
  patientFeedback: string;
  painScore?: number;
  doctorNote: string;
}

export interface DoctorNotification {
  id: string;
  type: 'completed' | 'missed' | 'activity' | 'treatment';
  label: string;
  patientName: string;
  patientId: string;
  message: string;
  timeLabel: string;
  unread: boolean;
}

export interface ReminderLog {
  id: string;
  patientId: string;
  patientName: string;
  reminderType: string;
  message: string;
  sentAtLabel: string;
  deliveryStatus: 'Delivered';
}

export interface ActivityFeedItem {
  id: string;
  patientId: string;
  patientName: string;
  summary: string;
  detail: string;
  timeLabel: string;
  tone: 'teal' | 'navy' | 'warning';
}

export interface WeeklyBarPoint {
  day: string;
  percent: number;
  highlight?: boolean;
}

export interface PatientRegistrationInput {
  fullName: string;
  gender: string;
  dob: string;
  age: number;
  mobile: string;
  email?: string;
  address?: string;
  treatmentCategory: string;
  treatmentStartDate: string;
  chiefComplaint: string;
  medicalHistorySummary?: string;
  existingConditions?: string;
  previousSurgeries?: string;
  clinicalNotes?: string;
}
