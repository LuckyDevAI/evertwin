import { Shield } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

const HealthManager = () => {
  const { currentLanguage } = useLanguage();
  const it = currentLanguage === 'it';
  // Retain the legacy entry point for saved links, but never mount clinical
  // unlock, import, editing or sharing flows. Existing Cloud data is untouched.
  return <section className="rounded-2xl border border-border bg-card p-6 space-y-3">
    <Shield aria-hidden="true" className="h-6 w-6 text-primary" />
    <h2 className="text-xl font-semibold">{it ? 'Funzioni sanitarie disattivate' : 'Health features disabled'}</h2>
    <p className="text-muted-foreground">{it ? 'Le precedenti schermate sanitarie, le importazioni e la condivisione non sono più disponibili. Non caricare referti o dati clinici: Gemello AGI non è un servizio medico.' : 'Previous health screens, imports and sharing are no longer available. Do not upload medical reports or clinical data: Gemello AGI is not a medical service.'}</p>
    <p className="text-sm text-muted-foreground">{it ? 'La disattivazione non cancella i dati già presenti nell’account. Per eliminarli puoi usare la cancellazione dell’account dalle impostazioni.' : 'Disabling these features does not delete existing account data. You can remove it through account deletion in Settings.'}</p>
  </section>;
};

export default HealthManager;
