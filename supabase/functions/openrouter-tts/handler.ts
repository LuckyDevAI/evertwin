import { validReminderSpeech } from '../_shared/telfy-speech-text.ts';
import { openRouterSpeechBody, SPEECH_CHUNK_POINTS } from '../_shared/openrouter-speech.ts';

type Dependencies = {
  cors: Record<string, string>;
  authenticate: (token: string) => Promise<string | null>;
  readBlock: (id: string) => Promise<boolean>;
  block: (id: string, status: number) => Promise<void>;
  clearBlock: (id: string) => Promise<void>;
  apiKey?: string;
  connectionKey?: string;
  fetch: typeof fetch;
};

export function createSpeechHandler(deps: Dependencies) {
  return async (req: Request): Promise<Response> => {
    const json = (status: number, error: string) => new Response(JSON.stringify({ error, status }), { status, headers: { ...deps.cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response('ok', { headers: deps.cors });
    if (req.method !== 'POST') return json(405, 'Metodo non consentito');
    try {
      const token = req.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
      if (!token) return json(401, 'Accesso richiesto');
      const userId = await deps.authenticate(token);
      if (!userId) return json(401, 'Accesso non valido');
      let body: unknown;
      try { body = await req.json(); } catch { return json(400, 'Richiesta non valida'); }
      if (!body || typeof body !== 'object') return json(400, 'Richiesta non valida');
      const { text, mode } = body as { text?: unknown; mode?: unknown };
      if (mode === 'status') {
        if (!deps.apiKey || !deps.connectionKey) return json(503, 'OpenRouter non configurato');
        const check = await deps.fetch('https://connector-gateway.lovable.dev/udc_openrouter/api/v1/key', {
          headers: { Authorization: `Bearer ${deps.apiKey}`, 'X-Connection-Api-Key': deps.connectionKey },
        });
        if (check.ok) { await check.body?.cancel(); return new Response(JSON.stringify({ configured: true }), { headers: { ...deps.cors, 'Content-Type': 'application/json' } }); }
        const details = await check.json().catch(() => ({}));
        const type = details?.type ?? details?.error?.type ?? details?.error?.code;
        const safeType = ['unauthorized', 'lovable_api_key_not_registered', 'project_not_authorized', 'workspace_not_authorized'].includes(type) ? type : 'connection_access_failed';
        return json(check.status, safeType);
      }
      if (typeof text !== 'string' || (mode === 'trial' ? !validReminderSpeech(text, 'telfy') : mode === 'general' ? !validReminderSpeech(text, undefined) : true) || Array.from(text).length > SPEECH_CHUNK_POINTS) return json(400, 'Testo non valido');
      // Only a new explicit listening trial may check restored provider access.
      if (mode === 'general' && await deps.readBlock(userId)) return json(403, 'OpenRouter in pausa: verifica l’accesso con una nuova prova d’ascolto');
      if (!deps.apiKey || !deps.connectionKey) return json(503, 'OpenRouter non configurato');
      const response = await deps.fetch('https://connector-gateway.lovable.dev/udc_openrouter/api/v1/audio/speech', {
        method: 'POST', headers: { Authorization: `Bearer ${deps.apiKey}`, 'X-Connection-Api-Key': deps.connectionKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(openRouterSpeechBody(text)),
      });
      if (!response.ok) {
        // Provider bodies may contain credentials or personal input; never relay/log them.
        await response.body?.cancel();
        if ([401, 402, 403, 404].includes(response.status)) await deps.block(userId, response.status);
        return json(response.status, response.status === 401 ? 'OpenRouter rifiuta l’accesso alla sintesi vocale: verifica che la chiave consenta richieste ai modelli' : response.status === 402 ? 'Saldo OpenRouter insufficiente' : response.status === 403 ? 'Accesso OpenRouter negato' : response.status === 404 ? 'Voce OpenRouter non disponibile' : `OpenRouter non ha generato l’audio (${response.status})`);
      }
      const type = response.headers.get('Content-Type') ?? '';
      if (!response.body || !/audio\/(mpeg|mp3)|octet-stream/i.test(type)) { await response.body?.cancel(); return json(502, 'Formato audio OpenRouter non valido'); }
      if (mode === 'trial') await deps.clearBlock(userId);
      return new Response(response.body, { headers: { ...deps.cors, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
    } catch { return json(502, 'Prova vocale non riuscita'); }
  };
}