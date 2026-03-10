import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Bell, Send, Loader2, Users, History, RefreshCw, Megaphone,
  UserCheck, Smartphone, Clock, Image,
  ChevronDown, ChevronUp, XCircle, CheckCircle2, Signal,
  Apple, Chrome, MonitorSmartphone, BarChart3,
  Sparkles, AlertTriangle, Gift, Star, PartyPopper
} from "lucide-react";

/* ---------- templates ---------- */
interface PushTemplate {
  id: string;
  label: string;
  icon: React.ReactNode;
  title: string;
  message: string;
  url?: string;
}

const PUSH_TEMPLATES: PushTemplate[] = [
  {
    id: "welcome",
    label: "🎉 Benvenuto",
    icon: <PartyPopper className="h-4 w-4" />,
    title: "Benvenuto su Gemello Digitale! 🎉",
    message: "Ciao! Il tuo Gemello Digitale è pronto. Inizia a creare ricordi, storie e molto altro. Esplora ora!",
    url: "https://gemellodigitale.io/home",
  },
  {
    id: "reminder",
    label: "🔔 Promemoria",
    icon: <Bell className="h-4 w-4" />,
    title: "Ciao Gemello! 👋",
    message: "Ciao Gemello, vieni a parlare un po' con me stesso. Ti aspetto!",
    url: "https://gemellodigitale.io/home",
  },
  {
    id: "update",
    label: "🚀 Aggiornamento",
    icon: <Sparkles className="h-4 w-4" />,
    title: "Nuova funzionalità disponibile! 🚀",
    message: "Abbiamo aggiunto nuove funzionalità al tuo Gemello Digitale. Scoprile subito!",
    url: "https://gemellodigitale.io/home",
  },
  {
    id: "promo",
    label: "🎁 Promozione",
    icon: <Gift className="h-4 w-4" />,
    title: "Offerta speciale per te! 🎁",
    message: "Approfitta della promozione esclusiva sul piano Premium. Non lasciarti sfuggire questa occasione!",
    url: "https://gemellodigitale.io/plans",
  },
  {
    id: "expiring",
    label: "⚠️ Piano in scadenza",
    icon: <AlertTriangle className="h-4 w-4" />,
    title: "Il tuo piano sta per scadere ⚠️",
    message: "Il tuo abbonamento scadrà tra pochi giorni. Rinnova ora per non perdere i tuoi dati!",
    url: "https://gemellodigitale.io/plans",
  },
  {
    id: "review",
    label: "⭐ Recensione",
    icon: <Star className="h-4 w-4" />,
    title: "Ti piace Gemello Digitale? ⭐",
    message: "Se ti piace l'app, lasciaci una recensione sullo store! Il tuo feedback ci aiuta a migliorare.",
  },
];

/* ---------- types ---------- */
interface NotifHistory {
  id: string;
  headings?: { en?: string; it?: string };
  contents?: { en?: string; it?: string };
  completed_at?: number;
  successful?: number;
  failed?: number;
  remaining?: number;
  queued_at?: number;
  send_after?: number;
  canceled?: boolean;
  errored?: number;
  converted?: number;
}

interface PlayerRow {
  id: string;
  device_type: number;
  external_user_id?: string;
  last_active?: number;
  created_at?: number;
  session_count?: number;
  language?: string;
  device_os?: string;
  device_model?: string;
  invalid_identifier?: boolean;
  notification_types?: number;
}

interface AppInfo {
  players: number;
  messageable_players: number;
  gcm_key?: string;
  apns_certificates?: string;
  created_at?: string;
  updated_at?: string;
}

/* ---------- helpers ---------- */
const DEVICE_LABELS: Record<number, { label: string; icon: React.ReactNode }> = {
  0: { label: "iOS", icon: <Apple className="h-3 w-3" /> },
  1: { label: "Android", icon: <Smartphone className="h-3 w-3" /> },
  2: { label: "Amazon", icon: <Smartphone className="h-3 w-3" /> },
  5: { label: "Chrome Web", icon: <Chrome className="h-3 w-3" /> },
  6: { label: "Safari", icon: <MonitorSmartphone className="h-3 w-3" /> },
  7: { label: "Firefox", icon: <MonitorSmartphone className="h-3 w-3" /> },
  8: { label: "macOS", icon: <Apple className="h-3 w-3" /> },
  11: { label: "Email", icon: <Send className="h-3 w-3" /> },
  13: { label: "SMS", icon: <Send className="h-3 w-3" /> },
};

const formatTs = (ts?: number) => {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleString("it-IT", {
    day: "2-digit", month: "2-digit", year: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
};

const AdminOneSignalPush = () => {
  /* ── state ── */
  const [activeTab, setActiveTab] = useState("send");

  // Send
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [url, setUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [segment, setSegment] = useState("all");
  const [targetUserId, setTargetUserId] = useState("");
  const [sending, setSending] = useState(false);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("12:00");

  // History
  const [history, setHistory] = useState<NotifHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [expandedNotif, setExpandedNotif] = useState<string | null>(null);
  const [notifDetail, setNotifDetail] = useState<Record<string, unknown> | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Info
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);

  // Devices
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [playersTotal, setPlayersTotal] = useState(0);
  const [playersOffset, setPlayersOffset] = useState(0);

  // Outcomes
  const [outcomes, setOutcomes] = useState<Record<string, unknown>[]>([]);
  const [loadingOutcomes, setLoadingOutcomes] = useState(false);

  /* ── loaders ── */
  const fetchInfo = useCallback(async () => {
    setLoadingInfo(true);
    try {
      const { data } = await supabase.functions.invoke("onesignal-push", { body: { action: "info" } });
      if (data) setAppInfo(data as AppInfo);
    } catch { /* */ }
    setLoadingInfo(false);
  }, []);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const { data } = await supabase.functions.invoke("onesignal-push", { body: { action: "history", limit: 30 } });
      if (data?.notifications) {
        setHistory(data.notifications);
        setHistoryTotal(data.total_count || 0);
      }
    } catch { /* */ }
    setLoadingHistory(false);
  }, []);

  const fetchPlayers = useCallback(async (offset = 0) => {
    setLoadingPlayers(true);
    try {
      const { data } = await supabase.functions.invoke("onesignal-push", { body: { action: "players", limit: 50, offset } });
      if (data?.players) {
        setPlayers(data.players);
        setPlayersTotal(data.total_count || 0);
        setPlayersOffset(offset);
      }
    } catch { /* */ }
    setLoadingPlayers(false);
  }, []);

  const fetchOutcomes = useCallback(async () => {
    setLoadingOutcomes(true);
    try {
      const { data } = await supabase.functions.invoke("onesignal-push", { body: { action: "outcomes" } });
      if (data?.outcomes) setOutcomes(data.outcomes);
    } catch { /* */ }
    setLoadingOutcomes(false);
  }, []);

  const fetchNotifDetail = async (id: string) => {
    if (expandedNotif === id) { setExpandedNotif(null); return; }
    setExpandedNotif(id);
    setLoadingDetail(true);
    try {
      const { data } = await supabase.functions.invoke("onesignal-push", { body: { action: "notification_detail", notification_id: id } });
      if (data) setNotifDetail(data as Record<string, unknown>);
    } catch { /* */ }
    setLoadingDetail(false);
  };

  useEffect(() => {
    fetchInfo();
    fetchHistory();
  }, [fetchInfo, fetchHistory]);

  /* ── send ── */
  const sendNotification = async () => {
    if (!title.trim()) { toast.error("Inserisci un titolo"); return; }
    if (segment === "user" && !targetUserId.trim()) { toast.error("Inserisci l'ID utente"); return; }

    setSending(true);
    try {
      const payload: Record<string, unknown> = {
        action: "send",
        title: title.trim(),
        message: message.trim(),
      };
      if (url.trim()) payload.url = url.trim();
      if (imageUrl.trim()) payload.big_picture = imageUrl.trim();
      if (segment === "user") {
        payload.target_user_id = targetUserId.trim();
      } else {
        payload.segment = segment;
      }
      if (scheduleEnabled && scheduleDate) {
        payload.schedule = `${scheduleDate} ${scheduleTime}:00 +0100`;
      }

      const { data, error } = await supabase.functions.invoke("onesignal-push", { body: payload });
      if (error) throw error;

      if (data?.success) {
        toast.success(`Notifica ${scheduleEnabled ? "programmata" : "inviata"}! Destinatari: ${data.recipients ?? "in coda"}`);
        setTitle(""); setMessage(""); setUrl(""); setImageUrl("");
        setTargetUserId(""); setScheduleEnabled(false); setScheduleDate("");
        fetchHistory(); fetchInfo();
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

  /* ── cancel ── */
  const cancelNotification = async (id: string) => {
    if (!confirm("Annullare questa notifica programmata?")) return;
    setCancellingId(id);
    try {
      const { data } = await supabase.functions.invoke("onesignal-push", { body: { action: "cancel", notification_id: id } });
      if (data?.success) {
        toast.success("Notifica annullata");
        fetchHistory();
      } else {
        toast.error("Impossibile annullare");
      }
    } catch { toast.error("Errore"); }
    setCancellingId(null);
  };

  /* ── device stats ── */
  const deviceStats = players.reduce<Record<string, number>>((acc, p) => {
    const key = DEVICE_LABELS[p.device_type]?.label || `Tipo ${p.device_type}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* ── Stats Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <Users className="h-6 w-6 text-primary flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold">{loadingInfo ? "…" : (appInfo?.players ?? 0)}</p>
              <p className="text-xs text-muted-foreground">Dispositivi</p>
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
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <Signal className="h-6 w-6 text-cyan-500 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold">{historyTotal}</p>
              <p className="text-xs text-muted-foreground">Notifiche totali</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-amber-500 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold">{appInfo?.gcm_key === "configured" ? "✓" : "✗"}</p>
              <p className="text-xs text-muted-foreground">FCM / APNs</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Tabs ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full flex-wrap">
          <TabsTrigger value="send" className="flex-1 gap-1 text-xs sm:text-sm">
            <Megaphone className="h-4 w-4" /> Invia
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-1 gap-1 text-xs sm:text-sm">
            <History className="h-4 w-4" /> Cronologia
          </TabsTrigger>
          <TabsTrigger value="devices" className="flex-1 gap-1 text-xs sm:text-sm" onClick={() => { if (players.length === 0) fetchPlayers(); }}>
            <Smartphone className="h-4 w-4" /> Dispositivi
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex-1 gap-1 text-xs sm:text-sm" onClick={() => { if (outcomes.length === 0) fetchOutcomes(); }}>
            <BarChart3 className="h-4 w-4" /> Analytics
          </TabsTrigger>
        </TabsList>

        {/* ═══ TAB: SEND ═══ */}
        <TabsContent value="send">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" /> Invia Notifica Push
              </CardTitle>
              <CardDescription>
                Invia o programma notifiche push tramite OneSignal (iOS + Android + Web)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Template predefiniti */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Template predefiniti</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PUSH_TEMPLATES.map((tpl) => (
                    <Button
                      key={tpl.id}
                      variant="outline"
                      size="sm"
                      className="justify-start gap-2 h-auto py-2 text-xs"
                      disabled={sending}
                      onClick={() => {
                        setTitle(tpl.title);
                        setMessage(tpl.message);
                        if (tpl.url) setUrl(tpl.url);
                        toast.success(`Template "${tpl.label}" applicato`);
                      }}
                    >
                      {tpl.icon}
                      <span className="truncate">{tpl.label}</span>
                    </Button>
                  ))}
                </div>
              </div>
              {/* Destinatari */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Destinatari</label>
                <Select value={segment} onValueChange={setSegment}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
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
                      <span className="flex items-center gap-2"><UserCheck className="h-3 w-3" /> Utente specifico (UUID)</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {segment === "user" && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">User ID (UUID)</label>
                  <Input placeholder="a1b2c3d4-..." value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} disabled={sending} />
                </div>
              )}

              {/* Titolo */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Titolo *</label>
                <Input placeholder="Es: Aggiornamento importante" value={title} onChange={(e) => setTitle(e.target.value)} disabled={sending} />
              </div>

              {/* Messaggio */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Messaggio</label>
                <Textarea placeholder="Es: Nuove funzionalità disponibili..." value={message} onChange={(e) => setMessage(e.target.value)} disabled={sending} rows={3} />
              </div>

              {/* URL */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">URL apertura (opzionale)</label>
                <Input placeholder="https://gemellodigitale.io/home" value={url} onChange={(e) => setUrl(e.target.value)} disabled={sending} />
              </div>

              {/* Immagine */}
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">
                  <Image className="h-3 w-3 inline mr-1" /> Immagine grande (URL, opzionale)
                </label>
                <Input placeholder="https://example.com/image.jpg" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} disabled={sending} />
              </div>

              {/* Programmazione */}
              <div className="flex items-center gap-3 border border-border rounded-lg p-3">
                <Switch checked={scheduleEnabled} onCheckedChange={setScheduleEnabled} />
                <div className="flex-1">
                  <p className="text-sm font-medium flex items-center gap-1"><Clock className="h-3 w-3" /> Programma invio</p>
                  {scheduleEnabled && (
                    <div className="flex gap-2 mt-2">
                      <Input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} className="w-40" />
                      <Input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} className="w-28" />
                    </div>
                  )}
                </div>
              </div>

              <Button onClick={sendNotification} disabled={sending || !title.trim()} className="w-full sm:w-auto gap-2">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? "Invio..." : scheduleEnabled ? "Programma notifica" : "Invia notifica"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══ TAB: HISTORY ═══ */}
        <TabsContent value="history">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" /> Cronologia ({historyTotal})
                </CardTitle>
                <CardDescription>Ultime notifiche inviate e programmate</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={fetchHistory} disabled={loadingHistory}>
                <RefreshCw className={`h-4 w-4 ${loadingHistory ? "animate-spin" : ""}`} />
              </Button>
            </CardHeader>
            <CardContent>
              {loadingHistory ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
              ) : history.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Nessuna notifica</p>
              ) : (
                <div className="space-y-2">
                  {history.map((n) => {
                    const isExpanded = expandedNotif === n.id;
                    const isFuture = n.send_after && n.send_after * 1000 > Date.now();
                    return (
                      <div key={n.id} className="rounded-lg border border-border overflow-hidden">
                        <div
                          className="p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                          onClick={() => fetchNotifDetail(n.id)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">{n.headings?.it || n.headings?.en || "—"}</p>
                              {(n.contents?.it || n.contents?.en) && (
                                <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{n.contents.it || n.contents.en}</p>
                              )}
                            </div>
                            <div className="flex gap-1 flex-shrink-0 items-center">
                              {n.canceled && <Badge variant="destructive" className="text-[10px]">Annullata</Badge>}
                              {isFuture && !n.canceled && <Badge className="text-[10px] bg-amber-500">Programmata</Badge>}
                              {n.successful !== undefined && <Badge variant="secondary" className="text-[10px]">✅ {n.successful}</Badge>}
                              {(n.failed ?? 0) > 0 && <Badge variant="destructive" className="text-[10px]">❌ {n.failed}</Badge>}
                              {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            </div>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {isFuture ? `Programmata: ${formatTs(n.send_after)}` : formatTs(n.completed_at || n.queued_at)}
                          </p>
                        </div>

                        {/* Expanded detail */}
                        {isExpanded && (
                          <div className="border-t border-border bg-muted/30 p-3 space-y-2">
                            {loadingDetail ? (
                              <Loader2 className="h-4 w-4 animate-spin text-primary mx-auto" />
                            ) : notifDetail ? (
                              <>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div><span className="text-muted-foreground">ID:</span> <span className="font-mono text-[10px]">{n.id.slice(0, 12)}…</span></div>
                                  <div><span className="text-muted-foreground">Convertiti:</span> {(notifDetail as any).converted ?? 0}</div>
                                  <div><span className="text-muted-foreground">Rimanenti:</span> {(notifDetail as any).remaining ?? 0}</div>
                                  <div><span className="text-muted-foreground">Errori:</span> {(notifDetail as any).errored ?? 0}</div>
                                  {(notifDetail as any).url && <div className="col-span-2"><span className="text-muted-foreground">URL:</span> {(notifDetail as any).url}</div>}
                                  {(notifDetail as any).included_segments && (
                                    <div className="col-span-2">
                                      <span className="text-muted-foreground">Segmenti:</span>{" "}
                                      {((notifDetail as any).included_segments as string[]).join(", ")}
                                    </div>
                                  )}
                                </div>
                                {isFuture && !n.canceled && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    className="gap-1 mt-2"
                                    onClick={(e) => { e.stopPropagation(); cancelNotification(n.id); }}
                                    disabled={cancellingId === n.id}
                                  >
                                    {cancellingId === n.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
                                    Annulla notifica
                                  </Button>
                                )}
                              </>
                            ) : null}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══ TAB: DEVICES ═══ */}
        <TabsContent value="devices">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-primary" /> Dispositivi registrati ({playersTotal})
                </CardTitle>
                <CardDescription>Elenco dispositivi iscritti alle notifiche push</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => fetchPlayers(0)} disabled={loadingPlayers}>
                <RefreshCw className={`h-4 w-4 ${loadingPlayers ? "animate-spin" : ""}`} />
              </Button>
            </CardHeader>
            <CardContent>
              {/* Device breakdown */}
              {Object.keys(deviceStats).length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {Object.entries(deviceStats).map(([label, count]) => (
                    <Badge key={label} variant="outline" className="gap-1 text-xs">
                      {label}: <span className="font-bold">{count}</span>
                    </Badge>
                  ))}
                </div>
              )}

              {loadingPlayers ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
              ) : players.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Nessun dispositivo registrato</p>
              ) : (
                <>
                  <div className="space-y-2">
                    {players.map((p) => {
                      const devInfo = DEVICE_LABELS[p.device_type] || { label: `Tipo ${p.device_type}`, icon: <Smartphone className="h-3 w-3" /> };
                      return (
                        <div key={p.id} className="rounded-lg border border-border p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="gap-1 text-xs">
                                {devInfo.icon} {devInfo.label}
                              </Badge>
                              {p.device_os && <span className="text-xs text-muted-foreground">{p.device_os}</span>}
                              {p.device_model && <span className="text-xs text-muted-foreground hidden sm:inline">• {p.device_model}</span>}
                            </div>
                            <div className="flex items-center gap-1">
                              {p.invalid_identifier && <Badge variant="destructive" className="text-[10px]">Invalido</Badge>}
                              {p.notification_types === 1 && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                              {p.notification_types === -2 && <XCircle className="h-3 w-3 text-destructive" />}
                            </div>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[10px] text-muted-foreground">
                            {p.external_user_id && <span>User: <span className="font-mono">{p.external_user_id.slice(0, 8)}…</span></span>}
                            <span>Sessioni: {p.session_count ?? 0}</span>
                            <span>Ultimo: {formatTs(p.last_active)}</span>
                            {p.language && <span>Lingua: {p.language}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pagination */}
                  {playersTotal > 50 && (
                    <div className="flex justify-center gap-2 mt-4">
                      <Button
                        variant="outline" size="sm"
                        disabled={playersOffset === 0 || loadingPlayers}
                        onClick={() => fetchPlayers(Math.max(0, playersOffset - 50))}
                      >
                        ← Precedenti
                      </Button>
                      <span className="text-xs text-muted-foreground self-center">
                        {playersOffset + 1}–{Math.min(playersOffset + 50, playersTotal)} di {playersTotal}
                      </span>
                      <Button
                        variant="outline" size="sm"
                        disabled={playersOffset + 50 >= playersTotal || loadingPlayers}
                        onClick={() => fetchPlayers(playersOffset + 50)}
                      >
                        Successivi →
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══ TAB: ANALYTICS ═══ */}
        <TabsContent value="analytics">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" /> Analytics Push
                </CardTitle>
                <CardDescription>Statistiche aggregate di delivery, click-through rate e conversioni</CardDescription>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={fetchHistory} disabled={loadingHistory}>
                  <RefreshCw className={`h-4 w-4 ${loadingHistory ? "animate-spin" : ""}`} />
                </Button>
                <Button variant="ghost" size="icon" onClick={fetchOutcomes} disabled={loadingOutcomes}>
                  <RefreshCw className={`h-4 w-4 ${loadingOutcomes ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* ── Aggregate KPIs from history ── */}
              {(() => {
                const totalSent = history.reduce((s, n) => s + (n.successful || 0), 0);
                const totalFailed = history.reduce((s, n) => s + (n.failed || 0), 0);
                const totalConverted = history.reduce((s, n) => s + (n.converted || 0), 0);
                const totalErrored = history.reduce((s, n) => s + (n.errored || 0), 0);
                const ctr = totalSent > 0 ? ((totalConverted / totalSent) * 100).toFixed(1) : "0.0";
                const deliveryRate = (totalSent + totalFailed) > 0 ? ((totalSent / (totalSent + totalFailed)) * 100).toFixed(1) : "0.0";
                const notifCount = history.length;

                return (
                  <>
                    {/* KPI grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                      <div className="rounded-xl border border-border bg-secondary/30 p-3 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Inviate</p>
                        <p className="text-2xl font-bold text-foreground">{totalSent.toLocaleString("it-IT")}</p>
                        <p className="text-[10px] text-muted-foreground">{notifCount} notifiche</p>
                      </div>
                      <div className="rounded-xl border border-border bg-secondary/30 p-3 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Delivery Rate</p>
                        <p className="text-2xl font-bold text-green-500">{deliveryRate}%</p>
                        <p className="text-[10px] text-muted-foreground">{totalFailed} fallite</p>
                      </div>
                      <div className="rounded-xl border border-border bg-secondary/30 p-3 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">CTR</p>
                        <p className="text-2xl font-bold text-primary">{ctr}%</p>
                        <p className="text-[10px] text-muted-foreground">{totalConverted} click</p>
                      </div>
                      <div className="rounded-xl border border-border bg-secondary/30 p-3 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Errori</p>
                        <p className="text-2xl font-bold text-destructive">{totalErrored}</p>
                        <p className="text-[10px] text-muted-foreground">su {notifCount} invii</p>
                      </div>
                    </div>

                    {/* Per-notification breakdown */}
                    <h4 className="text-sm font-semibold mb-3">Dettaglio per notifica</h4>
                    {history.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">Invia notifiche per vedere le statistiche</p>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {history.map((n) => {
                          const sent = n.successful || 0;
                          const conv = n.converted || 0;
                          const nCtr = sent > 0 ? ((conv / sent) * 100).toFixed(1) : "0.0";
                          const heading = n.headings?.it || n.headings?.en || "—";
                          return (
                            <div key={n.id} className="rounded-lg border border-border p-3">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <p className="text-sm font-medium truncate flex-1">{heading}</p>
                                <Badge variant={Number(nCtr) > 5 ? "default" : "outline"} className="text-[10px] shrink-0">
                                  CTR {nCtr}%
                                </Badge>
                              </div>
                              {/* Mini bar */}
                              <div className="w-full bg-secondary rounded-full h-1.5 mt-1">
                                <div
                                  className="bg-primary h-1.5 rounded-full transition-all"
                                  style={{ width: `${Math.min(Number(nCtr), 100)}%` }}
                                />
                              </div>
                              <div className="flex gap-3 mt-1.5 text-[10px] text-muted-foreground">
                                <span>📤 {sent}</span>
                                <span>👆 {conv}</span>
                                {(n.failed || 0) > 0 && <span className="text-destructive">❌ {n.failed}</span>}
                                <span className="ml-auto">{formatTs(n.completed_at || n.send_after)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}

              {/* OneSignal Outcomes */}
              {outcomes.length > 0 && (
                <div className="mt-6 border-t border-border pt-4">
                  <h4 className="text-sm font-semibold mb-3">OneSignal Outcomes</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {outcomes.map((o, i) => (
                      <div key={i} className="rounded-lg border border-border p-3 text-center">
                        <p className="text-xs font-medium text-muted-foreground">{String(o.id || `Outcome ${i + 1}`)}</p>
                        <p className="text-xl font-bold text-primary mt-1">{String(o.value ?? 0)}</p>
                        {o.aggregation && <p className="text-[10px] text-muted-foreground">{String(o.aggregation)}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Config status */}
              <div className="mt-6 border-t border-border pt-4">
                <h4 className="text-sm font-semibold mb-3">Stato configurazione</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 p-2 border border-border rounded-lg">
                    <Smartphone className="h-4 w-4 text-green-500" />
                    <div>
                      <p className="text-xs font-medium">Firebase (Android)</p>
                      <p className="text-[10px] text-muted-foreground">{appInfo?.gcm_key === "configured" ? "✅ Configurato" : "❌ Non configurato"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 border border-border rounded-lg">
                    <Apple className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-xs font-medium">APNs (iOS)</p>
                      <p className="text-[10px] text-muted-foreground">{appInfo?.apns_certificates && appInfo.apns_certificates !== "missing" ? `✅ ${appInfo.apns_certificates}` : "❌ Non configurato"}</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminOneSignalPush;
