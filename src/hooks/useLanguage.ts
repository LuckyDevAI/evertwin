import { useState, useEffect, useCallback } from 'react';
import { LanguageId, languages, translations } from '@/i18n/translations';

const STORAGE_KEY = 'gemello-language';

export function useLanguage() {
  const [currentLanguage, setCurrentLanguage] = useState<LanguageId>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && languages.some(l => l.id === saved)) {
        return saved as LanguageId;
      }
      // Detect browser language (check full locale first, then base language)
      const browserLocale = navigator.language.toLowerCase();
      if (languages.some(l => l.id === browserLocale)) {
        return browserLocale as LanguageId;
      }
      const browserLang = browserLocale.split('-')[0];
      if (languages.some(l => l.id === browserLang)) {
        return browserLang as LanguageId;
      }
    }
    return 'it';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, currentLanguage);
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  const setLanguage = (langId: LanguageId) => {
    setCurrentLanguage(langId);
  };

  const t = useCallback((key: string): string => {
    return translations[currentLanguage]?.[key] || translations['it']?.[key] || key;
  }, [currentLanguage]);

  return {
    currentLanguage,
    setLanguage,
    languages,
    t,
  };
}
