import { supabase } from '@/integrations/supabase/client';
import { hasElevenLabsAccess } from '../../supabase/functions/_shared/elevenlabs-access';

export const FREE_TWIN_VOICE_KEY = 'free_twin_voice';
export type FreeTwinVoice = { kind: 'male' | 'female'; voiceURI: string; lang: string };
export const defaultFreeVoice: FreeTwinVoice = { kind: 'female', voiceURI: '', lang: '' };

export async function hasCloudVoiceAccess(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  return session ? hasElevenLabsAccess(supabase, session.user.id) : false;
}

export function pickFreeVoice(voices: SpeechSynthesisVoice[], preference: FreeTwinVoice, language: string) {
  // Voice APIs do not expose gender: users explicitly choose the voice for each label.
  return voices.find(v => v.voiceURI === preference.voiceURI)
    ?? voices.find(v => v.lang.split('-')[0] === (preference.lang || language).split('-')[0]);
}

export async function applyFreeTwinVoice(utterance: SpeechSynthesisUtterance): Promise<void> {
  let preference = defaultFreeVoice;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const { data, error } = await supabase.from('user_preferences').select('value')
        .eq('user_id', session.user.id).eq('key', FREE_TWIN_VOICE_KEY).maybeSingle();
      if (!error && data?.value && typeof data.value === 'object') preference = { ...preference, ...data.value as Partial<FreeTwinVoice> };
    }
  } catch { /* Default device voice, never a paid provider. */ }
  const voice = pickFreeVoice(window.speechSynthesis.getVoices(), preference, utterance.lang);
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
}