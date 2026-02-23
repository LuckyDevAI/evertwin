import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { MessageCircle, UserPlus, Video } from "lucide-react";

interface Contact {
  name: string;
  tel: string;
}

const WhatsAppManager = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [autoTriggered, setAutoTriggered] = useState(false);

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const whatsappVideoCall = (tel: string) => {
    const cleaned = tel.replace(/[^0-9+]/g, "");
    const number = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
    // Deep link per videochiamata WhatsApp
    window.open(`https://wa.me/${number}?text=📹`, "_blank");
  };

  const pickAndWhatsapp = async () => {
    setError(null);
    try {
      if (!("contacts" in navigator && "ContactsManager" in window)) {
        setError("Il tuo browser non supporta l'accesso alla rubrica. Usa Chrome su Android.");
        return;
      }
      // @ts-ignore
      const results = await navigator.contacts.select(["name", "tel"], { multiple: false });
      if (results.length > 0) {
        const c = results[0];
        const name = c.name?.[0] || "Sconosciuto";
        const tel = c.tel?.[0] || "";
        if (tel) {
          setContacts(prev => {
            const exists = prev.some(p => p.tel === tel);
            if (exists) return prev;
            return [...prev, { name, tel }];
          });
          whatsappVideoCall(tel);
        } else {
          setError("Il contatto selezionato non ha un numero di telefono.");
        }
      }
    } catch (e: any) {
      if (e.name !== "TypeError") {
        setError("Accesso alla rubrica annullato o non disponibile.");
      }
    }
  };

  // Su mobile, lancia automaticamente il picker della rubrica
  useEffect(() => {
    if (isMobile && !autoTriggered) {
      setAutoTriggered(true);
      pickAndWhatsapp();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-display font-bold">Uazap</h3>
      <p className="text-sm text-muted-foreground">
        {isMobile 
          ? "Seleziona un contatto dalla rubrica per avviare una videochiamata WhatsApp."
          : "Seleziona un contatto dalla rubrica per contattarlo su WhatsApp."}
      </p>

      <Button onClick={pickAndWhatsapp} variant="outline" className="w-full gap-2">
        <UserPlus className="h-4 w-4" />
        {isMobile ? (
          <>
            <Video className="h-4 w-4" />
            Scegli e Videochiama
          </>
        ) : (
          "Scegli dalla Rubrica"
        )}
      </Button>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {contacts.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Contatti recenti</h4>
          {contacts.map((c, i) => (
            <button
              key={i}
              onClick={() => whatsappVideoCall(c.tel)}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg hover:bg-secondary transition-colors text-left"
            >
              <Video className="h-4 w-4 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{c.name}</div>
                <div className="text-sm text-muted-foreground">{c.tel}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default WhatsAppManager;
