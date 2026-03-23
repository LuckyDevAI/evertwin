import { useState, useEffect, useRef, useCallback } from "react";
import { Bird, Volume2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

const CuckooClock = () => {
  const [enabled, setEnabled] = useState(false);
  const [interval, setInterval_] = useState<"15" | "30" | "60">("60");
  const [volume, setVolume] = useState(50);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("22:00");
  const [currentTime, setCurrentTime] = useState(new Date());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Update clock display
  useEffect(() => {
    const tick = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  const playCuckooSound = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    const ctx = audioCtxRef.current;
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

    // Classic cuckoo: two descending notes, repeated twice
    playNote(932, 0, 0.25);      // Bb5
    playNote(698, 0.3, 0.35);    // F5
    playNote(932, 0.8, 0.25);    // Bb5
    playNote(698, 1.1, 0.35);    // F5
  }, [volume]);

  const isInTimeRange = useCallback(() => {
    const now = new Date();
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;

    if (startMin <= endMin) {
      return nowMin >= startMin && nowMin < endMin;
    }
    // Overnight range (e.g., 22:00 - 06:00)
    return nowMin >= startMin || nowMin < endMin;
  }, [startTime, endTime]);

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!enabled) return;

    const intervalMs = parseInt(interval) * 60 * 1000;

    const check = () => {
      const now = new Date();
      const minutes = now.getMinutes();
      const shouldChime =
        (interval === "15" && minutes % 15 === 0) ||
        (interval === "30" && minutes % 30 === 0) ||
        (interval === "60" && minutes === 0);

      if (shouldChime && isInTimeRange()) {
        playCuckooSound();
      }
    };

    // Check every 30 seconds to catch minute boundaries
    timerRef.current = setInterval(check, 30000);
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [enabled, interval, isInTimeRange, playCuckooSound]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  };

  return (
    <div className="space-y-4">
      <div className="text-center py-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
          <Bird className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-lg font-semibold">Orologio a Cucù</h3>
        <p className="text-muted-foreground text-sm">Rintocchi sonori a intervalli regolari</p>
      </div>

      {/* Current time display */}
      <div className="text-center">
        <p className="text-4xl font-mono font-bold tracking-wider text-primary">
          {formatTime(currentTime)}
        </p>
      </div>

      {/* Enable/Disable */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
        <Label className="text-sm font-medium">Attiva il Cucù</Label>
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </div>

      {/* Interval */}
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

      {/* Volume */}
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

      {/* Start/End time */}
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

      {/* Test button */}
      <button
        onClick={playCuckooSound}
        className="w-full py-2 px-4 rounded-lg border border-border bg-secondary/30 text-sm font-medium hover:bg-secondary/50 transition-colors flex items-center justify-center gap-2"
      >
        <Bird className="h-4 w-4" /> Prova il suono
      </button>

      {/* Status */}
      <div className="text-center text-xs text-muted-foreground">
        {enabled ? (
          <span className="text-primary">
            🐦 Cucù attivo — rintocco ogni {interval} min ({startTime}–{endTime})
          </span>
        ) : (
          <span>Cucù disattivato</span>
        )}
      </div>
    </div>
  );
};

export default CuckooClock;
