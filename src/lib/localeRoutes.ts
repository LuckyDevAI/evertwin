/**
 * Public localized entry points (/it/, /en/).
 * SITE_BASE_URL stays on the current primary domain until the planned
 * switch to evertwin.ai, so canonical/hreflang never point at a redirecting host.
 */
export const SITE_BASE_URL = "https://gemellodigitale.io";
export const LOCALIZED_LANGS = ["it", "en"] as const;
export type LocalizedLang = (typeof LOCALIZED_LANGS)[number];
export const X_DEFAULT_LANG: LocalizedLang = "en";

export const OG_LOCALE: Record<LocalizedLang, string> = { it: "it_IT", en: "en_US" };

export function localizedPath(lang: LocalizedLang, suffix = "/"): string {
  const clean = suffix.startsWith("/") ? suffix : `/${suffix}`;
  return `/${lang}${clean}`;
}

export function hreflangAlternates(suffix = "/"): { hreflang: string; href: string }[] {
  const list: { hreflang: string; href: string }[] = LOCALIZED_LANGS.map((l) => ({ hreflang: l as string, href: `${SITE_BASE_URL}${localizedPath(l, suffix)}` }));
  list.push({ hreflang: "x-default", href: `${SITE_BASE_URL}${localizedPath(X_DEFAULT_LANG, suffix)}` });
  return list;
}
