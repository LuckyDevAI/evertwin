import { useState, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, Volume2, List } from 'lucide-react';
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
}

const VoiceCommandListener = ({ onOpenDashboard, onNavigateTab, onScrollToSection }: VoiceCommandListenerProps) => {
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
    // Wake word
    { phrases: ['ciao gemello'], action: onOpenDashboard, description: 'Apri la dashboard', category: 'dashboard' },
    
    // Navigazione sezioni
    { phrases: ['vai alle funzionalità', 'mostra funzionalità'], action: () => scrollTo('features'), description: 'Vai alla sezione Funzionalità', category: 'navigazione' },
    { phrases: ['vai ai ricordi', 'mostra ricordi'], action: () => scrollTo('memories'), description: 'Vai alla sezione Ricordi', category: 'navigazione' },
    { phrases: ['vai ai prezzi', 'mostra pricing', 'mostra prezzi'], action: () => scrollTo('pricing'), description: 'Vai alla sezione Prezzi', category: 'navigazione' },
    { phrases: ['torna su', 'vai in cima'], action: () => window.scrollTo({ top: 0, behavior: 'smooth' }), description: 'Torna in cima alla pagina', category: 'navigazione' },
    
    // Controllo dashboard
    { phrases: ['apri chat', 'apri chiacchiera', 'chat', 'parliamo'], action: () => { onOpenDashboard(); onNavigateTab?.('chat'); }, description: 'Apri la chat', category: 'dashboard' },
    { phrases: ['apri foto', 'mostra foto'], action: () => { onOpenDashboard(); onNavigateTab?.('photo'); }, description: 'Apri le foto', category: 'dashboard' },
    { phrases: ['apri video', 'mostra video'], action: () => { onOpenDashboard(); onNavigateTab?.('video'); }, description: 'Apri i video', category: 'dashboard' },
    { phrases: ['apri storie', 'mostra storie'], action: () => { onOpenDashboard(); onNavigateTab?.('stories'); }, description: 'Apri le storie', category: 'dashboard' },
    { phrases: ['apri promemoria', 'mostra promemoria'], action: () => { onOpenDashboard(); onNavigateTab?.('reminders'); }, description: 'Apri i promemoria', category: 'dashboard' },
    { phrases: ['apri sveglie', 'mostra sveglie'], action: () => { onOpenDashboard(); onNavigateTab?.('alarms'); }, description: 'Apri le sveglie', category: 'dashboard' },
    { phrases: ['apri routine', 'mostra routine'], action: () => { onOpenDashboard(); onNavigateTab?.('routines'); }, description: 'Apri le routine', category: 'dashboard' },
    { phrases: ['apri salute', 'mostra salute'], action: () => { onOpenDashboard(); onNavigateTab?.('health'); }, description: 'Apri la sezione salute', category: 'dashboard' },
    { phrases: ['apri sport', 'mostra sport'], action: () => { onOpenDashboard(); onNavigateTab?.('sport'); }, description: 'Apri lo sport', category: 'dashboard' },
    { phrases: ['apri lavoro', 'mostra lavoro'], action: () => { onOpenDashboard(); onNavigateTab?.('work'); }, description: 'Apri il lavoro', category: 'dashboard' },
    { phrases: ['apri impostazioni', 'mostra impostazioni'], action: () => { onOpenDashboard(); onNavigateTab?.('settings'); }, description: 'Apri le impostazioni', category: 'dashboard' },
    { phrases: ['apri profilo', 'modifica profilo'], action: () => { onOpenDashboard(); onNavigateTab?.('profile'); }, description: 'Modifica il profilo', category: 'dashboard' },
    { phrases: ['chiudi', 'chiudi dashboard'], action: () => { /* handled externally */ }, description: 'Chiudi la dashboard', category: 'dashboard' },
    
    // Azioni rapide
    { phrases: ['apri voce', 'registra voce'], action: () => { onOpenDashboard(); onNavigateTab?.('voice'); }, description: 'Registra campione vocale', category: 'azione' },
    { phrases: ['apri social', 'mostra social'], action: () => { onOpenDashboard(); onNavigateTab?.('socials'); }, description: 'Gestisci social', category: 'azione' },
    { phrases: ['apri eredi', 'mostra eredi'], action: () => { onOpenDashboard(); onNavigateTab?.('heirs'); }, description: 'Gestisci eredi', category: 'azione' },
    { phrases: ['esporta dati'], action: () => { onOpenDashboard(); onNavigateTab?.('export'); }, description: 'Esporta dati', category: 'azione' },
  ], [onOpenDashboard, onNavigateTab, scrollTo]);

  const { isListening, isSupported, startListening, stopListening, lastCommand } = useVoiceCommands({
    commands,
    enabled: isActive,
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

  const categoryLabels = { navigazione: '🧭 Navigazione', dashboard: '🏠 Dashboard', azione: '⚡ Azioni Rapide' };
  const groupedCommands = commands.reduce((acc, cmd) => {
    (acc[cmd.category] = acc[cmd.category] || []).push(cmd);
    return acc;
  }, {} as Record<string, VoiceCommand[]>);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-end gap-2">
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
          <h4 className="font-display font-bold text-sm mb-3">🎤 Comandi Vocali</h4>
          {Object.entries(groupedCommands).map(([category, cmds]) => (
            <div key={category} className="mb-3">
              <p className="text-xs font-semibold text-vivid-green mb-1">{categoryLabels[category as keyof typeof categoryLabels]}</p>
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
          <div className="absolute -inset-2 rounded-full bg-vivid-green/20 animate-pulse" />
        )}
        <Button
          onClick={toggleListening}
          size="lg"
          className={`relative rounded-full w-14 h-14 p-0 shadow-lg transition-all duration-300 ${
            isListening
              ? 'bg-vivid-green hover:bg-vivid-green/90 text-background ring-2 ring-vivid-green/50 ring-offset-2 ring-offset-background'
              : 'bg-secondary hover:bg-secondary/90'
          }`}
          title={isListening ? 'Disattiva comandi vocali' : 'Attiva comandi vocali'}
        >
          {isListening ? <Mic className="h-6 w-6 animate-pulse" /> : <MicOff className="h-6 w-6" />}
        </Button>

        {isListening && (
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap">
            <span className="text-xs bg-vivid-green text-background px-3 py-1 rounded-full shadow-lg font-medium">
              🎤 In ascolto...
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceCommandListener;
