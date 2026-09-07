import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Mail, Send, Loader2, Users, UserCheck, FileText } from "lucide-react";

interface AdminEmailSenderProps {
  userEmails: string[];
}

const EMAIL_TEMPLATES = [
  {
    label: "Benvenuto",
    subject: "Benvenuto su EternyTwin! 🎉",
    body: `<h2>Benvenuto nella famiglia EternyTwin!</h2>
<p>Siamo felici di averti con noi. Il tuo gemello digitale ti aspetta.</p>
<p>Inizia subito a caricare ricordi, storie e molto altro per costruire la tua eredità digitale.</p>
<p>A presto,<br/>Il team EternyTwin</p>`,
  },
  {
    label: "Aggiornamento",
    subject: "Novità su EternyTwin 🚀",
    body: `<h2>Nuove funzionalità disponibili!</h2>
<p>Abbiamo rilasciato importanti aggiornamenti per migliorare la tua esperienza:</p>
<ul>
  <li>✨ Nuova funzionalità 1</li>
  <li>🔧 Miglioramento 2</li>
  <li>🐛 Correzione bug 3</li>
</ul>
<p>Accedi alla tua dashboard per scoprire tutte le novità.</p>
<p>Il team EternyTwin</p>`,
  },
  {
    label: "Promozione",
    subject: "Offerta speciale per te! 🎁",
    body: `<h2>Un'offerta esclusiva ti aspetta!</h2>
<p>Per ringraziarti della tua fedeltà, abbiamo riservato per te una promozione speciale:</p>
<p style="font-size:1.2em;font-weight:bold;color:#6366f1;">🎁 Sconto del XX% sul piano Premium</p>
<p>L'offerta è valida fino al <strong>[data]</strong>. Non lasciarti sfuggire questa occasione!</p>
<p>Il team EternyTwin</p>`,
  },
  {
    label: "Nuova Funzione",
    subject: "🆕 Nuova Funzione Aggiunta – Aggiorna il tuo Gemello AGI!",
    body: `<div style="font-family:'Roboto Condensed',Arial,sans-serif;background:#0f172a;color:#e2e8f0;padding:40px 20px;text-align:center;margin:0;">
  <div style="max-width:520px;margin:0 auto;background:linear-gradient(180deg,#1e293b 0%,#0f172a 100%);border-radius:20px;padding:40px 32px;border:1px solid rgba(3,5,255,0.25);box-shadow:0 0 40px rgba(3,5,255,0.1),0 0 80px rgba(255,5,3,0.05);">
    <div style="margin-bottom:24px;">
      <img src="https://eternytwin.lovable.app/pwa-icon-192.png" alt="Gemello AGI" width="80" height="80" style="border-radius:16px;box-shadow:0 0 20px rgba(5,255,3,0.3);" />
    </div>
    <h1 style="color:rgb(5,255,3);font-size:30px;margin:0 0 8px 0;letter-spacing:0.5px;">🆕 Nuova Funzione Disponibile!</h1>
    <p style="font-size:18px;color:#e2e8f0;margin:12px 0 16px 0;">
      Il tuo <strong style="color:#FFD700;">Gemello AGI</strong> è diventato ancora più potente!
    </p>
    <div style="background:#0f172a;border-radius:12px;padding:20px;margin:20px 0;border:1px solid rgba(255,215,0,0.2);">
      <p style="font-size:22px;font-weight:bold;margin:0 0 8px 0;background:linear-gradient(90deg,rgb(255,5,3),rgb(5,255,3),rgb(3,5,255));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">
        ✨ [NOME FUNZIONE]
      </p>
      <p style="color:#94a3b8;font-size:14px;margin:0;">
        [DESCRIZIONE BREVE DELLA FUNZIONE]
      </p>
    </div>
    <p style="color:#e2e8f0;font-size:15px;margin:20px 0;">
      Aggiorna subito l'app per scoprire questa novità e tutte le altre migliorie!
    </p>
    <div style="margin:24px 0;">
      <a href="https://apps.apple.com/it/app/gemello-3ai/id6759787229" style="display:inline-block;margin:8px;padding:14px 28px;background:linear-gradient(135deg,#FFD700,#FFA500);color:#0f172a;font-weight:bold;border-radius:10px;text-decoration:none;font-size:15px;box-shadow:0 4px 15px rgba(255,215,0,0.3);">
        📱 App Store
      </a>
      <a href="https://play.google.com/store/apps/details?id=com.wnapp.id1771341379219" style="display:inline-block;margin:8px;padding:14px 28px;background:linear-gradient(135deg,rgb(5,255,3),rgb(3,5,255));color:#0f172a;font-weight:bold;border-radius:10px;text-decoration:none;font-size:15px;box-shadow:0 4px 15px rgba(5,255,3,0.3);">
        📱 Google Play
      </a>
    </div>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.06);">
      <p style="color:#64748b;font-size:12px;margin:0;">
        Gemello AGI – La tua identità digitale per sempre<br>
        <a href="https://gemellodigitale.io" style="color:rgb(3,5,255);text-decoration:none;">gemellodigitale.io</a>
      </p>
    </div>
  </div>
</div>`,
  },
  {
    label: "Regalo Abbonamento",
    subject: "🎁 Ti è stato regalato un abbonamento Gemello AGI!",
    body: `<div style="font-family:'Roboto Condensed',Arial,sans-serif;background:#0f172a;color:#e2e8f0;padding:40px 20px;text-align:center;margin:0;">
  <div style="max-width:520px;margin:0 auto;background:linear-gradient(180deg,#1e293b 0%,#0f172a 100%);border-radius:20px;padding:40px 32px;border:1px solid rgba(3,5,255,0.25);box-shadow:0 0 40px rgba(3,5,255,0.1),0 0 80px rgba(255,5,3,0.05);">
    <div style="margin-bottom:24px;">
      <img src="https://eternytwin.lovable.app/pwa-icon-192.png" alt="Gemello AGI" width="80" height="80" style="border-radius:16px;box-shadow:0 0 20px rgba(5,255,3,0.3);" />
    </div>
    <h1 style="color:#FFD700;font-size:30px;margin:0 0 8px 0;letter-spacing:0.5px;">🎁 Hai ricevuto un regalo!</h1>
    <p style="font-size:18px;color:#e2e8f0;margin:12px 0 4px 0;">
      <strong style="color:#FFD700;">[NOME MITTENTE]</strong> ti ha regalato un abbonamento
    </p>
    <div style="background:#0f172a;border-radius:12px;padding:20px;margin:20px 0;border:1px solid rgba(5,255,3,0.2);">
      <p style="font-size:13px;color:#94a3b8;margin:0 0 4px 0;text-transform:uppercase;letter-spacing:1px;">Piano regalo</p>
      <p style="font-size:26px;font-weight:bold;margin:0;background:linear-gradient(90deg,rgb(255,5,3),rgb(5,255,3),rgb(3,5,255));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">
        Gemello AGI – [NOME PIANO]
      </p>
    </div>
    <p style="color:#94a3b8;font-size:14px;margin-bottom:28px;">
      Scarica l'app Gemello AGI e attiva il tuo piano regalo!
    </p>
    <div style="margin:24px 0;">
      <a href="https://apps.apple.com/it/app/gemello-3ai/id6759787229" style="display:inline-block;margin:8px;padding:14px 28px;background:linear-gradient(135deg,#FFD700,#FFA500);color:#0f172a;font-weight:bold;border-radius:10px;text-decoration:none;font-size:15px;box-shadow:0 4px 15px rgba(255,215,0,0.3);">
        📱 App Store
      </a>
      <a href="https://play.google.com/store/apps/details?id=com.wnapp.id1771341379219" style="display:inline-block;margin:8px;padding:14px 28px;background:linear-gradient(135deg,rgb(5,255,3),rgb(3,5,255));color:#0f172a;font-weight:bold;border-radius:10px;text-decoration:none;font-size:15px;box-shadow:0 4px 15px rgba(5,255,3,0.3);">
        📱 Google Play
      </a>
    </div>
    <div style="margin-top:32px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.06);">
      <p style="color:#64748b;font-size:12px;margin:0;">
        Gemello AGI – La tua identità digitale per sempre<br>
        <a href="https://gemellodigitale.io" style="color:rgb(3,5,255);text-decoration:none;">gemellodigitale.io</a>
      </p>
    </div>
  </div>
</div>`,
  },
];

const AdminEmailSender = ({ userEmails }: AdminEmailSenderProps) => {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sendToAll, setSendToAll] = useState(true);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [emailFilter, setEmailFilter] = useState("");
  const [sending, setSending] = useState(false);
  const [lastResult, setLastResult] = useState<{ sent: number; failed: number; total: number } | null>(null);

  const filteredEmails = userEmails.filter((e) =>
    e.toLowerCase().includes(emailFilter.toLowerCase())
  );

  const toggleEmail = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const handleSend = async () => {
    if (!subject.trim() || !body.trim()) {
      toast.error("Compila oggetto e corpo dell'email");
      return;
    }

    const recipients = sendToAll ? [] : selectedEmails;
    if (!sendToAll && recipients.length === 0) {
      toast.error("Seleziona almeno un destinatario");
      return;
    }

    const targetCount = sendToAll ? userEmails.length : recipients.length;
    if (!confirm(`Stai per inviare un'email a ${targetCount} destinatari. Continuare?`)) {
      return;
    }

    setSending(true);
    setLastResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("send-email", {
        body: {
          subject,
          body,
          sendToAll,
          to: sendToAll ? undefined : recipients,
        },
      });

      if (error) throw error;

      setLastResult({ sent: data.sent, failed: data.failed, total: data.total });

      if (data.failed === 0) {
        toast.success(`Email inviata a ${data.sent} destinatari! ✉️`);
      } else {
        toast.warning(`Inviate: ${data.sent}, Fallite: ${data.failed}`);
      }
    } catch (error: any) {
      console.error("Error sending email:", error);
      toast.error("Errore nell'invio: " + (error.message || "Errore sconosciuto"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Mail className="h-5 w-5" /> Invia Email
          </CardTitle>
          <CardDescription>Invia email agli utenti registrati tramite SMTP</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Send to all toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg border border-border">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="send-all" className="text-sm">
                Invia a tutti gli utenti ({userEmails.length})
              </Label>
            </div>
            <Switch
              id="send-all"
              checked={sendToAll}
              onCheckedChange={setSendToAll}
            />
          </div>

          {/* Template selector */}
          <div className="space-y-1">
            <Label className="text-sm flex items-center gap-2">
              <FileText className="h-4 w-4" /> Template predefinito
            </Label>
            <Select
              onValueChange={(val) => {
                const tpl = EMAIL_TEMPLATES.find((t) => t.label === val);
                if (tpl) {
                  setSubject(tpl.subject);
                  setBody(tpl.body);
                  toast.info(`Template "${tpl.label}" caricato`);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Scegli un template..." />
              </SelectTrigger>
              <SelectContent>
                {EMAIL_TEMPLATES.map((tpl) => (
                  <SelectItem key={tpl.label} value={tpl.label}>
                    {tpl.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Recipient selector */}
          {!sendToAll && (
            <div className="space-y-2">
              <Label className="text-sm flex items-center gap-2">
                <UserCheck className="h-4 w-4" />
                Destinatari selezionati: {selectedEmails.length}
              </Label>
              <Input
                placeholder="Filtra email..."
                value={emailFilter}
                onChange={(e) => setEmailFilter(e.target.value)}
                className="mb-2"
              />
              <div className="max-h-48 overflow-y-auto border border-border rounded-lg p-2 space-y-1">
                {filteredEmails.map((email) => (
                  <label
                    key={email}
                    className="flex items-center gap-2 p-1.5 rounded hover:bg-muted cursor-pointer text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedEmails.includes(email)}
                      onChange={() => toggleEmail(email)}
                      className="rounded"
                    />
                    {email}
                  </label>
                ))}
                {filteredEmails.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-2">Nessun risultato</p>
                )}
              </div>
            </div>
          )}

          {/* Subject */}
          <div className="space-y-1">
            <Label htmlFor="email-subject" className="text-sm">Oggetto</Label>
            <Input
              id="email-subject"
              placeholder="Oggetto dell'email..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
            />
          </div>

          {/* Body */}
          <div className="space-y-1">
            <Label htmlFor="email-body" className="text-sm">Corpo (supporta HTML)</Label>
            <Textarea
              id="email-body"
              placeholder="Scrivi il contenuto dell'email... (puoi usare HTML)"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-[200px] font-mono text-sm"
            />
          </div>

          {/* Send button */}
          <Button
            onClick={handleSend}
            disabled={sending || !subject.trim() || !body.trim()}
            className="w-full"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            {sending ? "Invio in corso..." : "Invia Email"}
          </Button>

          {/* Result */}
          {lastResult && (
            <div className="flex gap-2 flex-wrap">
              <Badge variant="default">Inviate: {lastResult.sent}</Badge>
              {lastResult.failed > 0 && (
                <Badge variant="destructive">Fallite: {lastResult.failed}</Badge>
              )}
              <Badge variant="secondary">Totale: {lastResult.total}</Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminEmailSender;
