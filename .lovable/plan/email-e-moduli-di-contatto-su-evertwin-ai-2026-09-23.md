# Email e moduli di contatto su evertwin.ai

## Obiettivo

- Indirizzo generale: **info@evertwin.ai** (DNS gestito su Cloudflare).
- Indirizzo assistenza: **support@evertwin.ai**, usato quando il chatbot non riesce a risolvere.
- Entrambi raggiungibili tramite **modulo di contatto** dentro l'app, non solo con link email.

## Cosa cambia per chi usa l'app

1. **Pagina Contatti**
   - L'indirizzo mostrato diventa info@evertwin.ai (oggi è info@eternytwin.com).
   - Sotto i recapiti compare un **modulo**: nome, email, oggetto, messaggio, invio. Il messaggio arriva a info@evertwin.ai e la persona riceve conferma a video.

2. **Chatbot F.A.Q.**
   - Quando il chatbot non risolve (risposta insoddisfacente o pulsante "Non ho risolto"), compare un pulsante **"Scrivi all'assistenza"**.
   - Si apre lo stesso modulo, precompilato con la domanda fatta al chatbot e le ultime battute della conversazione; il messaggio arriva a **support@evertwin.ai**.

3. **Pagine legali e informative**
   - Privacy, EULA, Termini, CSAE, Contatti: l'email di riferimento passa da info@eternytwin.com a **info@evertwin.ai**.
   - La pagina Eliminazione dati usa già support@evertwin.ai e resta invariata.

## Dettagli tecnici

- Nuova funzione server `send-contact-message` (pubblica, senza login): riceve nome, email, oggetto, messaggio e destinazione (`info` o `support`), valida i campi, limita la lunghezza, applica un semplice limite di frequenza per indirizzo IP/email e invia via SMTP (stesso trasporto di `send-email`, con `replyTo` impostato sull'indirizzo di chi scrive).
- Destinatari fissi lato server (`info@evertwin.ai` / `support@evertwin.ai`) — non passati dal browser, per evitare abusi.
- Nuovo componente riusabile `ContactForm` usato sia in `src/pages/Contact.tsx` sia nel dialogo di escalation di `src/components/FAQChatbot.tsx`.
- Sostituzione dell'indirizzo in: `src/pages/Contact.tsx`, `PrivacyPolicy.tsx`, `PrivacyTerms.tsx`, `PrivacyEula.tsx`, `CsaePolicy.tsx`, `src/i18n/eulaContent.ts` (IT + EN), inclusi i dati strutturati SEO della pagina Contatti.
- Nessuna nuova chiave di traduzione: testi in italiano coerenti con le pagine esistenti.

## Configurazione posta (da verificare fuori dal codice)

Il mittente attuale è impostato in `SMTP_FROM`. Perché le email partano da evertwin.ai senza finire nello spam servono su Cloudflare i record **SPF, DKIM e DMARC** del provider SMTP in uso, e `SMTP_FROM` allineato a info@evertwin.ai.

Dimmi se vuoi che aggiorni anche `SMTP_FROM` a info@evertwin.ai: quel valore è un segreto e va cambiato con la tua conferma.
