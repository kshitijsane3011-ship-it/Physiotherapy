import { PatientAuthProvider } from '@/context/PatientAuthContext';
import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { DoctorStoreProvider } from '@/context/DoctorStoreContext';
import { router } from './router';

export const App: React.FC = () => {
  return (
    <PatientAuthProvider><DoctorStoreProvider>
      <RouterProvider router={router} />
    </DoctorStoreProvider></PatientAuthProvider>
  );
};