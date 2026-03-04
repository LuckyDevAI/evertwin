import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Bell, Send, Loader2, Users, History, RefreshCw, Megaphone, UserCheck } from "lucide-react";

interface NotifHistory {
  id: string;
  headings?: { en?: string };
  contents?: { en?: string };
  completed_at?: number;
  successful?: number;
  failed?: number;
  queued_at?: number;
}

const AdminOneSignalPush = () => {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [url, setUrl] = useState("");
  const [segment, setSegment] = useState("all");
  const [targetUserId, setTargetUserId] = useState("");
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<NotifHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [appInfo, setAppInfo] = useState<{ players: number; messageable_players: number } | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);

  useEffect(() => {
    fetchInfo();
    fetchHistory();
  }, []);

  const fetchInfo = async () => {
    setLoadingInfo(true);
    try {
      const { data, error } = await supabase.functions.invoke("onesignal-push", {
        body: { action: "info" },
      });
      if (!error && data) setAppInfo(data);
    } catch { /* ignore */ }
    setLoadingInfo(false);
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase.functions.invoke("onesignal-push", {
        body: { action: "history", limit: 20 },
      });
      if (!error && data?.notifications) setHistory(data.notifications);
    } catch { /* ignore */ }
    setLoadingHistory(false);
  };

  const sendNotification = async () => {
    if (!title.trim()) {
      toast.error("Inserisci un titolo per la notifica");
      return;
    }
    if (segment === "user" && !targetUserId.trim()) {
      toast.error("Inserisci l'ID utente");
      return;
    }

    setSending(true);
    try {
      const payload: Record<string, unknown> = {
        action: "send",
        title: title.trim(),
        message: message.trim(),
      };
      if (url.trim()) payload.url = url.trim();
      if (segment === "user") {
        payload.target_user_id = targetUserId.trim();
      } else {
        payload.segment = segment;
      }

      const { data, error } = await supabase.functions.invoke("onesignal-push", { body: payload });
      if (error) throw error;

      if (data?.success) {
        toast.success(`Notifica inviata! Destinatari: ${data.recipients ?? "in coda"}`);
        setTitle("");
        setMessage("");
        setUrl("");
        setTargetUserId("");
        fetchHistory();
        fetchInfo();
      } else {
        toast.error(data?.error || "Errore nell'invio");
      }
    } catch (err) {
      console.error("Send error:", err);
      toast.error("Errore nell'invio della notifica");
    } finally {
      setSending(false);
    }
  };

  const formatDate = (ts?: number) => {
    if (!ts) return "—";
    return new Date(ts * 1000).toLocaleString("it-IT", {
      day: "2-digit", month: "2-digit", year: "2-digit",
      hour: "2-digit", minute: "2-digit",
    });
  };

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <Users className="h-6 w-6 text-primary flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold">{loadingInfo ? "…" : (appInfo?.players ?? 0)}</p>
              <p className="text-xs text-muted-foreground">Dispositivi registrati</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <Bell className="h-6 w-6 text-green-500 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold">{loadingInfo ? "…" : (appInfo?.messageable_players ?? 0)}</p>
              <p className="text-xs text-muted-foreground">Raggiungibili</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="send">
        <TabsList className="w-full">
          <TabsTrigger value="send" className="flex-1 gap-1">
            <Megaphone className="h-4 w-4" /> Invia
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-1 gap-1">
            <History className="h-4 w-4" /> Cronologia
          </TabsTrigger>
        </TabsList>

        {/* ── TAB: Send ── */}
        <TabsContent value="send">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" /> OneSignal Notify Push
              </CardTitle>
              <CardDescription>
                Invia notifiche push manuali a tutti gli utenti o a un utente specifico
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">
                  Destinatari
                </label>
                <Select value={segment} onValueChange={setSegment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    <SelectItem value="all">
                      <span className="flex items-center gap-2"><Users className="h-3 w-3" /> Tutti gli iscritti</span>
                    </SelectItem>
                    <SelectItem value="Active Users">
                      <span className="flex items-center gap-2"><UserCheck className="h-3 w-3" /> Utenti attivi</span>
                    </SelectItem>
                    <SelectItem value="Inactive Users">
                      <span className="flex items-center gap-2"><Users className="h-3 w-3" /> Utenti inattivi</span>
                    </SelectItem>
                    <SelectItem value="user">
                      <span className="flex items-center gap-2"><UserCheck className="h-3 w-3" /> Utente specifico</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {segment === "user" && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">
                    User ID (UUID)
                  </label>
                  <Input
                    placeholder="Es: a1b2c3d4-..."
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                    disabled={sending}
                  />
                </div>
              )}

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
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={sending}
                  rows={3}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">
                  URL (opzionale)
                </label>
                <Input
                  placeholder="https://eternytwin.lovable.app/home"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={sending}
                />
              </div>

              <Button
                onClick={sendNotification}
                disabled={sending || !title.trim()}
                className="w-full sm:w-auto gap-2"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? "Invio in corso..." : "Invia notifica"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB: History ── */}
        <TabsContent value="history">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" /> Cronologia notifiche
                </CardTitle>
                <CardDescription>Ultime notifiche inviate</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={fetchHistory} disabled={loadingHistory}>
                <RefreshCw className={`h-4 w-4 ${loadingHistory ? "animate-spin" : ""}`} />
              </Button>
            </CardHeader>
            <CardContent>
              {loadingHistory ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : history.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Nessuna notifica inviata</p>
              ) : (
                <div className="space-y-3">
                  {history.map((n) => (
                    <div key={n.id} className="rounded-lg border border-border p-3 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-sm">{n.headings?.en || "—"}</p>
                        <div className="flex gap-1 flex-shrink-0">
                          {n.successful !== undefined && (
                            <Badge variant="secondary" className="text-[10px]">
                              ✅ {n.successful}
                            </Badge>
                          )}
                          {n.failed !== undefined && n.failed > 0 && (
                            <Badge variant="destructive" className="text-[10px]">
                              ❌ {n.failed}
                            </Badge>
                          )}
                        </div>
                      </div>
                      {n.contents?.en && (
                        <p className="text-xs text-muted-foreground line-clamp-2">{n.contents.en}</p>
                      )}
                      <p className="text-[10px] text-muted-foreground">
                        {formatDate(n.completed_at || n.queued_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminOneSignalPush;
