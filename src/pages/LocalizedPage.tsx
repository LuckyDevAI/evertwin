import { useEffect, type ReactNode } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import type { LocalizedLang } from "@/lib/localeRoutes";
import { LocaleSeoContext } from "@/lib/localeSeoContext";
import { LOCALIZED_PAGES } from "@/lib/localizedPages";

/** Forces the page language and supplies localized SEO to the shared page. */
const LocalizedPage = ({ lang, suffix, children }: { lang: LocalizedLang; suffix: string; children: ReactNode }) => {
  const { currentLanguage, setLanguage } = useLanguage();
  useEffect(() => {
    if (currentLanguage !== lang) setLanguage(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);
  const seo = LOCALIZED_PAGES.find((p) => p.suffix === suffix)?.seo[lang];
  return <LocaleSeoContext.Provider value={{ lang, suffix, ...seo }}>{children}</LocaleSeoContext.Provider>;
};

export default LocalizedPage;
