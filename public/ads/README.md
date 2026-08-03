# Google Ads HTML5 - Gemello 3AI

Cartella con creatività statiche HTML5 pronte per Google Ads Display.

## Formati inclusi

| Cartella | Dimensioni | Uso tipico |
|----------|------------|------------|
| `gemello-3ai-300x250` | 300x250 | Medium Rectangle, molto versatile |
| `gemello-3ai-728x90` | 728x90 | Leaderboard desktop |
| `gemello-3ai-320x50` | 320x50 | Mobile banner |

## Come usarle

1. Comprimi ogni cartella in un file `.zip` con `index.html` alla radice dello zip.
2. In Google Ads, crea una nuova creatività Display → carica lo zip.
3. Google Ads inserisce automaticamente il `clickTag` sopra la landing page.

## Landing page

Il click di default punta a:

```
https://gemellodigitale.io/download
```

Se vuoi cambiare URL, modifica la riga `var clickTag = ...` in ogni `index.html`.

## Linee guida rispettate

- No viola / fucsia / magenta / rosa: palette dark con Rosso, Verde, Blu vividi.
- Single clickable area (`#ad`).
- `clickTag` e `clickTAG` gestiti per compatibilità.
- No `window.parent`, no `localStorage`, no risorse esterne.
- Touch-first, senza scroll orizzontali.

## Store links

- App Store: `https://apps.apple.com/it/app/gemello-3ai/id6759787229`
- Google Play: `https://play.google.com/store/apps/details?id=com.wnapp.id1771341379219`
