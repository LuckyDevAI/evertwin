import { useState } from 'react';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Download, Volume2 } from 'lucide-react';
import PersonalPiperVoicePanel from '@/components/PersonalPiperVoicePanel';
import VoiceStudioLocalPanel from '@/components/VoiceStudioLocalPanel';

const TTSPlayer = () => {
  const { speak, isModelLoaded, isLoading, isSpeaking, loadModel, error } = useTextToSpeech();
  const [text, setText] = useState('');

  const handleSpeak = () => {
    if (text.trim()) speak(text.trim());
  };

  return (
    <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-sm">🔊 Text-to-Speech (Kokoro)</h3>
        {!isModelLoaded && (
          <Button onClick={loadModel} disabled={isLoading} variant="outline" size="sm" className="gap-2">
            {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
            {isLoading ? 'Caricamento...' : 'Carica modello'}
          </Button>
        )}
        {isModelLoaded && (
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">✅ Pronto</span>
        )}
      </div>

      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Scrivi il testo da leggere..."
        rows={3}
        maxLength={300}
      />

      <div className="flex items-center gap-3">
        <Button
          onClick={handleSpeak}
          disabled={!text.trim() || isSpeaking}
          size="sm"
          className="gap-2"
        >
          {isSpeaking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
          {isSpeaking ? 'Riproduzione...' : 'Leggi'}
        </Button>
        <span className="text-xs text-muted-foreground">{text.length}/300</span>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}
      <PersonalPiperVoicePanel text={text} />
      <VoiceStudioLocalPanel text={text} />
    </div>
  );
};

export default TTSPlayer;
