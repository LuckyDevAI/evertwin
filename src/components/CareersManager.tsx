import { Handshake, Mail, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const CareersManager = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Compila tutti i campi");
      return;
    }
    setSending(true);
    // Simulate send
    await new Promise(r => setTimeout(r, 1200));
    toast.success("Candidatura inviata con successo! Ti ricontatteremo presto.");
    setName("");
    setEmail("");
    setMessage("");
    setSending(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-xl font-semibold flex items-center gap-2">
          <Handshake className="h-5 w-5 text-primary" />
          Lavora con noi
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Unisciti al team di EternyTwin. Cerchiamo persone appassionate di AI, design e innovazione.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { title: "Sviluppatore AI", desc: "Machine Learning, NLP, voice cloning" },
          { title: "UI/UX Designer", desc: "Design system, accessibilità, mobile-first" },
          { title: "Marketing Digitale", desc: "Growth hacking, social media, SEO" },
          { title: "Community Manager", desc: "Supporto utenti, moderazione, feedback" },
        ].map((role) => (
          <div key={role.title} className="p-4 rounded-xl border border-border bg-secondary/20">
            <h4 className="font-semibold text-foreground">{role.title}</h4>
            <p className="text-xs text-muted-foreground mt-1">{role.desc}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 border-t border-border pt-4">
        <h4 className="font-semibold text-foreground flex items-center gap-2">
          <Mail className="h-4 w-4 text-primary" />
          Invia la tua candidatura
        </h4>
        <Input placeholder="Nome e Cognome" value={name} onChange={e => setName(e.target.value)} />
        <Input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
        <Textarea placeholder="Parlaci di te e del ruolo che ti interessa..." value={message} onChange={e => setMessage(e.target.value)} rows={4} />
        <Button type="submit" disabled={sending} className="w-full">
          <Send className="h-4 w-4 mr-2" />
          {sending ? "Invio in corso..." : "Invia candidatura"}
        </Button>
      </form>
    </div>
  );
};

export default CareersManager;
