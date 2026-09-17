# Chiave Apple per gli abbonamenti: diagnosi e sostituzione

## Situazione

Il codice che legge la chiave Apple è già tollerante: toglie virgolette, converte gli "a capo" scritti male, accetta entrambi i formati di chiave che Apple e OpenSSL producono. Quindi l'errore `InvalidEncoding` indica quasi certamente che il valore salvato non è una chiave valida (incollata a metà, salvata il nome del file invece del contenuto, o caratteri persi nel copia-incolla). Non esistono log recenti di questa funzione, quindi prima di sostituire la chiave serve una verifica certa.

## Cosa faremo

1. **Controllo diagnostico**
   Aggiungiamo alla funzione di convalida acquisti una modalità di autodiagnosi, riservata agli amministratori, che prova a caricare la chiave e risponde solo con esito e dettagli non sensibili: lunghezza del valore, se contiene le righe di inizio/fine, formato riconosciuto, esito della firma di prova. Nessun pezzo della chiave viene mai mostrato, registrato o restituito.

2. **Esecuzione della diagnosi**
   Lanciamo il controllo per capire esattamente cosa non va nel valore salvato.

3. **Sostituzione della chiave**
   Ti apriamo il modulo sicuro per reinserire la chiave `.p8` scaricata da App Store Connect (contenuto integrale, comprese le righe `-----BEGIN...` e `-----END...`). Verificheremo anche che l'identificativo della chiave e l'ID emittente corrispondano a quella nuova.

4. **Verifica finale**
   Ripetiamo la diagnosi: deve risultare firma ES256 riuscita. Poi controlliamo i log della funzione durante un acquisto di prova, così confermiamo che l'abbonamento venga attivato davvero.

## Cosa serve da te

- Il file `.p8` della chiave "In-App Purchase" (o "App Store Server API") scaricato da App Store Connect. Se non l'hai più, va generata una chiave nuova: Apple non permette di riscaricare la stessa.
- L'identificativo della chiave (Key ID) e l'ID emittente (Issuer ID) mostrati nella stessa pagina di App Store Connect.

## Dettagli tecnici

- `supabase/functions/validate-purchase/index.ts`: nuovo ramo `action: "diagnose_apple_key"` protetto da verifica ruolo admin (`_shared/is-admin.ts`), che chiama `importApplePrivateKey` e una `crypto.subtle.sign` di prova; risposta con soli metadati (`length`, `hasPemHeader`, `detectedFormat`, `importOk`, `signOk`, `errorName`). Nessun logging del valore.
- Nessuna modifica a `PRODUCT_MAP`, ai product ID o alla logica di convalida verso Apple.
- Aggiornamento del segreto `APPLE_IAP_PRIVATE_KEY` (ed eventualmente `APPLE_IAP_KEY_ID` / `APPLE_IAP_ISSUER_ID`) tramite il modulo sicuro dei segreti; redeploy della funzione.
