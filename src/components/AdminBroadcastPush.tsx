import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Bell, Send, Loader2 } from "lucide-react";

const AdminBroadcastPush = () => {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [lastResult, setLastResult] = useState<{ sent: number; failed: number; total_subscriptions: number } | null>(null);

  const sendBroadcast = async () => {
    if (!title.trim()) {
      toast.error("Inserisci un titolo per la notifica");
      return;
    }

    setSending(true);
    setLastResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("broadcast-push", {
        body: { title: title.trim(), body: body.trim() },
      });

      if (error) throw error;

      if (data?.success) {
        setLastResult({
          sent: data.sent,
          failed: data.failed,
          total_subscriptions: data.total_subscriptions,
        });
        toast.success(`Notifica inviata a ${data.sent} dispositivi!`);
        setTitle("");
        setBody("");
      } else {
        toast.warning(data?.message || "Nessun dispositivo registrato");
      }
    } catch (error) {
      console.error("Broadcast error:", error);
      toast.error("Errore nell'invio della notifica broadcast");
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" /> Notifiche Push Broadcast
        </CardTitle>
        <CardDescription>
          Invia una notifica push a tutti gli utenti registrati
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-1 block">
            Titolo *
          </label>
          <Input
            placeholder="Es: Aggiornamento importante"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={sending}
          />
        </div>
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-1 block">
            Messaggio
          </label>
          <Textarea
            placeholder="Es: Nuove funzionalità disponibili..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            disabled={sending}
            rows={3}
          />
        </div>

        <Button
          onClick={sendBroadcast}
          disabled={sending || !title.trim()}
          className="w-full sm:w-auto gap-2"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {sending ? "Invio in corso..." : "Invia a tutti"}
        </Button>

        {lastResult && (
          <div className="rounded-lg border border-border p-3 bg-muted/30 text-sm space-y-1">
            <p className="font-medium">Risultato invio:</p>
            <p>✅ Inviate: <span className="font-bold text-green-500">{lastResult.sent}</span></p>
            <p>❌ Fallite: <span className="font-bold text-destructive">{lastResult.failed}</span></p>
            <p>📱 Dispositivi totali: <span className="font-bold">{lastResult.total_subscriptions}</span></p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminBroadcastPush;
