# Account recensione Apple

## Credenziali
- Email: `review@eterny.demo`
- Password: `AppleReview2026!`
- Piano associato: **FROZEN**

> Queste credenziali sono esclusivamente per la revisione Apple. Non usarle per test utente generici.

## Perché FROZEN
Un piano FROZEN mantiene visibili tutti i pulsanti "Abbonati" nella schermata "Il mio piano", permettendo al reviewer di testare tutti gli IAP senza che l'account sia su un piano attivo.

## Percorso reviewer per IAP
1. Apri **Gemello 3AI** su dispositivo iOS.
2. Accedi con le credenziali sopra.
3. Dalla Home premi il menu ☰.
4. Seleziona **"Il mio piano"**.
5. Scorri fino a **"Aggiorna il tuo piano"**.
6. Tocca un pulsante **"Abbonati"** qualsiasi.
7. Si apre il foglio nativo **StoreKit** in Sandbox.

## Note
- Non modificare il piano dell'account recensione a meno che Apple non lo richieda esplicitamente.
- Se le credenziali non funzionano, verifica in project memory [App Review Credentials](mem://auth/app-review-credentials).
- L'accordo Paid Applications deve risultare accettato in App Store Connect.