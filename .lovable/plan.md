# Sicurezza, trasparenza privacy e verifica tecnica

Obiettivo: irrobustire il caricamento di codice esterno, eliminare le contraddizioni nei testi legali (dati sanitari, "end-to-end", fornitori AI e notifiche) e produrre una verifica documentata delle protezioni dichiarate.

## 1. Codice caricato da fornitori esterni

Stato attuale verificato: la pagina carica uno script da `unpkg.com` (bridge app native, versione già fissata a 1.1.3) senza controllo di integrità; il convertitore video scarica moduli sempre da `unpkg.com`; le notifiche usano la libreria OneSignal inclusa nell'app.

Interventi:
- Portare in casa lo script del bridge nativo e i file del convertitore video (copia servita dal nostro dominio), così nessun terzo può cambiare il codice sotto di noi.
- Dove un file esterno resta necessario, aggiungere il controllo di integrità (SRI) e `crossorigin`, mantenendo versioni fisse.
- Aggiungere un controllo periodico delle vulnerabilità delle librerie (scansione dipendenze prima di ogni rilascio) e annotarlo in RELEASES.md.

## 2. Intestazioni di sicurezza (CSP e affini)

Stato attuale verificato: nessuna intestazione di sicurezza è definita nel progetto (esiste solo il file dei reindirizzamenti, senza `_headers`).

Interventi: creare `public/_headers` con
- Content-Security-Policy (in modalità solo-segnalazione per una prima fase, poi bloccante) con elenco esplicito dei domini ammessi: backend Lovable Cloud, OneSignal, eventuali CDN residui;
- `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` limitata a microfono/fotocamera/geolocalizzazione dove servono davvero.
Verifica dopo la pubblicazione che le intestazioni arrivino davvero al browser e che nulla dell'app si rompa (audio, modelli AI locali, notifiche).

## 3. Coerenza dei testi legali

Contraddizioni verificate nella pagina Privacy/EULA:
- riga 136 e 176: "dati sanitari crittografati end-to-end"; riga 152: base giuridica per dati sanitari; riga 164: cancellazione dati sanitari;
- riga 228-230: "non raccoglie, non elabora e non archivia dati sanitari";
- righe 386 e 396: allegati e download di "documenti sanitari".

Interventi:
- Decidere e applicare una versione unica. Proposta: mantenere la funzione documenti personali senza qualificarli come dati sanitari clinici, oppure dichiarare apertamente il trattamento con base giuridica e conservazione. Serve la scelta dell'utente (domanda sotto).
- Sostituire ovunque "end-to-end" con la descrizione esatta: cifratura in transito (TLS) e a riposo (AES-256-GCM), specificando quali contenuti sono cifrati con chiave derivata dalla password dell'utente e quindi illeggibili dal server, e quali no.
- Aggiungere una tabella fornitori: Lovable Cloud (backend, UE/USA), Google Gemini e MiniMax tramite gateway AI (contenuti inviati solo dopo consenso), OneSignal (identificativo dispositivo e ID utente per le notifiche), ElevenLabs per la voce. Per ciascuno: dati inviati, finalità, conservazione, come revocare.
- Allineare gli stessi punti nell'EULA e nelle versioni in inglese.

## 4. Verifica tecnica indipendente (audit interno documentato)

Produrre un documento `docs/security-audit.md` con esiti reali, non dichiarazioni:
- elenco tabelle con controllo accessi attivo e policy, con prova che un utente non vede i dati di un altro;
- verifica che i file (foto, video, voce, backup) siano in spazi privati con link firmati a scadenza breve;
- prova di esportazione dati e di cancellazione effettiva dell'account, incluso il cestino a 30 giorni;
- percorso di recupero account, accesso eredi e revoca immediata di un erede;
- consenso, revoca e limiti anti-abuso per la clonazione vocale (consenso registrato, blocco su voce non propria, tracciamento tentativi).
Ogni punto non conforme diventa una correzione applicata nello stesso ciclo.

## Dettagli tecnici

- `index.html`: rimozione script unpkg → asset locale in `public/vendor/`, oppure SRI.
- `src/hooks/useVideoConverter.ts`: `baseURL` verso file serviti dal nostro dominio.
- `public/_headers`: nuovo file con CSP e header di sicurezza; CSP deve consentire `wasm-unsafe-eval` per i modelli AI locali e `blob:`/`worker-src` per i worker esistenti.
- `src/pages/PrivacyEula.tsx`, `src/i18n/eulaContent.ts`, `src/pages/PrivacyPolicy.tsx`: riscrittura sezioni cifratura, dati sanitari, fornitori.
- Nuovo `docs/security-audit.md` con checklist ed esiti; query di verifica su policy e grant eseguite sul backend.

## Fuori ambito

Nessuna modifica alle funzionalità dell'app o alla grafica.
