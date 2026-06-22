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