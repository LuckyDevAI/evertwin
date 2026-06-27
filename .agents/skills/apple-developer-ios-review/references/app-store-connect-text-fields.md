# App Store Connect — Campi di testo (What to Test, Promotional Text, ecc.)

## Regola fondamentale

I campi di testo di App Store Connect (**Elementi da testare / What to Test**, **Promotional Text**, **Description**, **Notes for Review**) **NON accettano**:

- Emoji (🎯 ✅ ❌ 🔴 🟢 ⚠️ 📱 ecc.) — rifiutati con "contiene uno o piu caratteri non validi"
- Simboli tipografici unicode: em-dash `—`, en-dash `–`, virgolette curve `" "` `' '`, ellissi `…`
- Simbolo euro `€` (in alcuni campi). Usare `EUR` come fallback sicuro
- Bullet unicode `•`, frecce `→`, checkmark `✓`

## Caratteri sicuri

Solo ASCII base:
- Lettere a-z A-Z senza accenti (`perche` invece di `perché`)
- Numeri 0-9
- Punteggiatura: `. , ; : ! ? ( ) [ ] / - _ + = * # @`
- Trattino normale `-` (NON em-dash)
- Virgolette dritte `"` `'`

## Pattern consigliato per "Elementi da testare"

```
PRIORITA ALTA (bloccanti)

1) Nome funzione
- Passo 1
- Passo 2
- Risultato atteso

PRIORITA MEDIA

2) ...

SEGNALAZIONI
Inviare a <email> con: dispositivo + OS, passi, screenshot.
```

Usare numeri `1)` `2)` o trattini `-` come bullet. Mai `•` o emoji come marker di priorita.

## Errore tipico

> "Il campo Elementi da testare contiene uno o piu caratteri non validi."

Causa: emoji o simbolo unicode incollato da una risposta dell'AI o da un documento ricco. Soluzione: riscrivere in ASCII puro come sopra.

## Quando si scrive testo destinato a App Store Connect

Se il messaggio dell'utente fa riferimento a App Store Connect / TestFlight / "Elementi da testare" / "What to Test" / "Promotional Text":

1. Produrre output **gia in ASCII pulito** fin dalla prima risposta.
2. Niente emoji decorative anche se aiuterebbero la leggibilita in chat.
3. Sostituire `—` con `-`, `€` con `EUR`, lettere accentate con equivalente non accentato quando il campo si rivela restrittivo.
