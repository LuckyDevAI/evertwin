---
name: Icone 3D senza spazi esterni
description: Le icone 3D delle funzioni non devono MAI avere spazi/bordi esterni (bianchi, neri o trasparenti) attorno allo squircle — ritagliare sempre al contenuto
type: design
---
# Icone 3D: mai spazi esterni

Quando si carica o genera un'icona 3D per una funzione (tile in `src/assets/icons3d/`, mappa `src/lib/functionIcons3d.ts`):

- **MAI lasciare spazi esterni all'icona**: niente bordi bianchi, neri o trasparenti attorno allo squircle. Lo squircle deve riempire tutto il riquadro dell'immagine.
- Prima di caricare su CDN, ritagliare sempre l'immagine al bounding box del contenuto (rimuovere margini di qualsiasi colore), poi portare a quadrato 1024×1024.
- Verificare con PIL che il bbox del contenuto coincida con l'intera immagine (o quasi) dopo il ritaglio.

**Why:** l'utente ha corretto più volte icone con bordi bianchi/neri residui (Avvocato AI, Profilo).
**How to apply:** script PIL con maschera sul colore di sfondo, crop al bbox, resize 1024×1024 LANCZOS, poi `lovable-assets create`.
