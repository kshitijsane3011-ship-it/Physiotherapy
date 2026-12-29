import AdminPortal from './pages/admin/AdminPortal';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@/app/App';
import '@/styles/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {window.location.pathname.startsWith('/admin/') || window.location.pathname === '/admin' ? <AdminPortal /> : <App />}
  </React.StrictMode>,
);
