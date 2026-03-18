import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Timer, Play, Pause, Square, Shuffle, X, Check } from "lucide-react";

interface Exercise {
  id: string;
  name: string;
  muscle: string;
  svg: (color: string) => JSX.Element;
}

const EXERCISES: Exercise[] = [
  {
    id: "burpees", name: "Burpees", muscle: "Full body",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="60" cy="18" r="10" fill={color} />
        <line x1="60" y1="28" x2="60" y2="58" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="38" x2="38" y2="55" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="38" x2="82" y2="55" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="58" x2="40" y2="80" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="58" x2="80" y2="80" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="40" y1="80" x2="35" y2="100" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="80" y1="80" x2="85" y2="100" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <path d="M48 12 L52 4 M60 10 L60 2 M72 12 L68 4" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      </svg>
    ),
  },
  {
    id: "mountain_climbers", name: "Mountain climbers", muscle: "Core / cardio",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="88" cy="30" r="10" fill={color} />
        <line x1="82" y1="38" x2="55" y2="60" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="68" y1="49" x2="95" y2="55" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="68" y1="49" x2="55" y2="35" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="60" x2="70" y2="85" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="60" x2="28" y2="68" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="70" y1="85" x2="80" y2="100" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="28" y1="68" x2="18" y2="88" stroke={color} strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "jump_squats", name: "Jump squats", muscle: "Gambe / glutei",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="60" cy="16" r="10" fill={color} />
        <line x1="60" y1="26" x2="60" y2="52" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="36" x2="40" y2="48" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="36" x2="80" y2="48" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="40" y1="48" x2="35" y2="38" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <line x1="80" y1="48" x2="85" y2="38" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <line x1="60" y1="52" x2="42" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="52" x2="78" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="42" y1="72" x2="38" y2="90" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="78" y1="72" x2="82" y2="90" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <path d="M45 105 L50 98 M60 107 L60 98 M75 105 L70 98" stroke={color} strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
      </svg>
    ),
  },
  {
    id: "high_knees", name: "High knees", muscle: "Cardio / core",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="58" cy="16" r="10" fill={color} />
        <line x1="58" y1="26" x2="58" y2="56" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="36" x2="42" y2="50" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="36" x2="74" y2="50" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="56" x2="52" y2="56" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="52" y1="56" x2="48" y2="78" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="56" x2="68" y2="78" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="68" y1="78" x2="68" y2="102" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <path d="M44 74 L56 74" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "pushups", name: "Push-up", muscle: "Petto / tricipiti",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="92" cy="42" r="9" fill={color} />
        <line x1="85" y1="48" x2="30" y2="62" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="30" y1="62" x2="18" y2="88" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="18" y1="88" x2="12" y2="102" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="70" y1="53" x2="68" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="68" y1="72" x2="72" y2="88" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <line x1="50" y1="58" x2="46" y2="76" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="46" y1="76" x2="50" y2="88" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "plank_jacks", name: "Plank jacks", muscle: "Core / spalle",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="95" cy="40" r="9" fill={color} />
        <line x1="88" y1="46" x2="28" y2="58" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="28" y1="58" x2="10" y2="82" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="28" y1="58" x2="18" y2="90" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="68" y1="50" x2="65" y2="68" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="65" y1="68" x2="68" y2="82" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <line x1="50" y1="54" x2="48" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="48" y1="72" x2="50" y2="82" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "jumping_jacks", name: "Jumping jacks", muscle: "Full body / cardio",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="60" cy="16" r="10" fill={color} />
        <line x1="60" y1="26" x2="60" y2="58" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="34" x2="35" y2="22" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="34" x2="85" y2="22" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="58" x2="38" y2="82" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="58" x2="82" y2="82" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="38" y1="82" x2="28" y2="102" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="82" y1="82" x2="92" y2="102" stroke={color} strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "bicycle_crunch", name: "Bicycle crunch", muscle: "Addominali / obliqui",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="78" cy="38" r="9" fill={color} />
        <path d="M72 44 Q60 55 55 68" stroke={color} strokeWidth="4" strokeLinecap="round" fill="none" />
        <line x1="55" y1="68" x2="85" y2="82" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="68" x2="38" y2="58" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="38" y1="58" x2="30" y2="46" stroke={color} strokeWidth="3" strokeLinecap="round" />
        <line x1="85" y1="82" x2="95" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="72" y1="44" x2="62" y2="38" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "sprint", name: "Sprint sul posto", muscle: "Cardio / gambe",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="65" cy="14" r="10" fill={color} />
        <line x1="62" y1="24" x2="55" y2="54" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="34" x2="38" y2="28" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="34" x2="82" y2="40" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="54" x2="40" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="54" x2="72" y2="74" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="40" y1="72" x2="35" y2="96" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="72" y1="74" x2="80" y2="96" stroke={color} strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "squat_thrust", name: "Squat thrust", muscle: "Full body",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="60" cy="22" r="10" fill={color} />
        <line x1="60" y1="32" x2="60" y2="55" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="42" x2="40" y2="50" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="42" x2="80" y2="50" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="55" x2="42" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="60" y1="55" x2="78" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="42" y1="72" x2="40" y2="92" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="78" y1="72" x2="80" y2="92" stroke={color} strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "lunges", name: "Affondi alternati", muscle: "Gambe / glutei",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <circle cx="55" cy="14" r="10" fill={color} />
        <line x1="55" y1="24" x2="55" y2="54" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="34" x2="38" y2="46" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="34" x2="72" y2="46" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="54" x2="35" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="35" y1="72" x2="30" y2="96" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="54" x2="78" y2="68" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="78" y1="68" x2="88" y2="86" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="88" y1="86" x2="92" y2="96" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "box_step", name: "Step-up esplosivo", muscle: "Gambe / cardio",
    svg: (color) => (
      <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
        <rect x="25" y="72" width="50" height="30" rx="3" stroke={color} strokeWidth="3" fill="none" opacity="0.5" />
        <circle cx="58" cy="20" r="10" fill={color} />
        <line x1="58" y1="30" x2="58" y2="55" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="38" x2="40" y2="48" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="38" x2="76" y2="48" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="55" x2="48" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="58" y1="55" x2="72" y2="72" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <line x1="72" y1="72" x2="78" y2="95" stroke={color} strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
];

const PHASE_COLORS: Record<string, { text: string; bg: string }> = {
  work: { text: "hsl(var(--vivid-red, 14 80% 52%))", bg: "hsl(var(--vivid-red, 14 80% 52%) / 0.1)" },
  rest: { text: "hsl(var(--vivid-green, 160 78% 25%))", bg: "hsl(var(--vivid-green, 160 78% 25%) / 0.1)" },
  warmup: { text: "hsl(38 78% 41%)", bg: "hsl(38 78% 41% / 0.1)" },
  cooldown: { text: "hsl(var(--vivid-blue, 212 72% 37%))", bg: "hsl(var(--vivid-blue, 212 72% 37%) / 0.1)" },
  setRest: { text: "hsl(var(--vivid-purple, 245 60% 50%))", bg: "hsl(var(--vivid-purple, 245 60% 50%) / 0.1)" },
};

const PRESETS = [
  { label: "Classico 20/10", work: 20, rest: 10, rounds: 8 },
  { label: "Resistenza 30/15", work: 30, rest: 15, rounds: 8 },
  { label: "Potenza 40/20", work: 40, rest: 20, rounds: 6 },
];

interface Phase {
  type: string;
  duration: number;
  label: string;
  round: number;
  set: number;
  exercise: Exercise | null;
}

interface Config {
  work: number;
  rest: number;
  rounds: number;
  sets: number;
  warmup: number;
  cooldown: number;
}

const LIMITS: Record<string, [number, number]> = {
  work: [5, 60], rest: [5, 60], rounds: [1, 20], sets: [1, 10], warmup: [0, 300], cooldown: [0, 300],
};

const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const TabataTimer = () => {
  const [view, setView] = useState<"settings" | "timer" | "done">("settings");
  const [cfg, setCfg] = useState<Config>({ work: 20, rest: 10, rounds: 8, sets: 1, warmup: 60, cooldown: 60 });
  const [roundExercises, setRoundExercises] = useState<(Exercise | null)[]>(() => Array(8).fill(null));
  const [showExercisePicker, setShowExercisePicker] = useState<number | null>(null);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [phases, setPhases] = useState<Phase[]>([]);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const phasesRef = useRef<Phase[]>([]);
  const phaseIdxRef = useRef(0);
  const timeLeftRef = useRef(0);
  const pausedRef = useRef(false);

  const getAudioCtx = () => {
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return audioCtxRef.current;
  };

  const beep = useCallback((freq: number, dur: number, times: number) => {
    try {
      const ctx = getAudioCtx();
      for (let i = 0; i < times; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = "square";
        gain.gain.value = 0.12;
        const start = ctx.currentTime + i * (dur / 1000 + 0.08);
        osc.start(start);
        osc.stop(start + dur / 1000);
      }
    } catch {}
  }, []);

  const adj = (key: keyof Config, delta: number) => {
    setCfg((prev) => {
      const [mn, mx] = LIMITS[key];
      const next = { ...prev, [key]: Math.max(mn, Math.min(mx, prev[key] + delta)) };
      if (key === "rounds") {
        setRoundExercises((old) => {
          const arr = [...old];
          while (arr.length < next.rounds) arr.push(null);
          return arr.slice(0, next.rounds);
        });
      }
      return next;
    });
  };

  const totalTime = () => {
    const t = cfg.warmup + (cfg.work + cfg.rest) * cfg.rounds * cfg.sets + cfg.cooldown;
    return formatTime(t);
  };

  const assignExercise = (roundIdx: number, exercise: Exercise | null) => {
    setRoundExercises((prev) => {
      const next = [...prev];
      next[roundIdx] = exercise;
      return next;
    });
    setShowExercisePicker(null);
  };

  const assignRandom = () => {
    const shuffled = [...EXERCISES].sort(() => Math.random() - 0.5);
    setRoundExercises(Array.from({ length: cfg.rounds }, (_, i) => shuffled[i % shuffled.length]));
  };

  const buildPhases = (): Phase[] => {
    const p: Phase[] = [];
    if (cfg.warmup > 0) p.push({ type: "warmup", duration: cfg.warmup, label: "Riscaldamento", round: 0, set: 0, exercise: null });
    for (let s = 1; s <= cfg.sets; s++) {
      for (let r = 1; r <= cfg.rounds; r++) {
        const ex = roundExercises[r - 1] || null;
        p.push({ type: "work", duration: cfg.work, label: ex ? ex.name : `Lavoro R${r}`, round: r, set: s, exercise: ex });
        if (r < cfg.rounds) p.push({ type: "rest", duration: cfg.rest, label: "Riposo", round: r, set: s, exercise: null });
      }
      if (s < cfg.sets) p.push({ type: "setRest", duration: cfg.rest * 3, label: "Pausa tra serie", round: 0, set: s, exercise: null });
    }
    if (cfg.cooldown > 0) p.push({ type: "cooldown", duration: cfg.cooldown, label: "Defaticamento", round: 0, set: 0, exercise: null });
    return p;
  };

  const startTimer = () => {
    const p = buildPhases();
    if (p.length === 0) return;
    phasesRef.current = p;
    phaseIdxRef.current = 0;
    timeLeftRef.current = p[0].duration;
    pausedRef.current = false;
    setPhases(p);
    setPhaseIdx(0);
    setTimeLeft(p[0].duration);
    setPaused(false);
    setView("timer");
    beep(660, 150, 2);

    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      if (pausedRef.current) return;
      const tl = timeLeftRef.current;
      if (tl <= 0) {
        const nextIdx = phaseIdxRef.current + 1;
        if (nextIdx >= phasesRef.current.length) {
          clearInterval(intervalRef.current!);
          intervalRef.current = null;
          beep(880, 200, 4);
          setView("done");
          return;
        }
        phaseIdxRef.current = nextIdx;
        const nextPhase = phasesRef.current[nextIdx];
        timeLeftRef.current = nextPhase.duration;
        setPhaseIdx(nextIdx);
        setTimeLeft(nextPhase.duration);
        if (nextPhase.type === "work") beep(880, 150, 3);
        else if (nextPhase.type === "rest" || nextPhase.type === "setRest") beep(440, 200, 2);
        else if (nextPhase.type === "cooldown") beep(330, 300, 1);
        return;
      }
      if (tl <= 3 && tl > 0) beep(660, 80, 1);
      timeLeftRef.current = tl - 1;
      setTimeLeft(tl - 1);
    }, 1000);
  };

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused((p) => !p);
  };

  const stopTimer = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    setView("settings");
  };

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const currentPhase = phases[phaseIdx] || null;
  const phaseStyle = currentPhase ? PHASE_COLORS[currentPhase.type] || { text: "hsl(var(--muted-foreground))", bg: "hsl(var(--muted) / 0.3)" } : { text: "", bg: "" };
  const phaseDur = currentPhase ? currentPhase.duration : 1;
  const progress = currentPhase ? timeLeft / phaseDur : 1;
  const circumference = 2 * Math.PI * 115;
  const nextWorkPhase = phases.slice(phaseIdx + 1).find((p) => p.type === "work");

  // SETTINGS VIEW
  if (view === "settings") {
    return (
      <div className="max-w-md mx-auto space-y-4">
        <div className="text-center mb-4">
          <p className="text-xs tracking-widest text-muted-foreground uppercase">Protocollo</p>
          <h3 className="text-2xl font-display font-bold">Tabata Timer</h3>
        </div>

        {/* Config grid */}
        <div className="grid grid-cols-2 gap-2">
          {([
            ["work", "Lavoro (sec)", 5],
            ["rest", "Riposo (sec)", 5],
            ["rounds", "Ripetute", 1],
            ["sets", "Serie", 1],
            ["warmup", "Riscaldamento (sec)", 10],
            ["cooldown", "Defaticamento (sec)", 10],
          ] as [keyof Config, string, number][]).map(([key, label, step]) => (
            <div key={key} className="rounded-xl bg-secondary/50 p-3">
              <div className="text-[11px] text-muted-foreground mb-1.5">{label}</div>
              <div className="flex items-center gap-2">
                <button onClick={() => adj(key, -step)} className="w-7 h-7 flex items-center justify-center rounded-md border border-border text-sm hover:bg-secondary transition-colors">−</button>
                <span className="text-xl font-bold min-w-[32px] text-center">{cfg[key]}</span>
                <button onClick={() => adj(key, step)} className="w-7 h-7 flex items-center justify-center rounded-md border border-border text-sm hover:bg-secondary transition-colors">+</button>
              </div>
            </div>
          ))}
        </div>

        {/* Total time */}
        <div className="rounded-xl bg-secondary/50 p-3 flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Durata totale</span>
          <span className="text-xl font-bold">{totalTime()}</span>
        </div>

        {/* Exercise assignment */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold">Esercizi per round</span>
            <Button variant="outline" size="sm" onClick={assignRandom} className="gap-1 text-xs h-7">
              <Shuffle className="h-3 w-3" /> Casuale
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Array.from({ length: cfg.rounds }, (_, i) => (
              <button
                key={i}
                onClick={() => setShowExercisePicker(i)}
                className={`rounded-xl border-2 p-2.5 min-h-[90px] flex flex-col items-center justify-center gap-1 transition-all hover:border-primary/50 ${
                  roundExercises[i]
                    ? "border-primary/30 bg-primary/5"
                    : "border-dashed border-border bg-secondary/20"
                }`}
              >
                {roundExercises[i] ? (
                  <>
                    <div className="w-12 h-12">{roundExercises[i]!.svg("hsl(var(--primary))")}</div>
                    <span className="text-[11px] font-semibold text-primary text-center leading-tight">{roundExercises[i]!.name}</span>
                  </>
                ) : (
                  <>
                    <span className="text-xl text-muted-foreground/40">+</span>
                    <span className="text-[11px] text-muted-foreground">Round {i + 1}</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Exercise picker modal */}
        {showExercisePicker !== null && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowExercisePicker(null)}>
            <div className="bg-card rounded-2xl p-5 max-w-sm w-full max-h-[80vh] overflow-auto border border-border" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-semibold">Round {showExercisePicker + 1} — scegli esercizio</h4>
                <button onClick={() => setShowExercisePicker(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {EXERCISES.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => assignExercise(showExercisePicker, ex)}
                    className="border border-border rounded-xl p-3 text-center hover:border-primary hover:bg-primary/5 transition-all"
                  >
                    <div className="w-14 h-14 mx-auto mb-1">{ex.svg("hsl(var(--primary))")}</div>
                    <div className="text-xs font-semibold">{ex.name}</div>
                    <div className="text-[10px] text-muted-foreground">{ex.muscle}</div>
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                onClick={() => assignExercise(showExercisePicker, null)}
                className="w-full mt-3 text-sm"
              >
                Rimuovi esercizio
              </Button>
            </div>
          </div>
        )}

        {/* Presets */}
        <div className="flex gap-2 justify-center flex-wrap">
          {PRESETS.map((p) => (
            <Button
              key={p.label}
              variant="outline"
              size="sm"
              className="text-xs h-7"
              onClick={() => {
                setCfg((c) => ({ ...c, work: p.work, rest: p.rest, rounds: p.rounds }));
                setRoundExercises((old) => {
                  const a = [...old];
                  while (a.length < p.rounds) a.push(null);
                  return a.slice(0, p.rounds);
                });
              }}
            >
              {p.label}
            </Button>
          ))}
        </div>

        {/* Start */}
        <Button variant="glow" className="w-full h-12 text-base" onClick={startTimer}>
          <Play className="h-5 w-5 mr-2" /> Inizia allenamento
        </Button>
      </div>
    );
  }

  // TIMER VIEW
  if (view === "timer" && currentPhase) {
    return (
      <div className="max-w-md mx-auto text-center space-y-4">
        <p className="text-xs tracking-widest uppercase font-semibold" style={{ color: phaseStyle.text }}>
          {currentPhase.label}
        </p>

        {currentPhase.type === "work" && currentPhase.exercise && (
          <div className="rounded-2xl p-4 flex items-center gap-4" style={{ background: phaseStyle.bg }}>
            <div className="w-20 h-20 flex-shrink-0">{currentPhase.exercise.svg(phaseStyle.text)}</div>
            <div className="text-left">
              <div className="text-lg font-bold" style={{ color: phaseStyle.text }}>{currentPhase.exercise.name}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{currentPhase.exercise.muscle}</div>
            </div>
          </div>
        )}

        {/* Circular timer */}
        <div className="relative w-60 h-60 mx-auto">
          <svg viewBox="0 0 260 260" className="w-full h-full" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="130" cy="130" r="115" fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
            <circle cx="130" cy="130" r="115" fill="none" stroke={phaseStyle.text} strokeWidth="8" strokeLinecap="round"
              strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)}
              style={{ transition: "stroke-dashoffset 0.3s linear" }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl font-bold font-display" style={{ color: phaseStyle.text }}>{formatTime(timeLeft)}</span>
            {currentPhase.round > 0 && (
              <span className="text-sm text-muted-foreground mt-1">Round {currentPhase.round}/{cfg.rounds}</span>
            )}
          </div>
        </div>

        {/* Round dots */}
        <div className="flex justify-center gap-1.5 flex-wrap">
          {Array.from({ length: cfg.rounds }, (_, i) => {
            const r = i + 1;
            const workIdx = phases.findIndex((p) => p.type === "work" && p.set === (currentPhase.set || 1) && p.round === r);
            const isActive = currentPhase.round === r;
            const isDone = workIdx >= 0 && workIdx < phaseIdx;
            return (
              <div
                key={i}
                className="h-2.5 rounded-full transition-all"
                style={{
                  width: isActive ? 22 : 10,
                  background: isActive ? phaseStyle.text : isDone ? "hsl(var(--vivid-green, 160 78% 25%))" : "hsl(var(--border))",
                }}
              />
            );
          })}
        </div>

        {/* Next exercise preview */}
        {currentPhase.type === "rest" && nextWorkPhase?.exercise && (
          <div className="rounded-xl bg-secondary/30 p-3 flex items-center gap-3">
            <div className="w-10 h-10 flex-shrink-0 opacity-60">{nextWorkPhase.exercise.svg("hsl(var(--muted-foreground))")}</div>
            <div className="text-left">
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Prossimo</div>
              <div className="text-sm font-semibold">{nextWorkPhase.exercise.name}</div>
            </div>
          </div>
        )}

        {cfg.sets > 1 && (
          <p className="text-xs text-muted-foreground">Serie {currentPhase.set || 1}/{cfg.sets}</p>
        )}

        <div className="flex gap-3 justify-center">
          <Button variant="outline" className="w-28" onClick={togglePause}>
            {paused ? <><Play className="h-4 w-4 mr-1" /> Riprendi</> : <><Pause className="h-4 w-4 mr-1" /> Pausa</>}
          </Button>
          <Button variant="outline" className="w-28 text-destructive hover:text-destructive" onClick={stopTimer}>
            <Square className="h-4 w-4 mr-1" /> Ferma
          </Button>
        </div>
      </div>
    );
  }

  // DONE VIEW
  if (view === "done") {
    const total = cfg.warmup + (cfg.work + cfg.rest) * cfg.rounds * cfg.sets + cfg.cooldown;
    return (
      <div className="max-w-md mx-auto text-center py-8 space-y-4">
        <div className="w-18 h-18 rounded-full bg-primary/10 flex items-center justify-center mx-auto w-[72px] h-[72px]">
          <Check className="h-8 w-8 text-primary" />
        </div>
        <h3 className="text-2xl font-bold font-display">Allenamento completato!</h3>
        <p className="text-sm text-muted-foreground">
          {cfg.rounds * cfg.sets} ripetute — {formatTime(total)}
        </p>
        <Button variant="outline" onClick={() => setView("settings")}>
          Nuovo allenamento
        </Button>
      </div>
    );
  }

  return null;
};

export default TabataTimer;
