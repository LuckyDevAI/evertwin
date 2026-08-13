# Fix hero: alonature bianche e lettera "I" mangiata

## Problema
L'attuale hero (`gemini-hero-transparent-v2`) è stato ripulito con un'elaborazione AI: ha lasciato residui bianchi/grigi attorno al testo e ha eroso parte della lettera "I" di "AI". Su sfondo scuro i difetti sono evidenti.

## Soluzione
Rifare la trasparenza in modo deterministico, pixel per pixel, partendo dall'immagine originale con la scacchiera grigia, senza rigenerazione AI (che è la causa delle lettere danneggiate).

Passi:
1. Recuperare il PNG originale con scacchiera (`Gemini_Generated_Image_x6jt6hx6jt6hx6jt.png`). Se non più disponibile in sandbox, chiedere di ricaricarlo.
2. Rimozione sfondo algoritmica: rilevare i due grigi della scacchiera (e il bianco puro di bordo) con tolleranza stretta, applicare flood-fill dai bordi in modo che grigi/bianchi **interni** alle lettere non vengano cancellati.
3. Anti-alias pulito: de-fringe sui bordi (rimozione dell'alone chiaro residuo) e alpha morbido a 1-2 px, senza erodere i glifi.
4. Verifica visiva su fondo nero e su fondo chiaro: nessuna zona bianca, "GEMINI ♊ / LA TUA AI SEI TU / VIVREMO PER SEMPRE" integro, in particolare la "I" di "AI".
5. Caricare la versione corretta come nuovo asset CDN e aggiornare i riferimenti in `src/pages/Index.tsx`, `src/pages/Home.tsx`, `src/pages/Download.tsx`.

## Note tecniche
- Elaborazione con Pillow/numpy nel sandbox (nessuna dipendenza aggiunta al progetto).
- Nuovo pointer `src/assets/gemini-hero-clean-v3.png.asset.json`; il vecchio asset resta finché la nuova versione non è verificata, poi può essere rimosso.
- Nessuna modifica a layout o dimensioni dell'hero.
