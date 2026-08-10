# Ridurre del 30% l'emblema rotondo nel banner Gemini

## Situazione
Il banner "GEMINI — LA TUA AI SEI TU" è una singola immagine (asset `gemello-digitale-logo.png`) usata in tre punti: `/download`, homepage pubblica (`Index.tsx`) e `/home`. Testo e figura rotonda dorata (le due teste integrate) sono fusi nello stesso file, quindi non è possibile ridimensionare solo l'icona via CSS.

## Cosa faccio
1. Genero una nuova versione dell'immagine con editing AI: emblema circolare dorato rimpicciolito del 30%, mantenuto nella stessa posizione a destra, sfondo stellato esteso attorno per riempire lo spazio.
2. Testo "GEMINI", "LA TUA AI SEI TU", "VIVREMO PER SEMPRE", colori, proporzioni e dimensioni totali del banner restano identici.
3. Carico la nuova immagine come asset e aggiorno il puntatore usato dalle tre pagine, così il cambio è coerente ovunque.
4. Verifico il risultato a schermo (preview mobile e desktop).

## Note tecniche
- Editing tramite `imagegen--edit_image` sull'asset esistente, stesse dimensioni in output.
- Aggiornamento del solo file `src/assets/*.asset.json` (o nuovo pointer + import) — nessuna modifica alla logica delle pagine.
