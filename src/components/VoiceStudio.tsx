import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import type { Session } from '@supabase/supabase-js';
import { useVoiceSynthesis, VoiceProfile } from '@/hooks/useVoiceSynthesis';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Mic, Square, Play, Pause, Save, Trash2, Loader2, Star, StarOff, Plus, Copy, FilePlus2 } from 'lucide-react';
import { toast } from 'sonner';

const NEW_PROFILE_VALUE = '__new__';

const emptyProfile = (): VoiceProfile => ({
  name: 'Nuovo Preset',
  voiceURI: '',
  lang: 'it-IT',
  rate: 1.0,
  pitch: 1.0,
  volume: 1.0,
});

export default function VoiceStudio() {
  const [session, setSession] = useState<Session | null>(null);
  const { voices, speak, pause, resume, stop, speaking, paused, supported, getVoicesByLang } = useVoiceSynthesis();

  const [text, setText] = useState('');
  const [selectedLang, setSelectedLang] = useState('it-IT');
  const [profile, setProfile] = useState<VoiceProfile>(emptyProfile());
  const [savedProfiles, setSavedProfiles] = useState<VoiceProfile[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const mapRow = (p: any): VoiceProfile => ({
    id: p.id,
    name: p.name,
    voiceURI: p.voice_uri,
    lang: p.lang || undefined,
    rate: p.rate,
    pitch: p.pitch,
    volume: p.volume,
    is_default: p.is_default,
  });

  const loadProfiles = async (uid: string, autoSelectDefault = false) => {
    const { data, error } = await (supabase as any)
      .from('voice_profiles')
      .select('*')
      .eq('user_id', uid)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Errore caricamento profili:', error);
      return;
    }
    if (!data) return;
    const list = data.map(mapRow);
    setSavedProfiles(list);
    if (autoSelectDefault) {
      const def = list.find((p: VoiceProfile) => p.is_default);
      if (def) {
        setProfile(def);
        if (def.lang) setSelectedLang(def.lang);
      }
    }
  };

  useEffect(() => {
    if (session?.user) loadProfiles(session.user.id, true);
  }, [session]);

  // Auto-pick first voice for selected language when none chosen
  useEffect(() => {
    if (voices.length > 0 && !profile.voiceURI) {
      const list = getVoicesByLang(selectedLang);
      if (list.length > 0) {
        setProfile(p => ({ ...p, voiceURI: list[0].voiceURI, lang: selectedLang }));
      }
    }
  }, [voices, selectedLang, getVoicesByLang, profile.voiceURI]);

  const handleSelectProfile = (val: string) => {
    if (val === NEW_PROFILE_VALUE) {
      setProfile(emptyProfile());
      return;
    }
    const found = savedProfiles.find(p => p.id === val);
    if (found) {
      setProfile(found);
      if (found.lang) setSelectedLang(found.lang);
    }
  };

  const handleSaveProfile = async () => {
    if (!session?.user || !profile.voiceURI) {
      toast.error('Devi selezionare una voce prima di salvare');
      return;
    }
    setSaving(true);
    try {
      const profileData = {
        user_id: session.user.id,
        name: profile.name || 'Senza Nome',
        voice_uri: profile.voiceURI,
        lang: profile.lang,
        rate: profile.rate,
        pitch: profile.pitch,
        volume: profile.volume,
      };

      if (profile.id) {
        const { error } = await (supabase as any)
          .from('voice_profiles')
          .update(profileData)
          .eq('id', profile.id);
        if (error) throw error;
      } else {
        const { data, error } = await (supabase as any)
          .from('voice_profiles')
          .insert([profileData])
          .select()
          .single();
        if (error) throw error;
        if (data) setProfile(mapRow(data));
      }

      await loadProfiles(session.user.id);
      toast.success('Profilo salvato!');
    } catch (err: any) {
      console.error('Errore salvataggio profilo:', err);
      toast.error('Impossibile salvare il profilo');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAsNew = async () => {
    if (!session?.user || !profile.voiceURI) {
      toast.error('Seleziona una voce prima di salvare');
      return;
    }
    const suggested = profile.id ? `${profile.name} (copia)` : (profile.name || 'Nuovo Preset');
    const name = window.prompt('Nome del nuovo preset:', suggested);
    if (!name) return;
    setSaving(true);
    try {
      const { data, error } = await (supabase as any)
        .from('voice_profiles')
        .insert([{
          user_id: session.user.id,
          name,
          voice_uri: profile.voiceURI,
          lang: profile.lang,
          rate: profile.rate,
          pitch: profile.pitch,
          volume: profile.volume,
        }])
        .select()
        .single();
      if (error) throw error;
      if (data) setProfile(mapRow(data));
      await loadProfiles(session.user.id);
      toast.success('Preset salvato!');
    } catch (err) {
      console.error(err);
      toast.error('Salvataggio non riuscito');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProfile = async (profileId: string) => {
    if (!confirm('Eliminare questo preset?')) return;
    const { error } = await (supabase as any)
      .from('voice_profiles')
      .delete()
      .eq('id', profileId);
    if (error) {
      toast.error('Eliminazione fallita');
      return;
    }
    setSavedProfiles(prev => prev.filter(p => p.id !== profileId));
    if (profile.id === profileId) setProfile(emptyProfile());
    toast.success('Profilo eliminato');
  };

  const handleSetDefault = async () => {
    if (!session?.user || !profile.id) {
      toast.error('Salva prima il profilo');
      return;
    }
    try {
      // Clear other defaults
      await (supabase as any)
        .from('voice_profiles')
        .update({ is_default: false })
        .eq('user_id', session.user.id);
      // Set this one
      const { error } = await (supabase as any)
        .from('voice_profiles')
        .update({ is_default: true })
        .eq('id', profile.id);
      if (error) throw error;
      setProfile(p => ({ ...p, is_default: true }));
      await loadProfiles(session.user.id);
      toast.success('Impostato come predefinito');
    } catch (err) {
      console.error(err);
      toast.error('Impossibile impostare come predefinito');
    }
  };

  const handleUnsetDefault = async () => {
    if (!profile.id) return;
    const { error } = await (supabase as any)
      .from('voice_profiles')
      .update({ is_default: false })
      .eq('id', profile.id);
    if (error) {
      toast.error('Operazione fallita');
      return;
    }
    setProfile(p => ({ ...p, is_default: false }));
    if (session?.user) await loadProfiles(session.user.id);
  };

  const handlePlay = () => {
    if (!text.trim()) { toast.error('Inserisci del testo'); return; }
    if (!profile.voiceURI) { toast.error('Seleziona una voce'); return; }
    speak(text, profile);
  };

  const filteredVoices = getVoicesByLang(selectedLang);

  if (!supported) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="font-semibold">❌ La sintesi vocale non è supportata su questo dispositivo.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Prova con Chrome, Edge o Safari.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className="w-5 h-5" /> 🎙️ Voice Studio
        </CardTitle>
        <CardDescription>
          Crea e gestisci profili vocali personalizzati
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Saved profiles selector */}
        {session?.user && (
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              📚 Preset Studio
              {savedProfiles.length > 0 && (
                <Badge variant="outline" className="text-xs">{savedProfiles.length}</Badge>
              )}
            </Label>
            <Select
              value={profile.id || NEW_PROFILE_VALUE}
              onValueChange={handleSelectProfile}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NEW_PROFILE_VALUE}>
                  <span className="flex items-center gap-2">
                    <Plus className="w-3 h-3" /> Nuovo profilo
                  </span>
                </SelectItem>
                {savedProfiles.map((p) => (
                  <SelectItem key={p.id} value={p.id!}>
                    <span className="flex items-center gap-2">
                      {p.is_default && <Star className="w-3 h-3 fill-current text-primary" />}
                      {p.name}
                      <span className="text-xs text-muted-foreground">({p.lang || '—'})</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {profile.id && (
              <div className="flex flex-wrap gap-2 pt-1">
                {profile.is_default ? (
                  <Button size="sm" variant="outline" onClick={handleUnsetDefault}>
                    <StarOff className="w-3 h-3 mr-1" /> Rimuovi predefinito
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={handleSetDefault}>
                    <Star className="w-3 h-3 mr-1" /> Imposta predefinito
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive"
                  onClick={() => handleDeleteProfile(profile.id!)}
                >
                  <Trash2 className="w-3 h-3 mr-1" /> Elimina
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Language */}
        <div className="space-y-2">
          <Label>Lingua</Label>
          <Select value={selectedLang} onValueChange={setSelectedLang}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="it-IT">🇮🇹 Italiano</SelectItem>
              <SelectItem value="en-US">🇺🇸 English (US)</SelectItem>
              <SelectItem value="en-GB">🇬🇧 English (UK)</SelectItem>
              <SelectItem value="es-ES">🇪🇸 Español</SelectItem>
              <SelectItem value="fr-FR">🇫🇷 Français</SelectItem>
              <SelectItem value="de-DE">🇩🇪 Deutsch</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Voice */}
        <div className="space-y-2">
          <Label>Voce ({filteredVoices.length} disponibili)</Label>
          <Select
            value={profile.voiceURI}
            onValueChange={(val) => {
              const voice = voices.find(v => v.voiceURI === val);
              setProfile(p => ({ ...p, voiceURI: val, lang: voice?.lang || p.lang }));
            }}
          >
            <SelectTrigger><SelectValue placeholder="Seleziona una voce" /></SelectTrigger>
            <SelectContent>
              {filteredVoices.length > 0 ? (
                filteredVoices.map((v) => (
                  <SelectItem key={v.voiceURI} value={v.voiceURI}>
                    {v.name} {v.localService && '(locale)'}
                  </SelectItem>
                ))
              ) : (
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  Nessuna voce per questa lingua
                </div>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Parameters */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Velocità: {profile.rate.toFixed(1)}x</Label>
            <Slider min={0.5} max={2} step={0.1} value={[profile.rate]}
              onValueChange={([v]) => setProfile(p => ({ ...p, rate: v }))} />
          </div>
          <div className="space-y-2">
            <Label>Tono: {profile.pitch.toFixed(1)}</Label>
            <Slider min={0} max={2} step={0.1} value={[profile.pitch]}
              onValueChange={([v]) => setProfile(p => ({ ...p, pitch: v }))} />
          </div>
          <div className="space-y-2">
            <Label>Volume: {Math.round(profile.volume * 100)}%</Label>
            <Slider min={0} max={1} step={0.05} value={[profile.volume]}
              onValueChange={([v]) => setProfile(p => ({ ...p, volume: v }))} />
          </div>
        </div>

        {/* Profile Name */}
        <div className="space-y-2">
          <Label>Nome profilo</Label>
          <Input
            value={profile.name}
            onChange={(e) => setProfile(p => ({ ...p, name: e.target.value }))}
            placeholder="Es: Voce Narratore"
          />
        </div>

        {/* Text */}
        <div className="space-y-2">
          <Label>Testo da sintetizzare</Label>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Scrivi o incolla il testo qui..."
            rows={4}
            disabled={speaking}
          />
          <p className="text-xs text-muted-foreground">
            {text.length} caratteri • Consigliato: &lt; 2000 per evitare tagli
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-2">
          {!speaking ? (
            <Button onClick={handlePlay} disabled={!text.trim() || !profile.voiceURI}>
              <Play className="w-4 h-4 mr-2" /> Riproduci
            </Button>
          ) : paused ? (
            <Button onClick={resume} variant="secondary">
              <Play className="w-4 h-4 mr-2" /> Riprendi
            </Button>
          ) : (
            <Button onClick={pause} variant="secondary">
              <Pause className="w-4 h-4 mr-2" /> Pausa
            </Button>
          )}

          <Button variant="outline" onClick={stop} disabled={!speaking}>
            <Square className="w-4 h-4 mr-2" /> Stop
          </Button>

          <Button variant="secondary" onClick={handleSaveProfile} disabled={saving || !profile.voiceURI}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            {profile.id ? 'Aggiorna' : 'Salva'} Preset
          </Button>

          <Button variant="outline" onClick={handleSaveAsNew} disabled={saving || !profile.voiceURI || !session?.user}>
            {profile.id ? <Copy className="w-4 h-4 mr-2" /> : <FilePlus2 className="w-4 h-4 mr-2" />}
            Salva come nuovo
          </Button>
        </div>

        {/* Wave */}
        <AnimatePresence>
          {speaking && (
            <motion.div
              className="flex justify-center gap-1 h-10 items-end py-2"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {[...Array(7)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1.5 bg-primary/80 rounded-full"
                  animate={{ height: [8, 28, 12, 32, 8] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.08, ease: 'easeInOut' }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg">
          <strong>📱 Mobile (WebToNative):</strong> assicurati che il dispositivo abbia i pacchetti vocali installati (Impostazioni → Accessibilità → Sintesi vocale).
        </div>
      </CardContent>
    </Card>
  );
}
