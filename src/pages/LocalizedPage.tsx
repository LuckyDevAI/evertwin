import { type ReactNode } from "react";
import type { LocalizedLang } from "@/lib/localeRoutes";
import { LocaleSeoContext } from "@/lib/localeSeoContext";
import { LOCALIZED_PAGES } from "@/lib/localizedPages";

/** Forces the page language and supplies localized SEO to the shared page. */
const LocalizedPage = ({ lang, suffix, children }: { lang: LocalizedLang; suffix: string; children: ReactNode }) => {
  const seo = LOCALIZED_PAGES.find((p) => p.suffix === suffix)?.seo[lang];
  return <LocaleSeoContext.Provider value={{ lang, suffix, ...seo }}>{children}</LocaleSeoContext.Provider>;
};

export default LocalizedPage;
