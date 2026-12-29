import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.physioapp.patient',
  appName: 'PhysioApp',
  webDir: 'dist',

  server: {
    androidScheme: 'https'
  },

  android: {
    allowMixedContent: true
  }
};

export default config;
