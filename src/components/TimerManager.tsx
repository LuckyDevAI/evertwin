import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Play, Pause, RotateCcw, Flag, Timer, Clock } from "lucide-react";
import { scheduleBackgroundFire } from "@/hooks/useBackgroundTicker";
import { ensureNotificationPermission, showSystemNotification, playBeep, vibrate } from "@/lib/backgroundNotify";
import { useTelfyAlertMode } from '@/hooks/useTelfyAlertMode';
import { createTelfyTimerLink } from '@/lib/telfyTimer';
import { toast } from 'sonner';


type Mode = "countdown" | "stopwatch";

const formatTime = (ms: number) => {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const centis = Math.floor((ms % 1000) / 10);
  if (hrs > 0) return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}.${centis.toString().padStart(2, "0")}`;
};

interface TimerManagerProps {
  modeOverride?: Mode;
  hideModeToggle?: boolean;
  preset?: { minutes: number; seconds: number } | null;
  onPresetUsed?: () => void;
}

const TimerManager = ({ preset, onPresetUsed, modeOverride, hideModeToggle }: TimerManagerProps) => {
  const [mode, setMode] = useState<Mode>("countdown");
  useEffect(() => { if (modeOverride) setMode(modeOverride); }, [modeOverride]);
  const telfy = useTelfyAlertMode();
  const timerLink = useRef<ReturnType<typeof createTelfyTimerLink> | null>(null);
  const linkedUser = useRef<string | null>(null);
  const latestMode = useRef(telfy); latestMode.current = telfy;
  const cancelLinked = useCallback(() => {
    const owner = linkedUser.current;
    linkedUser.current = null;
    if (owner) void timerLink.current?.cancel(owner).catch(()=>toast.error('Avviso Telfy non annullato: riprova'));
  }, []);

  // Countdown state
  const [cdMinutes, setCdMinutes] = useState("5");
  const [cdSeconds, setCdSeconds] = useState("0");
  const [cdRemaining, setCdRemaining] = useState(0);
  const [cdRunning, setCdRunning] = useState(false);
  const [cdFinished, setCdFinished] = useState(false);
  const cdInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const cdEnd = useRef(0);
  const cdCancelBg = useRef<(() => void) | null>(null);


  // Stopwatch state
  const [swElapsed, setSwElapsed] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [swLaps, setSwLaps] = useState<number[]>([]);
  const swInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const swStart = useRef(0);
  const swAccum = useRef(0);
  const presetApplied = useRef(false);

  // Notifica di sistema + suono quando il countdown termina (funziona anche in background)
  const fireCountdownEnd = useCallback(() => {
    if (linkedUser.current && latestMode.current.userId === linkedUser.current && latestMode.current.atEvent.timer) return;
    playBeep(880, 800);
    vibrate([400, 200, 400]);
    showSystemNotification('⏰ Timer terminato', 'Il conto alla rovescia è finito.', {
      tag: 'eterny-timer',
      requireInteraction: true,
    });
  }, []);

  const scheduleBg = useCallback((endMs: number) => {
    if (cdCancelBg.current) cdCancelBg.current();
    const mode = latestMode.current;
    if (mode.enabled && mode.userId) {
      timerLink.current ??= createTelfyTimerLink();
      const owner = mode.userId;
      linkedUser.current = owner;
      void timerLink.current.schedule(owner,endMs).catch(()=>{
        if(linkedUser.current===owner)linkedUser.current=null;
        toast.error('Telfy non raggiungibile: resta attivo l’avviso del Timer');
      });
    } else cancelLinked();
    cdCancelBg.current = scheduleBackgroundFire(endMs, fireCountdownEnd);
  }, [fireCountdownEnd,cancelLinked]);

  const cancelBg = useCallback(() => {
    cancelLinked();
    if (cdCancelBg.current) {
      cdCancelBg.current();
      cdCancelBg.current = null;
    }
  }, [cancelLinked]);

  useEffect(() => {
    if (linkedUser.current && linkedUser.current !== telfy.userId) {
      cancelBg();
      if (cdInterval.current) clearInterval(cdInterval.current);
      setCdRunning(false);
    } else if (linkedUser.current && telfy.ready && !telfy.enabled) cancelLinked();
  }, [telfy.userId, telfy.ready, telfy.enabled, cancelBg, cancelLinked]);

  // Handle voice preset
  useEffect(() => {
    ensureNotificationPermission();
    if (preset && !presetApplied.current) {
      presetApplied.current = true;
      setMode("countdown");
      setCdMinutes(String(preset.minutes));
      setCdSeconds(String(preset.seconds));
      // Auto-start after a brief delay
      setTimeout(() => {
        const totalMs = (preset.minutes * 60 + preset.seconds) * 1000;
        if (totalMs > 0) {
          setCdFinished(false);
          cdEnd.current = Date.now() + totalMs;
          setCdRemaining(totalMs);
          setCdRunning(true);
          scheduleBg(cdEnd.current);
          cdInterval.current = setInterval(() => {
            const remaining = cdEnd.current - Date.now();
            if (remaining <= 0) {
              setCdRemaining(0);
              setCdRunning(false);
              setCdFinished(true);
              if (cdInterval.current) clearInterval(cdInterval.current);
            } else {
              setCdRemaining(remaining);
            }
          }, 50);
        }
        onPresetUsed?.();
      }, 300);
    }
    if (!preset) presetApplied.current = false;
  }, [preset, onPresetUsed, scheduleBg]);


  // Cleanup
  useEffect(() => {
    return () => {
      if (cdInterval.current) clearInterval(cdInterval.current);
      if (swInterval.current) clearInterval(swInterval.current);
      if (cdCancelBg.current) cdCancelBg.current();
      // Linked countdown stays scheduled in Cloud while its page is closed.
    };
  }, []);

  // --- Countdown ---
  const startCountdown = useCallback(() => {
    const totalMs = (parseInt(cdMinutes || "0") * 60 + parseInt(cdSeconds || "0")) * 1000;
    if (totalMs <= 0) return;
    setCdFinished(false);
    cdEnd.current = Date.now() + totalMs;
    setCdRemaining(totalMs);
    setCdRunning(true);
    scheduleBg(cdEnd.current);
    cdInterval.current = setInterval(() => {
      const remaining = cdEnd.current - Date.now();
      if (remaining <= 0) {
        setCdRemaining(0);
        setCdRunning(false);
        setCdFinished(true);
        if (cdInterval.current) clearInterval(cdInterval.current);
      } else {
        setCdRemaining(remaining);
      }
    }, 50);
  }, [cdMinutes, cdSeconds, scheduleBg]);

  const pauseCountdown = useCallback(() => {
    if (cdInterval.current) clearInterval(cdInterval.current);
    cancelBg();
    setCdRunning(false);
  }, [cancelBg]);

  const resumeCountdown = useCallback(() => {
    cdEnd.current = Date.now() + cdRemaining;
    setCdRunning(true);
    scheduleBg(cdEnd.current);
    cdInterval.current = setInterval(() => {
      const remaining = cdEnd.current - Date.now();
      if (remaining <= 0) {
        setCdRemaining(0);
        setCdRunning(false);
        setCdFinished(true);
        if (cdInterval.current) clearInterval(cdInterval.current);
      } else {
        setCdRemaining(remaining);
      }
    }, 50);
  }, [cdRemaining, scheduleBg]);



  const resetCountdown = useCallback(() => {
    if (cdInterval.current) clearInterval(cdInterval.current);
    cancelBg();
    setCdRunning(false);
    setCdRemaining(0);
    setCdFinished(false);
  }, [cancelBg]);


  // --- Stopwatch ---
  const startStopwatch = useCallback(() => {
    swStart.current = Date.now();
    setSwRunning(true);
    swInterval.current = setInterval(() => {
      setSwElapsed(swAccum.current + (Date.now() - swStart.current));
    }, 50);
  }, []);

  const pauseStopwatch = useCallback(() => {
    if (swInterval.current) clearInterval(swInterval.current);
    swAccum.current += Date.now() - swStart.current;
    setSwElapsed(swAccum.current);
    setSwRunning(false);
  }, []);

  const resetStopwatch = useCallback(() => {
    if (swInterval.current) clearInterval(swInterval.current);
    swAccum.current = 0;
    setSwElapsed(0);
    setSwRunning(false);
    setSwLaps([]);
  }, []);

  const addLap = useCallback(() => {
    setSwLaps(prev => [...prev, swElapsed]);
  }, [swElapsed]);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-display font-bold">{mode === 'stopwatch' ? 'Cronometro' : 'Timer'}</h3>

      {/* Mode toggle */}
      {!hideModeToggle && <div className="flex gap-2">
        <Button
          variant={mode === "countdown" ? "default" : "outline"}
          size="sm"
          onClick={() => setMode("countdown")}
          className="flex-1 gap-2"
        >
          <Timer className="h-4 w-4" />
          Conto alla Rovescia
        </Button>
        <Button
          variant={mode === "stopwatch" ? "default" : "outline"}
          size="sm"
          onClick={() => setMode("stopwatch")}
          className="flex-1 gap-2"
        >
          <Clock className="h-4 w-4" />
          Cronometro
        </Button>
      </div>}

      {mode === "countdown" ? (
        <div className="space-y-4">
          {!cdRunning && cdRemaining === 0 && !cdFinished && (
            <div className="flex gap-2 items-end">
              <div className="flex-1 space-y-1">
                <label className="text-xs text-muted-foreground">Minuti</label>
                <Input
                  type="number"
                  min="0"
                  max="999"
                  value={cdMinutes}
                  onChange={(e) => setCdMinutes(e.target.value)}
                />
              </div>
              <div className="flex-1 space-y-1">
                <label className="text-xs text-muted-foreground">Secondi</label>
                <Input
                  type="number"
                  min="0"
                  max="59"
                  value={cdSeconds}
                  onChange={(e) => setCdSeconds(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Display */}
          <div className={`text-center py-8 rounded-xl bg-secondary/50 ${cdFinished ? "animate-pulse" : ""}`}>
            <div className="font-display text-5xl sm:text-6xl font-bold tabular-nums tracking-wider">
              {cdRemaining > 0 || cdRunning ? formatTime(cdRemaining) : cdFinished ? "00:00.00" : formatTime((parseInt(cdMinutes || "0") * 60 + parseInt(cdSeconds || "0")) * 1000)}
            </div>
            {cdFinished && <p className="text-primary font-semibold mt-2">⏰ Tempo scaduto!</p>}
          </div>

          {/* Controls */}
          <div className="flex gap-2 justify-center">
            {!cdRunning && cdRemaining === 0 && !cdFinished && (
              <Button onClick={startCountdown} disabled={!telfy.ready} className="gap-2">
                <Play className="h-4 w-4" /> Avvia
              </Button>
            )}
            {cdRunning && (
              <Button onClick={pauseCountdown} variant="outline" className="gap-2">
                <Pause className="h-4 w-4" /> Pausa
              </Button>
            )}
            {!cdRunning && cdRemaining > 0 && (
              <Button onClick={resumeCountdown} className="gap-2">
                <Play className="h-4 w-4" /> Riprendi
              </Button>
            )}
            {(cdRemaining > 0 || cdFinished) && (
              <Button onClick={resetCountdown} variant="outline" className="gap-2">
                <RotateCcw className="h-4 w-4" /> Reset
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Display */}
          <div className="text-center py-8 rounded-xl bg-secondary/50">
            <div className="font-display text-5xl sm:text-6xl font-bold tabular-nums tracking-wider">
              {formatTime(swElapsed)}
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-2 justify-center">
            {!swRunning && swElapsed === 0 && (
              <Button onClick={startStopwatch} className="gap-2">
                <Play className="h-4 w-4" /> Avvia
              </Button>
            )}
            {swRunning && (
              <>
                <Button onClick={pauseStopwatch} variant="outline" className="gap-2">
                  <Pause className="h-4 w-4" /> Pausa
                </Button>
                <Button onClick={addLap} variant="outline" className="gap-2">
                  <Flag className="h-4 w-4" /> Giro
                </Button>
              </>
            )}
            {!swRunning && swElapsed > 0 && (
              <>
                <Button onClick={startStopwatch} className="gap-2">
                  <Play className="h-4 w-4" /> Riprendi
                </Button>
                <Button onClick={resetStopwatch} variant="outline" className="gap-2">
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
              </>
            )}
          </div>

          {/* Laps */}
          {swLaps.length > 0 && (
            <div className="space-y-1">
              <h4 className="text-sm font-medium text-muted-foreground">Giri</h4>
              {swLaps.map((lap, i) => (
                <div key={i} className="flex justify-between px-4 py-2 rounded-lg bg-secondary/30 text-sm">
                  <span>Giro {i + 1}</span>
                  <span className="font-mono">{formatTime(lap)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TimerManager;
