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

/**
 * Percorsi privati/tecnici: restano crawlabili (hanno <meta robots="noindex">)
 * ma non vengono prerenderizzati né inseriti nella sitemap.
 */
export const PRIVATE_PATHS = [
  "/home",
  "/backups",
  "/viewer",
  "/login",
  "/reset-password",
  "/admin",
  "/manager",
  "/subscriptions",
  "/my-plan",
];

export const PRERENDER_ROUTES: PrerenderRoute[] = [
  {
    path: "/",
    title: "Gemello AGI – Preserva la Tua Identità per Sempre",
    description:
      "Gemello AGI: il tuo gemello digitale. Archivia memorie, clona la voce e lascia un'eredità digitale sicura alle generazioni future.",
    h1: "Gemello AGI: il tuo gemello digitale per sempre",
    body: [
      "Gemello AGI conserva ricordi, voce, preferenze e contenuti personali in un gemello digitale accessibile dal tuo account.",
      "La piattaforma unisce memoria AI, agenda, gestione del tempo, backup crittografati, eredi digitali e sincronizzazione tra web app, desktop e app native.",
      "Puoi iniziare gratis, esplorare le funzioni pubbliche e poi scegliere il piano cloud più adatto al tuo archivio personale.",
      "Dove vivono i tuoi dati? L’account usa Lovable Cloud; AI, voce e notifiche possono coinvolgere fornitori esterni. I backup .gdtwin sono cifrati sul dispositivo, mentre ricordi, chat e foto ordinari restano leggibili dal server per erogare il servizio.",
    ],
  },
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
      "I backup .gdtwin e i documenti cifrati sul dispositivo usano AES-256-GCM; i contenuti ordinari non sono tutti end-to-end. La tabella fornitori descrive dati, finalità e limiti di conservazione. Le precedenti schermate sanitarie sono disattivate senza cancellare i dati esistenti.",
      "L'EULA definisce la licenza d'uso personale e non trasferibile dell'applicazione, i limiti di responsabilità, gli abbonamenti e la cancellazione dell'account con eliminazione completa dei dati.",
      "Puoi esercitare in qualsiasi momento i diritti di accesso, rettifica, portabilità e cancellazione scrivendo a info@eternytwin.com.",
    ],
  },
  {
    path: "/plans",
    title: "Piani e prezzi | Gemello AGI",
    description:
      "Piani di Gemello AGI: accesso gratuito, abbonamenti annuali Oro, Platino, Palladio, Uranio, Plutonio e licenza LifeTime Einstenio.",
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
  {
    path: "/install",
    title: "Installa l'app web | Gemello AGI",
    description:
      "Come installare Gemello AGI come app su Windows, macOS, Linux, iPhone e Android: guida rapida all'installazione della web app.",
    h1: "Installa Gemello AGI sul tuo dispositivo",
    body: [
      "Gemello AGI è una web app installabile: dal browser scegli \"Installa app\" o \"Aggiungi alla schermata Home\" e l'icona compare come una normale applicazione.",
      "Su Windows, macOS e Linux l'app si apre in finestra dedicata, funziona offline per le funzioni locali e riceve gli aggiornamenti automaticamente.",
      "Su iPhone e iPad usa Safari, poi Condividi e Aggiungi alla schermata Home; su Android usa Chrome e il menu Installa applicazione.",
    ],
  },
  {
    path: "/store",
    title: "App Store e Google Play | Gemello AGI",
    description:
      "Gemello AGI sugli store: scarica l'app nativa per iPhone e iPad dall'App Store e per Android da Google Play, con acquisti in-app per lo spazio cloud.",
    h1: "Gemello AGI su App Store e Google Play",
    body: [
      "L'app nativa di Gemello AGI è disponibile per iOS su App Store e per Android su Google Play.",
      "Gli acquisti in-app servono esclusivamente ad ampliare lo spazio cloud dedicato a memorie, video e backup crittografati.",
      "Tutte le funzioni restano sincronizzate tra app native, web app e desktop tramite il tuo account.",
    ],
  },
  {
    path: "/gift",
    title: "Regala un abbonamento | Gemello AGI",
    description:
      "Regala Gemello AGI: invia un abbonamento via email a una persona cara e donale il suo gemello digitale con memorie, voce ed eredità digitale.",
    h1: "Regala Gemello AGI",
    body: [
      "Con il regalo digitale puoi donare un abbonamento a Gemello AGI: inserisci l'email del destinatario e riceverà il codice per attivare il piano.",
      "Il destinatario attiva il piano al primo accesso, senza carte di credito né rinnovi automatici.",
      "È il modo più semplice per aiutare un familiare a conservare ricordi, voce e storia personale per le generazioni future.",
    ],
  },
  {
    path: "/csae-policy",
    title: "Child Safety Standards Policy | Gemello AGI",
    description:
      "Policy CSAE di Gemello AGI: tolleranza zero verso abusi e sfruttamento sessuale di minori, moderazione, segnalazioni e contatti dedicati.",
    h1: "Child Safety Standards Policy (CSAE)",
    body: [
      "Gemello AGI applica una politica di tolleranza zero verso contenuti di abuso e sfruttamento sessuale di minori (CSAE).",
      "Ogni contenuto pubblico è soggetto a moderazione e filtro automatico; gli account che violano la policy vengono chiusi immediatamente.",
      "Le segnalazioni possono essere inviate a info@eternytwin.com e vengono gestite con priorità, con collaborazione alle autorità competenti.",
    ],
  },
  {
    path: "/delete-account",
    title: "Eliminazione account e dati | Gemello AGI",
    description:
      "Come richiedere l'eliminazione dell'account Gemello AGI e la cancellazione definitiva di tutti i dati personali, memorie e backup.",
    h1: "Eliminazione dell'account Gemello AGI",
    body: [
      "Puoi eliminare l'account direttamente dall'app: la cancellazione rimuove in modo definitivo memorie, media, campioni vocali e preferenze.",
      "Per assistenza usa il modulo di contatto integrato; non inserire referti o dati clinici. Le precedenti schermate sanitarie sono disattivate senza cancellare i dati già presenti.",
      "L’eliminazione è irreversibile e non dà diritto a rimborsi totali o parziali per gli abbonamenti già attivi, fatti salvi i diritti inderogabili previsti dalla legge.",
    ],
  },
  {
    path: "/sitemap",
    title: "Mappa del sito | Gemello AGI",
    description:
      "Mappa del sito Gemello AGI: tutte le sezioni pubbliche, funzioni, piani, download, assistenza e documenti legali in un unico indice.",
    h1: "Mappa del sito Gemello AGI",
    body: [
      "Sezioni principali: Home, Esplora le funzioni, Piani e prezzi, Scarica l'app, Installa la web app, Store.",
      "Assistenza e informazioni: F.A.Q., Contatti, Regala un abbonamento.",
      "Documenti legali: Privacy Policy ed EULA, Contratto di licenza, Child Safety Standards Policy, Eliminazione account.",
    ],
  },
];
