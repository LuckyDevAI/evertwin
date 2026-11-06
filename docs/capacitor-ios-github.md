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

## Passi successivi, non ancora eseguiti

1. Preparare il progetto iOS con il Bundle ID iPhone esistente, senza cambiare
   l'identità dell'app Android.
2. Abilitare sul progetto Apple i domini associati:
   `webcredentials:gemellodigitale.io` e `applinks:gemellodigitale.io`.
3. Preparare certificato di distribuzione, profilo di firma con i domini associati
   e chiave App Store Connect. Non inserirli nei file del progetto o in chat:
   andranno nei segreti GitHub.
4. Preparare una compilazione manuale GitHub Actions su un Mac cloud e invio
   a TestFlight. I minuti di esecuzione possono avere costi secondo il piano GitHub.
5. Verificare su iPhone registrazione e accesso con passkey/Face ID, notifiche
   e acquisti. Il solo file sul sito non abilita Face ID in un'app priva dei domini associati.

Dopo modifiche alle funzioni native, aggiornare prima il progetto dal repository
collegato e poi eseguire `npm install` e `npx cap sync` (sul Mac cloud per iOS).
Questo passo modifica solo file web statici: non richiede una nuova sincronizzazione nativa.

Guida Lovable: https://lovable.dev/blog/mobile-app-development-with-lovable