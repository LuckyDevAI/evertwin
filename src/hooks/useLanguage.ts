import { useState, useEffect, useCallback, useRef, useContext } from 'react';
import { UNSAFE_LocationContext } from 'react-router-dom';
import { getRouteLanguage, localizedPath } from '@/lib/localeRoutes';
import { LanguageId, languages, translations } from '@/i18n/translations';
import { supabase } from '@/integrations/supabase/client';
import { updateProfileFields } from '@/lib/profileSync';

const STORAGE_KEY = 'gemello-language';
const EVENT_NAME = 'gemello-language-change';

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

function getInitialLanguage(): LanguageId {
  if (typeof window === 'undefined') return 'it';
  const routeLanguage = getRouteLanguage(window.location.pathname);
  if (routeLanguage) return routeLanguage;
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && languages.some(l => l.id === saved)) return saved as LanguageId;
  const domainDefault = getDefaultLanguageFromDomain();
  if (domainDefault !== 'it') return domainDefault;
  const browserLocale = (navigator.language || '').toLowerCase();
  if (languages.some(l => l.id === browserLocale)) return browserLocale as LanguageId;
  const browserLang = browserLocale.split('-')[0];
  if (languages.some(l => l.id === browserLang)) return browserLang as LanguageId;
  return getDefaultLanguageFromDomain();
}

export function useLanguage() {
  const locationContext = useContext(UNSAFE_LocationContext);
  const pathname = locationContext?.location.pathname ?? window.location.pathname;
  const routeLanguage = getRouteLanguage(pathname);
  const [preferredLanguage, setCurrentLanguage] = useState<LanguageId>(getInitialLanguage);
  const currentLanguage = routeLanguage ?? preferredLanguage;
  const hydratedFromCloudRef = useRef(false);

  // Subscribe to global language changes (other components / other tabs)
  useEffect(() => {
    const handleCustom = (e: Event) => {
      const detail = (e as CustomEvent<LanguageId>).detail;
      if (detail && languages.some(l => l.id === detail)) {
        setCurrentLanguage(detail);
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue && languages.some(l => l.id === e.newValue)) {
        setCurrentLanguage(e.newValue as LanguageId);
      }
    };
    window.addEventListener(EVENT_NAME, handleCustom as EventListener);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, handleCustom as EventListener);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Cloud sync: hydrate from profile on login, then persist changes
  useEffect(() => {
    let cancelled = false;
    const hydrate = async (userId: string) => {
      const { data } = await supabase
        .from('profiles')
        .select('language')
        .eq('user_id', userId)
        .maybeSingle();
      if (cancelled) return;
      const cloudLang = data?.language as LanguageId | null | undefined;
      hydratedFromCloudRef.current = true;
      if (cloudLang && languages.some(l => l.id === cloudLang) && cloudLang !== currentLanguage) {
        localStorage.setItem(STORAGE_KEY, cloudLang);
        setCurrentLanguage(cloudLang);
        window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: cloudLang }));
      }
    };
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) hydrate(session.user.id);
      else hydratedFromCloudRef.current = true;
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evt, session) => {
      if (session?.user) hydrate(session.user.id);
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = currentLanguage;
    // Visiting a localized URL must not overwrite an account's preference.
    if (routeLanguage) return;
    localStorage.setItem(STORAGE_KEY, currentLanguage);
    // Persist to cloud on every change (only after cloud hydration)
    if (!hydratedFromCloudRef.current) return;
    void updateProfileFields({ language: currentLanguage });
  }, [currentLanguage, routeLanguage]);

  // Update SEO meta tags based on language and domain
  useEffect(() => {
    // Localized pages (/it/, /en/) own their head tags via SEOHead.
    if (/^\/(it|en|es|fr|de|pt|nl|pl|sv|da|no|fi)(\/|$)/.test(window.location.pathname)) return;
    const host = window.location.hostname.toLowerCase();
    const isEvertwin = host === 'evertwin.ai' || host === 'www.evertwin.ai';

    if (isEvertwin || currentLanguage === 'en') {
      document.title = 'Gemello AGI – Preserve Your Identity Forever';
      document.querySelector('meta[name="description"]')?.setAttribute('content',
        'Gemello AGI: your intelligent digital twin. Archive memories, clone your voice, manage your digital legacy and leave an eternal mark for future generations.');
      document.querySelector('meta[property="og:title"]')?.setAttribute('content',
        'Gemello AGI – Preserve Your Identity Forever');
      document.querySelector('meta[property="og:description"]')?.setAttribute('content',
        'Archive memories, clone your voice and leave an eternal digital legacy. Your personal AI twin.');
      document.querySelector('meta[property="og:locale"]')?.setAttribute('content', 'en_US');
    } else if (currentLanguage === 'it') {
      document.title = 'Gemello AGI – Preserva la Tua Identità per Sempre';
      document.querySelector('meta[name="description"]')?.setAttribute('content',
        'Gemello AGI: il tuo gemello digitale intelligente. Archivia memorie, clona la tua voce, gestisci la tua eredità digitale e lascia un segno eterno alle generazioni future.');
      document.querySelector('meta[property="og:title"]')?.setAttribute('content',
        'Gemello AGI – Preserva la Tua Identità per Sempre');
      document.querySelector('meta[property="og:description"]')?.setAttribute('content',
        'Archivia memorie, clona la tua voce e lascia un\'eredità digitale eterna. Il tuo gemello AI personale.');
      document.querySelector('meta[property="og:locale"]')?.setAttribute('content', 'it_IT');
    }
  }, [currentLanguage]);

  const setLanguage = useCallback((langId: LanguageId) => {
    if (!languages.some(l => l.id === langId)) return;
    localStorage.setItem(STORAGE_KEY, langId);
    setCurrentLanguage(langId);
    // Broadcast to every other useLanguage consumer in the app
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: langId }));
    if (routeLanguage) {
      const target = langId === 'en-us' ? 'en' : langId;
      if (target !== routeLanguage) {
        const suffix = pathname.slice(routeLanguage.length + 1) || '/';
        window.location.assign(localizedPath(target, suffix) + window.location.search + window.location.hash);
      }
    }
  }, [pathname, routeLanguage]);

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
