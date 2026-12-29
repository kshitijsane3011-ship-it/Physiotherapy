import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { DoctorLoginPage } from '@/pages/doctor/DoctorLoginPage';
import { DoctorDashboardPage } from '@/pages/doctor/DoctorDashboardPage';
import { DoctorForgotPasswordPage } from '@/pages/doctor/DoctorForgotPasswordPage';
import { PatientsDirectoryPage, PatientRegistrationPage, PatientProfilePage, ExerciseLibraryPage, ExerciseUploadPage, ExerciseAssignmentPage, TreatmentPlannerPage, PatientProgressPage, NotificationsPage, DoctorSettingsPage } from '@/pages/doctor/DoctorWorkspacePages';
import { PatientLogin, PatientFirstLogin, PatientForgot, PatientOTP, PatientReset, PatientDashboard, PatientSchedule, PatientProgress, PatientProfile, PatientPlayer, PatientCompletion } from '@/pages/patient/PatientPages';



export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to={Capacitor.isNativePlatform() ? "/login" : "/doctor/login"} replace />,
  },

  { path: '/login', element: <PatientLogin /> },
  { path: '/first-login', element: <PatientFirstLogin /> },
  { path: '/forgot-password', element: <PatientForgot /> },
  { path: '/otp-verification', element: <PatientOTP /> },
  { path: '/reset-password', element: <PatientReset /> },
  { path: '/patient/dashboard', element: <PatientDashboard /> },
  { path: '/patient/schedule', element: <PatientSchedule /> },
  { path: '/patient/progress', element: <PatientProgress /> },
  { path: '/patient/profile', element: <PatientProfile /> },
  { path: '/patient/session', element: <PatientPlayer /> },
  { path: '/patient/session/complete', element: <PatientCompletion /> },

  { path: '/doctor/login', element: <DoctorLoginPage /> },
  { path: '/doctor/forgot-password', element: <DoctorForgotPasswordPage /> },
  { path: '/doctor/dashboard', element: <DoctorDashboardPage /> },
  { path: '/doctor/patients', element: <PatientsDirectoryPage /> },
  { path: '/doctor/patients/new', element: <PatientRegistrationPage /> },
  { path: '/doctor/patients/:patientId', element: <PatientProfilePage /> },
  { path: '/doctor/exercise-library', element: <ExerciseLibraryPage /> },
  { path: '/doctor/exercise-upload', element: <ExerciseUploadPage /> },
  { path: '/doctor/exercise-assignment', element: <ExerciseAssignmentPage /> },
  { path: '/doctor/treatment-planner', element: <TreatmentPlannerPage /> },
  { path: '/doctor/patient-progress', element: <PatientProgressPage /> },
  { path: '/doctor/notifications-settings', element: <NotificationsPage /> },
  { path: '/doctor/settings', element: <DoctorSettingsPage /> },

  // Fallback redirect
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
