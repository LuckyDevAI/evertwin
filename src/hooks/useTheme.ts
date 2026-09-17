import { useState, useEffect, useRef } from 'react';
import { isNativeApp } from '@/hooks/useIsNativeApp';
import { supabase } from '@/integrations/supabase/client';
import { updateProfileFields } from '@/lib/profileSync';


export type ThemeId = 'gold' | 'green' | 'rose' | 'sky' | 'bw' | 'pink' | 'coffee' | 'platis' | 'earth' | 'rainbow' | 'mobile';

export interface Theme {
  id: ThemeId;
  name: string;
  emoji: string;
  colors: {
    primary: string;
    accent: string;
    glowPrimary: string;
    glowAccent: string;
    gradientStart: string;
    gradientEnd: string;
    customGradient?: string;
  };
  /** Optional overrides for light-mode surfaces */
  surface?: {
    background: string;
    foreground: string;
    card: string;
    cardForeground: string;
    popover: string;
    popoverForeground: string;
    secondary: string;
    secondaryForeground: string;
    muted: string;
    mutedForeground: string;
    border: string;
    input: string;
    primaryForeground: string;
    sidebarBackground: string;
    sidebarForeground: string;
    sidebarAccent: string;
    sidebarAccentForeground: string;
    sidebarBorder: string;
  };
}

export const themes: Theme[] = [
  {
    id: 'rose',
    name: 'Scuderia',
    emoji: '🔴',
    colors: {
      primary: '0 100% 50%',
      accent: '15 100% 55%',
      glowPrimary: '0 100% 50%',
      glowAccent: '15 100% 55%',
      gradientStart: '0 100% 50%',
      gradientEnd: '15 100% 55%',
    },
  },
  {
    id: 'gold',
    name: 'Royal Gold',
    emoji: '✨',
    colors: {
      primary: '45 100% 50%',
      accent: '25 100% 55%',
      glowPrimary: '45 100% 50%',
      glowAccent: '25 100% 55%',
      gradientStart: '45 100% 50%',
      gradientEnd: '25 100% 55%',
    },
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    emoji: '🌈',
    colors: {
      primary: '0 100% 50%',
      accent: '200 100% 50%',
      glowPrimary: '60 100% 50%',
      glowAccent: '200 100% 50%',
      gradientStart: '0 100% 50%',
      gradientEnd: '200 100% 50%',
      customGradient: 'linear-gradient(135deg, hsl(0 100% 50%), hsl(30 100% 50%), hsl(60 100% 50%), hsl(120 100% 40%), hsl(200 100% 50%), hsl(240 100% 50%))',
    },
  },
  {
    id: 'platis',
    name: 'Platis Gialos',
    emoji: '🏖️',
    colors: {
      primary: '60 100% 49%',
      accent: '55 100% 55%',
      glowPrimary: '60 100% 49%',
      glowAccent: '55 100% 55%',
      gradientStart: '60 100% 49%',
      gradientEnd: '55 100% 55%',
    },
  },
  {
    id: 'pink',
    name: 'Maddalena Beach',
    emoji: '🌸',
    colors: {
      primary: '330 80% 75%',
      accent: '350 70% 70%',
      glowPrimary: '330 80% 75%',
      glowAccent: '350 70% 70%',
      gradientStart: '330 80% 75%',
      gradientEnd: '350 70% 70%',
    },
  },
  {
    id: 'earth',
    name: 'Green Earth',
    emoji: '🌍',
    colors: {
      primary: '120 100% 20%',
      accent: '130 80% 28%',
      glowPrimary: '120 100% 20%',
      glowAccent: '130 80% 28%',
      gradientStart: '120 100% 20%',
      gradientEnd: '130 80% 28%',
    },
  },
  {
    id: 'green',
    name: 'Emerald',
    emoji: '🌿',
    colors: {
      primary: '160 100% 40%',
      accent: '90 80% 50%',
      glowPrimary: '160 100% 40%',
      glowAccent: '90 80% 50%',
      gradientStart: '160 100% 40%',
      gradientEnd: '90 80% 50%',
    },
  },
  {
    id: 'coffee',
    name: 'Coffee Break',
    emoji: '☕',
    colors: {
      primary: '14 68% 37%',
      accent: '20 60% 45%',
      glowPrimary: '14 68% 37%',
      glowAccent: '20 60% 45%',
      gradientStart: '14 68% 37%',
      gradientEnd: '20 60% 45%',
    },
  },
  {
    id: 'sky',
    name: 'Blue Topaz',
    emoji: '💎',
    colors: {
      primary: '200 100% 50%',
      accent: '220 90% 60%',
      glowPrimary: '200 100% 50%',
      glowAccent: '220 90% 60%',
      gradientStart: '200 100% 50%',
      gradientEnd: '220 90% 60%',
    },
  },
  {
    id: 'bw',
    name: 'Black & White',
    emoji: '⚪',
    colors: {
      primary: '0 0% 100%',
      accent: '0 0% 70%',
      glowPrimary: '0 0% 100%',
      glowAccent: '0 0% 70%',
      gradientStart: '0 0% 100%',
      gradientEnd: '0 0% 70%',
    },
  },
  {
    id: 'mobile',
    name: 'Mobile OS',
    emoji: '📱',
    colors: {
      primary: '213 94% 48%',
      accent: '213 80% 55%',
      glowPrimary: '213 94% 48%',
      glowAccent: '213 80% 55%',
      gradientStart: '213 94% 48%',
      gradientEnd: '213 80% 55%',
    },
    surface: {
      background: '0 0% 98%',
      foreground: '220 15% 20%',
      card: '0 0% 100%',
      cardForeground: '220 15% 20%',
      popover: '0 0% 100%',
      popoverForeground: '220 15% 20%',
      secondary: '220 14% 92%',
      secondaryForeground: '220 15% 25%',
      muted: '220 14% 92%',
      mutedForeground: '220 10% 40%',
      border: '220 13% 87%',
      input: '220 13% 87%',
      primaryForeground: '0 0% 100%',
      sidebarBackground: '0 0% 96%',
      sidebarForeground: '220 15% 20%',
      sidebarAccent: '220 14% 92%',
      sidebarAccentForeground: '220 15% 25%',
      sidebarBorder: '220 13% 87%',
    },
  },
];
const STORAGE_KEY = 'gemello-theme';

const isNativePreviewOverride = () => {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('native') === 'true';
};

export function useTheme() {
  const forcedMobilePreview = isNativePreviewOverride();
  const defaultTheme: ThemeId = isNativeApp() ? 'mobile' : 'sky';

  const [currentTheme, setCurrentTheme] = useState<ThemeId>(() => {
    if (forcedMobilePreview) return 'mobile';

    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && themes.some(t => t.id === saved)) {
        return saved as ThemeId;
      }
    }
    return defaultTheme;
  });

  useEffect(() => {
    const activeThemeId = forcedMobilePreview ? 'mobile' : currentTheme;
    const theme = themes.find(t => t.id === activeThemeId);
    if (!theme) return;

    const root = document.documentElement;
    
    root.style.setProperty('--primary', theme.colors.primary);
    root.style.setProperty('--accent', theme.colors.accent);
    root.style.setProperty('--glow-primary', theme.colors.glowPrimary);
    root.style.setProperty('--glow-accent', theme.colors.glowAccent);
    root.style.setProperty('--gradient-start', theme.colors.gradientStart);
    root.style.setProperty('--gradient-end', theme.colors.gradientEnd);
    root.style.setProperty('--ring', theme.colors.primary);
    root.style.setProperty('--sidebar-primary', theme.colors.primary);
    root.style.setProperty('--sidebar-ring', theme.colors.primary);

    if (theme.colors.customGradient) {
      root.style.setProperty('--gradient-primary', theme.colors.customGradient);
    } else {
      root.style.setProperty('--gradient-primary', `linear-gradient(135deg, hsl(${theme.colors.gradientStart}), hsl(${theme.colors.gradientEnd}))`);
    }

    // Apply or reset surface overrides (light-mode themes like Mobile OS)
    const surfaceKeys: [string, keyof NonNullable<Theme['surface']>][] = [
      ['--background', 'background'],
      ['--foreground', 'foreground'],
      ['--card', 'card'],
      ['--card-foreground', 'cardForeground'],
      ['--popover', 'popover'],
      ['--popover-foreground', 'popoverForeground'],
      ['--secondary', 'secondary'],
      ['--secondary-foreground', 'secondaryForeground'],
      ['--muted', 'muted'],
      ['--muted-foreground', 'mutedForeground'],
      ['--border', 'border'],
      ['--input', 'input'],
      ['--primary-foreground', 'primaryForeground'],
      ['--sidebar-background', 'sidebarBackground'],
      ['--sidebar-foreground', 'sidebarForeground'],
      ['--sidebar-accent', 'sidebarAccent'],
      ['--sidebar-accent-foreground', 'sidebarAccentForeground'],
      ['--sidebar-border', 'sidebarBorder'],
    ];

    if (theme.surface) {
      surfaceKeys.forEach(([cssVar, key]) => {
        root.style.setProperty(cssVar, theme.surface![key]);
      });
    } else {
      // Reset to dark defaults from index.css
      surfaceKeys.forEach(([cssVar]) => {
        root.style.removeProperty(cssVar);
      });
    }

    if (!forcedMobilePreview) {
      localStorage.setItem(STORAGE_KEY, currentTheme);
    }
  }, [currentTheme, forcedMobilePreview]);

  // Sync theme with user profile (cross-device persistence)
  const userIdRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (forcedMobilePreview) return;

    const loadFromProfile = async (userId: string) => {
      const { data } = await supabase
        .from('profiles')
        .select('theme')
        .eq('user_id', userId)
        .maybeSingle();
      const remote = (data as any)?.theme as ThemeId | null | undefined;
      if (remote && themes.some(t => t.id === remote)) {
        hydratedRef.current = true;
        setCurrentTheme(remote);
      } else {
        // Push local theme up to profile if remote is empty
        const local = (typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY)) as ThemeId | null;
        if (local && themes.some(t => t.id === local)) {
          await updateProfileFields({ theme: local });
        }
        hydratedRef.current = true;
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        userIdRef.current = session.user.id;
        loadFromProfile(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session?.user && session.user.id !== userIdRef.current) {
        userIdRef.current = session.user.id;
        hydratedRef.current = false;
        loadFromProfile(session.user.id);
      } else if (!session) {
        userIdRef.current = null;
        hydratedRef.current = false;
      }
    });

    // Applied when forceAccountSync pulls the theme from the account.
    const onRemoteTheme = (e: Event) => {
      const id = (e as CustomEvent).detail as ThemeId;
      if (id && themes.some(t => t.id === id)) setCurrentTheme(id);
    };
    window.addEventListener('gemello-theme-change', onRemoteTheme);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('gemello-theme-change', onRemoteTheme);
    };
  }, [forcedMobilePreview]);

  const setTheme = (themeId: ThemeId) => {
    setCurrentTheme(themeId);
    try { localStorage.setItem(STORAGE_KEY, themeId); } catch { /* quota */ }
    if (!forcedMobilePreview) {
      // Always resolve the account server-side: on Android the local session
      // ref may not be ready yet and the choice would never reach the cloud.
      void updateProfileFields({ theme: themeId });
    }
  };

  return {
    currentTheme,
    setTheme,
    themes,
  };
}

