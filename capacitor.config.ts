import type { CapacitorConfig } from '@capacitor/cli';

// iOS is selected explicitly by the dedicated sync/build commands.
// The default Android identity and existing upload keystore stay untouched.
const isIOS = process.env.CAPACITOR_PLATFORM === 'ios';
const config: CapacitorConfig = {
  appId: isIOS ? 'com.lucadev3ai.gemellodigitale' : 'com.wnapp.id1771341379219',
  appName: 'Gemello AGI',
  webDir: 'dist',
  server: {
    url: 'https://gemellodigitale.io',
    cleartext: false,
  },
  plugins: {
    SocialLogin: {
      providers: {
        google: true,
        apple: true,
        facebook: false,
        twitter: false,
      },
    },
  },
};

export default config;
