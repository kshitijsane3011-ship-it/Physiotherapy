import {
  Capacitor,
  registerPlugin
} from '@capacitor/core';

interface SecureSessionPlugin {
  saveToken(options: {
    token: string;
  }): Promise<void>;

  getToken(): Promise<{
    token: string;
  }>;

  clearToken(): Promise<void>;
}

const SecureSession =
  registerPlugin<SecureSessionPlugin>(
    'SecureSession'
  );

let browserToken = '';

export async function saveRefreshToken(
  token: string
): Promise<void> {

  if (!/^[a-f0-9]{96}$/.test(token)) {
    throw new Error('Invalid session token.');
  }

  if (Capacitor.getPlatform() === 'android') {

    await SecureSession.saveToken({ token });

  } else if (!Capacitor.isNativePlatform()) {

    browserToken = token;

  } else {

    throw new Error(
      'Secure storage is not configured for this platform.'
    );

  }
}

export async function getRefreshToken():
  Promise<string | null> {

  if (Capacitor.getPlatform() === 'android') {

    const result = await SecureSession.getToken();

    return result.token || null;

  }

  if (!Capacitor.isNativePlatform()) {
    return browserToken || null;
  }

  return null;
}

export async function clearRefreshToken():
  Promise<void> {

  browserToken = '';

  if (Capacitor.getPlatform() === 'android') {

    await SecureSession.clearToken();

  }
}
