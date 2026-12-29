import { ExerciseSessionPlayer } from '@/components/shared/ExerciseSessionPlayer';
import {
  useEffect,
  useState,
  type ReactNode,
  type FormEvent
} from 'react';

import {
  Link,
  Navigate,
  useNavigate, useSearchParams
} from 'react-router-dom';

import { PatientShell } from '@/components/layout/PatientShell';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { usePatientAuth } from '@/context/PatientAuthContext';
import {
  getPatientSchedule,
  type PatientScheduleResponse,
  type PatientExercise
} from '@/services/patientService';

import {
  currentDate,
  shiftDate
} from '@/services/progressService';

import { fetchProtectedMedia } from '@/services/api';

import hero from '@/assets/images/patient-login-hero.png';
import fallback from '@/assets/images/fallback-exercise.svg';

const btn =
  'inline-flex items-center justify-center rounded-xl bg-light-primary text-light-on-primary px-4 py-3 font-semibold disabled:opacity-50';

const alt =
  'inline-flex items-center justify-center rounded-xl border border-light-outline-variant px-4 py-3 font-semibold text-light-primary';

const input =
  'w-full mt-1 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest px-3 py-3 text-light-on-surface';

function Panel({
  children,
  title
}: {
  children: ReactNode;
  title?: string;
}) {
  return (
    <section className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-4 space-y-3">
      {title && (
        <h2 className="text-lg font-semibold text-light-primary">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return message
    ? <p role="alert" className="text-red-600 text-sm">{message}</p>
    : null;
}

function AuthFrame({
  title,
  children,
  showHero = false
}: {
  title: string;
  children: ReactNode;
  showHero?: boolean;
}) {
  return (
    <div
      data-portal="patient"
      className="min-h-screen flex justify-center bg-light-surface"
    >
      <main className="w-full max-w-[440px] p-6 safe-top safe-bottom space-y-6">
        <BrandLogo />

        {showHero && (
          <img
            src={hero}
            alt=""
            className="w-full h-40 object-cover rounded-2xl"
          />
        )}

        <h1 className="text-2xl font-bold text-light-primary">
          {title}
        </h1>

        {children}
      </main>
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {

  const [show, setShow] = useState(false);

  return (
    <label className="block font-medium">

      {label}

      <div className="relative">

        <input
          className={`${input} pr-16`}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          required
        />

        <button
          type="button"
          className="absolute right-3 top-4 text-sm"
          onClick={() => setShow(v => !v)}
        >
          {show ? 'Hide' : 'Show'}
        </button>

      </div>

    </label>
  );
}

function Guard({ children }: { children: ReactNode }) {

  const {
    patient,
    token,
    mustChangePassword,
    initializing,
    sessionError,
    retrySession
  } = usePatientAuth();

  if (initializing || sessionError) {
    return (
      <AuthFrame title="PhysioApp">
        <Panel>
          <p role="status">
            {initializing
              ? 'Restoring your session...'
              : sessionError}
          </p>

          {!initializing && (
            <button
              className={btn}
              onClick={() => void retrySession()}
            >
              Retry Connection
            </button>
          )}
        </Panel>
      </AuthFrame>
    );
  }

  if (!patient || !token) {
    return <Navigate to="/login" replace />;
  }

  if (mustChangePassword) {
    return <Navigate to="/first-login" replace />;
  }

  return <>{children}</>;
}

export function PatientLogin() {

  const auth = usePatientAuth();
  const nav = useNavigate();

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (auth.initializing || auth.sessionError) {
    return (
      <AuthFrame title="PhysioApp">
        <Panel>
          <p role="status">
            {auth.initializing
              ? 'Restoring your session...'
              : auth.sessionError}
          </p>

          {!auth.initializing && (
            <button
              className={`${btn} w-full`}
              onClick={() => void auth.retrySession()}
            >
              Retry Connection
            </button>
          )}
        </Panel>
      </AuthFrame>
    );
  }

  if (auth.patient && auth.token) {
    return (
      <Navigate
        to={auth.mustChangePassword
          ? '/first-login'
          : '/patient/dashboard'}
        replace
      />
    );
  }

  async function submit(e: FormEvent) {

    e.preventDefault();

    if (busy) return;

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Enter a valid mobile number.');
      return;
    }

    setBusy(true);
    setError('');

    try {

      const firstLogin = await auth.signIn(
        mobile,
        password
      );

      nav(
        firstLogin
          ? '/first-login'
          : '/patient/dashboard',
        { replace: true }
      );

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Login failed.'
      );

    } finally {
      setBusy(false);
    }
  }

  return (

    <AuthFrame title="Welcome to PhysioApp" showHero>

      <form className="space-y-4" onSubmit={submit}>

        <label className="block font-medium">

          Mobile Number

          <input
            className={input}
            type="tel"
            inputMode="numeric"
            autoComplete="username"
            value={mobile}
            onChange={e =>
              setMobile(
                e.target.value.replace(/\D/g, '').slice(0, 10)
              )
            }
            placeholder="10-digit mobile number"
            required
          />

        </label>

        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
        />

        <ErrorMessage message={error} />

        <button
          className={`${btn} w-full`}
          disabled={busy}
        >
          {busy ? 'Signing in...' : 'Sign In'}
        </button>

        <Link
          to="/forgot-password"
          className="block text-center text-light-secondary"
        >
          Forgot Password?
        </Link>

      </form>

    </AuthFrame>
  );
}

export function PatientFirstLogin() {

  const auth = usePatientAuth();
  const nav = useNavigate();

  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!auth.patient || !auth.token) {
    return <Navigate to="/login" replace />;
  }

  if (!auth.mustChangePassword) {
    return <Navigate to="/patient/dashboard" replace />;
  }

  async function submit(e: FormEvent) {

    e.preventDefault();

    if (busy) return;

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      setError(
        'Use 8 or more characters with uppercase, lowercase, number and special character.'
      );
      return;
    }

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    setError('');

    try {

      await auth.changePassword(current, password);

      window.alert(
        'Password changed successfully. Sign in with your new password.'
      );

      nav('/login', { replace: true });

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Password change failed.'
      );

    } finally {
      setBusy(false);
    }
  }

  return (

    <AuthFrame title="Set Your Password">

      <form onSubmit={submit} className="space-y-4">

        <PasswordField
          label="Temporary Password"
          value={current}
          onChange={setCurrent}
        />

        <PasswordField
          label="New Password"
          value={password}
          onChange={setPassword}
        />

        <PasswordField
          label="Confirm Password"
          value={confirm}
          onChange={setConfirm}
        />

        <ErrorMessage message={error} />

        <button className={`${btn} w-full`} disabled={busy}>
          {busy ? 'Saving...' : 'Change Password'}
        </button>

        <button
          type="button"
          className={`${alt} w-full`}
          onClick={() => {
            auth.signOut();
            nav('/login', { replace: true });
          }}
        >
          Back to Login
        </button>

      </form>

    </AuthFrame>

  );
}

export function PatientForgot() {
  return (
    <AuthFrame title="Forgot Password?">
      <Panel>
        <p>
          Password recovery is not available yet.
          Contact your physiotherapist for account assistance.
        </p>
      </Panel>
      <Link className={`${btn} w-full`} to="/login">
        Back to Login
      </Link>
    </AuthFrame>
  );
}

export function PatientOTP() {
  return <Navigate to="/forgot-password" replace />;
}

export function PatientReset() {
  return <Navigate to="/forgot-password" replace />;
}

function useSchedule(date: string) {

  const { token, mustChangePassword } = usePatientAuth();

  const [data, setData] =
    useState<PatientScheduleResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {

    let active = true;

    setData(null);
    setError('');
    setLoading(false);

    if (!token || mustChangePassword || !date) return;

    setLoading(true);

    getPatientSchedule(date, token)
      .then(result => {
        if (active) setData(result);
      })
      .catch(err => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load exercises.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };

  }, [date, token, mustChangePassword, refresh]);

  return {
    data,
    loading,
    error,
    reload: () => setRefresh(n => n + 1)
  };
}

function ExerciseThumbnail({
  endpoint
}: {
  endpoint: string;
}) {

  const { token } = usePatientAuth();

  const [source, setSource] = useState('');

  useEffect(() => {

    let active = true;
    let objectUrl = '';

    setSource('');

    if (!token || !endpoint) return;

    fetchProtectedMedia(endpoint, token)
      .then(url => {

        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }

        objectUrl = url;
        setSource(url);

      })
      .catch(() => {});

    return () => {

      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

  }, [endpoint, token]);

  return (
    <img
      className="w-20 h-20 object-cover rounded-xl bg-light-surface-container"
      src={source || fallback}
      alt=""
    />
  );
}

function ExerciseTile({
  exercise,
  date
}: {
  exercise: PatientExercise;
  date: string;
}) {

  const query = new URLSearchParams({
    assignmentId: String(exercise.assignmentId),
    date
  });

  return (

    <article className="rounded-xl border border-light-outline-variant p-3 space-y-3">

      <div className="flex items-center gap-3">

        <ExerciseThumbnail endpoint={exercise.thumbnailUrl} />

        <div className="flex-1">

          <h3 className="font-semibold text-light-primary">
            {exercise.title}
          </h3>

          <p className="text-sm">
            {exercise.sets} sets
            {exercise.reps ? ` / ${exercise.reps} reps` : ''}
          </p>

          {exercise.durationSeconds && (
            <p className="text-sm">
              {exercise.durationSeconds} sec per set
            </p>
          )}

          <p className="text-xs">
            Sessions: {exercise.completedSessions}/{exercise.sessionsPerDay}
          </p>

        </div>

      </div>

      {exercise.isCompleted ? (

        <p className="font-semibold text-center text-light-secondary">
          Completed
        </p>

      ) : date > currentDate() ? (

        <p className="text-sm text-center">
          Upcoming
        </p>

      ) : (

        <Link
          to={`/patient/session?${query}`}
          className={`${btn} w-full`}
        >
          Start Exercise
        </Link>

      )}

    </article>

  );
}

function ExerciseList({ date }: { date: string }) {

  const { data, loading, error, reload } = useSchedule(date);

  return (

    <>

      {loading && <p>Loading exercises...</p>}

      <ErrorMessage message={error} />

      {error && (
        <button className={alt} onClick={reload}>
          Retry
        </button>
      )}

      {data && (

        <>

          <Panel title="Progress">

            <p className="text-3xl font-bold text-light-primary">

              {data.completedExercises}/{data.totalExercises}

            </p>

            <p className="text-sm">Exercises completed</p>

            <div className="h-3 rounded-full bg-light-surface-container-high overflow-hidden">

              <div
                className="h-full bg-light-secondary rounded-full"
                style={{
                  width: `${Math.max(0, Math.min(
                    100,
                    data.completionPercentage
                  ))}%`
                }}
              />

            </div>

          </Panel>

          <Panel title="Assigned Exercises">

            {!data.exercises.length && (
              <p>No exercises assigned for this date.</p>
            )}

            {data.exercises.map(exercise => (

              <ExerciseTile
                key={exercise.assignmentId}
                exercise={exercise}
                date={date}
              />

            ))}

          </Panel>

        </>

      )}

    </>

  );
}

export function PatientDashboard() {

  const { patient } = usePatientAuth();

  return (

    <Guard>

      <PatientShell>

        <div>

          <h1 className="text-2xl font-bold text-light-primary">
            Hello, {patient?.fullName.split(' ')[0]}
          </h1>

          <p className="text-light-on-surface-variant">
            Today's Exercises
          </p>

        </div>

        <ExerciseList date={currentDate()} />

      </PatientShell>

    </Guard>

  );
}

export function PatientSchedule() {

  const [date, setDate] = useState(currentDate());

  return (

    <Guard>

      <PatientShell title="Schedule">

        <div className="flex gap-2 items-center">

          <button
            className={alt}
            onClick={() => setDate(d => shiftDate(d, -1))}
          >
            Prev
          </button>

          <input
            className={input}
            type="date"
            value={date}
            onChange={e => {
              if (e.target.value) setDate(e.target.value);
            }}
          />

          <button
            className={alt}
            onClick={() => setDate(d => shiftDate(d, 1))}
          >
            Next
          </button>

        </div>

        <button
          className={alt}
          onClick={() => setDate(currentDate())}
        >
          Today
        </button>

        <ExerciseList date={date} />

      </PatientShell>

    </Guard>

  );
}

export function PatientProgress() {

  const { token } = usePatientAuth();

  const [period, setPeriod] = useState(7);

  const [stats, setStats] = useState<{
    assigned: number;
    completed: number;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {

    let active = true;

    setStats(null);
    setError('');

    if (!token) return;

    setLoading(true);

    const dates = Array.from(
      { length: period },
      (_, i) => shiftDate(currentDate(), i - period + 1)
    );

    async function load() {

      let assigned = 0;
      let completed = 0;

      for (const date of dates) {

        if (!active) return;

        const result = await getPatientSchedule(date, token);

        assigned += Number(result.totalExercises);
        completed += Number(result.completedExercises);
      }

      if (active) {
        setStats({ assigned, completed });
      }
    }

    load()
      .catch(err => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load progress.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };

  }, [token, period]);

  const percent = stats?.assigned
    ? Math.round(stats.completed / stats.assigned * 100)
    : 0;

  return (

    <Guard>

      <PatientShell title="Progress">

        <div className="grid grid-cols-2 gap-2">

          <button
            className={period === 7 ? btn : alt}
            onClick={() => setPeriod(7)}
          >
            Weekly
          </button>

          <button
            className={period === 30 ? btn : alt}
            onClick={() => setPeriod(30)}
          >
            Monthly
          </button>

        </div>

        {loading && <p>Loading progress...</p>}

        <ErrorMessage message={error} />

        {stats && (

          <Panel title="Exercise Completion">

            <p className="text-4xl font-bold text-light-primary">
              {percent}%
            </p>

            <p>
              {stats.completed} of {stats.assigned} exercises completed
            </p>

            <div className="h-3 rounded-full bg-light-surface-container-high overflow-hidden">

              <div
                className="h-full bg-light-secondary"
                style={{ width: `${percent}%` }}
              />

            </div>

          </Panel>

        )}

      </PatientShell>

    </Guard>

  );
}

export function PatientProfile() {

  const { patient, signOut } = usePatientAuth();

  const nav = useNavigate();

  return (

    <Guard>

      <PatientShell title="Profile">

        <Panel>

          <div className="w-16 h-16 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center text-2xl">

            {patient?.fullName.charAt(0)}

          </div>

          <h2 className="text-xl font-semibold">
            {patient?.fullName}
          </h2>

          <p>{patient?.patientCode}</p>

          <p>{patient?.mobileNumber}</p>

        </Panel>

        <button
          className={`${btn} w-full`}
          onClick={async () => {
            try {
              await signOut();
              nav('/login', { replace: true });
            } catch {
              window.alert('Logout failed. Please try again.');
            }
          }}
        >
          Logout
        </button>

      </PatientShell>

    </Guard>

  );
}

export function PatientPlayer() {

  const { token } = usePatientAuth();

  const [params] = useSearchParams();

  const nav = useNavigate();

  const date = params.get('date') || currentDate();

  const assignmentId = Number(
    params.get('assignmentId')
  );

  const { data, loading, error, reload } =
    useSchedule(date);

  const exercise = data?.exercises.find(
    item => Number(item.assignmentId) === assignmentId
  );

  return (

    <Guard>

      <PatientShell title="Exercise" hideBottomNav>

        <Link
          className={alt}
          to="/patient/dashboard"
        >
          Back to Exercises
        </Link>

        {loading && <p>Loading exercise...</p>}

        <ErrorMessage message={error} />

        {error && (
          <button className={alt} onClick={reload}>
            Retry
          </button>
        )}

        {!loading && data && !exercise && (

          <Panel>
            <p>Exercise not found.</p>
          </Panel>

        )}

        {exercise && date > currentDate() && (

          <Panel>
            <p>This exercise is scheduled for a future date.</p>
          </Panel>

        )}

        {exercise &&
         exercise.isCompleted &&
         date <= currentDate() && (

          <Panel title="Exercise Completed">
            <p>All sessions are already recorded.</p>
          </Panel>

        )}

        {exercise &&
         !exercise.isCompleted &&
         date <= currentDate() && (

          <ExerciseSessionPlayer
            key={`${token}:${exercise.assignmentId}`}
            exercise={exercise}
            token={token}
            onSaved={() => {
              nav('/patient/dashboard', {
                replace: true
              });
            }}
          />

        )}

      </PatientShell>

    </Guard>

  );

}
export function PatientCompletion() {

  return <Navigate to="/patient/dashboard" replace />;

}
