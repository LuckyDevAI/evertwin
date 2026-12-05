import { Sparkles } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

export default function AITransparencyNotice({ audio = false, message }: { audio?: boolean; message?: string }) {
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === 'it';
  return <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    <span>{message ?? (audio
      ? (it ? 'Audio sintetico AI, non una persona in diretta.' : 'AI-generated synthetic audio, not a live person.')
      : (it ? 'Stai interagendo con un gemello digitale AI. Le risposte possono contenere errori: verifica le informazioni importanti.' : 'You are interacting with an AI digital twin. Responses may contain errors: verify important information.'))}</span>
  </p>;
}
