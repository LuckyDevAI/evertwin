---
name: apple-developer-ios-review
description: Gestisce sottomissioni, risposte al Resolution Center, credenziali account recensione Apple, catalogo IAP e checklist login/permessi iOS per app native (Gemello 3AI e TopTickets). Si attiva con "Apple Developer", "App Store Connect", "Resolution Center", "IAP", "Guideline", "revisione Apple", "rejection iOS", "Sign in with Apple", "Face ID", "permessi iOS", "Info.plist".
---

# Apple Developer iOS Review

## When to use
- Ricevi una rejection o un clarification request da Apple (Guideline 2.1(b), 3.1.1, 4.1(a), 4.8, 5.1.1, CSAE, ecc.).
- Devi preparare una risposta per il Resolution Center.
- Devi verificare o aggiornare l'account recensione, i prodotti IAP, i pulsanti di login (Apple/Google/biometria) o le stringhe Info.plist.
- Stai creando una nuova app iOS nativa e vuoi riapplicare convenzioni apprese da Gemello 3AI o TopTickets.

## Progetti coperti
- **Gemello 3AI** — convenzioni storiche (account reviewer FROZEN, IAP, ecc.). Vedi sezione "Workflow" e `references/review-account.md`.
- **TopTickets** — login (Apple/Google/Email), biometria, schermata `/permessi` e Info.plist. Vedi `references/toptickets-auth-permissions-checklist.md`.

## Core conventions (Gemello 3AI)
- Nome display ufficiale per l'App Store: `Gemello 3AI` (evita conflitti con "Gemello" o "Eterny Twin" — vedi project memory [App Display Name](mem://constraints/app-display-name)).
- L'account recensione (`review@eterny.demo`) è sempre su piano **FROZEN** in modo che tutti i pulsanti "Abbonati" restino visibili.
- Su iOS nativo vengono mostrati **solo** gli In-App Purchase Apple; Stripe e Google Play sono nascosti per conformità Guideline 3.1.1.
- I pulsanti devono essere sempre cliccabili e mai disabilitati solo per review (vedi project memory [Biometric Access](mem://auth/biometric-access)).
- I video allegati ad Apple devono essere screen recording reali, non simulazioni.
- Le risposte al Resolution Center vanno scritte in **inglese**.

## Core conventions (TopTickets)
- Login Apple+Google+Email su **tutte e 3** le pagine: `/auth`, `/client-login`, `/professional-login`.
- `BiometricAuthButton` visibile sulle 3 pagine in modalità "Accedi" (mai in "Registrati"); `BiometricEnrollmentDialog` post-login; `BiometricSetup` in UserDashboard.
- Schermata unica permessi nativi: route `/permessi` (alias `/permissions`) — `src/pages/PermissionChecklist.tsx`.
- Sempre `lovable.auth.signInWithOAuth(...)` da `@/integrations/lovable`; vietato `supabase.auth.signInWithOAuth(...)` diretto.
- Info.plist deve contenere `NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, `NSFaceIDUsageDescription` (testi in italiano).

## Workflow: risposta a una rejection

> **STEP 0 — OBBLIGATORIO per Gemello 3AI, NON SALTARE.**
> Prima di scrivere **qualsiasi** parola della risposta al Resolution Center per Gemello 3AI, esegui il pre-check automatico dello stato del piano del reviewer. Se fallisce, **fermati**, applica la migration suggerita, poi riparti.
>
> ```bash
> bash knowledge://skill/apple-developer-ios-review/scripts/check-reviewer-frozen.sh
> ```
> (Copialo prima con `code--copy` in `/tmp/` se serve eseguibilità.)
>
> Lo script verifica che `review@eterny.demo` abbia un abbonamento `plan = 'frozen'`, `is_active = true`, `expires_at < now()`. Senza questa condizione i pulsanti "Abbonati" sono nascosti e Apple rigetta automaticamente con Guideline 2.1(b) — lezione appresa dalla submission `43f15411`.

1. **Identifica il progetto** (Gemello 3AI o TopTickets) e la guideline citata.
2. **Verifica se il problema è noto**: cerca in `references/common-rejections.md`.
3. Se la rejection riguarda login/biometria/permessi su TopTickets, esegui la checklist in `references/toptickets-auth-permissions-checklist.md` (sezione 5).
4. **Riproduci il percorso reviewer**:
   - Gemello 3AI → account in `references/review-account.md`.
   - TopTickets → segui il percorso Login → Profilo → Impostazioni → Permessi App.
5. **Scrivi la risposta** in inglese per il Resolution Center usando il tono di `references/resolution-center-templates.md`. Se richiede una demo, allega uno screen recording reale.
6. **Conferma la conformità** citando esplicitamente la guideline e indicando cosa è stato verificato/testato.
7. **Risottometti** e aggiorna questa skill se la rejection richiede una nuova procedura o nuova informazione.

## Validation
- ✅ Per Gemello 3AI: lo script `check-reviewer-frozen.sh` è stato eseguito **in questa sessione** ed è uscito con codice 0.
- ✅ Per TopTickets: i 6 punti della checklist in `references/toptickets-auth-permissions-checklist.md` sezione 5 sono verdi.
- La risposta è in inglese, cortese, tecnica e risponde punto per punto alla guideline citata.
- L'account recensione riesce a riprodurre il percorso descritto senza errori.
- I prodotti IAP elencati in `references/iap-catalog.md` sono configurati in App Store Connect (solo Gemello 3AI).

## App Store Connect text fields
Quando produci testo destinato a campi App Store Connect ("Elementi da testare / What to Test", "Promotional Text", "Notes for Review"), usa **solo ASCII puro**: niente emoji, niente em-dash `—`, niente simbolo `€` (usa `EUR`), niente bullet `•`. Vedi `references/app-store-connect-text-fields.md`. Errore tipico: "contiene uno o piu caratteri non validi".

## References
- `scripts/check-reviewer-frozen.sh` — pre-check obbligatorio stato reviewer FROZEN (Gemello 3AI)
- `references/review-account.md` — credenziali e configurazione account recensione
- `references/common-rejections.md` — errori Apple noti e soluzioni
- `references/iap-catalog.md` — catalogo prodotti In-App Purchase (Gemello 3AI)
- `references/resolution-center-templates.md` — template di risposta IT/EN
- `references/toptickets-auth-permissions-checklist.md` — login Apple/Google, biometria, `/permessi`, Info.plist (TopTickets)
- `references/app-store-connect-text-fields.md` — regole ASCII per campi testo App Store Connect
