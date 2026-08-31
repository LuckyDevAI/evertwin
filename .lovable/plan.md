# GLM-5.2 (Z.ai) come modello opzionale in zai-chat

## Decisione
Il file FP8 su HuggingFace non ci serve (modello MoE enorme, non eseguibile in locale/browser). Usiamo **GLM-5.2 via Z.ai API**, provider già integrato nella edge function `zai-chat` — nessun nuovo secret, riusiamo la chiave Z.AI esistente.

Default scelto: **GLM-5.2 come opzione selezionabile**, non default. Il default resta `glm-4-flash-250414` (veloce ed economico); GLM-5.2 costa di più e si attiva solo quando l'utente lo sceglie.

## Modifiche

1. **`supabase/functions/zai-chat/index.ts`**
   - Whitelist modelli consentiti: `glm-4-flash-250414` (default), `glm-4.5-flash`, `glm-5.2`.
   - Rifiutare modelli fuori lista con 400 (evita abusi sulla chiave dell'utente).
2. **Client chat che invoca `zai-chat`**
   - Toggle touch-first "Rapido" / "Avanzato (GLM-5.2)" nel rispetto della UI (no viola/fucsia).
   - Preferenza salvata in `user_preferences` (sync cross-device).
3. **Verifica**
   - Test reale alla edge function con entrambi i modelli; lettura risposta streaming.
   - Se `glm-5.2` non è disponibile con la chiave attuale, fallback automatico a Flash con messaggio chiaro.

## Dettagli tecnici
- Endpoint esistente: `https://open.bigmodel.cn/api/paas/v4/chat/completions` (già in uso, invariato).
- Auth invariata: Bearer token utente obbligatorio (già presente).
- Nessuna modifica DB; solo edge function + componente chat.
