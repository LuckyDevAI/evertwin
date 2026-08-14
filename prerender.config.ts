// Static prerender data for public routes.
// Used by the `prerenderPlugin` in vite.config.ts to emit a real HTML file per
// route (title, description, canonical, and an indexable text block) so Google
// no longer sees an empty SPA shell ("Crawled - currently not indexed").

export interface PrerenderRoute {
  path: string;
  title: string;
  description: string;
  /** Indexable heading + paragraphs rendered before React hydrates. */
  h1: string;
  body: string[];
}

export const SITE_URL = "https://gemellodigitale.io";

export const PRERENDER_ROUTES: PrerenderRoute[] = [
  {
    path: "/faq",
    title: "F.A.Q. — Domande frequenti | Gemello AGI",
    description:
      "Domande frequenti su Gemello AGI: gemello digitale, clonazione vocale, sicurezza dei dati, piani di abbonamento ed eredi digitali.",
    h1: "Domande frequenti su Gemello AGI",
    body: [
      "Cos'è Gemello AGI? È il tuo gemello digitale: archivia memorie, clona la voce e gestisce la tua eredità digitale per le generazioni future.",
      "Come funziona la clonazione vocale? Carichi alcuni campioni della tua voce e l'AI crea un modello che legge testi e ricordi con il tuo timbro.",
      "I miei dati sono al sicuro? Sì: i backup sono esportati in file .gdtwin crittografati AES-256-GCM e i dati sono protetti da Row-Level Security.",
      "Quanto costa? Esiste un piano gratuito e diversi piani annuali o lifetime, descritti nella pagina Piani.",
      "Come gestisco gli eredi digitali? Aggiungi eredi autorizzati: riceveranno un codice OTP o un file .gdtwin per accedere ai contenuti dal portale eredi.",
    ],
  },
  {
    path: "/contact",
    title: "Contatti e assistenza | Gemello AGI",
    description:
      "Contatta il team di Gemello AGI: assistenza tecnica, privacy, eredità digitale e collaborazioni. Risposta entro 48 ore lavorative.",
    h1: "Contatti Gemello AGI",
    body: [
      "E.T. – Eterny Twin, Italia. Email: info@eternytwin.com. Rispondiamo entro 48 ore lavorative.",
      "Per domande su privacy, dati personali, EULA o supporto tecnico scrivi a info@eternytwin.com.",
      "Risoluzione controversie online (Reg. UE 524/2013): ec.europa.eu/consumers/odr.",
    ],
  },
  {
    path: "/privacy-eula",
    title: "Privacy Policy ed EULA | Gemello AGI",
    description:
      "Informativa privacy e contratto di licenza d'uso (EULA) di Gemello AGI: trattamento dei dati, GDPR, crittografia, diritti dell'utente e condizioni d'uso.",
    h1: "Privacy Policy ed EULA di Gemello AGI",
    body: [
      "L'informativa descrive quali dati raccogliamo (account, memorie, contenuti multimediali, campioni vocali) e le finalità del trattamento secondo il GDPR.",
      "I contenuti sensibili sono cifrati AES-256-GCM e protetti da Row-Level Security; le password non lasciano mai il dispositivo.",
      "L'EULA definisce la licenza d'uso personale e non trasferibile dell'applicazione, i limiti di responsabilità, gli abbonamenti e la cancellazione dell'account con eliminazione completa dei dati.",
      "Puoi esercitare in qualsiasi momento i diritti di accesso, rettifica, portabilità e cancellazione scrivendo a info@eternytwin.com.",
    ],
  },
  {
    path: "/plans",
    title: "Piani e prezzi | Gemello AGI",
    description:
      "Piani di Gemello AGI: accesso gratuito, abbonamenti annuali Argento, Oro, Platino, Palladio, Uranio, Plutonio e licenza lifetime Einstenio.",
    h1: "Piani e prezzi di Gemello AGI",
    body: [
      "Il piano gratuito consente di provare le funzioni principali: memorie, chat con il gemello, promemoria e strumenti quotidiani.",
      "I piani annuali aumentano lo spazio cloud dedicato ai ricordi, ai video e ai backup crittografati.",
      "La licenza lifetime Einstenio offre l'accesso permanente allo spazio massimo disponibile.",
    ],
  },
  {
    path: "/download",
    title: "Scarica l'app | Gemello AGI",
    description:
      "Scarica Gemello AGI per iPhone, iPad, Android e desktop. Prova gratis il tuo gemello digitale: memorie, voce clonata ed eredità digitale.",
    h1: "Scarica Gemello AGI",
    body: [
      "Gemello AGI è disponibile su App Store, Google Play e come app web installabile su Windows, macOS e Linux.",
      "Prova gratis: crea l'account, registra le tue memorie e attiva la clonazione vocale in pochi minuti.",
    ],
  },
  {
    path: "/explore",
    title: "Esplora le funzioni | Gemello AGI",
    description:
      "Esplora gratuitamente le funzioni di Gemello AGI: giochi, timer, allenamenti, assistenti AI e strumenti quotidiani, senza registrazione.",
    h1: "Esplora Gemello AGI senza registrazione",
    body: [
      "Prova senza account: giochi (scacchi, sudoku, cruciverba, word hunt), timer e Tabata, schede di allenamento e assistenti AI.",
      "Registrandoti sblocchi memorie, clonazione vocale, eredi digitali e sincronizzazione cloud su tutti i dispositivi.",
    ],
  },
];
