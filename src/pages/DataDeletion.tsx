import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Trash2, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import SEOHead from "@/components/SEOHead";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

const DataDeletionPage = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setLoading(false);
    };
    check();
  }, []);

  const handleDelete = async () => {
    setConfirming(false);
    try {
      const { error } = await supabase.functions.invoke("admin-delete-user", {
        body: { user_id: user?.id },
      });
      if (error) throw error;
      await supabase.auth.signOut();
      window.location.href = "/";
    } catch {
      toast.error("Errore nella cancellazione dell'account. Contatta il supporto.");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <SEOHead
        title="Elimina i tuoi dati — Gemello AGI"
        description="Richiedi l'eliminazione del tuo account e di tutti i dati associati su Gemello AGI."
        path="/delete-account"
      />
      <Navbar />
      <main className="container mx-auto px-4 py-12 max-w-3xl">
        <div className="text-center mb-10">
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">
            Elimina i tuoi dati
          </h1>
          <p className="text-muted-foreground text-lg">
            Su richiesta, cancelliamo il tuo account e tutti i dati associati in modo permanente.
          </p>
        </div>

        <Card className="border-destructive/30 bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-xl">
              <AlertTriangle className="h-6 w-6 text-destructive" />
              Cosa viene eliminato
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <ul className="space-y-2 list-disc list-inside">
              <li>Profilo, foto, impostazioni e preferenze</li>
              <li>Ricordi, storie, chat, promemoria e contenuti</li>
              <li>Attività motoria, sport, lavoro e abitudini personali</li>
              <li>Carte fedeltà, social, meteo e altre funzioni</li>
              <li>File e backup caricati nello storage</li>
            </ul>
            <p className="text-sm font-semibold text-destructive">
              L'eliminazione è irreversibile. I dati non potranno essere recuperati.
            </p>
            <p className="text-sm">
              La cancellazione volontaria dell’account non dà diritto a un rimborso totale o parziale dell’abbonamento in corso, fatti salvi i diritti inderogabili previsti dalla legge.
            </p>
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-col items-center gap-4">
          {loading ? (
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : user ? (
            <>
              <p className="text-sm text-muted-foreground text-center">
                Sei loggato come <span className="text-foreground font-medium">{user.email}</span>.<br />
                Clicca il pulsante qui sotto per eliminare l'account e tutti i dati.
              </p>
              {!confirming ? (
                <Button
                  variant="destructive"
                  size="lg"
                  className="w-full max-w-md text-base font-bold gap-2"
                  onClick={() => setConfirming(true)}
                >
                  <Trash2 className="h-5 w-5" />
                  Elimina il mio account e i dati
                </Button>
              ) : (
                <div className="w-full max-w-md space-y-3">
                  <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-center text-sm text-destructive font-semibold">
                    Sei sicuro? Questa azione è irreversibile e non dà diritto a un rimborso dell’abbonamento, fatti salvi i diritti inderogabili previsti dalla legge.
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Button variant="outline" onClick={() => setConfirming(false)} className="w-full">
                      Annulla
                    </Button>
                    <Button variant="destructive" onClick={handleDelete} className="w-full font-bold gap-2">
                      <Trash2 className="h-4 w-4" />
                      Conferma
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="text-muted-foreground text-center">
                Per eliminare i dati devi prima accedere all'app, poi aprire il Profilo e selezionare "Elimina il mio account e i dati".
              </p>
              <a href="/login">
                <Button size="lg" className="text-base font-bold gap-2">
                  Accedi all'app
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </a>
            </>
          )}
        </div>

        <div className="mt-10 text-center text-sm text-muted-foreground">
          Hai bisogno di aiuto? Usa il <a href="/contact" className="text-primary hover:underline">modulo di contatto</a>.
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default DataDeletionPage;
