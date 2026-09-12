import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShieldCheck, Database, Users, Download, Trash2, Lock } from "lucide-react";
import SEOHead from "@/components/SEOHead";
import AppFooter from "@/components/AppFooter";

/**
 * "Dove vivono i miei dati?" — scheda pubblica di trasparenza.
 * Nessun claim di immortalità: solo garanzie verificabili.
 */

const providers = [
  {
    name: "Lovable Cloud (database, file, autenticazione)",
    data: "Account, ricordi, foto, video, note, eredi",
    purpose: "Conservare e sincronizzare il tuo archivio sui tuoi dispositivi",
    where: "Data center nell'Unione Europea",
  },
  {
    name: "Modelli AI (Gemini, MiniMax) via gateway",
    data: "Solo il testo della richiesta che invii al gemello digitale",
    purpose: "Generare la risposta richiesta",
    where: "Nessun addestramento sui tuoi contenuti; nulla viene conservato dal fornitore per profilazione",
  },
  {
    name: "ElevenLabs (voce)",
    data: "Campioni vocali che carichi volontariamente",
    purpose: "Creare e riprodurre la tua voce clonata",
    where: "Attivo solo se usi la clonazione vocale; revocabile in qualsiasi momento",
  },
  {
    name: "OneSignal (notifiche)",
    data: "Identificativo anonimo del dispositivo",
    purpose: "Inviare promemoria e avvisi",
    where: "Attivo solo se autorizzi le notifiche",
  },
];

const guarantees = [
  {
    icon: Lock,
    title: "Cifratura",
    body:
      "I dati viaggiano cifrati (TLS) e restano cifrati a riposo. Backup ed esportazioni usano AES-256-GCM con una password che scegli tu: senza quella password nessuno, noi compresi, può aprirle.",
  },
  {
    icon: Database,
    title: "Separazione degli archivi",
    body:
      "Ogni contenuto è legato al tuo account tramite regole di accesso sul database. Foto e video privati si aprono solo con collegamenti temporanei validi un'ora.",
  },
  {
    icon: Download,
    title: "Esportazione documentata",
    body:
      "Puoi scaricare l'intero archivio in un file .gdtwin cifrato, con formato documentato e verifica di integrità, oppure in JSON leggibile.",
  },
  {
    icon: Users,
    title: "Eredi",
    body:
      "Decidi tu chi può accedere, a cosa e da quando. L'accesso di un erede si revoca all'istante e le istruzioni sono incluse nell'esportazione.",
  },
  {
    icon: Trash2,
    title: "Cancellazione",
    body:
      "Il cestino conserva ciò che elimini per 30 giorni, poi sparisce. La cancellazione dell'account rimuove account, contenuti e accessi degli eredi.",
  },
];

const DataHome = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Dove vivono i miei dati? — trasparenza e controllo"
        description="Dove sono conservati i tuoi dati, chi li vede, quali fornitori sono coinvolti, come si esporta tutto e come si cancella l'account."
        path="/i-miei-dati"
      />

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-8">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Indietro">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Dove vivono i miei dati?</h1>
            <p className="text-sm text-muted-foreground">
              Nessuna promessa vaga: solo cosa succede davvero ai tuoi contenuti.
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-primary/20 bg-secondary/30 p-5">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="h-5 w-5 text-vivid-green" />
            <h2 className="font-display text-lg font-bold">In breve</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            I tuoi contenuti restano tuoi. Sono conservati in Europa, cifrati in transito e a
            riposo, esportabili in un formato documentato e cancellabili quando vuoi. Le funzioni AI
            ricevono solo ciò che invii nel momento in cui lo invii.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold">Le garanzie</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {guarantees.map((g) => {
              const Icon = g.icon;
              return (
                <div key={g.title} className="rounded-xl border border-border bg-secondary/20 p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="h-4 w-4 text-primary" />
                    <h3 className="font-semibold text-sm">{g.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">{g.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">Chi tratta i dati, e quali</h2>
          <div className="space-y-3">
            {providers.map((p) => (
              <div key={p.name} className="rounded-xl border border-border bg-secondary/20 p-4 text-sm">
                <h3 className="font-semibold mb-1">{p.name}</h3>
                <p className="text-muted-foreground"><strong>Dati:</strong> {p.data}</p>
                <p className="text-muted-foreground"><strong>Finalità:</strong> {p.purpose}</p>
                <p className="text-muted-foreground"><strong>Nota:</strong> {p.where}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => navigate("/privacy-eula")}>
            Privacy e condizioni
          </Button>
          <Button variant="outline" onClick={() => navigate("/delete-account")}>
            Cancella il mio account
          </Button>
          <Button variant="glow" onClick={() => navigate("/explore?demo=1")}>
            Prova la demo guidata
          </Button>
        </section>
      </div>

      <AppFooter />
    </div>
  );
};

export default DataHome;
