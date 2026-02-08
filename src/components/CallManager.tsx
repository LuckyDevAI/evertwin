import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Phone, UserPlus, MessageCircle } from "lucide-react";

interface Contact {
  name: string;
  tel: string;
}

const CallManager = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState<string | null>(null);

  const pickContact = async () => {
    setError(null);
    try {
      if (!("contacts" in navigator && "ContactsManager" in window)) {
        setError("Il tuo browser non supporta l'accesso alla rubrica. Usa Chrome su Android.");
        return;
      }
      const props = ["name", "tel"];
      const opts = { multiple: false };
      // @ts-ignore - Contacts API not in TS types yet
      const results = await navigator.contacts.select(props, opts);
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

  const callNumber = (tel: string) => {
    window.location.href = `tel:${tel}`;
  };

  const whatsappCall = (tel: string) => {
    const cleaned = tel.replace(/[^0-9+]/g, "");
    const number = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
    window.open(`https://wa.me/${number}`, "_blank");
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
        const tel = results[0].tel?.[0] || "";
        if (tel) {
          whatsappCall(tel);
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

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-display font-bold">Chiama</h3>
      <p className="text-sm text-muted-foreground">
        Seleziona un contatto dalla rubrica del telefono per chiamarlo.
      </p>

      <div className="flex gap-2">
        <Button onClick={pickContact} variant="outline" className="flex-1 gap-2">
          <UserPlus className="h-4 w-4" />
          Scegli dalla Rubrica
        </Button>
        <Button onClick={pickAndWhatsapp} variant="outline" className="flex-1 gap-2 text-green-500 border-green-500/30 hover:bg-green-500/10">
          <MessageCircle className="h-4 w-4" />
          Chiama con Uazap
        </Button>
      </div>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {contacts.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Contatti recenti</h4>
          {contacts.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <button
                onClick={() => callNumber(c.tel)}
                className="flex items-center gap-3 flex-1 px-4 py-3 rounded-lg hover:bg-secondary transition-colors text-left"
              >
                <Phone className="h-4 w-4 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{c.name}</div>
                  <div className="text-sm text-muted-foreground">{c.tel}</div>
                </div>
              </button>
              <button
                onClick={() => whatsappCall(c.tel)}
                className="p-2 rounded-lg hover:bg-green-500/10 transition-colors"
                title="Chiama con Uazap"
              >
                <MessageCircle className="h-4 w-4 text-green-500" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CallManager;
