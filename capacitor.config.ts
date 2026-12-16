import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mberti.tec.pdGameRDN',
  appName: 'GEARITHM',
  webDir: 'www',
  plugins: {
    SocialLogin: {
      providers: {
        google: true,
        facebook: false,
        apple: false,
        twitter: false
      }
    }
  },
  server: {
    androidScheme: 'https'
  }
};

export default config;
