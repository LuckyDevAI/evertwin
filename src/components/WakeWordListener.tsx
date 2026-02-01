import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { useWakeWord } from '@/hooks/useWakeWord';
import { toast } from 'sonner';

interface WakeWordListenerProps {
  onActivate: () => void;
}

const WakeWordListener = ({ onActivate }: WakeWordListenerProps) => {
  const [isActive, setIsActive] = useState(false);
  const [showPulse, setShowPulse] = useState(false);

  const handleWakeWord = useCallback(() => {
    setShowPulse(true);
    toast.success('Ciao! Il Gemello Digitale si sta attivando...', {
      icon: <Volume2 className="h-5 w-5" />,
    });
    
    // Vibrazione se supportata
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }

    setTimeout(() => {
      setShowPulse(false);
      onActivate();
    }, 500);
  }, [onActivate]);

  const { 
    isListening, 
    isSupported, 
    error, 
    startListening, 
    stopListening 
  } = useWakeWord({
    wakePhrase: 'ciao gemello',
    onWakeWord: handleWakeWord,
    enabled: isActive,
  });

  useEffect(() => {
    if (isActive && isSupported) {
      startListening();
    } else {
      stopListening();
    }
  }, [isActive, isSupported, startListening, stopListening]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const toggleListening = () => {
    if (!isSupported) {
      toast.error('Il riconoscimento vocale non è supportato in questo browser');
      return;
    }
    setIsActive(!isActive);
  };

  if (!isSupported) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className="relative">
        {/* Pulse animation quando rilevato */}
        {showPulse && (
          <div className="absolute inset-0 rounded-full bg-primary animate-ping opacity-75" />
        )}
        
        {/* Indicatore ascolto attivo */}
        {isListening && (
          <div className="absolute -inset-2 rounded-full bg-primary/20 animate-pulse" />
        )}

        <Button
          onClick={toggleListening}
          size="lg"
          className={`
            relative rounded-full w-14 h-14 p-0 shadow-lg transition-all duration-300
            ${isListening 
              ? 'bg-primary hover:bg-primary/90 ring-2 ring-primary/50 ring-offset-2 ring-offset-background' 
              : 'bg-secondary hover:bg-secondary/90'
            }
          `}
          title={isListening ? 'Disattiva ascolto vocale' : 'Attiva ascolto vocale - Di\' "Ciao gemello"'}
        >
          {isListening ? (
            <Mic className="h-6 w-6 animate-pulse" />
          ) : (
            <MicOff className="h-6 w-6" />
          )}
        </Button>

        {/* Label */}
        {isListening && (
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap">
            <span className="text-xs bg-primary text-primary-foreground px-3 py-1 rounded-full shadow-lg">
              Di' "Ciao gemello"
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default WakeWordListener;
