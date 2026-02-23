import { Handshake, Mail, Send, Paperclip, X } from "lucide-react";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const CareersManager = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowed.includes(file.type)) {
      toast.error("Formato non supportato. Carica un CV in PDF o DOCX.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Il file supera i 5 MB.");
      return;
    }
    setCvFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Compila tutti i campi");
      return;
    }
    setSending(true);
    await new Promise(r => setTimeout(r, 1200));
    toast.success("Candidatura inviata con successo! Ti ricontatteremo presto.");
    setName("");
    setEmail("");
    setMessage("");
    setCvFile(null);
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

        {/* CV Upload */}
        <div>
          <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleFileChange} />
          {cvFile ? (
            <div className="flex items-center gap-2 p-3 rounded-lg border border-primary/30 bg-primary/5">
              <Paperclip className="h-4 w-4 text-primary flex-shrink-0" />
              <span className="text-sm text-foreground truncate flex-1">{cvFile.name}</span>
              <span className="text-xs text-muted-foreground">{(cvFile.size / 1024).toFixed(0)} KB</span>
              <button type="button" onClick={() => setCvFile(null)} className="p-1 hover:bg-secondary rounded">
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            </div>
          ) : (
            <Button type="button" variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>
              <Paperclip className="h-4 w-4 mr-2" />
              Allega CV (PDF/DOCX, max 5 MB)
            </Button>
          )}
          <p className="text-xs text-muted-foreground mt-1">Consigliamo un CV in formato ATS-friendly (senza grafica complessa).</p>
        </div>

        <Button type="submit" disabled={sending} className="w-full">
          <Send className="h-4 w-4 mr-2" />
          {sending ? "Invio in corso..." : "Invia candidatura"}
        </Button>
      </form>
    </div>
  );
};

export default CareersManager;
