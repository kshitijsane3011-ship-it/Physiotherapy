import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

const BASE = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).replace(/\/$/, '').replace(/\/api$/, '') + '/api/admin';

interface Doctor {
  id: number;
  fullName: string;
  email: string;
  mobileNumber: string | null;
  specialization: string | null;
  qualification: string | null;
  clinicName: string | null;
  isActive: number;
  patientCount: number;
}

interface Stats {
  totalDoctors: number;
  activeDoctors: number;
  inactiveDoctors: number;
  totalPatients: number;
  totalExercises: number;
}

const emptyForm = {
  fullName: '',
  email: '',
  password: '',
  mobileNumber: '',
  specialization: '',
  qualification: '',
  clinicName: ''
};

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-600';

const primary =
  'rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50';

const secondary =
  'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50';

export default function AdminPortal() {

  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [resetDoctor, setResetDoctor] = useState<Doctor | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function request(
    path: string,
    method = 'GET',
    body?: unknown,
    auth = token
  ) {

    const response = await fetch(BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: `Bearer ${auth}` } : {})
      },
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {})
    });

    const data = await response.json();

    if (!response.ok) {

      if (response.status === 401 && auth) {
        logout();
      }

      throw new Error(data.message || 'Request failed.');
    }

    return data;
  }

  function logout() {
    setToken('');
    setPassword('');
    setStats(null);
    setDoctors([]);
    setShowAdd(false);
    setResetDoctor(null);
    setNewPassword('');
    setForm(emptyForm);
    setMessage('');
    setError('');
  }

  async function load(auth = token) {

    const [dashboard, directory] = await Promise.all([
      request('/dashboard', 'GET', undefined, auth),
      request('/doctors', 'GET', undefined, auth)
    ]);

    setStats(dashboard);
    setDoctors(directory);
  }

  useEffect(() => {

    if (!token) return;

    const timer = window.setTimeout(() => {
      logout();
    }, 59 * 60 * 1000);

    return () => window.clearTimeout(timer);

  }, [token]);

  async function login(event: FormEvent) {

    event.preventDefault();
    setBusy(true);
    setError('');

    try {

      const data = await request(
        '/login',
        'POST',
        { email, password },
        ''
      );

      await load(data.token);
      setToken(data.token);
      setPassword('');

    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addDoctor(event: FormEvent) {

    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');

    try {

      await request('/doctors', 'POST', form);

      setForm(emptyForm);
      setShowAdd(false);
      setMessage('Doctor account created successfully.');
      await load();

    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleDoctor(doctor: Doctor) {

    const active = !doctor.isActive;

    if (!window.confirm(
      `${active ? 'Activate' : 'Deactivate'} ${doctor.fullName}?`
    )) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {

      await request(
        `/doctors/${doctor.id}/status`,
        'PATCH',
        { isActive: active }
      );

      setMessage(active
        ? 'Doctor activated.'
        : 'Doctor deactivated.');

      await load();

    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event: FormEvent) {

    event.preventDefault();

    if (!resetDoctor) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {

      await request(
        `/doctors/${resetDoctor.id}/password`,
        'PATCH',
        { password: newPassword }
      );

      setResetDoctor(null);
      setNewPassword('');
      setMessage('Doctor password updated.');

    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!token) {

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-5 text-slate-900">

        <form onSubmit={login}
          className="w-full max-w-md space-y-5 rounded-2xl border bg-white p-8 shadow-sm">

          <div className="text-center">
            <p className="font-semibold text-teal-700">
              PhysioApp
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Super Admin
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Authorized administrator access only
            </p>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">Email</span>
            <input type="email" required
              autoComplete="username"
              className={inputClass}
              value={email}
              onChange={e => setEmail(e.target.value)} />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium">Password</span>
            <input type="password" required
              autoComplete="current-password"
              className={inputClass}
              value={password}
              onChange={e => setPassword(e.target.value)} />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button disabled={busy}
            className={primary + ' w-full'}>
            {busy ? 'Signing in...' : 'Sign In'}
          </button>

        </form>
      </main>
    );
  }

  const filtered = doctors.filter(d =>
    `${d.fullName} ${d.email} ${d.specialization || ''}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const cards = [
    ['Total Doctors', stats?.totalDoctors],
    ['Active Doctors', stats?.activeDoctors],
    ['Inactive Doctors', stats?.inactiveDoctors],
    ['Total Patients', stats?.totalPatients],
    ['Total Exercises', stats?.totalExercises]
  ];

  return (

    <main className="min-h-screen bg-slate-100 text-slate-900">

      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-6 py-5">

        <div>
          <h1 className="text-xl font-bold text-teal-800">
            PhysioApp Admin
          </h1>
          <p className="text-xs text-slate-500">
            Administration Console
          </p>
        </div>

        <button className={secondary} onClick={logout}>
          Logout
        </button>

      </header>

      <div className="mx-auto max-w-7xl space-y-6 p-5 md:p-8">

        <div>
          <h2 className="text-2xl font-bold">
            Dashboard Overview
          </h2>
          <p className="text-sm text-slate-500">
            Manage doctors and monitor platform activity.
          </p>
        </div>

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">

          {cards.map(([label, value]) => (

            <article key={label}
              className="rounded-xl border bg-white p-5 shadow-sm">

              <p className="text-sm text-slate-500">{label}</p>

              <p className="mt-2 text-3xl font-bold text-teal-800">
                {value ?? 0}
              </p>

            </article>

          ))}

        </section>

        {error && (
          <p role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {message && (
          <p role="status"
            className="rounded-lg border bg-white p-4 text-teal-800">
            {message}
          </p>
        )}

        <section className="space-y-5 rounded-xl border bg-white p-5">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <h2 className="text-xl font-bold">
              Doctor Management
            </h2>

            <button className={primary}
              disabled={busy}
              onClick={() => setShowAdd(!showAdd)}>
              {showAdd ? 'Close Form' : '+ Add Doctor'}
            </button>

          </div>

          {showAdd && (

            <form onSubmit={addDoctor}
              className="grid gap-4 rounded-xl border bg-slate-50 p-5 md:grid-cols-2">

              {Object.entries(form).map(([key, value]) => (

                <label key={key} className="space-y-2">

                  <span className="text-sm font-medium capitalize">
                    {key.replace(/([A-Z])/g, ' $1')}
                  </span>

                  <input
                    className={inputClass}
                    value={value}
                    type={key === 'password'
                      ? 'password'
                      : key === 'email' ? 'email' : 'text'}
                    required={['fullName', 'email', 'password'].includes(key)}
                    minLength={key === 'password' ? 12 : undefined}
                    autoComplete={key === 'password' ? 'new-password' : 'off'}
                    onChange={e => setForm(old => ({
                      ...old,
                      [key]: e.target.value
                    }))} />

                </label>

              ))}

              <button disabled={busy}
                className={primary}>
                Create Doctor
              </button>

            </form>

          )}

          <input
            className={inputClass}
            placeholder="Search doctor by name, email or specialization..."
            value={search}
            onChange={e => setSearch(e.target.value)} />

          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="border-b bg-slate-50 text-slate-500">
                <tr>
                  {['Doctor', 'Specialization', 'Patients',
                    'Status', 'Actions'].map(label => (
                    <th key={label} className="p-4">{label}</th>
                  ))}
                </tr>
              </thead>

              <tbody>

                {filtered.map(doctor => (

                  <tr key={doctor.id} className="border-b">

                    <td className="p-4">
                      <p className="font-semibold">
                        {doctor.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {doctor.email}
                      </p>
                    </td>

                    <td className="p-4">
                      {doctor.specialization || '-'}
                    </td>

                    <td className="p-4">
                      {doctor.patientCount}
                    </td>

                    <td className="p-4">
                      <span className={
                        'rounded-full px-3 py-1 text-xs font-semibold ' +
                        (doctor.isActive
                          ? 'bg-teal-50 text-teal-800'
                          : 'bg-red-50 text-red-700')
                      }>
                        {doctor.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">

                        <button className={secondary}
                          disabled={busy}
                          onClick={() => {
                            setResetDoctor(doctor);
                            setNewPassword('');
                          }}>
                          Reset Password
                        </button>

                        <button className={secondary}
                          disabled={busy}
                          onClick={() => toggleDoctor(doctor)}>
                          {doctor.isActive ? 'Deactivate' : 'Activate'}
                        </button>

                      </div>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {!filtered.length && (
              <p className="p-5 text-center text-slate-500">
                No doctors found.
              </p>
            )}

          </div>

        </section>

        {resetDoctor && (

          <form onSubmit={resetPassword}
            className="space-y-4 rounded-xl border bg-white p-6">

            <h3 className="font-bold">
              Reset password: {resetDoctor.fullName}
            </h3>

            <input type="password" required minLength={12}
              autoComplete="new-password"
              className={inputClass}
              placeholder="New password (minimum 12 characters)"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)} />

            <div className="flex gap-3">

              <button className={primary} disabled={busy}>
                Update Password
              </button>

              <button type="button" className={secondary}
                onClick={() => {
                  setResetDoctor(null);
                  setNewPassword('');
                }}>
                Cancel
              </button>

            </div>

          </form>

        )}

      </div>

    </main>
  );
}
