# Test Maestro (telefono reale)

Da lanciare sul PC con il telefono collegato via USB (Debug USB attivo).

1. Installa Maestro: https://docs.maestro.dev/getting-started/installing-maestro
   (Windows: tramite WSL oppure seguendo la guida ufficiale)
2. Verifica il telefono: `adb devices`
3. Trova il nome dell'app installata: `adb shell pm list packages | findstr gemello`
4. Lancia tutti i test (sostituisci col nome trovato al punto 3):

```bash
maestro test -e APP_ID=nome.pacchetto.app tests/maestro/
```

Screenshot salvati nella cartella `screenshots/`.
