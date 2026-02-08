import { useState, useEffect } from 'react';

export type ThemeId = 'cyan' | 'gold' | 'green' | 'rose' | 'sky' | 'bw' | 'pink' | 'coffee' | 'platis' | 'navy' | 'earth' | 'rainbow';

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
}

export const themes: Theme[] = [
  {
    id: 'cyan',
    name: 'Cyber Cyan',
    emoji: '💎',
    colors: {
      primary: '180 100% 50%',
      accent: '270 100% 65%',
      glowPrimary: '180 100% 50%',
      glowAccent: '270 100% 65%',
      gradientStart: '180 100% 50%',
      gradientEnd: '270 100% 65%',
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
    id: 'sky',
    name: 'Blue Topaz',
    emoji: '🩵',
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
    id: 'navy',
    name: 'Blue Navy',
    emoji: '⚓',
    colors: {
      primary: '240 100% 24%',
      accent: '220 80% 32%',
      glowPrimary: '240 100% 24%',
      glowAccent: '220 80% 32%',
      gradientStart: '240 100% 24%',
      gradientEnd: '220 80% 32%',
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
];

const STORAGE_KEY = 'gemello-theme';

export function useTheme() {
  const [currentTheme, setCurrentTheme] = useState<ThemeId>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && themes.some(t => t.id === saved)) {
        return saved as ThemeId;
      }
    }
    return 'cyan';
  });

  useEffect(() => {
    const theme = themes.find(t => t.id === currentTheme);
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

    localStorage.setItem(STORAGE_KEY, currentTheme);
  }, [currentTheme]);

  const setTheme = (themeId: ThemeId) => {
    setCurrentTheme(themeId);
  };

  return {
    currentTheme,
    setTheme,
    themes,
  };
}
