# Home più chiara e nome unico "Gemello AGI"

Primo giro: una promessa principale, vetrina ridotta, fiducia prima della registrazione, nome e lingua uniformi. Consensi granulari, log accessi e anteprima dati verso terzi restano per il secondo giro.

## 1. Una promessa sola

La pagina iniziale apre con:

"Conserva e organizza la tua memoria personale, con pieno controllo su privacy ed eredità digitale."

Subito sotto, tre percorsi cliccabili al posto dell'elenco lungo:

- **Ricordi** — foto, voce, testi, organizzati e ritrovabili
- **Assistente personale** — agenda, promemoria, risposte
- **Eredità digitale** — chi accede, quando, e come si esporta tutto

I tre riquadri portano direttamente alla funzione corrispondente. I numeri in alto (99.9%, 5010+, 24/7) restano come sono.

## 2. Vetrina ridotta

- In apertura restano solo i tre percorsi con un esempio reale di cosa si ottiene.
- Il catalogo completo delle funzioni e la lista "in arrivo" si spostano sotto un pulsante "Esplora tutte le funzioni" che porta alla pagina Esplora già esistente.
- Nessuna funzione viene rimossa: cambia solo dove appare.

## 3. Fiducia prima di registrarsi

- Accanto a "Prova senza account" nasce un **tour guidato dentro l'app**: contenuti d'esempio (un ricordo, una nota vocale finta, un erede fittizio) caricati solo sul dispositivo, con passaggi evidenziati sui tre percorsi. Un pulsante "Esci dalla demo" cancella tutto.
- Nuova scheda **"Dove vivono i miei dati?"**, raggiungibile dalla pagina iniziale e dalla demo: dove sono conservati i dati, chi li vede, quali fornitori sono coinvolti, come si esporta e come si cancella. Rimanda al documento di sicurezza già scritto.

## 4. "Per sempre" spiegato

Al posto della promessa di immortalità, quattro garanzie concrete, ripetute in home e nella scheda dati:

- esportazione cifrata e verificabile del proprio archivio
- formato di esportazione documentato
- istruzioni per gli eredi
- cancellazione dell'account e revoca immediata degli accessi

## 5. Nome e lingua uniformi

- Un solo nome ovunque: **Gemello AGI**. Sostituzione di "Gemello AI", "Gemello Digitale", "Gemello 3AI" nei testi visibili del sito e dell'app (i nomi già depositati sugli store restano invariati).
- La scheda dell'app installabile dichiara la lingua italiana invece dell'inglese.
- Correzione del refuso "FligthAwar" → "FlightAware" in tutti i punti in cui appare, mantenendo il collegamento alla funzione.

## Dettagli tecnici

- `src/components/HeroSection.tsx`: nuovo titolo, sottotitolo, tre card percorso; stat invariate; secondo CTA collegato al tour.
- `src/components/FunctionsShowcase.tsx` (usato in `src/pages/Home.tsx`): sezione iniziale ridotta ai tre percorsi + link a `/explore`; catalogo e "in arrivo" spostati sotto toggle.
- Nuovo `src/components/GuidedDemo.tsx` + stato locale (`localStorage`, nessuna scrittura sul backend) per contenuti d'esempio e overlay di tour; avvio da `/explore?demo=1`.
- Nuova sezione/pagina "Dove vivono i miei dati?" (`src/pages/DataHome.tsx` + rotta in `App.tsx`), contenuto derivato da `docs/security-audit.md` e dalle pagine privacy.
- `vite.config.ts` manifest PWA: `lang: "it"`, `dir: "ltr"`, nome allineato.
- Refuso e brand: `src/pages/Home.tsx`, `src/components/FunctionsShowcase.tsx`, `src/components/FlightAwareManager.tsx`, `src/lib/functionIcons3d.ts`, `src/i18n/translations.ts`, `index.html`, `public/llms.txt`.
- Nessuna modifica a logica di pagamento, backend, policy di sicurezza o palette colori.

## Fuori ambito (secondo giro)

Consenso granulare per voce clonata, anteprima dei dati inviati a terzi, revoca immediata, log accessi e avvisi di sicurezza.
