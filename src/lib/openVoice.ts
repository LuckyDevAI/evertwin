// Client per il connettore serverless open-source (openvoice-tts).
// Se il servizio GPU non è configurato lancia OpenVoiceNotConfiguredError:
// il chiamante deve ripiegare su ElevenLabs (twin-tts) e poi su Kokoro.
import { supabase } from "@/integrations/supabase/client";

export class OpenVoiceNotConfiguredError extends Error {
  readonly code = "OPENVOICE_NOT_CONFIGURED";
  constructor() {
    super("Servizio voce open-source non configurato");
    this.name = "OpenVoiceNotConfiguredError";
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
): Promise<Blob> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const res = await fetch(`${supabaseUrl}/functions/v1/openvoice-tts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseKey,
      Authorization: `Bearer ${session?.access_token ?? supabaseKey}`,
    },
    body: JSON.stringify({ text: text.substring(0, maxLength) }),
  });

  if (res.status === 503) {
    throw new OpenVoiceNotConfiguredError();
  }
  if (!res.ok) {
    throw new Error(`OpenVoice TTS failed: ${res.status}`);
  }
  return res.blob();
}
