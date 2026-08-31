# Integrazione GLM-5.2 (Z.ai) nell'app

## Contesto
L'immagine mostra `zai-org/GLM-5.2-FP8` su HuggingFace. La versione FP8 **non è utilizzabile direttamente**: è un modello MoE di grandi dimensioni che richiede GPU server-grade, quindi niente esecuzione locale/browser (diversamente da Llama 1B / SmolLM2 via WebLLM).

Ciò che ci serve è l'**API GLM-5.2 sulla Z.ai API Platform**, che usiamo già: la edge function `zai-chat` chiama `open.bigmodel.cn` con modello di default `glm-4-flash-250414`.

## Cosa facciamo

1. **Verifica disponibilità modello**: controllare che `glm-5.2` (o l'ID esatto esposto dalla piattaforma Z.ai, es. `glm-5.2` / `glm-5`) sia disponibile con la chiave API esistente dell'utente.
2. **Aggiornare `zai-chat`**: aggiungere una whitelist di modelli consentiti (`glm-4-flash-250414`, `glm-4.5-flash`, `glm-5.2`) invece di accettare qualsiasi stringa, con default aggiornabile.
3. **Selettore modello lato client**: nella chat che usa `zai-chat`, aggiungere un toggle "Rapido (GLM-4 Flash)" / "Avanzato (GLM-5.2)" coerente con la strategia AI esistente (modelli veloci per risposte brevi, modelli potenti per compiti complessi).
4. **Costi/limiti**: GLM-5.2 costa più del Flash — valutare se limitarlo ai piani premium o lasciarlo libero (decisione utente).
5. **Test**: chiamata di prova alla edge function con entrambi i modelli e verifica streaming.

## Domande aperte
- Vuoi GLM-5.2 come **default** o come opzione selezionabile?
- Lo riserviamo ai piani a pagamento o a tutti?

## Dettagli tecnici
- File: `supabase/functions/zai-chat/index.ts` (whitelist modelli), componente chat che invoca `zai-chat`.
- Nessun nuovo secret: riusiamo la Z.AI API key già in uso (l'utente la fornisce già nel payload).
- Rispetto della memoria progetto: niente viola/fucsia nel selettore, UI touch-first.
