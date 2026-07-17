## Nuovo layout "Dashboard con sezioni" per le Funzioni

Sostituisco l'attuale header a pill accordion (Recenti/Preferite + Tutte le funzioni) con un launcher a griglia in stile dashboard iOS.

### Struttura
1. **Header sticky**
   - Titolo "Le Funzioni del tuo Gemello"
   - Barra di ricerca (fuzzy match sul nome funzione)
   - Segmented control **Tutte / Preferite / Recenti**
   - Chip categorie scrollabili orizzontalmente: Ogni giorno · Attrezzi · Funzioni AI · Giochi · Impostazioni · In arrivo

2. **Griglia app-launcher (4 colonne mobile)**
   - Tile 56×56 con gradiente colorato per categoria + icona bianca lucide
   - Label sotto (10px, uppercase leggero)
   - Tap = apre direttamente la funzione (1 tap, non più 2)
   - Long-press / menu ⋯ = toggle preferito (stellina)
   - Tile "In arrivo" con opacità 50% e badge SOON
   - Sezioni raggruppate per categoria con separatore fine + titolo micro

3. **Filtri combinati**
   - Ricerca + segmented + chip categoria lavorano insieme
   - Se una filter è attiva, mostra solo le tile matching (nessun accordion)

### Colori tile per categoria (bordi/gradienti coerenti col tema)
- Ogni giorno → blue/cyan/orange
- Funzioni AI → indigo/violet/emerald
- Attrezzi → slate/yellow/sky/teal
- Giochi → rose/amber
- Impostazioni → slate neutro
- In arrivo → grigio con badge

### File da modificare
- `src/components/FunctionsShowcase.tsx` — riscrittura del layout mantenendo:
  - `labelToTab` esistente (routing invariato)
  - `upcomingFunctions` esistente
  - Logica preferite/recenti (`localStorage`)
  - Deep-link `?tab=...` funzionante (evidenzia tile attiva con bordo primary)
  - Auto-espansione categoria già presente diventa auto-scroll alla sezione

### Fuori scopo
- Nessuna modifica al routing/tab
- Nessuna modifica alle funzioni stesse
- Nessun cambio a Home.tsx (interfaccia component invariata)
