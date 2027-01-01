import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCloudVoiceAccess } from '@/hooks/useCloudVoiceAccess';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { FREE_TWIN_VOICE_KEY, defaultFreeVoice, pickFreeVoice, type FreeTwinVoice } from '@/lib/freeTwinVoice';

export default function FreeTwinVoicePicker() {
  const { allowed, loading, userId } = useCloudVoiceAccess();
  const { currentLanguage } = useLanguage(); const en = currentLanguage !== 'it';
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [draft, setDraft] = useState(defaultFreeVoice);
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['free-twin-voice', userId], enabled: !!userId && !allowed,
    queryFn: async () => { const { data, error } = await supabase.from('user_preferences').select('value').eq('user_id', userId!).eq('key', FREE_TWIN_VOICE_KEY).maybeSingle(); if (error) throw error; return { ...defaultFreeVoice, ...(data?.value as Partial<FreeTwinVoice> ?? {}) }; } });
  useEffect(() => { if (query.data) setDraft(query.data); }, [query.data]);
  useEffect(() => {
    const synth = window.speechSynthesis; if (!synth) return;
    const update = () => setVoices(synth.getVoices()); update();
    synth.addEventListener('voiceschanged', update); return () => synth.removeEventListener('voiceschanged', update);
  }, []);
  const save = useMutation({ mutationFn: async () => {
    if (!userId) throw new Error('Accesso richiesto');
    const { error } = await supabase.from('user_preferences').upsert({ user_id: userId, key: FREE_TWIN_VOICE_KEY, value: draft }, { onConflict: 'user_id,key' }); if (error) throw error;
  }, onSuccess: () => qc.invalidateQueries({ queryKey: ['free-twin-voice', userId] }) });
  if (loading || allowed) return null;
  const supported = !!window.speechSynthesis;
  return <section className="space-y-3 rounded-2xl border border-border bg-card p-4" aria-label={en ? 'Free twin voice' : 'Voce gratuita del gemello'}>
    <h3 className="font-semibold">{en ? 'Choose your twin’s free voice' : 'Scegli la voce gratuita del gemello o della gemella'}</h3>
    <p className="text-sm text-muted-foreground">{en ? 'Telfy and Chat with myself use device voices, without ElevenLabs charges. This is not a clone of your voice.' : 'Telfy e Parlo con me stesso usano le voci gratuite del dispositivo, senza costi ElevenLabs. Non è una copia della tua voce.'}</p>
    <div className="grid grid-cols-2 gap-2">{(['male', 'female'] as const).map(kind => <Button key={kind} variant={draft.kind === kind ? 'default' : 'outline'} aria-pressed={draft.kind === kind} onClick={() => { setDraft({ ...draft, kind }); save.reset(); }}>{kind === 'male' ? (en ? 'Male twin voice' : 'Voce del gemello') : (en ? 'Female twin voice' : 'Voce della gemella')}</Button>)}</div>
    <Select value={draft.voiceURI || 'default'} onValueChange={value => { const voice = voices.find(v => v.voiceURI === value); setDraft({ ...draft, voiceURI: voice?.voiceURI ?? '', lang: voice?.lang ?? '' }); save.reset(); }} disabled={!supported || query.isPending}>
      <SelectTrigger aria-label={en ? 'Device voice' : 'Voce del dispositivo'}><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="default">{en ? 'Default device voice' : 'Voce predefinita del dispositivo'}</SelectItem>{voices.map(v => <SelectItem key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</SelectItem>)}</SelectContent>
    </Select>
    <p className="text-xs text-muted-foreground">{en ? 'Choose and listen to a voice for your male or female twin. Available voices vary by device; a saved voice unavailable here uses the language default.' : 'Scegli e ascolta una voce per il gemello o la gemella. Le voci disponibili dipendono dal dispositivo; se quella salvata manca, viene usata la voce della stessa lingua.'}</p>
    {!supported && <p role="status">{en ? 'Speech is not supported on this device.' : 'Questo dispositivo non supporta la lettura vocale.'}</p>}
    <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!supported} onClick={() => { const u = new SpeechSynthesisUtterance(en ? 'Hello, I am your digital twin.' : 'Ciao, sono il tuo gemello digitale.'); u.lang = currentLanguage; const v = pickFreeVoice(voices, draft, currentLanguage); if (v) { u.voice = v; u.lang = v.lang; } window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); }}>{en ? 'Listen' : 'Ascolta'}</Button><Button disabled={save.isPending || query.isPending || !!query.error} onClick={() => save.mutate()}>{en ? 'Save voice' : 'Salva voce'}</Button></div>
    {(save.error || query.error) && <p role="alert">{en ? 'Voice could not be saved or loaded.' : 'Impossibile caricare o salvare la voce. Riprova.'}</p>}
    {save.isSuccess && <p role="status">{en ? 'Voice saved in your account' : 'Voce salvata nel tuo account'}</p>}
  </section>;
}