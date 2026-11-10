# iPhone tramite GitHub, senza Mac locale

## Passo 1: collegamento Apple preparato

I file `public/.well-known/apple-app-site-association` e
`public/apple-app-site-association` contengono lo stesso JSON Apple.

- Team ID: `HU4W662PZQ`.
- Bundle ID iPhone esistente: `com.lucadev3ai.gemellodigitale`.
- Identificativo completo: `HU4W662PZQ.com.lucadev3ai.gemellodigitale`.
- L'identificativo Android resta separato e non viene aggiunto al collegamento Apple.

`webcredentials` autorizza le passkey; `applinks` prepara il collegamento al sito.
Le pagine di accesso e i ritorni OAuth sono esclusi dai link universali per evitare
che un accesso nel browser venga intercettato dall'app.

## Pubblicazione e verifica

Salvare il codice non pubblica il sito: usare **Pubblica → Aggiorna** in Lovable.
Verificare poi direttamente, senza seguire reindirizzamenti:

```sh
curl -i https://gemellodigitale.io/.well-known/apple-app-site-association
curl -i https://gemellodigitale.io/apple-app-site-association
```

Apple deve ricevere HTTP 200, JSON valido e `Content-Type: application/json`,
senza accesso richiesto e senza reindirizzamento. Controllare anche `evertwin.ai`
se quel dominio viene abilitato per le passkey nella versione iPhone.

Lovable non applica `_headers` o `_redirects`: non usarli per promettere un tipo
di risposta che non è stato verificato. Se il dominio pubblicato restituisce un
tipo diverso da JSON, la consegna del file va corretta nell'hosting prima della
prova delle passkey. La risposta del sito pubblico, non quella di Vite, è decisiva.
Apple può impiegare tempo ad aggiornare la propria copia del collegamento.

## Passo 2: progetto iPhone e procedura GitHub preparati

Il progetto `ios/` usa il Bundle ID Apple esistente. Il valore predefinito
Capacitor resta Android; `CAPACITOR_PLATFORM=ios` seleziona l'identità iPhone.
Domini associati, accesso Apple, acquisti, push, gruppo OneSignal ed estensione
notifiche sono configurati nel progetto. I permessi sono descritti in italiano
e non vengono richiesti in anticipo.

La procedura manuale GitHub **iPhone - verifica e TestFlight** offre:
1. **verifica**: compilazione simulatore senza chiavi Apple;
2. **testflight**: firma e caricamento nell'app Apple esistente, solo dal
   ramo principale e con i segreti dell'ambiente `ios-release`.

Preparazione verificata localmente, **compilazione Mac e prove su iPhone ancora
da eseguire**. Segui [Firma Apple da Windows](./ios-release-secrets.md).
Non sono stati caricati certificati né avviati rilasci Apple.

Dopo modifiche alle funzioni native, aggiornare prima il progetto dal repository
collegato e poi eseguire `bun install --frozen-lockfile` e `bun run ios:sync`
(equivalente a `CAPACITOR_PLATFORM=ios npx cap sync ios`, sul Mac cloud).
GitHub esegue questi passaggi automaticamente quando avvii la procedura.

Guida Lovable: https://lovable.dev/blog/mobile-app-development-with-lovable

## Correzione controllo passkey in TestFlight

Il controllo passkey distingue l’esito «non supportato» da un errore nella
comunicazione con l’app. Su iOS ripete una sola volta il controllo, senza
richiedere Face ID; se non riesce, nel profilo resta **Riprova**. L’attivazione
non viene dichiarata riuscita senza la verifica del server.

Per provare l’aggiornamento delle pagine: **Pubblica → Aggiorna** in Lovable,
poi chiudi e riapri Gemello AGI da TestFlight e apri **Profilo**. La verifica
nel browser con una passkey di prova non conferma Face ID sul telefono reale.

Se il modulo passkey manca dalla versione installata o **Riprova** continua
a fallire, serve controllare la nuova compilazione iPhone: aggiorna prima il
progetto dal repository collegato, quindi esegui
`CAPACITOR_PLATFORM=ios npx cap sync ios` sul Mac cloud (il workflow GitHub
esegue già la sincronizzazione), e avvia **testflight** con un nuovo numero
di build. L’approvazione dei test esterni non modifica la disponibilità
delle passkey sul dispositivo.

## Rientro da Accedi con Apple

I token restituiti vengono applicati e salvati prima di aprire qualunque pagina,
anche quando Apple torna direttamente a `/home`. Il completamento è unico e ha
precedenza sulle copie delle sessioni precedenti. Se tarda, resta «Accesso in
corso…»; se fallisce, viene mostrato un messaggio con **Riprova l’accesso**.

La versione TestFlight usa le pagine di `gemellodigitale.io`: per questa
correzione basta **Pubblica → Aggiorna**, quindi chiudere e riaprire l’app.
La prova del rientro con una sessione reale nel browser non conferma il foglio
Apple e Face ID sull’iPhone: Luca deve verificare il flusso sul telefono.