---
name: apple-developer-ios-review
description: Gestisce sottomissioni, risposte al Resolution Center, credenziali account recensione Apple e catalogo IAP di app iOS native. Si attiva con "Apple Developer", "App Store Connect", "Resolution Center", "IAP", "Guideline", "revisione Apple", "rejection iOS".
---

# Apple Developer iOS Review

## When to use
- Ricevi una rejection o un clarification request da Apple (Guideline 2.1(b), 3.1.1, 4.1(a), 5.1.1, CSAE, ecc.).
- Devi preparare una risposta per il Resolution Center.
- Devi verificare o aggiornare l'account recensione, i prodotti IAP o le procedure di test.
- Stai creando una nuova app iOS nativa e vuoi riapplicare convenzioni apprese da Gemello 3AI.

## Core conventions
- Nome display ufficiale per l'App Store: `Gemello 3AI` (evita conflitti con "Gemello" o "Eterny Twin" — vedi project memory [App Display Name](mem://constraints/app-display-name)).
- L'account recensione (`review@eterny.demo`) è sempre su piano **FROZEN** in modo che tutti i pulsanti "Abbonati" restino visibili.
- Su iOS nativo vengono mostrati **solo** gli In-App Purchase Apple; Stripe e Google Play sono nascosti per conformità Guideline 3.1.1.
- I pulsanti devono essere sempre cliccabili e mai disabilitati solo per review (vedi project memory [Biometric Access](mem://auth/biometric-access)).
- I video allegati ad Apple devono essere screen recording reali, non simulazioni.
- Le risposte al Resolution Center vanno scritte in **inglese**.

## Workflow: risposta a una rejection

> **STEP 0 — OBBLIGATORIO, NON SALTARE.**
> Prima di scrivere **qualsiasi** parola della risposta al Resolution Center, esegui il pre-check automatico dello stato del piano del reviewer. Se fallisce, **fermati**, applica la migration suggerita, poi riparti.
>
> ```bash
> bash knowledge://skill/apple-developer-ios-review/scripts/check-reviewer-frozen.sh
> ```
> (Copialo prima con `code--copy` in `/tmp/` se serve eseguibilità.)
>
> Lo script verifica che `review@eterny.demo` abbia un abbonamento `plan = 'frozen'`, `is_active = true`, `expires_at < now()`. Senza questa condizione i pulsanti "Abbonati" sono nascosti e Apple rigetta automaticamente con Guideline 2.1(b) — lezione appresa dalla submission `43f15411`.

1. **Identifica la guideline** citata nel messaggio di Apple.
2. **Verifica se il problema è noto**: cerca in `references/common-rejections.md` la guideline corrispondente.
3. **Riprodici il percorso reviewer**:
   - Accedi con l'account recensione (vedi `references/review-account.md`).
   - Segui i passaggi descritti nella risposta fino al punto di attrito.
4. **Scrivi la risposta** in inglese per il Resolution Center usando il tono di `references/resolution-center-templates.md`.
   - Se Apple chiede chiarezza su un flusso, descrivilo passo-passo.
   - Se richiede una demo, allega uno screen recording reale.
5. **Conferma la conformità** citando esplicitamente la guideline e indicando cosa è stato verificato/testato.
6. **Risottometti** e aggiorna questa skill se la rejection richiede una nuova procedura o nuova informazione.

## Validation
- ✅ Lo script `check-reviewer-frozen.sh` è stato eseguito **in questa sessione** ed è uscito con codice 0 prima di redigere la risposta.
- La risposta è in inglese, cortese, tecnica e risponde punto per punto alla guideline citata.
- L'account recensione riesce a riprodurre il percorso descritto senza errori.
- I prodotti IAP elencati in `references/iap-catalog.md` sono configurati in App Store Connect.

## References
- `scripts/check-reviewer-frozen.sh` — pre-check obbligatorio stato reviewer FROZEN
- `references/review-account.md` — credenziali e configurazione account recensione
- `references/common-rejections.md` — errori Apple noti e soluzioni
- `references/iap-catalog.md` — catalogo prodotti In-App Purchase
- `references/resolution-center-templates.md` — template di risposta IT/EN