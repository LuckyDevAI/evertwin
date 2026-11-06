# Firma Apple da Windows, senza Mac

Non inserire chiavi, password, certificati o profili in chat, nel repository o
negli allegati pubblici. I segreti di questa procedura sono di **GitHub**, non
del sito o di Lovable Cloud. Le chiavi Android e il keystore Play Store non servono.

## Prima: prova senza firma

Su GitHub, apri il repository collegato → **Actions** →
**iPhone - verifica e TestFlight** → **Run workflow** → modalità **verifica**.
Usa il ramo principale. Non servono certificati per questa prova.
Il risultato verifica la compilazione sul Mac cloud, ma non produce un'app
installabile su iPhone e non dimostra ancora accesso, notifiche o acquisti reali.
I minuti Mac possono essere a pagamento in base al piano GitHub.

## Certificato da Windows

Se hai già un certificato Apple Distribution `.p12` con la sua password e
private key, puoi riutilizzarlo, se valido e compreso nei profili. **Non revocare**
certificati della vecchia app WebToNative. Un `.cer` da solo non basta.

Altrimenti, con OpenSSL installato sul tuo PC, lavora in una cartella privata
fuori dal repository. I comandi chiedono le password senza scriverle nel comando:

```powershell
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -aes-256-cbc -out distribution.key.pem
openssl req -new -sha256 -key distribution.key.pem -out distribution.csr
```

In Apple Developer → **Certificates, Identifiers & Profiles** → **Certificates**,
crea un certificato **Apple Distribution**, carica solo `distribution.csr` e
scarica `distribution.cer`. Poi sul PC:

```powershell
openssl x509 -inform DER -in distribution.cer -out distribution.cert.pem
openssl pkcs12 -export -inkey distribution.key.pem -in distribution.cert.pem -name "Apple Distribution" -out distribution.p12
```

Conserva chiave e `.p12` in un archivio cifrato e le password in un gestore
password. Non si può recuperare la chiave privata dal `.cer`.

## Identificativi e profili

Team Apple: `HU4W662PZQ`.

1. Sull'identificativo **esistente** `com.lucadev3ai.gemellodigitale` abilita
   **Associated Domains**, **Sign in with Apple**, **Push Notifications** e
   **App Groups**. Non creare una nuova app in App Store Connect.
2. Registra l'identificativo dell'estensione
   `com.lucadev3ai.gemellodigitale.OneSignalNotificationServiceExtension`.
3. Registra il gruppo `group.com.lucadev3ai.gemellodigitale.onesignal` e
   collegalo a entrambi gli identificativi.
4. Genera **due profili App Store Connect**, uno per l'app e uno per
   l'estensione, scegliendo lo stesso certificato Apple Distribution.
   Devono includere le capacità appena abilitate. Scarica i `.mobileprovision`.
5. Le notifiche richiedono anche la configurazione APNs di OneSignal per lo
   stesso Bundle ID. La chiave APNs non è il certificato di firma e non è la
   chiave App Store Connect. Verifica la configurazione esistente prima di sostituirla.

## Segreti GitHub

Nel repository → **Settings** → **Environments** crea **ios-release**.
Limita l'ambiente al ramo principale e, dove disponibile nel tuo piano,
richiedi approvazione prima dell'esecuzione. Se la protezione ambiente non è
disponibile, usa segreti Actions del repository e proteggi il ramo principale:
la compilazione firmata è comunque manuale e limitata al ramo principale.

Aggiungi questi segreti direttamente su GitHub:

| Nome | Valore |
|---|---|
| `IOS_CERTIFICATE_P12_BASE64` | Contenuto `.p12` convertito in Base64 |
| `IOS_CERTIFICATE_PASSWORD` | Password di esportazione del `.p12` |
| `IOS_APP_PROFILE_BASE64` | Profilo App Store dell'app, in Base64 |
| `IOS_EXTENSION_PROFILE_BASE64` | Profilo App Store dell'estensione, in Base64 |
| `ASC_KEY_ID` | Key ID della chiave App Store Connect |
| `ASC_ISSUER_ID` | Issuer ID App Store Connect |
| `ASC_PRIVATE_KEY_BASE64` | File `.p8` App Store Connect, in Base64 |

La chiave App Store Connect si crea in **Users and Access → Integrations →
App Store Connect API** con accesso all'app e ruolo idoneo all'upload (per
esempio App Manager). Il file `.p8` è scaricabile una sola volta.

Esempio PowerShell: copia il contenuto privato direttamente negli appunti,
poi incollalo **solo nel campo del segreto GitHub**:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path ".\distribution.p12").Path)) | Set-Clipboard
```

Ripeti per i due profili e per il `.p8`, cambiando il nome del file. Base64
**non è crittografia**. Svuota gli appunti dopo ogni inserimento.
Non caricare i file nella sezione codice del repository.

## Invio TestFlight

**Actions → iPhone - verifica e TestFlight → Run workflow**:
- Ramo principale e modalità **testflight**.
- Versione corrispondente a quella desiderata in App Store Connect.
- Numero compilazione **mai usato prima** per quella versione: il numero
  automatico GitHub può essere inferiore alle vecchie compilazioni W2N;
  in quel caso scrivine uno maggiore, verificando App Store Connect.
  Sono accettati interi da 1 a 9999; se il numero automatico li supera,
  scegli un numero valido non utilizzato per la versione selezionata.

La procedura verifica Team, identità, scadenza, capacità e corrispondenza tra
certificato e profili. Importa la firma in un portachiavi temporaneo e cancella
chiavi e profili anche se un passaggio fallisce. Conserva per sette giorni solo
il pacchetto firmato `.ipa`, mai il portachiavi o i file di firma.
Apple deve elaborare il caricamento: non significa pubblicazione automatica
su App Store. Potrebbero essere richieste informazioni sulla crittografia.

## Limiti della preparazione

- Xcode è impostato su **26.2** nel Mac GitHub `macos-26`. Se GitHub cambia
  l'immagine, la procedura si ferma: imposta `IOS_XCODE_VERSION` nelle variabili
  Actions a una versione 26.x presente nell'inventario ufficiale.
- CocoaPods integra i plugin Capacitor/Cordova e l'estensione OneSignal.
  Il primo `Podfile.lock` va conservato dopo una compilazione Mac riuscita;
  non inventiamo un blocco delle dipendenze che non è stato risolto.
- La copia degli XCFramework OneSignal viene protetta automaticamente dopo
  ogni sincronizzazione: app ed estensione non possono più copiarli insieme
  nella stessa cartella. I test locali riproducono la collisione; la conferma
  della compilazione iPhone richiede un nuovo **Run workflow → verifica** sul
  codice aggiornato (non **Re-run jobs**, che riusa il vecchio codice).
- La dichiarazione privacy copre UserDefaults (Preferences, `CA92.1`) e
  assenza di tracking; verifica anche report privacy dei plugin e scheda
  **App Privacy** prima dell'invio allo store. Non è una dichiarazione completa
  di tutti i dati gestiti dal servizio.
- Prova su TestFlight: passkey/Face ID, sessione 30 giorni, ritorno dai link,
  Telfy/notifiche con app chiusa, acquisti e ripristino in ambiente Apple.

Aggiorna prima il codice dal repository, poi `bun install --frozen-lockfile`,
la compilazione delle pagine e `bun run ios:sync` (equivalente a
`CAPACITOR_PLATFORM=ios npx cap sync ios`). La procedura GitHub lo esegue per te;
non serve Xcode sul tuo PC.

Riferimenti:
- https://docs.github.com/en/actions/how-tos/deploy/deploy-to-third-party-platforms/sign-xcode-applications
- https://developer.apple.com/help/account/provisioning-profiles/create-an-app-store-provisioning-profile/
- https://documentation.onesignal.com/docs/en/ios-sdk-setup
- https://github.com/actions/runner-images/blob/main/images/macos/macos-26-Readme.md
- https://lovable.dev/blog/mobile-app-development-with-lovable