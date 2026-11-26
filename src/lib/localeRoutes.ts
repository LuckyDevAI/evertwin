/**
 * Public localized entry points (/it/, /en/).
 * SITE_BASE_URL stays on the current primary domain until the planned
 * switch to evertwin.ai, so canonical/hreflang never point at a redirecting host.
 */
export const SITE_BASE_URL = "https://gemellodigitale.io";
export const LOCALIZED_LANGS = ["it", "en", "es", "fr", "de", "pt", "nl", "pl", "sv", "da", "no", "fi"] as const;
export type LocalizedLang = (typeof LOCALIZED_LANGS)[number];
export const X_DEFAULT_LANG: LocalizedLang = "en";

export function getRouteLanguage(pathname: string): LocalizedLang | undefined {
  const segment = pathname.split("/")[1];
  return LOCALIZED_LANGS.find((lang) => lang === segment);
}

export const OG_LOCALE: Record<LocalizedLang, string> = {"it": "it_IT", "en": "en_US", "es": "es_ES", "fr": "fr_FR", "de": "de_DE", "pt": "pt_PT", "nl": "nl_NL", "pl": "pl_PL", "sv": "sv_SE", "da": "da_DK", "no": "nb_NO", "fi": "fi_FI"};

export function localizedPath(lang: LocalizedLang, suffix = "/"): string {
  const clean = suffix.startsWith("/") ? suffix : `/${suffix}`;
  return `/${lang}${clean}`;
}

export function hreflangAlternates(suffix = "/"): { hreflang: string; href: string }[] {
  const list: { hreflang: string; href: string }[] = LOCALIZED_LANGS.map((l) => ({ hreflang: l as string, href: `${SITE_BASE_URL}${localizedPath(l, suffix)}` }));
  list.push({ hreflang: "x-default", href: `${SITE_BASE_URL}${localizedPath(X_DEFAULT_LANG, suffix)}` });
  return list;
}
