import { supabase } from '@/integrations/supabase/client';
import { OPENROUTER_VOICE_PREF, pcmToWav, speechChunks } from '../../supabase/functions/_shared/openrouter-speech';

export async function openRouterVoiceEnabled(userId: string): Promise<boolean> {
  const { data, error } = await supabase.from('user_preferences').select('value').eq('user_id', userId).eq('key', OPENROUTER_VOICE_PREF).maybeSingle();
  return !error && data?.value === true;
}

export async function setOpenRouterVoiceEnabled(userId: string, enabled: boolean): Promise<void> {
  const { error } = await supabase.from('user_preferences').upsert({ user_id: userId, key: OPENROUTER_VOICE_PREF, value: enabled }, { onConflict: 'user_id,key' });
  if (error) throw new Error('Impostazione vocale non salvata');
}

export async function generateOpenRouterVoice(text: string, mode: 'trial' | 'telfy'): Promise<Blob> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Accesso richiesto');
  const parts: ArrayBuffer[] = [];
  for (const chunk of speechChunks(text)) {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/openrouter-tts`, {
      method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: chunk, mode }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(typeof body.error === 'string' ? body.error : `OpenRouter non disponibile (${response.status})`);
    }
    const part = await response.arrayBuffer();
    if (!part.byteLength) throw new Error('OpenRouter non ha prodotto audio');
    parts.push(part);
  }
  return pcmToWav(parts);
}