import { useState, useEffect, useCallback } from 'react';
import { LanguageId, languages, translations } from '@/i18n/translations';

const STORAGE_KEY = 'gemello-language';

/** Detect default language from domain: evertwin.ai → 'en', else 'it' */
function getDefaultLanguageFromDomain(): LanguageId {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host === 'evertwin.ai' || host === 'www.evertwin.ai') {
      return 'en';
    }
  }
  return 'it';
}

export function useLanguage() {
  const [currentLanguage, setCurrentLanguage] = useState<LanguageId>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && languages.some(l => l.id === saved)) {
        return saved as LanguageId;
      }
      // Domain-based detection first
      const domainDefault = getDefaultLanguageFromDomain();
      if (domainDefault !== 'it') return domainDefault;

      // Then browser language
      const browserLocale = navigator.language.toLowerCase();
      if (languages.some(l => l.id === browserLocale)) {
        return browserLocale as LanguageId;
      }
      const browserLang = browserLocale.split('-')[0];
      if (languages.some(l => l.id === browserLang)) {
        return browserLang as LanguageId;
      }
    }
    return getDefaultLanguageFromDomain();
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, currentLanguage);
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  // Update SEO meta tags based on language and domain
  useEffect(() => {
    const host = window.location.hostname.toLowerCase();
    const isEvertwin = host === 'evertwin.ai' || host === 'www.evertwin.ai';

    if (isEvertwin || currentLanguage === 'en') {
      document.title = 'Gemello AI – Preserve Your Identity Forever';
      document.querySelector('meta[name="description"]')?.setAttribute('content',
        'Gemello AI: your intelligent digital twin. Archive memories, clone your voice, manage your digital legacy and leave an eternal mark for future generations.');
      document.querySelector('meta[property="og:title"]')?.setAttribute('content',
        'Gemello AI – Preserve Your Identity Forever');
      document.querySelector('meta[property="og:description"]')?.setAttribute('content',
        'Archive memories, clone your voice and leave an eternal digital legacy. Your personal AI twin.');
      document.querySelector('meta[property="og:locale"]')?.setAttribute('content', 'en_US');
    } else if (currentLanguage === 'it') {
      document.title = 'Gemello AI – Preserva la Tua Identità per Sempre';
      document.querySelector('meta[name="description"]')?.setAttribute('content',
        'Gemello AI: il tuo gemello digitale intelligente. Archivia memorie, clona la tua voce, gestisci la tua eredità digitale e lascia un segno eterno alle generazioni future.');
      document.querySelector('meta[property="og:title"]')?.setAttribute('content',
        'Gemello AI – Preserva la Tua Identità per Sempre');
      document.querySelector('meta[property="og:description"]')?.setAttribute('content',
        'Archivia memorie, clona la tua voce e lascia un\'eredità digitale eterna. Il tuo gemello AI personale.');
      document.querySelector('meta[property="og:locale"]')?.setAttribute('content', 'it_IT');
    }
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
