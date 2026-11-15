import { Helmet } from "react-helmet-async";
import { useLocaleSeo } from "@/lib/localeSeoContext";
import { hreflangAlternates, OG_LOCALE, type LocalizedLang } from "@/lib/localeRoutes";

interface SEOHeadProps {
  title?: string;
  description?: string;
  path?: string;
  ogImage?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown>;
  /** Localized page language: adds reciprocal hreflang links and og:locale. */
  lang?: LocalizedLang;
  /** Path after the language prefix used for hreflang (default "/"). */
  localizedSuffix?: string;
}

const SITE_NAME = "Gemello AGI";
const BASE_URL = "https://gemellodigitale.io";
const DEFAULT_TITLE = "Gemello AGI – Preserva la Tua Identità per Sempre";
const DEFAULT_DESC =
  "Gemello AGI: il tuo gemello digitale. Archivia memorie, clona la voce e lascia un'eredità eterna alle generazioni future.";
const DEFAULT_OG_IMAGE = `${BASE_URL}/pwa-icon-512.png`;

const SEOHead = ({
  title,
  description = DEFAULT_DESC,
  path = "/",
  ogImage = DEFAULT_OG_IMAGE,
  noindex = false,
  jsonLd,
  lang,
  localizedSuffix = "/",
}: SEOHeadProps) => {
  const loc = useLocaleSeo();
  if (loc) {
    lang = loc.lang;
    localizedSuffix = loc.suffix;
    path = `/${loc.lang}${loc.suffix}`;
    if (loc.title) title = loc.title;
    if (loc.description) description = loc.description;
  }
  const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
  const canonicalUrl = `${BASE_URL}${path}`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      {lang && hreflangAlternates(localizedSuffix).map((a) => (
        <link key={a.hreflang} rel="alternate" hrefLang={a.hreflang} href={a.href} />
      ))}
      {lang && <html lang={lang} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      {/* Open Graph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content="website" />
      <meta property="og:locale" content={lang ? OG_LOCALE[lang] : "it_IT"} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* JSON-LD */}
      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
};

export default SEOHead;
