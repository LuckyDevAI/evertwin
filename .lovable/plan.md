# Conformità Google Play — scadenze 28 ottobre 2026

Le due nuove regole riguardano contatti e posizione. Stato attuale verificato nel codice:

- **Contatti**: già conformi. `CallManager` e `WhatsAppManager` usano il Contact Picker Android (`navigator.contacts.select`), senza accesso esteso alla rubrica.
- **Posizione**: quasi conformi. `WeatherManager` chiede già posizione approssimata (`enableHighAccuracy: false`). L'unico punto non allineato è `VideoUploader`, che nel flusso permessi richiede la posizione con opzioni di default (potenzialmente precisa) e senza motivazione contestuale.

## Interventi proposti

1. **VideoUploader — posizione approssimata e contestuale**
   - Rimuovere la richiesta di geolocalizzazione dal pulsante "concedi permessi" combinato (fotocamera + microfono + posizione).
   - Se la posizione serve davvero per taggare il video, chiederla solo al momento del salvataggio, con `enableHighAccuracy: false`, `maximumAge` alto e timeout breve; altrimenti eliminarla del tutto.
   - Aggiornare i testi dei toast e l'indicatore permessi di conseguenza.

2. **Regola globale posizione approssimata**
   - Piccolo helper condiviso (es. `src/lib/geo.ts`) che espone `getApproximatePosition()` con `enableHighAccuracy: false`, così ogni futura richiesta resta nell'ambito minimo consigliato.
   - `WeatherManager` passa a usare l'helper (comportamento identico a oggi).

3. **Documentazione conformità**
   - Nota in `RELEASES.md`: Contact Picker già adottato, posizione limitata all'ambito approssimato, scadenza 28/10/2026 coperta.

## Note tecniche

Nessuna modifica al backend, ai permessi WebToNative o al manifest: l'app non dichiara `READ_CONTACTS` né `ACCESS_FINE_LOCATION` (usa solo API web). Le modifiche sono limitate a frontend e documentazione.

## Domanda aperta

Se in `VideoUploader` la posizione non viene effettivamente salvata con il video, la strada più pulita è rimuoverla del tutto: è l'opzione predefinita di questo piano salvo diversa indicazione.
