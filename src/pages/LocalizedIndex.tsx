import { useEffect } from "react";
import Index from "./Index";
import { useLanguage } from "@/hooks/useLanguage";
import type { LocalizedLang } from "@/lib/localeRoutes";

/** Localized home: forces the page language, then renders the shared landing. */
const LocalizedIndex = ({ lang }: { lang: LocalizedLang }) => {
  const { currentLanguage, setLanguage } = useLanguage();
  useEffect(() => {
    if (currentLanguage !== lang) setLanguage(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);
  return <Index lang={lang} />;
};

export default LocalizedIndex;
