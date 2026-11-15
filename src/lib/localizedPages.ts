import type { LocalizedLang } from "./localeRoutes";

/** Localized public sections: same slug in every language, copy per language. */
export const LOCALIZED_PAGES: { suffix: string; seo: Record<LocalizedLang, { title: string; description: string }> }[] = [
  { suffix: "/plans", seo: {
    it: { title: "Piani e Abbonamenti", description: "Scegli il piano Gemello AGI: dalla versione gratuita ai piani lifetime con storage fino a 1 TB." },
    en: { title: "Plans and Subscriptions", description: "Choose your Gemello AGI plan: from the free version to lifetime plans with up to 1 TB of storage." } } },
  { suffix: "/faq", seo: {
    it: { title: "F.A.Q.", description: "Domande frequenti su Gemello AGI: assistenza, funzionalità, piani e supporto tecnico." },
    en: { title: "F.A.Q.", description: "Frequently asked questions about Gemello AGI: support, features, plans and technical help." } } },
  { suffix: "/privacy", seo: {
    it: { title: "Privacy, EULA e Termini", description: "Informativa sulla privacy, contratto di licenza (EULA) e termini di servizio di Gemello AGI." },
    en: { title: "Privacy, EULA and Terms", description: "Privacy policy, end-user license agreement (EULA) and terms of service of Gemello AGI." } } },
];
