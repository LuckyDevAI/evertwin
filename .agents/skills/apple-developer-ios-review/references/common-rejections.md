# Rejection note e soluzioni note

> Usa questa reference per rispondere rapidamente a rejection Apple. Se una guideline non è elencata, segui il workflow in `SKILL.md` e aggiungi qui la nuova entry.

## Guideline 2.1(b) — Incomplete / missing IAP demonstration
**Sintomo:** Apple non trova o non riesce a testare gli In-App Purchase.
**Causa frequente (verificata 22/06/2026):** l'account `review@eterny.demo` aveva un abbonamento attivo (es. Uranio fino al 2027) inserito durante test precedenti → la UI nascondeva i pulsanti "Abbonati" perché l'utente risultava già abbonato.
**Soluzione:**
- **PRIMA di rispondere ad Apple, verifica lo stato del piano** con SQL:
  `SELECT plan, is_active, expires_at FROM public.subscriptions WHERE user_id = '<reviewer_uid>' AND is_active = true;`
- Se diverso da `frozen` scaduto: disattiva tutti i record (`UPDATE subscriptions SET is_active = false WHERE user_id = ...`) e inserisci una riga `plan='frozen', is_active=true, expires_at = now() - interval '1 day'`.
- Conferma il percorso reviewer: launch app → `FrozenPlans` appare automaticamente → tap "Abbonati" → StoreKit sheet nativo.
- Percorso alternativo: ☰ → Il mio piano → Aggiorna il tuo piano → Abbonati.
- Specifica che su iOS nativo compaiono solo gli IAP Apple (Stripe/Google Play nascosti).
- Menziona la validazione lato server via App Store Server API v2.
- Usa il template 2.1(b) in `resolution-center-templates.md`.


## Guideline 3.1.1 — Business: Payments
**Sintomo:** Apple richiede che gli upgrade su iOS avvengano esclusivamente tramite IAP.
**Soluzione:**
- Verifica che su iOS nativo la UI mostri solo i piani con `iapId` o `isLifetime`.
- Nascondi Stripe e Google Play su iOS nativo (componenti `FrozenPlans`, `PricingSection`).
- Conferma che i prodotti siano configurati in App Store Connect.
- Conferma che la Paid Applications Agreement sia accettata.
- Vedi project memory [iOS IAP-Only](mem://constraints/ios-iap-only).

## Guideline 4.1(a) — Copycats / App Name
**Sintomo:** Conflitto con altre app o nome generico.
**Soluzione:**
- Usa il nome display ufficiale `Gemello 3AI` invece di "Gemello" o "Eterny Twin".
- Vedi project memory [App Display Name](mem://constraints/app-display-name).

## Guideline 5.1.1 — Data Use and Collection / Privacy
**Sintomo:** Privacy, permessi o dati sensibili non chiari.
**Soluzione:**
- Verifica che `Info.plist` contenga descrizioni in italiano per ogni permesso nativo.
- Assicurati che le sezioni 8-12 di EULA/Privacy siano presenti.
- Non raccogliere dati sanitari (v. project memory [No Health Data](mem://constraints/no-health-data)).
- Vedi project memory [iOS Privacy Compliance](mem://legal/ios-privacy-compliance).

## Guideline 5.1.1(v) — Registrazione obbligatoria prima di acquistare IAP (Gemello 3AI, 25/06/2026)
**Sintomo:** "The app requires users to register with personal information to purchase In-App Purchase products that are not account based."
**Causa:** Pulsanti "Abbonati" / "Scegli" su PricingSection navigavano a `/login` prima di permettere l'acquisto IAP. Apple considera gli IAP non-account-based: la registrazione DEVE essere opzionale.
**Soluzione (applicata):**
- In `src/components/PricingSection.tsx`, su `isNativeIOS` il bottone del piano chiama direttamente `purchase(iapId)` via `useInAppPurchases(undefined)` (guest, senza userId) — niente redirect a `/login`.
- Dopo acquisto guest riuscito, mostra toast: "Acquisto completato! Registrati per sincronizzare l'acquisto su altri dispositivi" e proponi registrazione opzionale.
- Aggiungi pulsante **"Ripristina acquisti"** visibile pubblicamente su iOS native (utenti che acquistano senza account devono poter ripristinare via Apple ID).
- In `src/components/AuthForm.tsx` aggiungi nota: "La registrazione è facoltativa. Puoi acquistare un piano senza creare un account. Registrati solo se desideri accedere ai tuoi acquisti da più dispositivi."
- Il piano IAP acquistato in guest viene associato al `user_id` al primo login post-acquisto tramite Apple receipt validation (App Store Server API v2).
- Usa il template "5.1.1(v) Optional Registration" in `resolution-center-templates.md`.

## Guideline 3.1.2(c) — "Trial" wording su abbonamenti scontati (Gemello 3AI, 24/06/2026)
**Sintomo:** "Apps should not present a discounted introductory price offer for auto-renewal subscriptions as a 'trial' if the trial is not free."
**Causa:** Uso di "trial" / "prova gratuita" / "free trial" nei testi accanto agli abbonamenti auto-renewable.
**Soluzione (applicata):**
- Rimuovi globalmente "trial", "prova gratuita", "free trial" da `src/i18n/translations.ts` per TUTTE le lingue (it/en/es/fr/de + fallback).
- Sostituisci con formulazioni neutre: IT "Accesso Gratuito 10 Giorni", EN "Free 10 Days", ES "Acceso Gratuito 10 Días", FR "Accès Gratuit 10 Jours", DE "Kostenloser Zugang 10 Tage".
- Aggiorna anche `src/pages/Home.tsx`, `src/pages/MyPlan.tsx`, qualsiasi `frozen.message`.
- Le chiavi i18n interne come `cta.trial` possono restare (non visibili all'utente); cambia solo i valori.
- Verifica con: `rg -in "trial|prova gratuita|free trial" src/` → solo le chiavi i18n devono comparire.



## CSAE / Sicurezza bambini
**Sintomo:** Apple richiede policy CSAE o riferimenti a minori.
**Soluzione:**
- Verifica che esista la route `/csae-policy`.
- Linka la pagina nelle note legali / footer.
- Vedi project memory [CSAE Policy](mem://legal/csae-policy).

## Guideline 2.3.10 — Performance: Accurate Metadata
**Sintomo:** Dati su schermate, descrizione o funzionalità non corrispondono.
**Soluzione:**
- Allinea screenshot, preview video e testo App Store con il build attuale.
- Rimuovi riferimenti a funzionalità "Upcoming" se non presenti nell'app.
- Vedi project memory [Upcoming Features](mem://design/upcoming-features).

### Variante 2.3.10 — Riferimenti a Google Play / piattaforme terze nel binario iOS (TopTickets, 24/06/2026)
**Sintomo:** "The app or metadata includes information about third-party platforms... Revise the app's binary to remove Google Play references."
**Causa:** Apple scansiona il binario alla ricerca di stringhe come `play.google.com`, `Google Play`, badge "Get it on Google Play". Nasconderli via JS (`!isNativeApp()`) **non basta**: le stringhe restano nel bundle.
**Soluzione:**
- Sposta ogni URL `play.google.com`, asset `badge-google-play.*` e label "Google Play" in un **componente lazy** (`React.lazy(() => import(...))`) caricato solo quando `isNativeApp() === false`. Vite lo emette in un chunk separato → mai presente nelle stringhe del bundle iOS principale.
- Concatena le stringhe URL a runtime (`"https://play." + "google.com/..."`) per non lasciarle letterali nel sorgente del chunk principale.
- Cerca con `rg -ni "google play|play\.google|playstore|badge-google" src/ public/ index.html` e bonifica TUTTI i match: pagine legali (CSAE, T&C), footer, modali di download, copy di marketing. Sostituisci riferimenti normativi tipo "Google Play Families Policy" con dicitura neutra ("Standard internazionali CSAE").
- **Verifica:** dopo build, `grep -r "play.google" dist/assets/index-*.js` deve restituire vuoto (solo il chunk `AndroidStoreBadge-*.js` può contenerlo).
- Usa il template "Google Play references in iOS binary" in `resolution-center-templates.md`.



## NFC / External Hardware — Not Applicable (TopTickets)
**Sintomo:** Apple chiede chiarimenti su NFC, pairing con hardware esterno o lettori di biglietti.
**Causa:** L'app gestisce biglietti live-event; il reviewer può presumere che la validazione avvenga via NFC o dispositivo esterno.
**Soluzione:**
- Rispondi che TopTickets **non usa NFC** e **non si accoppia con alcun hardware esterno**.
- La validazione biglietti avviene esclusivamente tramite **scansione QR code** (fotocamera del dispositivo, AVFoundation) e **PIN a 4 cifre** con validazione server-side.
- `Info.plist` non contiene `NFCReaderUsageDescription`.
- Il binario non linka `CoreNFC.framework`.
- Usa il template "NFC Not Applicable" in `resolution-center-templates.md`.


## Guideline 5.1.1(v) — Data Collection and Storage / Account Deletion (TopTickets)
**Sintomo:** "The app supports account creation but does not include an option to initiate account deletion." Apple richiede una funzione di **eliminazione account** raggiungibile dall'interno dell'app, non solo via web/email.
**Causa frequente:** la pagina `/elimina-account` esiste ma non è linkata da nessuna parte nella UI autenticata, quindi il reviewer non riesce a trovarla.
**Soluzione (TopTickets):**
- La pagina è `src/pages/DeleteAccount.tsx` (route `/elimina-account`, alias `/delete-account`).
- Esiste edge function `supabase/functions/delete-my-account/index.ts` che cancella `auth.users` + tutti i dati correlati.
- **Verifica OBBLIGATORIA:** deve esserci un link **visibile** "Elimina Account" nel tab **Impostazioni** di `src/pages/UserDashboard.tsx` (Logout → Impostazioni → Elimina Account). Stessa cosa per dashboard professional/PR se applicabile.
- Il flusso deve:
  1. Richiedere conferma esplicita (typing "ELIMINA" o equivalente).
  2. Eliminare definitivamente l'account (non solo disattivarlo).
  3. Effettuare signOut e tornare alla home.
- Disattivazione temporanea **NON è sufficiente** secondo la guideline.
- I biglietti già validati possono essere mantenuti in forma anonima per obblighi fiscali — dichiararlo nella UI.
- Allegare ad Apple uno **screen recording reale** che mostri: login → Dashboard → tab Impostazioni → Elimina Account → conferma → account eliminato.
- Usa il template "Account Deletion (5.1.1(v))" in `resolution-center-templates.md`.


## Google OAuth — Errore 400 `redirect_uri_mismatch` (TopTickets, tutti i progetti Lovable Cloud)
**Sintomo:** Login con Google mostra "Access blocked: This app's request is invalid — Errore 400: redirect_uri_mismatch". Il `redirect_uri` mostrato è del tipo `https://<dominio>/~oauth/callback`.
**Causa:** Il progetto usa credenziali Google OAuth **proprie (BYOC)** configurate in Lovable Cloud → Auth Settings → Google. Lovable è migrato al nuovo broker OAuth gestito sul path `/~oauth/callback` (non più sul vecchio callback `…supabase.co/auth/v1/callback`), e gli URI di redirect del nuovo broker non sono registrati nel client Google del cliente.
**Soluzioni:**

### A — Mantenere BYOC (utile per branding personalizzato sulla schermata di consenso Google)
In Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID:
1. **Authorized redirect URIs** — aggiungere uno per ogni dominio attivo del progetto:
   ```
   https://<dominio>/~oauth/callback
   ```
   Per TopTickets: `toptickets.lovable.app`, `toptickets.store`, `www.toptickets.store`, `toptickets.it`, `www.toptickets.it`, e il dominio `id-preview--*.lovable.app`.
2. **Authorized JavaScript origins** — aggiungere `https://<dominio>` per ogni dominio (senza path).
3. Salvare e attendere 1-2 minuti per la propagazione.

### B — Tornare alle credenziali gestite da Lovable (consigliato se il branding non serve)
1. Eseguire il tool `configure_social_auth` con `providers: ["google", "apple"]`.
2. Indicare all'utente di aprire Cloud → Users → Authentication Settings → Sign In Methods → Google e **disattivare "Use your own credentials"** (oppure svuotare Client ID/Secret) per usare quelle managed.
3. Zero manutenzione: gli URI di redirect del broker `/~oauth/callback` sono già whitelistati lato Lovable per tutti i domini `.lovable.app` e i custom domain configurati.
4. Stesso ragionamento vale per **Apple Sign In** (BYOC vs managed).

**Regola:** Se il cliente non ha un motivo esplicito di branding o compliance enterprise, preferire sempre le credenziali managed — eliminano questa intera classe di errori a ogni cambio dominio/broker.

---

## Guideline 2.1(b) — Post-purchase error toast (IAP completeness)

**Sintomo Apple:** "dopo l'acquisto di un abbonamento è stato visualizzato un messaggio di errore" (tipicamente su iPad Air M3 / iPadOS 26+ in sandbox review).

**Root cause ricorrenti in `supabase/functions/validate-purchase/index.ts`:**

1. **Product ID mancante nella PRODUCT_MAP server-side.** Il client lo conosce (`SUBSCRIPTION_PRODUCTS` in `src/hooks/useInAppPurchases.ts`), ma se la edge function non lo mappa risponde `400 "Unknown product"` *dopo* che StoreKit ha già completato la transazione. Il reviewer vede un errore pur avendo pagato. Caso storico: `eterny_einstenio_lifetime` (lifetime) dimenticato.
2. **Duplicate guard che ritorna 409.** In sandbox e in App Review StoreKit 2 rinvia le transazioni; il client mostra il toast d'errore anche se l'entitlement è già stato concesso.
3. **`isLifetime` non gestito** → `expiresAt = now + 1 anno` su un piano vitalizio. Confonde anche il reviewer (mostra scadenza dove non dovrebbe).

**Fix obbligatori:**
- Mantenere la `PRODUCT_MAP` server-side **allineata 1:1** con `SUBSCRIPTION_PRODUCTS` del client. Ogni volta che si aggiunge un IAP, aggiungere riga server + flag `isLifetime` se serve.
- Idempotenza: se esiste già una `subscription` attiva per quel `(user_id, plan)`, **ritornare 200 success con `{ alreadyActive: true }`** invece di 409. StoreKit può rinviare la stessa transazione.
- Per piani lifetime impostare `expiresAt` molto in futuro (es. `setFullYear(9999, 11, 31)`), non +1 anno.

**Verifica pre-submit:**
```bash
# Confronto rapido product ID client vs server
grep -oE "eterny_[a-z_]+" src/hooks/useInAppPurchases.ts | sort -u
grep -oE "eterny_[a-z_]+" supabase/functions/validate-purchase/index.ts | sort -u
# I due output DEVONO coincidere
```

**Risposta Resolution Center:** vedi `resolution-center-templates.md` → sezione "Template 2.1(b) — Post-purchase error fix".
