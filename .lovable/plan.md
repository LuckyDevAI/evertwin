## Obiettivo
Ritagliare le 30 icone 3D dallo sheet caricato, salvarle come PNG trasparenti 1024x1024, e organizzarle in una libreria riutilizzabile "Icone Native".

## Cosa faccio

**1. Estrazione (script Python, griglia 6x5)**
- Ritaglio automatico di ogni cella dello sheet, rimozione del testo/etichetta sotto ogni icona e del fondo nero.
- Output PNG con sfondo trasparente, quadrati, upscale a 1024x1024.
- QA: ricontrollo visivo di tutte le 30 immagini prima di consegnare.

**2. Cartella libreria riutilizzabile**
```text
/mnt/documents/icone-native/
  preferiti.png   note.png     sveglia.png   tema.png
  messaggi.png    fotocamera.png  mail.png   mappe.png
  meteo.png       calendario.png  musica.png telefono.png
  promemoria.png  video.png    foto.png      libri.png
  spesa.png       routine.png  memo-vocali.png
  impostazioni.png file.png    calcolatrice.png
  README.md   (mappa nome file -> funzione, licenza d'uso)
```
Da qui sono scaricabili e riusabili in qualsiasi progetto (basta caricarle come asset CDN).

**3. Icone escluse (marchi registrati)**
Spotify, YouTube, LinkedIn, Instagram, WhatsApp, Netflix, App Store e "Salute" (cuore = dato sanitario, vietato nell'app) NON verranno estratte per uso in app: rischio App Store 4.1/5.2 e regola no-health-data.

**4. Uso in Gemello 3AI (opzionale, se confermi)**
Abbinamenti diretti alle funzioni ancora scoperte:
- `impostazioni.png` -> Profilo
- `file.png` -> Spazio e Backup
- `telefono.png` -> Chiama
- `memo-vocali.png` -> VoiceSuite
- `note.png` -> Rilascio / Lavora con noi
- `tema.png` (luna) -> Tema (sostituisce l'SVG attuale)
Restano comunque scoperte: F.A.Q., Uazap, Traduttore, Socials, Sport, Eredi, Lingua, Abbonamento.

## Dettagli tecnici
- Estrazione con Pillow: crop griglia, rimozione riga label, chroma-key sul nero, alpha feathering sui bordi del squircle.
- Nessun file binario committato nel repo: le icone vanno in `/mnt/documents/` e, se scegli di usarle in app, caricate via `lovable-assets` con pointer `.asset.json` in `src/assets/icons3d/`.
