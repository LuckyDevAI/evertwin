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