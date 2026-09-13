# Fix acquisti in-app su iOS: "Lo Store non risponde" e ripristino bloccato

## Cosa succede oggi

Nella schermata dei piani, toccando ARGENTO l'app attende la risposta dello Store per 30 secondi e poi mostra l'avviso "Lo Store non risponde". Subito dopo, il pulsante "Ripristina acquisti" resta a girare all'infinito: il ripristino non ha alcun limite di tempo, quindi se lo Store non risponde la rotella non si ferma mai e il messaggio "Ripristino acquisti in corso..." resta appeso.

In fondo alla pagina compare anche l'etichetta tecnica "nav.logout" al posto della parola "Esci", perché quella voce di testo non esiste nelle traduzioni.

Nota: non è possibile stabilire da qui se la mancata risposta dipenda dal collegamento con l'App Store o dalla configurazione dei prodotti sandbox; il piano rende quindi il comportamento robusto e diagnosticabile, invece di lasciare l'app appesa.

## Cosa cambio

1. **Ripristino acquisti che non si blocca mai**
   - Limite di tempo di 20 secondi anche per il ripristino: allo scadere la rotella si ferma e appare un messaggio chiaro invece di restare in attesa.
   - Se il ponte con lo Store non è disponibile, messaggio esplicito ("Store non raggiungibile") anziché un silenzioso "nessun acquisto trovato".

2. **Acquisto più tollerante**
   - Se al momento del tocco il collegamento con lo Store non è ancora pronto, l'app attende qualche secondo che si attivi prima di avviare l'acquisto, invece di fallire o restare in attesa a vuoto.
   - Attesa portata da 30 a 45 secondi (l'autenticazione sandbox Apple può richiedere più tempo), con pulsante "Riprova" nel messaggio di errore.
   - Il dettaglio tecnico dell'errore resta visibile, utile per le verifiche con Apple.

3. **Etichetta "Esci"**
   - Aggiunta la voce di testo mancante in tutte le lingue, così al posto di "nav.logout" si legge "Esci" (e la traduzione corrispondente).

## Dettagli tecnici

- `src/hooks/useInAppPurchases.ts`: timeout su `restorePurchases` (Promise.race con 20s), stato `restoring` distinto da `loading`, attesa attiva del bridge (`hasWTNBridge`) fino a ~5s prima di `bridge.inAppPurchase`, timeout acquisto a 45s, nuovo reason `restore_timeout` / `no_bridge` restituito al chiamante.
- `src/components/FrozenPlans.tsx`: usa `restoring` per lo spinner, toast dedicati per timeout e bridge assente, dismiss garantito del toast in ogni ramo.
- `src/components/PurchaseUnavailableDialog.tsx`: aggiunta azione "Riprova" (callback `onRetry`) accanto a "Ripristina acquisti" e "Chiudi".
- `src/i18n/translations.ts`: aggiunta chiave `nav.logout` in tutte le lingue presenti.
- Nessuna modifica ai product ID né alla validazione server (`validate-purchase`).
