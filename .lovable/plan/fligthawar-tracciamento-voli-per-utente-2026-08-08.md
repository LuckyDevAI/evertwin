# FligthAwar — tracciamento voli per utente

Nuova funzione "FligthAwar" nella dashboard: ogni utente collega la propria chiave AeroAPI di FlightAware e può cercare voli.

## Come funziona per l'utente

1. Apre la funzione **FligthAwar** dalla dashboard (categoria Attrezzi).
2. Se non ha ancora collegato la chiave, vede una schermata di setup: link a flightaware.com/aeroapi, istruzioni brevi, campo per incollare la chiave.
3. Salvata la chiave, resta collegata sull'account (disponibile su tutti i dispositivi).
4. Ricerca voli per **numero volo** (es. AZ1234) con stato, orari, aeroporti, ritardi; e per **aeroporto** (partenze/arrivi).
5. Pulsante per scollegare/sostituire la chiave.

Nota: FlightAware richiede la registrazione personale dell'utente; non è possibile crearla automaticamente. Il piano gratuito Starter ha poche query al mese.

## Dettagli tecnici

**Database (migrazione)**
- Tabella `user_api_keys` (`user_id`, `provider`, `key_ciphertext`, timestamp, unique su user_id+provider).
- GRANT solo a `service_role`, RLS abilitata, nessun accesso da browser: la chiave non viene mai letta dal client.
- Cifratura AES-GCM lato edge function con segreto dedicato (generato automaticamente, mai esposto).

**Edge function `flightaware`**
- Valida il JWT dell'utente, azioni: `save_key`, `has_key`, `delete_key`, `flight_search`, `airport_board`.
- Decifra la chiave dell'utente e chiama `https://aeroapi.flightaware.com/aeroapi/...` con header `x-apikey`.
- Validazione input con Zod, CORS, errori chiari (401 chiave non valida, 429 quota esaurita).

**Frontend**
- Nuovo `src/components/FlightAwareManager.tsx`: stato setup-chiave, ricerca volo, tabella risultati, board aeroporto.
- Registrazione tab `flights` in `src/pages/Home.tsx` (TabId, lista tab, render).
- Voce "FligthAwar" in `src/components/FunctionsShowcase.tsx` (categoria Attrezzi) con colore accent blu vivido, descrizione e mappatura label→tab.
- Icona 3D dedicata in stile Apple squircle (aereo), registrata in `src/lib/functionIcons3d.ts`.
- Stile coerente col tema (token semantici, nessun viola/fucsia), UI touch-first verticale.
