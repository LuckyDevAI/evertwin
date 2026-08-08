Aggiornare la scritta nella sezione "Lancio Conoscenza" di `/homepage`.

## Modifica richiesta

Nel componente `src/components/FeaturesSection.tsx`, riga 142-143, sostituire il testo:

```
Tu impari da Lui

e Lui impara da te.
```

con:

```
Tu impari da Lei

e

Lei impara da te.
```

mantenendo le stesse classi e formattazione.

## Note tecniche

- L'utente ha chiesto esplicitamente le newline tra le tre parti, quindi il testo sarà diviso su tre righe con `<br />`.
- Non serve modificare immagini, perché la scritta è testo HTML nel componente.
- Non toccare le altre occorrenze simili in `Store.tsx` e `Download.tsx` perché la richiesta è limitata a `/homepage`.
- Dopo la modifica, verificare la build/TypeScript per assicurarsi che non ci siano errori.
