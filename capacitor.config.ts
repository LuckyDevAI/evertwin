import type { CapacitorConfig } from '@capacitor/cli';

// Same package ID as the current Google Play app (signed with the WebToNative keystore).
const config: CapacitorConfig = {
  appId: 'com.wnapp.id1771341379219',
  appName: 'Gemello 3AI',
  webDir: 'dist',
  server: {
    url: 'https://86dd6ba0-3849-4217-b795-13358285288d.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
};

export default config;
