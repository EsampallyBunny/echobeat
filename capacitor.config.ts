import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.echobeat.music',
  appName: 'EchoBeat',
  webDir: '.output/public',
  server: {
    url: 'https://echo-beat.echo-beat.workers.dev/',
    cleartext: false,
  },
};

export default config;