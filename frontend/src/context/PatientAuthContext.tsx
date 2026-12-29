import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode
} from 'react';

import {
  loginPatient,
  changePatientPassword,
  refreshPatientSession,
  logoutPatientSession,
  type PatientAccount,
  type PatientSessionResponse
} from '@/services/patientService';

import {
  saveRefreshToken,
  getRefreshToken,
  clearRefreshToken
} from '@/services/secureSessionService';

interface PatientAuthValue {
  patient: PatientAccount | null;
  token: string;
  mustChangePassword: boolean;
  initializing: boolean;
  sessionError: string;
  retrySession: () => Promise<void>;
  signIn: (
    mobile: string,
    password: string
  ) => Promise<boolean>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
}

const PatientAuthContext =
  createContext<PatientAuthValue | null>(null);

function tokenExpiry(token: string): number {

  try {

    const encoded = token.split('.')[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const payload = JSON.parse(atob(encoded));

    return Number(payload.exp) * 1000;

  } catch {

    return 0;

  }
}

export function PatientAuthProvider({
  children
}: {
  children: ReactNode
}) {

  const [patient, setPatient] =
    useState<PatientAccount | null>(null);

  const [token, setToken] = useState('');

  const [mustChangePassword, setMustChangePassword] =
    useState(false);

  const [initializing, setInitializing] =
    useState(true);

  const [sessionError, setSessionError] =
    useState('');

  const pending = useRef<Promise<void> | null>(null);

  const loggingOut = useRef(false);

  const refreshTokenRef = useRef('');

  const clearState = useCallback(() => {

    setPatient(null);
    setToken('');
    setMustChangePassword(false);

  }, []);

  const applySession = useCallback(async (
    result: PatientSessionResponse
  ) => {

    if (!result.success || !result.accessToken) {
      throw new Error('Invalid session response.');
    }

    if (!result.mustChangePassword) {

      if (!result.refreshToken) {
        throw new Error('Refresh token missing.');
      }

      refreshTokenRef.current = result.refreshToken;

      await saveRefreshToken(result.refreshToken);

    } else {

      refreshTokenRef.current = '';

      await clearRefreshToken();

    }

    setPatient(result.patient);
    setToken(result.accessToken);

    setMustChangePassword(
      result.mustChangePassword
    );

    setSessionError('');

  }, []);

  const retrySession = useCallback(async () => {

    if (loggingOut.current) return;

    if (pending.current) {
      return pending.current;
    }

    const task = async () => {

      try {

        const savedToken =
          refreshTokenRef.current ||
          await getRefreshToken();

        if (!savedToken) {

          clearState();
          setSessionError('');
          return;

        }

        const result = await refreshPatientSession(
          savedToken
        );

        await applySession(result);

      } catch (err) {

        const message = err instanceof Error
          ? err.message
          : 'Session renewal unavailable.';

        if (
          /session expired|invalid refresh token/i
            .test(message)
        ) {

          await clearRefreshToken();

          refreshTokenRef.current = '';

          clearState();
          setSessionError('');

        } else {

          setSessionError(
            'Unable to restore session. Check connection and retry.'
          );

        }

      } finally {

        setInitializing(false);

      }
    };

    const operation = task();

    pending.current = operation;

    try {

      await operation;

    } finally {

      pending.current = null;

    }

  }, [applySession, clearState]);

  useEffect(() => {

    void retrySession();

  }, [retrySession]);

  useEffect(() => {

    if (!token) return;

    const expiresAt = tokenExpiry(token);

    if (!Number.isFinite(expiresAt) ||
        expiresAt <= 0) {

      clearState();
      return;

    }

    if (mustChangePassword) {

      const timeout = window.setTimeout(
        clearState,
        Math.max(0, expiresAt - Date.now())
      );

      return () => window.clearTimeout(timeout);

    }

    const checkSession = () => {

      const remaining = expiresAt - Date.now();

      if (remaining <= 60000) {

        if (remaining <= 0) {
          clearState();
        }

        void retrySession();

      }

    };

    const timer = window.setInterval(
      checkSession,
      15000
    );

    window.addEventListener(
      'online',
      checkSession
    );

    document.addEventListener(
      'visibilitychange',
      checkSession
    );

    checkSession();

    return () => {

      window.clearInterval(timer);

      window.removeEventListener(
        'online',
        checkSession
      );

      document.removeEventListener(
        'visibilitychange',
        checkSession
      );

    };

  }, [
    token,
    mustChangePassword,
    retrySession,
    clearState
  ]);

  useEffect(() => {

    function recoverSessionOnConnection() {

      if (initializing || loggingOut.current) return;

      if (
        refreshTokenRef.current &&
        (
          !token ||
          tokenExpiry(token) <= Date.now() + 60000 ||
          sessionError
        )
      ) {
        void retrySession();
      }

    }

    function recoverOnResume() {

      if (!document.hidden) {
        recoverSessionOnConnection();
      }

    }

    window.addEventListener(
      'online',
      recoverSessionOnConnection
    );

    document.addEventListener(
      'visibilitychange',
      recoverOnResume
    );

    return () => {

      window.removeEventListener(
        'online',
        recoverSessionOnConnection
      );

      document.removeEventListener(
        'visibilitychange',
        recoverOnResume
      );

    };

  }, [
    token,
    initializing,
    sessionError,
    retrySession
  ]);

  const signOut = useCallback(async () => {

    if (loggingOut.current) return;

    loggingOut.current = true;

    try {

      if (pending.current) {
        await pending.current;
      }

      const savedToken =
        refreshTokenRef.current ||
        await getRefreshToken();

      if (savedToken) {

        try {

          await logoutPatientSession(savedToken);

        } catch {

          console.warn(
            'Server logout could not be confirmed.'
          );

        }

      }

      await clearRefreshToken();

      refreshTokenRef.current = '';

      clearState();

      setSessionError('');

    } finally {

      loggingOut.current = false;

    }

  }, [clearState]);

  const signIn = useCallback(async (
    mobile: string,
    password: string
  ) => {

    await signOut();

    const result = await loginPatient(
      mobile,
      password
    );

    await applySession(result);

    return result.mustChangePassword;

  }, [signOut, applySession]);

  const changePassword = useCallback(async (
    currentPassword: string,
    newPassword: string
  ) => {

    if (!token || !mustChangePassword) {
      throw new Error('Please login again.');
    }

    await changePatientPassword(
      currentPassword,
      newPassword,
      token
    );

    await signOut();

  }, [token, mustChangePassword, signOut]);

  return (

    <PatientAuthContext.Provider value={{
      patient,
      token,
      mustChangePassword,
      initializing,
      sessionError,
      retrySession,
      signIn,
      changePassword,
      signOut
    }}>

      {children}

    </PatientAuthContext.Provider>

  );
}

export function usePatientAuth() {

  const context = useContext(
    PatientAuthContext
  );

  if (!context) {
    throw new Error(
      'PatientAuthProvider is missing.'
    );
  }

  return context;

}
