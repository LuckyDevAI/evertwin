# Template risposte Resolution Center

> Scrivi sempre in inglese nel Resolution Center. Le sezioni in italiano sono solo copia di riferimento interna.

## Risposta tipo per Guideline 2.1(b) — IAP demonstration

### English (da incollare in App Store Connect Resolution Center)

```
Dear App Review Team,

Thank you for your feedback.

The In-App Purchases for Gemello 3AI can be accessed as follows:

1. Launch the app on iOS and sign in with the review account:
   - Email: review@eterny.demo
   - Password: AppleReview2026!
   (This account is intentionally set to the FROZEN plan so all upgrade buttons remain visible.)

2. From the Home screen, open the hamburger menu (☰) in the top-left corner.

3. Tap "Il mio piano".

4. Scroll down to "Aggiorna il tuo piano".

5. Tap any "Abbonati" button.

6. The native StoreKit purchase sheet will open in Sandbox mode.

Important technical notes:
- On the iOS native build, only Apple In-App Purchase options are displayed. Stripe and Google Play billing are hidden to comply with Guideline 3.1.1.
- All IAP product IDs are configured in App Store Connect.
- Purchases are validated server-side using the App Store Server API v2.
- The Paid Applications Agreement has already been accepted in App Store Connect.

Please let us know if you need any additional information.

Best regards,
The Gemello 3AI Team
```

### Italian (copia di riferimento interna)

```
Gentile Team di Revisione,

Grazie per il vostro feedback.

Gli In-App Purchase di Gemello 3AI sono accessibili come segue:

1. Avvia l'app su iOS e accedi con l'account recensione:
   - Email: review@eterny.demo
   - Password: AppleReview2026!
   (Questo account è impostato intenzionalmente sul piano FROZEN in modo che tutti i pulsanti di upgrade rimangano visibili.)

2. Dalla Home, apri il menu hamburger (☰).

3. Tocca "Il mio piano".

4. Scorri fino a "Aggiorna il tuo piano".

5. Tocca un pulsante "Abbonati" qualsiasi.

6. Si aprirà il foglio di acquisto nativo StoreKit in modalità Sandbox.

Note tecniche:
- Sul build iOS nativo vengono mostrate solo le opzioni di In-App Purchase Apple. Stripe e Google Play sono nascosti per conformità alla Guideline 3.1.1.
- Tutti gli ID prodotto IAP sono configurati in App Store Connect.
- Gli acquisti sono validati lato server tramite App Store Server API v2.
- L'accordo Paid Applications è già stato accettato in App Store Connect.

Restiamo a disposizione per ulteriori informazioni.

Cordiali saluti,
Il team di Gemello 3AI
```

## Come adattare il template
- Sostituisci "Gemello 3AI" con il nome display della nuova app.
- Aggiorna email/password dell'account recensione se diversi.
- Aggiorna i nomi delle schermate se la navigazione cambia.
- Mantieni il formato: percorso passo-passo + note tecniche + invito a contattare.

---

## Risposta tipo per NFC / External Hardware — Not Applicable (TopTickets)

### English (da incollare in App Store Connect Resolution Center)

```
Dear App Review Team,

Thank you for your feedback.

We would like to clarify that TopTickets does NOT use NFC and does NOT pair with any external hardware device.

Ticket validation is performed exclusively via:
1. QR code scanning using the device's built-in camera (AVFoundation framework).
2. A 4-digit PIN fallback, validated server-side through our secure API.

Technical confirmation:
- Our Info.plist does not declare NFCReaderUsageDescription.
- The application binary does not link CoreNFC.framework.
- No Bluetooth or external accessory profiles are configured.
- All ticket verification logic is handled remotely; the app acts only as a scanner and display client.

If you need any further information, please let us know.

Best regards,
The TopTickets Team
```

### Italian (copia di riferimento interna)

```
Gentile Team di Revisione,

Grazie per il vostro feedback.

Desideriamo chiarire che TopTickets NON utilizza NFC e NON si accoppia con alcun dispositivo hardware esterno.

La validazione dei biglietti avviene esclusivamente tramite:
1. Scansione del codice QR tramite la fotocamera integrata del dispositivo (framework AVFoundation).
2. PIN a 4 cifre come fallback, validato lato server tramite la nostra API sicura.

Conferma tecnica:
- Il nostro Info.plist non dichiara NFCReaderUsageDescription.
- Il binario dell'applicazione non linka CoreNFC.framework.
- Non sono configurati profili Bluetooth o Accessori Esterni.
- Tutta la logica di verifica dei biglietti è gestita remotamente; l'app funge solo da client scanner e display.

Restiamo a disposizione per ulteriori informazioni.

Cordiali saluti,
Il team di TopTickets
```

---

## Risposta tipo per Guideline 2.3.10 — Google Play references in iOS binary (TopTickets)

### English (da incollare in App Store Connect Resolution Center)

```
Dear App Review Team,

Thank you for the detailed feedback regarding Guideline 2.3.10.

We have addressed the issue in the new build:

1. All references to Google Play (URLs, store badge image, and label "Google Play Families Policy") have been removed from the iOS binary.
2. The Android store badge component is now loaded via a separate lazy-loaded JavaScript chunk that is only fetched when the application detects it is running outside of the iOS native wrapper. As a result, the iOS binary no longer contains any "play.google.com" string, any Google Play badge asset, or any visible reference to Google Play.
3. The CSAE / child safety policy page has been updated to cite generic international CSAE standards instead of "Google Play Families Policy".
4. The Download page on the iOS native build now shows only the Apple App Store badge.

The functionality of the app is unchanged: TopTickets is a ticketing platform for live events. Users browse events, purchase tickets via Apple In-App Purchase / Apple Pay where applicable, and validate tickets at the venue through QR scanning and a 4-digit PIN. The app does not depend on or promote any third-party distribution platform.

The new build has been uploaded for review.

Best regards,
The TopTickets Team
```

### Italian (copia di riferimento interna)

```
Gentile Team di Revisione,

Grazie per il dettagliato feedback relativo alla Guideline 2.3.10.

Abbiamo risolto il problema nella nuova build:

1. Tutti i riferimenti a Google Play (URL, immagine badge dello store, etichetta "Google Play Families Policy") sono stati rimossi dal binario iOS.
2. Il componente del badge dello store Android viene ora caricato tramite un chunk JavaScript lazy separato, recuperato solo se l'app rileva di NON essere in esecuzione nel wrapper nativo iOS. Di conseguenza il binario iOS non contiene più alcuna stringa "play.google.com", alcun asset badge Google Play, né alcun riferimento visibile a Google Play.
3. La pagina policy CSAE / sicurezza dei minori è stata aggiornata citando gli standard internazionali CSAE generici invece di "Google Play Families Policy".
4. La pagina Download sul build iOS nativo mostra ora solo il badge App Store.

Le funzionalità dell'app sono invariate: TopTickets è una piattaforma di biglietteria per eventi live. Gli utenti consultano gli eventi, acquistano i biglietti tramite Apple In-App Purchase / Apple Pay dove applicabile, e li validano in loco tramite scansione QR e PIN a 4 cifre. L'app non dipende né promuove alcuna piattaforma di distribuzione di terze parti.

La nuova build è stata caricata per revisione.

Cordiali saluti,
Il team di TopTickets
```


---

## Account Deletion (Guideline 5.1.1(v)) — TopTickets

### English (Resolution Center reply)

```
Dear App Review Team,

Thank you for the feedback regarding Guideline 5.1.1(v).

The current build of TopTickets fully supports in-app account deletion, initiated and completed entirely from within the app — no website visit, phone call, or email is required.

How the reviewer can reproduce the flow on a physical device:

1. Sign in with the demo account (or any newly created account).
2. Tap the profile icon to open "La Mia Dashboard" (My Dashboard).
3. Scroll to the tabs section and select the "Impostazioni" (Settings) tab.
4. Tap the red "Elimina Account" (Delete Account) row.
5. On the deletion screen, type "ELIMINA" in the confirmation field and tap "Elimina definitivamente" (Delete permanently).
6. The account, all personal data, tickets, bookings, messages and linked social identities are permanently removed from our backend; the session is closed and the user is returned to the home screen.

Notes:
- Deletion is permanent, not a temporary deactivation.
- The action is executed server-side by a dedicated function ("delete-my-account") that removes the user from auth.users and cascades the removal of all related personal data.
- The only data that may be retained, in anonymized form, are validated ticket records that we are legally required to keep for fiscal/tax purposes. This is clearly disclosed to the user on the confirmation screen.

A screen recording captured on a physical iPhone showing the full flow (account creation → login → Settings → Delete Account → confirmation → account removed) is attached to this submission and included in the App Review Information notes for future submissions.

Best regards,
The TopTickets Team
```

### Italiano (copia di riferimento interna)

```
Gentile Team di Revisione,

Grazie per il feedback relativo alla Guideline 5.1.1(v).

La build attuale di TopTickets supporta pienamente l'eliminazione dell'account direttamente dall'interno dell'app: l'intera procedura si avvia e si completa nell'app, senza necessità di visitare un sito web, telefonare o inviare email.

Come riprodurre il flusso su dispositivo fisico:

1. Accedere con l'account demo (o un nuovo account appena creato).
2. Toccare l'icona profilo per aprire "La Mia Dashboard".
3. Scorrere fino alla sezione tab e selezionare la tab "Impostazioni".
4. Toccare la voce rossa "Elimina Account".
5. Nella schermata di eliminazione, digitare "ELIMINA" nel campo di conferma e toccare "Elimina definitivamente".
6. L'account, i dati personali, i biglietti, le prenotazioni, i messaggi e gli account social collegati vengono rimossi permanentemente dal nostro backend; la sessione viene chiusa e l'utente viene riportato alla home.

Note:
- L'eliminazione è permanente, non una disattivazione temporanea.
- L'operazione è eseguita lato server da una function dedicata ("delete-my-account") che rimuove l'utente da auth.users e cancella a cascata tutti i dati personali correlati.
- Gli unici dati eventualmente conservati, in forma anonimizzata, sono i record dei biglietti già validati che siamo obbligati a mantenere per finalità fiscali. Questo è chiaramente dichiarato all'utente nella schermata di conferma.

Una registrazione dello schermo realizzata su iPhone fisico, che mostra il flusso completo (creazione account → login → Impostazioni → Elimina Account → conferma → account rimosso), è allegata a questa submission e inclusa nel campo Note delle Informazioni sulla recensione per le submission future.

Cordiali saluti,
Il team di TopTickets
```

---

## Template 5.1.1(v) — Optional Registration for IAP (Gemello 3AI)

### English (da inviare al Resolution Center)

```
Dear App Review Team,

Thank you for the feedback referencing Guideline 5.1.1(v).

In the current build, user registration is no longer required to purchase In-App Purchase products. All paid plans (storage subscriptions and the lifetime "Einstenio" tier) can be purchased directly from the in-app Pricing screen without creating an account.

How to reproduce on a physical device:
1. Launch the app and open the Pricing screen (visible on the home page, no login required).
2. Tap any paid plan — the native StoreKit purchase sheet is presented immediately, tied to the reviewer's Apple ID.
3. Complete the purchase. A confirmation toast invites — but does not require — the user to register if they wish to sync the purchase across multiple devices.
4. A "Restore Purchases" button is also visible on the same public Pricing screen so users who purchased without an account can restore their entitlements on any device via their Apple ID.

Registration is presented as strictly optional, both on the Pricing screen and on the Sign-In screen, with explicit copy: "Registration is optional. You can purchase a plan without creating an account. Register only if you wish to access your purchases from multiple devices."

If the user later chooses to register, the purchased plan is automatically associated with the new account via Apple receipt validation (App Store Server API v2).

Best regards,
The Gemello 3AI Team
```

## Template 3.1.2(c) — Trial wording removed (Gemello 3AI)

### English (da inviare al Resolution Center)

```
Dear App Review Team,

Thank you for the feedback referencing Guideline 3.1.2(c).

We have removed every use of the word "trial" (and its localized equivalents "prova gratuita", "essai gratuit", "prueba gratuita", "kostenlos testen") from the entire app and from all marketing copy bundled in the binary.

The 10-day complimentary period of the FREE tier is now described with neutral terms such as "Free 10 Days" / "Accesso Gratuito 10 Giorni", and is clearly separated from the paid auto-renewable subscriptions. No discounted introductory price is presented as a "trial" anywhere in the app.

All localized strings (IT/EN/ES/FR/DE and fallbacks) in src/i18n/translations.ts have been updated accordingly; a full-text search for "trial", "prova gratuita" and "free trial" in the user-visible copy returns no matches.

Best regards,
The Gemello 3AI Team
```

---

## Template 5.1.1(v) — Account-based IAP + Changelog (Gemello 3AI)

Usa questo template quando Apple chiede chiarimenti sul perché la registrazione è necessaria per gli IAP, e includi sempre un **changelog puntuale** degli ultimi fix per dare evidenza concreta degli aggiornamenti.

### English (Resolution Center reply)

```
Dear App Review Team,

Thank you for the follow-up regarding Guideline 5.1.1(v). We would like to confirm how Gemello 3AI complies and summarize the latest fixes shipped in this build.

All In-App Purchases are strictly account-based services.

Every subscription tier (ARGENTO, ORO, PLATINO, PALLADIO, URANIO, PLUTONIO, EINSTENIO) unlocks features that cannot technically exist without a registered account:

1. Cloud storage quota (5 GB → 300 GB) — encrypted memories, photos, videos and voice recordings stored server-side and bound to the user's account ID.
2. Cross-device synchronization across iPhone, iPad and web, as required by Guideline 5.1.1.
3. Restore Purchases — receipts must be reattached to the user on a new device.
4. Digital legacy / heirs access — designated heirs gain access only via an authenticated account.
5. Server-side AI memory — the AI digital twin persists learned context against the user's account.

Features that do NOT require registration remain fully accessible:
- /explore — games (Word Hunt, Crossword, Sudoku, Chess), workout & Tabata timers, AI assistants demo
- Public pages: pricing, FAQ, EULA, Privacy Policy, CSAE policy, Sitemap
- Full landing page with feature showcase

Changelog — latest fixes shipped in this build:
- Added a public reference page at /ios-iap-info explaining account-based IAP, accessible without login.
- Removed every use of the word "trial" from the entire app and bundled marketing copy; replaced with neutral wording ("Free Plan" / "Piano Gratuito") across all 8 supported languages.
- Updated frozen-plan messaging on Home and MyPlan to "Il tuo piano gratuito è terminato…" instead of trial-based copy.
- Confirmed that on iOS native builds Stripe and Google Play options are hidden; only Apple In-App Purchase is exposed (Guideline 3.1.1).
- Reviewer account review@eterny.demo is on the FROZEN plan so all "Subscribe" buttons remain visible and the full StoreKit flow can be tested in Sandbox.
- Server-side receipt validation via App Store Server API v2 is active on the validate-purchase edge function.
- Public footer on iOS native build hides evertwin.ai and Google Play references (static test guard enforces this).

Public reference page: https://gemellodigitale.io/ios-iap-info

Please let us know if any further clarification is needed.

Best regards,
The Gemello 3AI Team
```

### Note operative
- Aggiorna il **Changelog** ogni volta che spedisci una nuova build: aggiungi una riga per ogni fix significativo (i18n, pagine pubbliche, guardie iOS, edge function, ecc.).
- Mantieni il changelog puntuale (bullet), max 8 righe — Apple lo legge velocemente.
- Cita sempre il link `/ios-iap-info` come riferimento permanente.

---

## Template 2.1(b) — Post-purchase error fix (EN)

Da usare quando Apple segnala "messaggio di errore dopo l'acquisto di un abbonamento". Personalizzare i bullet del CHANGELOG con i product ID effettivamente coinvolti.

```
Dear App Review Team,

Thank you for the detailed report regarding Guideline 2.1(b) on <DEVICE> / <OS>. We reproduced the post-purchase error and have shipped a fix in this build.

ROOT CAUSE (server-side receipt-validation bugs)

1. The lifetime In-App Purchase "<TIER_LABEL>" (product ID: <PRODUCT_ID>) was missing from our server-side product map. Every purchase was rejected with "Unknown product" *after* StoreKit had already completed the transaction — exactly the error your reviewer observed.
2. Our duplicate-purchase guard returned HTTP 409 whenever StoreKit 2 resent the same finalized transaction (a normal sandbox / App Review behavior). The client surfaced this as a generic error toast, even though the entitlement had already been granted.

FIX SHIPPED IN THIS BUILD
- Added <PRODUCT_ID> to the server product catalogue with correct storage tier and lifetime expiry.
- Made the validation endpoint fully idempotent: resent transactions return HTTP 200 with { alreadyActive: true } instead of an error.
- Server-side validation via App Store Server API v2 (signed ES256 JWT, bid = <BUNDLE_ID>) confirmed working for all tiers.

REVIEWER STEPS TO RE-TEST
1. Sign in with review@eterny.demo (FROZEN plan — all "Subscribe" buttons visible).
2. Tap any plan, including the lifetime tier. The Apple sandbox sheet appears.
3. Confirm the purchase. Entitlement is granted; no error toast.

PAID APPS AGREEMENT
Active and accepted in App Store Connect → Agreements, Tax, and Banking. All IAP products in "Ready to Submit" or "Approved" state.

Reference: https://gemellodigitale.io/ios-iap-info

Best regards,
The Gemello 3AI Team
```

**Nota operativa:** prima di inviare la risposta, eseguire il diff descritto in `common-rejections.md` → "Guideline 2.1(b)" → "Verifica pre-submit" per garantire che `PRODUCT_MAP` server e `SUBSCRIPTION_PRODUCTS` client siano allineati.
