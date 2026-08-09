import { useState, useEffect, useRef, useCallback } from "react";
import { Bird, Volume2, BellRing } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PREF_KEYS, hydrate, persist, readLocal } from "@/lib/userPreferences";

const CUCKOO_LOCAL_KEY = "cuckoo_settings";

type CuckooSettings = {
  enabled: boolean;
  interval: "15" | "30" | "60";
  volume: number;
  startTime: string;
  endTime: string;
};

const DEFAULT_CUCKOO: CuckooSettings = {
  enabled: false,
  interval: "60",
  volume: 50,
  startTime: "08:00",
  endTime: "22:00",
};

const CuckooClock = () => {
  const initial = readLocal<CuckooSettings>(CUCKOO_LOCAL_KEY, DEFAULT_CUCKOO);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [interval, setInterval_] = useState<"15" | "30" | "60">(initial.interval);
  const [volume, setVolume] = useState(initial.volume);
  const [startTime, setStartTime] = useState(initial.startTime);
  const [endTime, setEndTime] = useState(initial.endTime);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [hydrated, setHydrated] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission>(
    typeof Notification !== "undefined" ? Notification.permission : "default"
  );
  const workerRef = useRef<Worker | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const tick = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  // Load cloud settings (per-account, synced across devices)
  useEffect(() => {
    let alive = true;
    (async () => {
      const merged = await hydrate<CuckooSettings>(
        CUCKOO_LOCAL_KEY,
        PREF_KEYS.cuckoo,
        { enabled, interval, volume, startTime, endTime },
        () => false,
      );
      if (!alive) return;
      setEnabled(merged.enabled);
      setInterval_(merged.interval);
      setVolume(merged.volume);
      setStartTime(merged.startTime);
      setEndTime(merged.endTime);
      setHydrated(true);
    })().catch(() => setHydrated(true));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist locally + to the cloud on every change
  useEffect(() => {
    if (!hydrated) return;
    persist<CuckooSettings>(CUCKOO_LOCAL_KEY, PREF_KEYS.cuckoo, {
      enabled, interval, volume, startTime, endTime,
    });
  }, [hydrated, enabled, interval, volume, startTime, endTime]);


  const playCuckooSound = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const vol = volume / 100;

      const playNote = (freq: number, startSec: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + startSec);
        gain.gain.setValueAtTime(vol * 0.4, ctx.currentTime + startSec);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startSec + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + startSec);
        osc.stop(ctx.currentTime + startSec + dur);
      };

      playNote(932, 0, 0.25);
      playNote(698, 0.3, 0.35);
      playNote(932, 0.8, 0.25);
      playNote(698, 1.1, 0.35);
    } catch (e) {
      console.warn("[Cuckoo] audio playback failed:", e);
    }
  }, [volume]);

  const showNotification = useCallback(async (time: string) => {
    const body = `Sono le ${time}`;
    // 1) Service Worker notification (funziona nelle WebView Android/native)
    try {
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === "function") {
          await reg.showNotification("🐦 Cucù", {
            body,
            icon: "/pwa-icon-192.png",
            tag: `cuckoo-${time}`,
            silent: false,
          });
          return;
        }
      }
    } catch (e) {
      console.warn("[Cuckoo] SW notification failed:", e);
    }
    // 2) Fallback Notification API classica
    try {
      if (typeof Notification === "undefined") return;
      if (Notification.permission !== "granted") return;
      new Notification("🐦 Cucù", {
        body,
        icon: "/pwa-icon-192.png",
        tag: `cuckoo-${time}`,
        silent: false,
      });
    } catch (e) {
      console.warn("[Cuckoo] notification failed:", e);
    }
  }, []);


  // Avvia/aggiorna/ferma il Web Worker (non viene throttled come setInterval del main thread)
  useEffect(() => {
    if (!enabled) {
      if (workerRef.current) {
        workerRef.current.postMessage({ type: "stop" });
        workerRef.current.terminate();
        workerRef.current = null;
      }
      return;
    }

    if (!workerRef.current) {
      try {
        workerRef.current = new Worker("/cuckoo-worker.js");
      } catch (e) {
        console.error("[Cuckoo] worker init failed:", e);
        toast.error("Impossibile avviare il Cucù in background");
        return;
      }
      workerRef.current.onmessage = (e) => {
        if (e.data?.type === "chime") {
          playCuckooSound();
          showNotification(e.data.time);
        }
      };
    }

    workerRef.current.postMessage({
      type: "start",
      payload: { interval, startTime, endTime },
    });
  }, [enabled, interval, startTime, endTime, playCuckooSound, showNotification]);

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.postMessage({ type: "stop" });
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  const notifApiAvailable = typeof window !== "undefined" && "Notification" in window;

  const requestNotifPermission = async () => {
    if (!notifApiAvailable) {
      // WebView native (Android/iOS): il permesso è gestito dal sistema/app.
      toast.info("Il Cucù suonerà comunque: le notifiche sono gestite dall'app.");
      return;
    }
    const p = await Notification.requestPermission();
    setNotifPerm(p);
    if (p === "granted") {
      toast.success("Notifiche attivate — il Cucù funzionerà anche in background");
    } else {
      toast.error("Senza notifiche il Cucù potrebbe non suonare quando l'app è ridotta");
    }
  };


  const formatTime = (date: Date) =>
    date.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className="space-y-4">
      <div className="text-center py-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
          <Bird className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-lg font-semibold">Orologio a Cucù</h3>
        <p className="text-muted-foreground text-sm">Rintocchi sonori a intervalli regolari</p>
      </div>

      <div className="text-center">
        <p className="text-4xl font-mono font-bold tracking-wider text-primary">
          {formatTime(currentTime)}
        </p>
      </div>

      {/* Permessi notifiche per il funzionamento in background */}
      {notifApiAvailable && notifPerm !== "granted" && (
        <div className="p-3 rounded-lg border border-primary/40 bg-primary/5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <BellRing className="h-4 w-4 text-primary" />
            Per il funzionamento in background
          </div>
          <p className="text-xs text-muted-foreground">
            Attiva le notifiche di sistema: il Cucù potrà suonare anche quando l'app è ridotta o non in primo piano.
          </p>
          <Button size="sm" onClick={requestNotifPermission} className="w-full">
            Attiva notifiche
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
        <Label className="text-sm font-medium">Attiva il Cucù</Label>
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Intervallo rintocchi</Label>
        <Select value={interval} onValueChange={(v) => setInterval_(v as "15" | "30" | "60")}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="15">Ogni 15 minuti</SelectItem>
            <SelectItem value="30">Ogni 30 minuti</SelectItem>
            <SelectItem value="60">Ogni ora</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Volume2 className="h-4 w-4" />
          Volume
        </Label>
        <div className="grid grid-cols-4 gap-2">
          {[25, 50, 75, 100].map((v, i) => (
            <button
              key={v}
              onClick={() => setVolume(v)}
              className={`py-2 px-3 rounded-lg border text-sm font-medium transition-colors ${
                volume === v
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary/30 text-foreground border-border hover:bg-secondary/50"
              }`}
            >
              {i + 1}/4
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Orario inizio</Label>
          <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Orario fine</Label>
          <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </div>
      </div>

      <button
        onClick={playCuckooSound}
        className="w-full py-2 px-4 rounded-lg border border-border bg-secondary/30 text-sm font-medium hover:bg-secondary/50 transition-colors flex items-center justify-center gap-2"
      >
        <Bird className="h-4 w-4" /> Prova il suono
      </button>

      <div className="text-center text-xs text-muted-foreground">
        {enabled ? (
          <span className="text-primary">
            🐦 Cucù attivo — rintocco ogni {interval} min ({startTime}–{endTime})
            {notifPerm === "granted" && " · funziona anche in background"}
          </span>
        ) : (
          <span>Cucù disattivato</span>
        )}
      </div>
    </div>
  );
};

export default CuckooClock;
