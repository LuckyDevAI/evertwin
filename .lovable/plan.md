Obiettivo: portare la navigazione dell’app nativa (iOS/Android) a un vero modello **tab/bottom-bar** con transizioni fluide tra le schermate e tra la dashboard griglia e il dettaglio di una funzione, eliminando ogni scroll orizzontale.

### Stato attuale verificato
- `NativeBottomNav.tsx` esiste già ed è visibile solo su app native, con 4 voci: Home, Chat, FAQ, Impostazioni.
- `Home.tsx` gestisce la griglia tramite `FunctionsShowcase` e, quando si apre una funzione, passa a `nativeFullscreen` con header e contenuto a schermo pieno.
- Lo scroll orizzontale è già stato rimosso dalla griglia, ma resta un tab-bar orizzontale legacy in `Home.tsx` (riga 802) e lo swipe orizzontale personalizzato (`useSwipeNavigation`) è ancora attivo sul fullscreen.

### Piano di intervento

1. **Redesign `NativeBottomNav.tsx`**
   - Mantenere le 4 tab: **Home**, **Chat**, **FAQ**, **Profilo**.
   - Sostituire l’indicatore a linea con una **pill attiva** più visibile e stabile.
   - Aumentare le icone e le label per essere touch-first (target 44×44 pt).
   - Mantenere il feedback aptico (`haptic`) su ogni tap.
   - Assicurare che il background usi il tema corrente (non hardcoded) e rispetti `safe-area-inset-bottom`.

2. **Transizioni fluide tra le tab della bottom bar**
   - In `App.tsx`, wrappare `<AnimatedRoutes>` in un `motion.div` con `key={location.pathname + location.search}`.
   - Animazione di entrata: `opacity: 0 → 1`, `translateY(10px) → 0`, durata 250 ms.
   - Evitare `AnimatePresence` per rispettare la regola progetto sulle app native; si usa solo `motion.div` con `initial`/`animate`.
   - L’animazione si applica a tutte le route, quindi anche `/faq` e `/home?tab=profile` entreranno con transizione fluida.

3. **Transizioni fluide tra dashboard e dettaglio funzione**
   - In `Home.tsx`, quando `nativeFullscreen` diventa true, avvolgere il pannello a schermo pieno in un `motion.div` con animazione `slide-in-right` (oppure `scale-in` se preferisci).
   - Quando `nativeFullscreen` torna false, la dashboard rientra con animazione simmetrica opposta.
   - Mantenere il bottone indietro esplicito; **non aggiungere swipe orizzontale custom** per rispettare “senza scroll orizzontale” e evitare conflitti con il gesture system di iOS/Android.

4. **Eliminare ogni scroll orizzontale residuo**
   - Nascondere il tab-bar orizzontale legacy in `Home.tsx` su app native (`isNative`), mantenendolo solo per web/desktop se serve.
   - Verificare che `FunctionsShowcase.tsx` continui a usare solo sezioni verticali e `scrollbar-hide`.

5. **Verifica e test**
   - `bun run build` per controllare TypeScript e bundle.
   - Screenshot mobile su localhost per validare: bottom bar visibile, pill attiva, transizione fluida, nessuna barra di scorrimento laterale.

### Non verrà toccato
- Logica di autenticazione, sessioni, RLS, backend, Supabase.
- Footer e layout web (la bottom bar resta nativa-only).
- Contenuti e funzionalità delle singole tab.