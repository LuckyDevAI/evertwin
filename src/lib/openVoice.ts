// Client per il connettore serverless open-source (openvoice-tts).
// Se il servizio GPU non è configurato lancia OpenVoiceNotConfiguredError:
// il chiamante applica la politica condivisa dei fornitori prima del ripiego.
import { supabase } from "@/integrations/supabase/client";

export class OpenVoiceNotConfiguredError extends Error {
  readonly code = "OPENVOICE_NOT_CONFIGURED";
  constructor() {
    super("Servizio voce open-source non configurato");
    this.name = "OpenVoiceNotConfiguredError";
  }
}

export class OpenVoiceTimeoutError extends Error {
  readonly code = "OPENVOICE_TIMEOUT";
  constructor() {
    super("La voce Modal sta impiegando troppo tempo. Uso la voce locale disponibile.");
    this.name = "OpenVoiceTimeoutError";
  }
}

export function isOpenVoiceNotConfigured(err: unknown): boolean {
  return (
    err instanceof OpenVoiceNotConfiguredError ||
    (err instanceof Error && err.message.includes("openvoice_not_configured"))
  );
}

/** True solo se il connettore è abilitato nella configurazione vocale. */
export function isOpenVoiceEnabled(config: {
  features?: { openSourceConnector?: { enabled?: boolean } };
}): boolean {
  return config.features?.openSourceConnector?.enabled === true;
}

/**
 * Sintetizza `text` tramite il servizio GPU open-source.
 * Restituisce un Blob audio (wav). Lancia OpenVoiceNotConfiguredError
 * se il backend non ha URL/chiave configurati.
 */
export async function synthesizeWithOpenVoice(
  text: string,
  maxLength = 800,
  metadata?: { usedClonedVoice?: boolean },
): Promise<Blob> {
  if (!text.trim() || text.length > maxLength) {
    throw new Error('Testo GPU non valido: suddividere senza troncamento');
  }
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Accedi per usare la voce del gemello');

  const res = await fetch(`${supabaseUrl}/functions/v1/openvoice-tts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseKey,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const body: { error?: string } = await res.json().catch(() => ({}));
    if (body.error === "openvoice_not_configured") throw new OpenVoiceNotConfiguredError();
    if (res.status === 504 || body.error === "openvoice_timeout") throw new OpenVoiceTimeoutError();
    throw new Error(`Servizio voce Modal non disponibile [${res.status}]`);
  }
  if (metadata) metadata.usedClonedVoice = res.headers.get('X-Voice-Cloned') === 'true';
  return res.blob();
}
