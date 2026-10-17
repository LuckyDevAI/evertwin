import { useState, useEffect, useCallback, useRef } from "react";
import { Dumbbell, Save, FolderOpen, Play, Pause, Check, ChevronDown, ChevronUp, ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  EXERCISE_FIGURES, EXERCISES_DB, WORKOUT_TEMPLATES, DURATION_OPTIONS,
  MUSCLE_COLORS, TYPE_LABELS,
  type ExerciseEntry
} from "./workout/exerciseData";
import { PREF_KEYS, hydrate, persist, loadPreference, savePreference } from "@/lib/userPreferences";

interface WorkoutExercise extends ExerciseEntry {
  completed: boolean;
  timeAllocated: number;
}

interface WorkoutPlan {
  id: string;
  name: string;
  exercises: WorkoutExercise[];
  totalMinutes: number;
  focusAreas: string[];
}

interface SavedWorkout {
  id: string;
  name: string;
  plan: WorkoutPlan;
  savedAt: string;
}

const STORAGE_KEY = "gemello_ai_saved_workouts";
const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

const ExerciseFigure = ({ exerciseId, className = "" }: { exerciseId: number; className?: string }) => {
  const figure = EXERCISE_FIGURES[exerciseId] || EXERCISE_FIGURES[2];
  return <div dangerouslySetInnerHTML={{ __html: figure.svg }} className={className} style={{ width: "100%", height: "100%" }} />;
};

const WorkoutPlanner = () => {
  const [age, setAge] = useState("30");
  const lastValidAgeRef = useRef("30");
  const ageEditedRef = useRef(false);
  const [sex, setSex] = useState("maschio");
  const [duration, setDuration] = useState(60);
  const [workoutType, setWorkoutType] = useState("fullBody");
  const [currentWorkout, setCurrentWorkout] = useState<WorkoutPlan | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [totalTimeRemaining, setTotalTimeRemaining] = useState(0);
  const [exerciseTimeRemaining, setExerciseTimeRemaining] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [savedWorkouts, setSavedWorkouts] = useState<SavedWorkout[]>([]);
  const [showSavedWorkouts, setShowSavedWorkouts] = useState(false);
  const [saveWorkoutName, setSaveWorkoutName] = useState("");
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [view, setView] = useState<"setup" | "workout" | "summary">("setup");
  const [showDetail, setShowDetail] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    let alive = true;
    loadPreference<number>(PREF_KEYS.workoutAge).then(value => {
      if (alive && !ageEditedRef.current && Number.isInteger(value) && value !== null && value >= 10 && value <= 99) {
        lastValidAgeRef.current = String(value);
        setAge(String(value));
      }
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const handleAgeChange = (value: string) => {
    if (!/^\d{0,2}$/.test(value)) return;
    ageEditedRef.current = true;
    setAge(value);
    if (/^[1-9]\d$/.test(value)) {
      lastValidAgeRef.current = value;
      void savePreference(PREF_KEYS.workoutAge, Number(value)).catch(() => {});
    }
  };

  // Load saved workouts (local first, then account-wide cloud copy)
  useEffect(() => {
    let alive = true;
    let local: SavedWorkout[] = [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) local = JSON.parse(data);
    } catch {}
    if (local.length > 0) setSavedWorkouts(local);
    hydrate<SavedWorkout[]>(STORAGE_KEY, PREF_KEYS.workouts, local, v => !v || v.length === 0)
      .then(merged => { if (alive) setSavedWorkouts(merged); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // Wake Lock
  const requestWakeLock = useCallback(async () => {
    try {
      if ("wakeLock" in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      }
    } catch {}
  }, []);

  const releaseWakeLock = useCallback(() => {
    wakeLockRef.current?.release();
    wakeLockRef.current = null;
  }, []);

  useEffect(() => {
    if (isTimerRunning) requestWakeLock();
    else releaseWakeLock();
    return releaseWakeLock;
  }, [isTimerRunning, requestWakeLock, releaseWakeLock]);

  // Re-acquire on visibility change
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && isTimerRunning) requestWakeLock();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [isTimerRunning, requestWakeLock]);

  // Timer
  useEffect(() => {
    if (!isTimerRunning || totalTimeRemaining <= 0) return;
    const interval = setInterval(() => {
      setTotalTimeRemaining(p => Math.max(0, p - 1));
      setExerciseTimeRemaining(p => Math.max(0, p - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, totalTimeRemaining]);

  const generateWorkout = useCallback(() => {
    const focusAreas = WORKOUT_TEMPLATES[workoutType];
    const available = EXERCISES_DB.filter(ex => ex.muscleGroups.some(mg => focusAreas.includes(mg)));
    const selected: WorkoutExercise[] = [];
    let totalTime = 5;

    const addEx = (exercise: ExerciseEntry) => {
      if (selected.find(e => e.id === exercise.id)) return false;
      if (totalTime + exercise.time <= duration - 5) {
        selected.push({ ...exercise, completed: false, timeAllocated: exercise.time * 60 });
        totalTime += exercise.time;
        return true;
      }
      return false;
    };

    const shuffled = [...available].sort(() => Math.random() - 0.5);
    if (workoutType === "aerobico") {
      shuffled.filter(e => e.type === "cardio").forEach(e => addEx(e));
      shuffled.filter(e => e.type === "functional").forEach(e => addEx(e));
    } else {
      shuffled.filter(e => e.type === "compound").slice(0, 5).forEach(e => addEx(e));
      shuffled.filter(e => e.type === "isolation").slice(0, 3).forEach(e => addEx(e));
      shuffled.filter(e => e.type === "functional" || e.type === "cardio").slice(0, 2).forEach(e => addEx(e));
    }

    const timePerEx = Math.floor((duration - 10) * 60 / selected.length);
    selected.forEach(ex => { ex.timeAllocated = timePerEx; });

    setCurrentWorkout({ id: Date.now().toString(), name: `Allenamento ${new Date().toLocaleDateString("it-IT")}`, exercises: selected, totalMinutes: duration, focusAreas });
    setView("workout");
    setTotalTimeRemaining(duration * 60);
    setCurrentExerciseIndex(0);
    if (selected.length > 0) setExerciseTimeRemaining(selected[0].timeAllocated);
  }, [duration, workoutType]);

  const completeExercise = () => {
    if (!currentWorkout) return;
    const upd = [...currentWorkout.exercises];
    upd[currentExerciseIndex].completed = true;
    setCurrentWorkout({ ...currentWorkout, exercises: upd });
    if (currentExerciseIndex < currentWorkout.exercises.length - 1) {
      setCurrentExerciseIndex(currentExerciseIndex + 1);
      setExerciseTimeRemaining(currentWorkout.exercises[currentExerciseIndex + 1].timeAllocated);
    } else {
      setIsTimerRunning(false);
      setView("summary");
    }
  };

  const handleSave = () => {
    if (!currentWorkout || !saveWorkoutName.trim()) return;
    const saved: SavedWorkout = { id: Date.now().toString(), name: saveWorkoutName.trim(), plan: currentWorkout, savedAt: new Date().toISOString() };
    const updated = [...savedWorkouts, saved];
    setSavedWorkouts(updated);
    persist(STORAGE_KEY, PREF_KEYS.workouts, updated);
    setShowSaveModal(false);
    setSaveWorkoutName("");
  };

  const deleteSaved = (id: string) => {
    const updated = savedWorkouts.filter(s => s.id !== id);
    setSavedWorkouts(updated);
    persist(STORAGE_KEY, PREF_KEYS.workouts, updated);
  };

  const loadSaved = (saved: SavedWorkout) => {
    const plan: WorkoutPlan = { ...saved.plan, exercises: saved.plan.exercises.map(e => ({ ...e, completed: false })) };
    setCurrentWorkout(plan);
    setTotalTimeRemaining(plan.totalMinutes * 60);
    setCurrentExerciseIndex(0);
    if (plan.exercises.length > 0) setExerciseTimeRemaining(plan.exercises[0].timeAllocated);
    setShowSavedWorkouts(false);
    setView("workout");
  };

  // ── SETUP VIEW ──
  if (view === "setup") {
    return (
      <div className="space-y-5">
        <div className="text-center mb-4">
          <span className="text-xs font-semibold text-primary tracking-wider uppercase">100 Esercizi</span>
          <h2 className="text-2xl font-black">Generatore <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-destructive">Schede</span></h2>
        </div>

        <div className="rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs p-3 leading-relaxed">
          ⚠️ <strong>Solo a scopo informativo.</strong> Non è consulenza medica né un programma di riabilitazione. Consulta un medico prima di iniziare qualsiasi attività fisica, soprattutto in caso di patologie, gravidanza o infortuni. Interrompi l'esercizio se avverti dolore.
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="workout-age" className="text-sm text-muted-foreground block mb-1">👤 Età</label>
            <Input id="workout-age" type="text" inputMode="numeric" maxLength={2} pattern="[1-9][0-9]" value={age} onChange={e => handleAgeChange(e.target.value)} onBlur={() => {
              if (!/^[1-9]\d$/.test(age)) setAge(lastValidAgeRef.current);
            }} />
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-1">💪 Sesso</label>
            <div className="flex gap-2">
              {["maschio", "femmina"].map(s => (
                <button key={s} onClick={() => setSex(s)}
                  className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all ${sex === s ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground border border-border"}`}>
                  {s === "maschio" ? "♂" : "♀"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-sm text-muted-foreground block mb-2">⏱️ Durata</label>
          <div className="flex flex-wrap gap-2">
            {DURATION_OPTIONS.map(d => (
              <button key={d} onClick={() => setDuration(d)}
                className={`px-3 py-2 rounded-xl font-bold text-sm transition-all ${duration === d ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground border border-border"}`}>
                {d}'
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm text-muted-foreground block mb-2">🎯 Tipo</label>
          <div className="grid grid-cols-3 gap-2">
            {Object.keys(WORKOUT_TEMPLATES).map(key => (
              <button key={key} onClick={() => setWorkoutType(key)}
                className={`p-3 rounded-xl text-center transition-all ${workoutType === key ? "bg-primary/20 border-2 border-primary" : "bg-secondary border border-border"}`}>
                <span className={`font-bold text-sm ${workoutType === key ? "text-primary" : "text-foreground"}`}>{TYPE_LABELS[key]}</span>
              </button>
            ))}
          </div>
        </div>

        <Button onClick={generateWorkout} variant="glow" className="w-full" size="lg">
          <Dumbbell className="h-5 w-5 mr-2" /> ⚡ Genera Scheda
        </Button>

        {savedWorkouts.length > 0 && (
          <Button onClick={() => setShowSavedWorkouts(true)} variant="outline" className="w-full">
            <FolderOpen className="h-4 w-4 mr-2" /> 📦 Schede Salvate ({savedWorkouts.length})
          </Button>
        )}

        {/* Saved Workouts Modal */}
        {showSavedWorkouts && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl p-6 w-full max-w-md border border-border max-h-[80vh] overflow-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-foreground">Schede Salvate</h3>
                <button onClick={() => setShowSavedWorkouts(false)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>
              {savedWorkouts.map(s => (
                <div key={s.id} className="p-4 bg-secondary/50 rounded-xl border border-border mb-2">
                  <h4 className="font-bold text-foreground">{s.name}</h4>
                  <p className="text-sm text-muted-foreground">{s.plan.totalMinutes} min · {s.plan.exercises.length} esercizi</p>
                  <div className="flex gap-2 mt-2">
                    <Button onClick={() => loadSaved(s)} variant="outline-glow" size="sm" className="flex-1">Carica</Button>
                    <Button onClick={() => deleteSaved(s.id)} variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── WORKOUT VIEW ──
  if (view === "workout" && currentWorkout) {
    const ex = currentWorkout.exercises[currentExerciseIndex];
    return (
      <div className="space-y-4">
        {/* Timer Header */}
        <div className={`rounded-2xl p-4 border ${totalTimeRemaining < 300 ? "bg-destructive/20 border-destructive/50" : "bg-secondary/50 border-border"}`}>
          <div className="text-xs text-muted-foreground uppercase">Tempo Totale</div>
          <div className={`text-4xl font-black ${totalTimeRemaining < 300 ? "text-destructive" : "text-foreground"}`}>{formatTime(totalTimeRemaining)}</div>
        </div>

        {/* Exercise Card */}
        <div className="bg-gradient-to-br from-secondary/80 to-secondary/40 rounded-2xl p-5 border border-border">
          <div className="flex justify-center mb-4">
            <div className="w-36 h-24 bg-background/50 rounded-xl p-2 flex items-center justify-center">
              <ExerciseFigure exerciseId={ex.id} />
            </div>
          </div>

          <div className="text-center mb-4">
            <div className="text-5xl font-black text-primary">{formatTime(exerciseTimeRemaining)}</div>
          </div>

          <h2 className="text-xl font-bold text-center mb-2 text-foreground">{ex.name}</h2>

          <div className="flex flex-wrap gap-1 justify-center mb-3">
            {ex.muscleGroups.map(m => (
              <span key={m} className="text-[10px] px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: MUSCLE_COLORS[m] || "#888" }}>{m}</span>
            ))}
          </div>

          <div className="flex justify-center gap-6 text-center mb-4">
            <div><div className="text-2xl font-bold text-foreground">{ex.sets}</div><div className="text-xs text-muted-foreground">Serie</div></div>
            <div><div className="text-2xl font-bold text-foreground">{ex.reps}</div><div className="text-xs text-muted-foreground">Rep</div></div>
            <div><div className="text-2xl font-bold text-foreground">{ex.rest}s</div><div className="text-xs text-muted-foreground">Rec</div></div>
          </div>

          <p className="text-sm text-muted-foreground text-center mb-3">{ex.description}</p>

          <button onClick={() => setShowDetail(!showDetail)} className="w-full py-2 text-xs text-primary flex items-center justify-center gap-1">
            {showDetail ? <><ChevronUp className="h-3 w-3" /> Nascondi</> : <><ChevronDown className="h-3 w-3" /> Esecuzione e Consigli</>}
          </button>

          {showDetail && (
            <div className="mt-3 pt-3 border-t border-border space-y-2">
              <div>
                <div className="text-xs text-muted-foreground uppercase">Esecuzione</div>
                <p className="text-sm text-foreground">{ex.execution}</p>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase">Consigli</div>
                <ul className="text-sm text-foreground">
                  {ex.tips.map((t, i) => <li key={i}>• {t}</li>)}
                </ul>
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-4">
            <Button onClick={() => setIsTimerRunning(!isTimerRunning)} variant={isTimerRunning ? "outline" : "secondary"} className="flex-1">
              {isTimerRunning ? <><Pause className="h-4 w-4 mr-1" /> Pausa</> : <><Play className="h-4 w-4 mr-1" /> Avvia</>}
            </Button>
            <Button onClick={completeExercise} variant="glow" className="flex-1">
              <Check className="h-4 w-4 mr-1" /> Completa
            </Button>
          </div>
        </div>

        {/* Exercise List */}
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {currentWorkout.exercises.map((e, i) => (
            <div key={`${e.id}-${i}`} onClick={() => { setCurrentExerciseIndex(i); setExerciseTimeRemaining(e.timeAllocated); }}
              className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-all ${i === currentExerciseIndex ? "bg-primary/20 border border-primary" : e.completed ? "bg-green-500/10 border border-green-500/30" : "bg-secondary/30 border border-border/50"}`}>
              <div className="w-10 h-8 flex-shrink-0"><ExerciseFigure exerciseId={e.id} /></div>
              <div className="flex-1 min-w-0">
                <div className={`font-semibold text-sm truncate ${e.completed ? "text-green-400" : i === currentExerciseIndex ? "text-primary" : "text-foreground"}`}>{e.name}</div>
              </div>
              {e.completed && <Check className="h-4 w-4 text-green-400" />}
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <Button onClick={() => setShowSaveModal(true)} variant="outline" className="flex-1">
            <Save className="h-4 w-4 mr-2" /> Salva
          </Button>
          <Button onClick={() => { setView("setup"); setCurrentWorkout(null); setIsTimerRunning(false); }} variant="outline" className="flex-1">
            <ArrowLeft className="h-4 w-4 mr-2" /> Torna
          </Button>
        </div>

        {/* Save Modal */}
        {showSaveModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl p-6 w-full max-w-sm border border-border">
              <h3 className="text-xl font-bold mb-4 text-foreground">💾 Salva Scheda</h3>
              <Input type="text" value={saveWorkoutName} onChange={e => setSaveWorkoutName(e.target.value)} placeholder="Nome scheda..." className="mb-4" />
              <div className="flex gap-3">
                <Button onClick={() => setShowSaveModal(false)} variant="outline" className="flex-1">Annulla</Button>
                <Button onClick={handleSave} disabled={!saveWorkoutName.trim()} variant="glow" className="flex-1">Salva</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── SUMMARY VIEW ──
  if (view === "summary" && currentWorkout) {
    const completed = currentWorkout.exercises.filter(e => e.completed).length;
    const muscles = [...new Set(currentWorkout.exercises.flatMap(e => e.muscleGroups))];
    return (
      <div className="space-y-6 text-center">
        <div className="text-6xl mb-2">🎉</div>
        <h2 className="text-2xl font-black text-foreground">Completato!</h2>
        <p className="text-muted-foreground">{completed}/{currentWorkout.exercises.length} esercizi · {currentWorkout.totalMinutes} min</p>

        <div className="grid grid-cols-3 gap-2">
          {currentWorkout.exercises.filter(e => e.completed).slice(0, 6).map((e, i) => (
            <div key={`${e.id}-${i}`} className="bg-secondary/30 rounded-lg p-2">
              <div className="w-full h-10"><ExerciseFigure exerciseId={e.id} /></div>
              <div className="text-[10px] text-muted-foreground truncate mt-1">{e.name}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 justify-center">
          {muscles.map(m => (
            <span key={m} className="text-xs px-3 py-1.5 rounded-full text-white" style={{ backgroundColor: MUSCLE_COLORS[m] || "#888" }}>{m}</span>
          ))}
        </div>

        <div className="space-y-3">
          <Button onClick={() => setShowSaveModal(true)} variant="glow" className="w-full" size="lg">
            <Save className="h-5 w-5 mr-2" /> 💾 Salva Scheda
          </Button>
          <Button onClick={() => { setView("setup"); setCurrentWorkout(null); }} variant="outline" className="w-full">
            <Plus className="h-4 w-4 mr-2" /> Nuova Scheda
          </Button>
        </div>

        {showSaveModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl p-6 w-full max-w-sm border border-border">
              <h3 className="text-xl font-bold mb-4 text-foreground">💾 Salva Scheda</h3>
              <Input type="text" value={saveWorkoutName} onChange={e => setSaveWorkoutName(e.target.value)} placeholder="Nome scheda..." className="mb-4" />
              <div className="flex gap-3">
                <Button onClick={() => setShowSaveModal(false)} variant="outline" className="flex-1">Annulla</Button>
                <Button onClick={handleSave} disabled={!saveWorkoutName.trim()} variant="glow" className="flex-1">Salva</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default WorkoutPlanner;
