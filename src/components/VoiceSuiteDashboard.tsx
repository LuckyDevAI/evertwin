import VoiceSamplesUploader from "@/components/VoiceSamplesUploader";
import FreeTwinVoicePicker from '@/components/FreeTwinVoicePicker';
import { useCloudVoiceAccess } from '@/hooks/useCloudVoiceAccess';
import { useLanguage } from '@/hooks/useLanguage';

/**
 * Il percorso pubblico «Addestrami» conserva lo storico identificativo
 * voicesuite per non perdere preferiti, recenti e collegamenti esistenti.
 */
const VoiceSuiteDashboard = () => {
  const { allowed, loading } = useCloudVoiceAccess();
  const { currentLanguage } = useLanguage(); const en = currentLanguage !== 'it';
  if (loading) return <p role="status">{en ? 'Loading voice settings…' : 'Caricamento impostazioni voce…'}</p>;
  if (allowed) return <VoiceSamplesUploader />;
  return <div className="space-y-6"><section className="rounded-2xl border border-border bg-card p-5 text-center"><h2 className="text-2xl font-bold">{en ? 'Train my voice · Coming soon' : 'Addestrami · In arrivo'}</h2><p className="mt-3 text-muted-foreground">{en ? 'Personal voice cloning is coming in the future. For now choose a free male or female twin voice: no recording is required.' : 'La clonazione della tua voce è una funzione in arrivo. Intanto puoi scegliere una voce gratuita per il gemello o la gemella: non devi registrare la tua voce.'}</p></section><FreeTwinVoicePicker /></div>;
};

export default VoiceSuiteDashboard;
