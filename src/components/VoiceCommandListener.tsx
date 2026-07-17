import { useState, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, List } from 'lucide-react';
import { useVoiceCommands, VoiceCommand } from '@/hooks/useVoiceCommands';
import { useMicrophoneLevel } from '@/hooks/useMicrophoneLevel';
import { toast } from 'sonner';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface VoiceCommandListenerProps {
  onOpenDashboard: () => void;
  onNavigateTab?: (tab: string) => void;
  onScrollToSection?: (sectionId: string) => void;
  onTimerCommand?: (minutes: number, seconds: number) => void;
  onGroceryAdd?: (item: string) => void;
  onGroceryRemove?: (item: string) => void;
}

const WAKE_WORDS = ['luca', 'ciao luca', 'ciao gemello', 'gemello'];

function parseTimerDuration(transcript: string): { minutes: number; seconds: number } | null {
  // Match patterns like "timer di 10 minuti", "timer 5 minuti", "timer di 1 minuto e 30 secondi"
  const numWords: Record<string, number> = {
    'uno': 1, 'una': 1, 'un': 1, 'due': 2, 'tre': 3, 'quattro': 4, 'cinque': 5,
    'sei': 6, 'sette': 7, 'otto': 8, 'nove': 9, 'dieci': 10, 'undici': 11,
    'dodici': 12, 'quindici': 15, 'venti': 20, 'trenta': 30, 'quarantacinque': 45,
    'quaranta': 40, 'cinquanta': 50, 'sessanta': 60, 'novanta': 90,
  };

  const parseNum = (s: string): number | null => {
    const n = parseInt(s);
    if (!isNaN(n)) return n;
    return numWords[s] ?? null;
  };

  let minutes = 0;
  let seconds = 0;

  // "X minuti e Y secondi" or "X minuti"
  const minMatch = transcript.match(/(\d+|uno|una|un|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta|quaranta|quarantacinque|cinquanta|sessanta|novanta)\s*minut/i);
  const secMatch = transcript.match(/(\d+|uno|una|un|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta|quaranta|quarantacinque|cinquanta|sessanta|novanta)\s*second/i);

  if (minMatch) {
    const v = parseNum(minMatch[1]);
    if (v !== null) minutes = v;
  }
  if (secMatch) {
    const v = parseNum(secMatch[1]);
    if (v !== null) seconds = v;
  }

  if (minutes > 0 || seconds > 0) return { minutes, seconds };
  return null;
}

const VoiceCommandListener = ({ onOpenDashboard, onNavigateTab, onScrollToSection, onTimerCommand, onGroceryAdd, onGroceryRemove }: VoiceCommandListenerProps) => {
  const [isActive, setIsActive] = useState(false);
  const [showCommands, setShowCommands] = useState(false);

  const scrollTo = useCallback((id: string) => {
    if (onScrollToSection) {
      onScrollToSection(id);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [onScrollToSection]);

  const commands = useMemo<VoiceCommand[]>(() => [
    // Navigazione sezioni
    { phrases: ['vai alle funzionalità', 'mostra funzionalità'], action: () => scrollTo('features'), description: 'Vai alla sezione Funzionalità', category: 'navigazione' },
    { phrases: ['vai ai ricordi', 'mostra ricordi'], action: () => scrollTo('memories'), description: 'Vai alla sezione Ricordi', category: 'navigazione' },
    { phrases: ['vai ai prezzi', 'mostra pricing', 'mostra prezzi'], action: () => scrollTo('pricing'), description: 'Vai alla sezione Prezzi', category: 'navigazione' },
    { phrases: ['torna su', 'vai in cima'], action: () => window.scrollTo({ top: 0, behavior: 'smooth' }), description: 'Torna in cima alla pagina', category: 'navigazione' },
    
    // Dashboard tabs
    { phrases: ['apri chat', 'apri chiacchiera', 'chat', 'parliamo', 'chiacchiera'], action: () => onNavigateTab?.('chat'), description: 'Apri la chat', category: 'dashboard' },
    { phrases: ['apri foto', 'mostra foto', 'foto'], action: () => onNavigateTab?.('photo'), description: 'Apri le foto', category: 'dashboard' },
    { phrases: ['apri video', 'mostra video', 'video'], action: () => onNavigateTab?.('video'), description: 'Apri i video', category: 'dashboard' },
    { phrases: ['apri storie', 'mostra storie', 'storie'], action: () => onNavigateTab?.('stories'), description: 'Apri le storie', category: 'dashboard' },
    { phrases: ['apri promemoria', 'mostra promemoria', 'promemoria'], action: () => onNavigateTab?.('reminders'), description: 'Apri i promemoria', category: 'dashboard' },
    { phrases: ['apri sveglie', 'mostra sveglie', 'sveglie'], action: () => onNavigateTab?.('alarms'), description: 'Apri le sveglie', category: 'dashboard' },
    { phrases: ['apri routine', 'mostra routine', 'routine'], action: () => onNavigateTab?.('routines'), description: 'Apri le routine', category: 'dashboard' },
    { phrases: ['apri salute', 'mostra salute', 'salute'], action: () => onNavigateTab?.('health'), description: 'Apri la sezione salute', category: 'dashboard' },
    { phrases: ['apri sport', 'mostra sport', 'sport'], action: () => onNavigateTab?.('sport'), description: 'Apri lo sport', category: 'dashboard' },
    { phrases: ['apri lavoro', 'mostra lavoro', 'lavoro'], action: () => onNavigateTab?.('work'), description: 'Apri il lavoro', category: 'dashboard' },
    { phrases: ['apri musica', 'mostra musica', 'musica'], action: () => onNavigateTab?.('music'), description: 'Apri la musica', category: 'dashboard' },
    { phrases: ['apri profilo', 'modifica profilo', 'profilo'], action: () => onNavigateTab?.('profile'), description: 'Modifica il profilo', category: 'dashboard' },
    { phrases: ['apri impostazioni', 'mostra impostazioni', 'impostazioni'], action: () => onNavigateTab?.('settings'), description: 'Apri le impostazioni', category: 'dashboard' },
    { phrases: ['apri voce', 'registra voce', 'voce'], action: () => onNavigateTab?.('voice'), description: 'Registra campione vocale', category: 'dashboard' },
    { phrases: ['apri social', 'mostra social', 'social', 'cronistoria'], action: () => onNavigateTab?.('timeline'), description: 'Cronistoria social', category: 'dashboard' },
    { phrases: ['apri eredi', 'mostra eredi', 'eredi'], action: () => onNavigateTab?.('heirs'), description: 'Gestisci eredi', category: 'dashboard' },
    { phrases: ['esporta dati', 'export'], action: () => onNavigateTab?.('export'), description: 'Esporta dati', category: 'dashboard' },
    { phrases: ['apri cucù', 'cucù'], action: () => onNavigateTab?.('cuckoo'), description: 'Orologio Cucù', category: 'dashboard' },
    { phrases: ['intelligenza artificiale', 'a.i. locale', 'ai locale', 'apri ai locale', 'apri intelligenza artificiale', 'apri ai'], action: () => onNavigateTab?.('localai'), description: 'A.I. Locale', category: 'dashboard' },
    { phrases: ['cambia tema', 'tema'], action: () => onNavigateTab?.('theme'), description: 'Cambia tema', category: 'dashboard' },
    { phrases: ['cambia lingua', 'lingua'], action: () => onNavigateTab?.('language'), description: 'Cambia lingua', category: 'dashboard' },

    // Comunicazione
    { phrases: ['chiama', 'telefona', 'fai una chiamata'], action: () => onNavigateTab?.('call'), description: 'Apri Chiama', category: 'comunicazione' },
    { phrases: ['videochiama con uazap', 'uazap', 'whatsapp', 'chiama con uazap'], action: () => onNavigateTab?.('uazap'), description: 'VideoChiama con Uazap', category: 'comunicazione' },

    // Timer smart
    { 
      phrases: ['timer', 'metti un timer', 'avvia timer', 'imposta timer', 'cronometro', 'avvia cronometro'], 
      action: (transcript?: string) => {
        onNavigateTab?.('timer');
        if (transcript && onTimerCommand) {
          const duration = parseTimerDuration(transcript);
          if (duration) {
            onTimerCommand(duration.minutes, duration.seconds);
          }
        }
      }, 
      description: 'Timer / Cronometro (es: "timer di 10 minuti")', 
      category: 'timer' 
    },

    // Spesa
    {
      phrases: ['aggiungi alla spesa', 'metti nella spesa', 'aggiungi alla lista della spesa', 'spesa aggiungi'],
      action: (transcript?: string) => {
        if (transcript) {
          const match = transcript.match(/(?:aggiungi alla spesa|metti nella spesa|aggiungi alla lista della spesa|spesa aggiungi)\s+(.+)/i);
          const item = match?.[1]?.trim();
          if (item && onGroceryAdd) {
            onGroceryAdd(item);
            return;
          }
        }
        onNavigateTab?.('grocery');
      },
      description: 'Aggiungi alla spesa (es: "aggiungi alla spesa latte")',
      category: 'spesa'
    },
    {
      phrases: ['cancella dalla spesa', 'comprato', 'ho comprato', 'togli dalla spesa'],
      action: (transcript?: string) => {
        if (transcript) {
          const match = transcript.match(/(?:cancella dalla spesa|comprato|ho comprato|togli dalla spesa)\s+(.+)/i);
          const item = match?.[1]?.trim();
          if (item && onGroceryRemove) {
            onGroceryRemove(item);
            return;
          }
        }
        onNavigateTab?.('grocery');
      },
      description: 'Segna come comprato (es: "comprato latte")',
      category: 'spesa'
    },
    {
      phrases: ['apri spesa', 'lista della spesa', 'mostra spesa'],
      action: () => onNavigateTab?.('grocery'),
      description: 'Apri la lista della spesa',
      category: 'spesa'
    },
  ], [onNavigateTab, scrollTo, onTimerCommand, onGroceryAdd, onGroceryRemove]);

  const { isListening, isSupported, isAwake, startListening, stopListening } = useVoiceCommands({
    commands,
    enabled: isActive,
    wakeWords: WAKE_WORDS,
  });

  const micLevels = useMicrophoneLevel(isListening);

  const toggleListening = () => {
    if (!isSupported) {
      toast.error('Il riconoscimento vocale non è supportato in questo browser');
      return;
    }
    if (isActive) {
      stopListening();
      setIsActive(false);
    } else {
      setIsActive(true);
      startListening();
    }
  };

  if (!isSupported) return null;

  const categoryLabels: Record<string, string> = { 
    navigazione: '🧭 Navigazione', 
    dashboard: '🏠 Dashboard', 
    azione: '⚡ Azioni Rapide',
    timer: '⏱️ Timer',
    comunicazione: '📞 Comunicazione',
    spesa: '🛒 Spesa',
  };
  const groupedCommands = commands.reduce((acc, cmd) => {
    (acc[cmd.category] = acc[cmd.category] || []).push(cmd);
    return acc;
  }, {} as Record<string, VoiceCommand[]>);

  return (
    <div className="fixed bottom-6 left-6 z-50 flex items-end gap-2 flex-row-reverse">
      {/* Lista comandi */}
      <Popover open={showCommands} onOpenChange={setShowCommands}>
        <PopoverTrigger asChild>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full w-10 h-10 p-0 shadow-lg bg-card/90 backdrop-blur-sm border-border"
          >
            <List className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" align="end" className="w-80 max-h-96 overflow-y-auto bg-card border-border">
          <h4 className="font-display font-bold text-sm mb-2">🎤 Comandi Vocali</h4>
          <p className="text-xs text-muted-foreground mb-3">
            Dì <span className="text-primary font-semibold">"Luca"</span> o <span className="text-primary font-semibold">"Ciao Gemello"</span> per attivare, poi il comando.
          </p>
          {Object.entries(groupedCommands).map(([category, cmds]) => (
            <div key={category} className="mb-3">
              <p className="text-xs font-semibold text-vivid-green mb-1">{categoryLabels[category] || category}</p>
              {cmds.map((cmd, i) => (
                <div key={i} className="flex justify-between items-center py-1 px-2 rounded hover:bg-secondary/50 text-xs">
                  <span className="text-muted-foreground">{cmd.description}</span>
                  <code className="text-vivid-red font-mono text-[10px]">"{cmd.phrases[0]}"</code>
                </div>
              ))}
            </div>
          ))}
        </PopoverContent>
      </Popover>

      {/* Audio level bars */}
      {isListening && (
        <div className="flex items-center gap-[3px] h-10 mr-1">
          {micLevels.map((level, i) => (
            <div
              key={i}
              className="w-[3px] rounded-full bg-vivid-green transition-all duration-75"
              style={{ height: `${Math.max(8, level * 40)}px`, opacity: 0.6 + level * 0.4 }}
            />
          ))}
        </div>
      )}

      {/* Mic button */}
      <div className="relative">
        {isListening && (
          <div className={`absolute -inset-2 rounded-full ${isAwake ? 'bg-primary/30' : 'bg-vivid-green/20'} animate-pulse`} />
        )}
        <Button
          onClick={toggleListening}
          size="lg"
          className={`relative rounded-full w-14 h-14 p-0 shadow-lg transition-all duration-300 ${
            isAwake
              ? 'bg-primary hover:bg-primary/90 text-primary-foreground ring-2 ring-primary/50 ring-offset-2 ring-offset-background'
              : isListening
                ? 'bg-vivid-green hover:bg-vivid-green/90 text-background ring-2 ring-vivid-green/50 ring-offset-2 ring-offset-background'
                : 'bg-secondary hover:bg-secondary/90'
          }`}
          title={isListening ? 'Disattiva comandi vocali' : 'Attiva comandi vocali'}
        >
          {isListening ? <Mic className="h-6 w-6 animate-pulse" /> : <Mic className="h-6 w-6" />}
        </Button>

        {isListening && (
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap">
            <span className={`text-xs px-3 py-1 rounded-full shadow-lg font-medium ${
              isAwake 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-vivid-green text-background'
            }`}>
              {isAwake ? '🟢 Dimmi cosa fare...' : '🎤 Dì "Luca" o "Gemello"'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceCommandListener;
