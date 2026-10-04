# Cibus — scanner alimenti stile Yuka

## Cosa fa
1. L'utente apre **Cibus** dalla griglia funzioni.
2. Inquadra il codice a barre di un prodotto con la fotocamera (posteriore), oppure digita il numero a mano.
3. Cibus mostra la scheda prodotto: foto, nome, marca, **punteggio 0-100** con colore (verde ottimo, giallo buono, arancione mediocre, rosso da evitare) e tre voci: nutrizione, additivi, biologico.
4. Cronologia degli ultimi prodotti scansionati, salvata nell'account (sincronizzata su tutti i dispositivi).

## Da dove arrivano i dati
- **Open Food Facts** (database pubblico e gratuito, milioni di prodotti, anche italiani): niente dati finti come nel codice di esempio.
- Se il prodotto non esiste: messaggio "Prodotto non trovato" e possibilità di riprovare.

## Punteggio
- Nutrizione 60%: dal Nutri-Score del prodotto.
- Additivi 30%: penalità per additivi presenti (numero e rischio indicato da Open Food Facts).
- Biologico 10%: bonus se certificato bio.
- Nessun consiglio medico o dato sanitario personale: solo informazioni sul prodotto.

## Grafica
- Tema scuro del progetto, colori vividi (rosso/verde/blu), angoli rounded-square, Roboto Condensed; su iOS lo stile Bento già in uso.
- Icona 3D squircle "Cibus" a pieno riquadro, come le altre funzioni.
- Uso touch-first, permesso fotocamera chiesto solo quando si preme "Scansiona".

## Dettagli tecnici
- Al posto di `react-qr-reader` (abbandonata, non compatibile con React 18 e pensata per QR, non per EAN-13) uso `@zxing/browser`, che legge EAN-13/EAN-8/UPC dalla fotocamera e funziona nelle app WebToNative.
- Componenti: `BarcodeScanner` (adattato dal tuo codice), `CibusProductCard` (dal tuo `YukaProductCard`), pagina `Cibus`.
- Lettura prodotto: chiamata diretta a `world.openfoodfacts.org/api/v2/product/{ean}` dal browser (pubblica, senza chiave).
- Cronologia: tabella `cibus_scans` (user_id, ean, nome, marca, immagine, punteggio, data) con GRANT, RLS per utente e soft-delete 30 giorni come il resto dell'app.
- Registrazione della funzione nella griglia + icona 3D generata 1024×1024 via lovable-assets.
