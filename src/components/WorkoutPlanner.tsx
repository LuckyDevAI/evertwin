import { useState, useEffect, useRef, useCallback } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────
export type Difficulty  = "facile" | "normale" | "esperto";
export type WorkoutType = "core" | "aerobica" | "braccia" | "gambe" | "schiena" | "petto" | "fullbody" | "hiit" | "flessibilita" | "postura";
export type Gender      = "m" | "f" | "altro";

export interface UserProfile {
  age:           number;
  gender:        Gender;
  difficulty:    Difficulty;
  timeAvailable: number; // minutes
  weight?:       number;
  height?:       number;
}

// Muscle groups for SVG highlighting
export type MuscleGroup =
  | "pettorali" | "addominali" | "obliqui" | "quadricipiti" | "bicipiti"
  | "deltoidi" | "avambracci"
  | "dorsali" | "lombari" | "trapezio" | "tricipiti" | "femorali"
  | "glutei" | "polpacci" | "spalle" | "core";

export interface Exercise {
  id:          string;
  name:        string;
  nameIt:      string;
  type:        WorkoutType[];
  muscle:      string[];
  muscleMap:   MuscleGroup[]; // for SVG figure
  equipment:   "nessuno" | "manubri" | "bilanciere" | "macchina" | "cavo" | "elastico" | "tappetino";
  sets:        number;
  reps?:       string;
  rest:        number;
  duration?:   number;
  calories?:   number;
  tips:        string;
  ageMin:      number;
  ageMax:      number;
  difficulty:  Difficulty[];
}

export interface WorkoutScheda {
  id:            string;
  title:         string;
  type:          WorkoutType;
  difficulty:    Difficulty;
  profile:       UserProfile;
  exercises:     Exercise[];
  totalMinutes:  number;
  totalCalories: number;
  warmup:        string[];
  cooldown:      string[];
  note:          string;
  createdAt:     string;
}

// Saved favorites & history
export interface WorkoutFavorite {
  id:        string;   // scheda.id
  scheda:    WorkoutScheda;
  savedAt:   string;
  label?:    string;   // custom nickname
}

export interface WorkoutHistoryEntry {
  id:          string;
  schedaId:    string;
  title:       string;
  type:        WorkoutType;
  difficulty:  Difficulty;
  completedAt: string;
  durationSec: number;
  exercisesDone: number;
  exercisesTotal: number;
  kcal:        number;
  profile:     UserProfile;
}

// ─────────────────────────────────────────────────────────────────────────────
// LOCALSTORAGE HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const LS_FAV  = "trainr_favorites_v1";
const LS_HIST = "trainr_history_v1";

function loadFavorites(): WorkoutFavorite[] {
  try { return JSON.parse(localStorage.getItem(LS_FAV) ?? "[]"); } catch { return []; }
}
function saveFavorites(f: WorkoutFavorite[]) {
  try { localStorage.setItem(LS_FAV, JSON.stringify(f)); } catch { /* noop */ }
}
function loadHistory(): WorkoutHistoryEntry[] {
  try { return JSON.parse(localStorage.getItem(LS_HIST) ?? "[]"); } catch { return []; }
}
function saveHistory(h: WorkoutHistoryEntry[]) {
  try { localStorage.setItem(LS_HIST, JSON.stringify(h)); } catch { /* noop */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// SVG MUSCLE FIGURE
// Front body: pettorali, addominali, obliqui, quadricipiti, bicipiti, deltoidi
// Back body:  dorsali, lombari, trapezio, tricipiti, femorali, glutei, polpacci
// ─────────────────────────────────────────────────────────────────────────────
const MUSCLE_PATHS: Record<MuscleGroup, { side: "front" | "back" | "both"; path: string }> = {
  // FRONT — improved anatomical accuracy
  pettorali:   { side:"front", path:"M 35,54 Q 38,50 50,49 Q 62,50 65,54 Q 66,60 64,66 Q 58,70 50,71 Q 42,70 36,66 Q 34,60 35,54 Z" },
  addominali:  { side:"front", path:"M 43,72 L 57,72 L 57,78 L 43,78 Z M 43,80 L 57,80 L 57,86 L 43,86 Z M 44,88 L 56,88 L 55,94 L 45,94 Z" },
  obliqui:     { side:"front", path:"M 34,72 Q 36,68 42,72 L 42,92 Q 38,90 34,84 Z M 66,72 Q 64,68 58,72 L 58,92 Q 62,90 66,84 Z" },
  quadricipiti:{ side:"front", path:"M 35,108 Q 33,118 33,130 Q 33,140 35,150 Q 39,152 43,150 Q 45,140 46,130 Q 46,118 45,108 Z M 55,108 Q 54,118 54,130 Q 55,140 57,150 Q 61,152 65,150 Q 67,140 67,130 Q 67,118 65,108 Z" },
  bicipiti:    { side:"front", path:"M 22,60 Q 18,66 16,74 Q 15,80 17,84 Q 21,86 24,84 Q 27,78 27,70 Q 27,64 24,60 Z M 78,60 Q 82,66 84,74 Q 85,80 83,84 Q 79,86 76,84 Q 73,78 73,70 Q 73,64 76,60 Z" },
  deltoidi:    { side:"front", path:"M 28,46 Q 22,48 19,54 Q 18,58 20,62 Q 24,64 28,60 Q 32,54 34,50 Z M 72,46 Q 78,48 81,54 Q 82,58 80,62 Q 76,64 72,60 Q 68,54 66,50 Z" },
  avambracci:  { side:"front", path:"M 15,84 Q 12,92 11,100 Q 10,106 12,108 Q 16,110 18,106 Q 20,98 20,90 Q 20,86 18,84 Z M 85,84 Q 88,92 89,100 Q 90,106 88,108 Q 84,110 82,106 Q 80,98 80,90 Q 80,86 82,84 Z" },
  // BACK — improved anatomical accuracy
  dorsali:     { side:"back",  path:"M 34,56 Q 30,62 30,70 Q 32,78 40,82 L 50,84 L 60,82 Q 68,78 70,70 Q 70,62 66,56 Q 60,52 50,52 Q 40,52 34,56 Z" },
  lombari:     { side:"back",  path:"M 42,84 L 58,84 L 58,96 Q 54,100 50,100 Q 46,100 42,96 Z" },
  trapezio:    { side:"back",  path:"M 36,38 Q 42,34 50,33 Q 58,34 64,38 Q 66,44 64,50 Q 58,52 50,52 Q 42,52 36,50 Q 34,44 36,38 Z" },
  tricipiti:   { side:"back",  path:"M 20,60 Q 16,66 15,74 Q 14,80 16,84 Q 20,86 23,84 Q 26,78 26,70 Q 26,64 23,60 Z M 80,60 Q 84,66 85,74 Q 86,80 84,84 Q 80,86 77,84 Q 74,78 74,70 Q 74,64 77,60 Z" },
  femorali:    { side:"back",  path:"M 35,108 Q 33,118 33,130 Q 33,140 35,150 Q 39,152 43,150 Q 45,140 46,130 Q 46,118 45,108 Z M 55,108 Q 54,118 54,130 Q 55,140 57,150 Q 61,152 65,150 Q 67,140 67,130 Q 67,118 65,108 Z" },
  glutei:      { side:"back",  path:"M 34,96 Q 32,100 34,108 L 46,108 Q 48,102 50,98 Q 46,96 40,94 Q 36,94 34,96 Z M 66,96 Q 68,100 66,108 L 54,108 Q 52,102 50,98 Q 54,96 60,94 Q 64,94 66,96 Z" },
  polpacci:    { side:"back",  path:"M 34,152 Q 32,160 33,170 Q 35,176 39,178 Q 43,176 44,170 Q 44,160 43,152 Z M 57,152 Q 56,160 56,170 Q 57,176 61,178 Q 65,176 67,170 Q 68,160 66,152 Z" },
  // BOTH sides
  spalle:      { side:"both",  path:"M 28,46 Q 22,48 19,54 Q 18,58 20,62 Q 24,64 28,60 Q 32,54 34,50 Z M 72,46 Q 78,48 81,54 Q 82,58 80,62 Q 76,64 72,60 Q 68,54 66,50 Z" },
  core:        { side:"both",  path:"M 40,70 L 60,70 L 60,96 Q 56,100 50,100 Q 44,100 40,96 Z" },
};

// Skeleton body outlines — more anatomically detailed
const BODY_FRONT = `
  M 50,6 Q 42,6 38,12 Q 35,18 36,24 Q 36,28 38,32
  Q 36,34 32,38 Q 28,42 24,48 Q 20,54 18,60
  Q 14,70 12,80 Q 10,90 10,100 Q 10,108 12,112
  Q 14,116 16,122 Q 18,130 20,140 Q 22,150 24,160
  Q 26,168 28,172 Q 34,178 38,174
  Q 42,168 44,158 Q 46,148 46,138 Q 46,126 46,116 Q 46,110 46,106
  Q 48,100 50,98
  Q 52,100 54,106 Q 54,110 54,116 Q 54,126 54,138 Q 54,148 56,158
  Q 58,168 62,174 Q 66,178 72,172
  Q 74,168 76,160 Q 78,150 80,140 Q 82,130 84,122
  Q 86,116 88,112 Q 90,108 90,100
  Q 90,90 88,80 Q 86,70 82,60
  Q 80,54 76,48 Q 72,42 68,38 Q 64,34 62,32
  Q 64,28 64,24 Q 65,18 62,12 Q 58,6 50,6 Z
`;

const BODY_BACK = `
  M 50,6 Q 42,6 38,12 Q 35,18 36,24 Q 36,28 38,32
  Q 36,34 32,38 Q 28,42 24,48 Q 20,54 18,60
  Q 14,70 12,80 Q 10,90 10,100 Q 10,108 12,112
  Q 14,116 16,122 Q 18,130 20,140 Q 22,150 24,160
  Q 26,168 28,172 Q 34,178 38,174
  Q 42,168 44,158 Q 46,148 46,138 Q 46,126 46,116 Q 46,110 46,106
  Q 48,100 50,98
  Q 52,100 54,106 Q 54,110 54,116 Q 54,126 54,138 Q 54,148 56,158
  Q 58,168 62,174 Q 66,178 72,172
  Q 74,168 76,160 Q 78,150 80,140 Q 82,130 84,122
  Q 86,116 88,112 Q 90,108 90,100
  Q 90,90 88,80 Q 86,70 82,60
  Q 80,54 76,48 Q 72,42 68,38 Q 64,34 62,32
  Q 64,28 64,24 Q 65,18 62,12 Q 58,6 50,6 Z
`;

function MuscleFigure({ muscles, accent = "#00ff87", size = 100 }: {
  muscles: MuscleGroup[];
  accent?: string;
  size?: number;
}) {
  const hasFront = muscles.some(m => MUSCLE_PATHS[m]?.side === "front" || MUSCLE_PATHS[m]?.side === "both");
  const hasBack  = muscles.some(m => MUSCLE_PATHS[m]?.side === "back"  || MUSCLE_PATHS[m]?.side === "both");
  const showBoth = hasFront && hasBack;

  const FigureView = ({ side }: { side: "front" | "back" }) => {
    const activeMuscles = muscles.filter(m => {
      const p = MUSCLE_PATHS[m];
      return p && (p.side === side || p.side === "both");
    });
    return (
      <svg viewBox="0 0 100 190" width={showBoth ? size * 0.5 : size} height={showBoth ? size * 0.95 : size * 1.9}>
        <defs>
          <radialGradient id={`glow-${side}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.3" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <filter id={`muscle-glow-${side}`}>
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {/* Body outline */}
        <path d={side === "front" ? BODY_FRONT : BODY_BACK}
          fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" strokeLinejoin="round" />
        {/* Head */}
        <circle cx="50" cy="16" r="10" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
        {/* Inactive muscle hints */}
        {Object.entries(MUSCLE_PATHS)
          .filter(([, v]) => v.side === side || v.side === "both")
          .filter(([k]) => !activeMuscles.includes(k as MuscleGroup))
          .map(([k, v]) => (
            <path key={k} d={v.path} fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
          ))
        }
        {/* Highlighted muscles */}
        {activeMuscles.map(m => (
          <path key={m} d={MUSCLE_PATHS[m].path}
            fill={accent}
            opacity="0.8"
            stroke={accent}
            strokeWidth="0.5"
            filter={`url(#muscle-glow-${side})`}
          />
        ))}
        {/* Side label */}
        <text x="50" y="188" textAnchor="middle" fontSize="6" fill="rgba(255,255,255,0.35)"
          fontFamily="'Barlow Condensed', sans-serif" fontWeight="600" letterSpacing="1.5" textTransform="uppercase">
          {side === "front" ? "ANTERIORE" : "POSTERIORE"}
        </text>
      </svg>
    );
  };

  return (
    <div style={{ display: "flex", gap: showBoth ? "4px" : "0", alignItems: "flex-start", justifyContent: "center" }}>
      {(hasFront || !hasBack) && <FigureView side="front" />}
      {hasBack                 && <FigureView side="back" />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXERCISE DATABASE (with muscleMap for SVG)
// ─────────────────────────────────────────────────────────────────────────────
const EXERCISES: Exercise[] = [
  // ── CORE ──
  { id:"c01", name:"Plank",            nameIt:"Plank",               type:["core","fullbody"],           muscle:["addominali","lombari"],          muscleMap:["addominali","lombari"],            equipment:"tappetino", sets:3, reps:"30s",   rest:30, ageMin:12, ageMax:80, difficulty:["facile","normale","esperto"], tips:"Corpo dritto, respira regolarmente, non alzare i fianchi" },
  { id:"c02", name:"Crunch",           nameIt:"Crunch",              type:["core"],                      muscle:["addominali"],                    muscleMap:["addominali"],                      equipment:"tappetino", sets:3, reps:"15-20", rest:45, ageMin:12, ageMax:75, difficulty:["facile","normale","esperto"], tips:"Non tirare il collo con le mani, sguardo fisso al soffitto" },
  { id:"c03", name:"Bicycle Crunch",   nameIt:"Crunch Bicicletta",   type:["core"],                      muscle:["addominali","obliqui"],          muscleMap:["addominali","obliqui"],            equipment:"tappetino", sets:3, reps:"20",    rest:45, ageMin:16, ageMax:70, difficulty:["normale","esperto"],         tips:"Gomito opposto al ginocchio alzato, gamba estesa bassa" },
  { id:"c04", name:"Leg Raise",        nameIt:"Alzate Gambe",        type:["core"],                      muscle:["addominali bassi","flessori"],   muscleMap:["addominali"],                      equipment:"tappetino", sets:3, reps:"12-15", rest:60, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Lombare incollata al pavimento, abbassa lentamente" },
  { id:"c05", name:"Mountain Climber", nameIt:"Mountain Climber",    type:["core","hiit","aerobica"],     muscle:["core","spalle","glutei"],        muscleMap:["core","spalle","glutei"],          equipment:"tappetino", sets:3, reps:"30s",   rest:45, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Fianchi stabili e bassi, porta le ginocchia al petto" },
  { id:"c06", name:"Dead Bug",         nameIt:"Dead Bug",            type:["core","postura"],             muscle:["addominali","lombari"],          muscleMap:["addominali","lombari"],            equipment:"tappetino", sets:3, reps:"10",    rest:45, ageMin:12, ageMax:80, difficulty:["facile","normale"],          tips:"Schiena sempre incollata al pavimento, respira fuori" },
  { id:"c07", name:"Russian Twist",    nameIt:"Twist Russo",         type:["core"],                      muscle:["obliqui","addominali"],          muscleMap:["obliqui","addominali"],            equipment:"tappetino", sets:3, reps:"16",    rest:45, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Ruota il busto, non solo le braccia; schiena a 45°" },
  { id:"c08", name:"Superman",         nameIt:"Superman",            type:["core","schiena","postura"],   muscle:["lombari","glutei"],              muscleMap:["lombari","glutei"],                equipment:"tappetino", sets:3, reps:"12",    rest:30, ageMin:12, ageMax:80, difficulty:["facile","normale"],          tips:"Solleva braccia e gambe insieme, tieni 2s in cima" },
  { id:"c09", name:"Side Plank",       nameIt:"Plank Laterale",      type:["core"],                      muscle:["obliqui","abduttori"],           muscleMap:["obliqui"],                         equipment:"tappetino", sets:2, reps:"30s",   rest:30, ageMin:16, ageMax:70, difficulty:["normale","esperto"],         tips:"Fianco alto, corpo dritto dalla testa ai piedi" },
  { id:"c10", name:"Hollow Hold",      nameIt:"Hollow Hold",         type:["core"],                      muscle:["addominali","flessori anca"],    muscleMap:["addominali"],                      equipment:"tappetino", sets:3, reps:"20s",   rest:40, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Corpo a banana, lombare schiacciata, braccia in avanti" },
  // ── AEROBICA ──
  { id:"a01", name:"Jumping Jacks",    nameIt:"Jumping Jacks",       type:["aerobica","hiit"],            muscle:["gambe","spalle"],               muscleMap:["quadricipiti","deltoidi"],         equipment:"nessuno",   sets:3, reps:"45s",   rest:30, calories:8,  ageMin:12, ageMax:70, difficulty:["facile","normale"],         tips:"Atterraggi morbidi sulle punte, ginocchia flesse" },
  { id:"a02", name:"High Knees",       nameIt:"Ginocchia Alte",      type:["aerobica","hiit"],            muscle:["quadricipiti","core"],           muscleMap:["quadricipiti","addominali"],       equipment:"nessuno",   sets:3, reps:"40s",   rest:30, calories:9,  ageMin:12, ageMax:65, difficulty:["facile","normale","esperto"], tips:"Busto eretto, braccia pompate, ginocchia fino all'anca" },
  { id:"a03", name:"Butt Kicks",       nameIt:"Calci ai Glutei",     type:["aerobica"],                   muscle:["femorali","polpacci"],           muscleMap:["femorali","polpacci"],             equipment:"nessuno",   sets:3, reps:"40s",   rest:30, calories:7,  ageMin:12, ageMax:70, difficulty:["facile","normale"],         tips:"Talloni verso i glutei, corsa sul posto controllata" },
  { id:"a04", name:"Box Step",         nameIt:"Step su Rialzo",      type:["aerobica"],                   muscle:["gambe","glutei"],                muscleMap:["quadricipiti","glutei"],           equipment:"nessuno",   sets:3, reps:"60s",   rest:45, calories:6,  ageMin:12, ageMax:85, difficulty:["facile"],                   tips:"Passo lento e sicuro, ottimo per iniziare" },
  { id:"a05", name:"Burpee",           nameIt:"Burpee",              type:["aerobica","hiit","fullbody"],  muscle:["fullbody"],                     muscleMap:["pettorali","quadricipiti","core","deltoidi"], equipment:"nessuno", sets:3, reps:"10", rest:60, calories:12, ageMin:18, ageMax:55, difficulty:["esperto"], tips:"Movimento fluido: squat → plank → push-up → salto" },
  { id:"a06", name:"Jump Rope",        nameIt:"Corda (Simulata)",    type:["aerobica","hiit"],            muscle:["polpacci","spalle"],             muscleMap:["polpacci","deltoidi"],             equipment:"nessuno",   sets:5, reps:"60s",   rest:30, calories:10, ageMin:12, ageMax:65, difficulty:["facile","normale","esperto"], tips:"Simula la corda ruotando i polsi, atterraggi elastici" },
  { id:"a07", name:"Bear Crawl",       nameIt:"Cammino dell'Orso",   type:["aerobica","core","fullbody"],  muscle:["spalle","core","gambe"],         muscleMap:["deltoidi","core","quadricipiti"],  equipment:"tappetino", sets:3, reps:"30s",   rest:45, calories:8,  ageMin:16, ageMax:60, difficulty:["normale","esperto"],         tips:"Schiena piatta, ginocchia a 5cm dal suolo" },
  { id:"a08", name:"Walking",          nameIt:"Camminata Veloce",    type:["aerobica"],                   muscle:["gambe","cuore"],                 muscleMap:["quadricipiti","femorali"],         equipment:"nessuno",   sets:1, reps:"20min", rest:0,  calories:4,  ageMin:12, ageMax:90, difficulty:["facile"],                   tips:"Passo svelto e ritmico, braccia che oscillano" },
  { id:"a09", name:"Lateral Shuffle",  nameIt:"Scivolate Laterali",  type:["aerobica","gambe"],           muscle:["abduttori","gambe"],             muscleMap:["quadricipiti","glutei"],           equipment:"nessuno",   sets:3, reps:"40s",   rest:30, calories:7,  ageMin:16, ageMax:65, difficulty:["facile","normale"],         tips:"Baricentro basso, passi laterali esplosivi" },
  { id:"a10", name:"Skater Jump",      nameIt:"Salti del Pattinatore",type:["aerobica","gambe","hiit"],   muscle:["glutei","abduttori","gambe"],    muscleMap:["glutei","quadricipiti"],           equipment:"nessuno",   sets:3, reps:"20",    rest:45, calories:9,  ageMin:18, ageMax:55, difficulty:["normale","esperto"],         tips:"Salta lateralmente, tocca il suolo con la mano esterna" },
  // ── BRACCIA ──
  { id:"b01", name:"Push-up",          nameIt:"Piegamenti",          type:["braccia","petto","fullbody"],  muscle:["pettorali","tricipiti","spalle"],muscleMap:["pettorali","tricipiti","deltoidi"],equipment:"tappetino", sets:3, reps:"12-15", rest:60, ageMin:12, ageMax:75, difficulty:["facile","normale","esperto"], tips:"Corpo dritto, gomiti a 45° dal corpo, scendi fino al petto" },
  { id:"b02", name:"Knee Push-up",     nameIt:"Pieg. Ginocchia",     type:["braccia","petto"],            muscle:["pettorali","tricipiti"],         muscleMap:["pettorali","tricipiti"],           equipment:"tappetino", sets:3, reps:"12-15", rest:60, ageMin:12, ageMax:80, difficulty:["facile"],                   tips:"Variante facilitata, ottima per iniziare" },
  { id:"b03", name:"Dumbbell Curl",    nameIt:"Curl Manubri",        type:["braccia"],                    muscle:["bicipiti"],                      muscleMap:["bicipiti"],                        equipment:"manubri",   sets:3, reps:"12-15", rest:60, ageMin:14, ageMax:75, difficulty:["facile","normale","esperto"], tips:"Gomito fisso al fianco, supina il polso in cima" },
  { id:"b04", name:"Tricep Dip",       nameIt:"Dip Tricipiti",       type:["braccia"],                    muscle:["tricipiti","pettorali"],         muscleMap:["tricipiti","pettorali"],           equipment:"nessuno",   sets:3, reps:"10-12", rest:60, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Sedia stabile, gomiti puntano indietro" },
  { id:"b05", name:"Hammer Curl",      nameIt:"Curl Martello",       type:["braccia"],                    muscle:["bicipiti","brachiale"],          muscleMap:["bicipiti","avambracci"],           equipment:"manubri",   sets:3, reps:"12",    rest:60, ageMin:14, ageMax:70, difficulty:["normale","esperto"],         tips:"Presa neutra, pollice verso il soffitto" },
  { id:"b06", name:"Overhead Press",   nameIt:"Lento Avanti",        type:["braccia","schiena"],          muscle:["spalle","tricipiti"],            muscleMap:["deltoidi","tricipiti"],            equipment:"manubri",   sets:3, reps:"12",    rest:75, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Core stabile, non inarcare la schiena lombare" },
  { id:"b07", name:"Band Pull Apart",  nameIt:"Apertura Elastico",   type:["braccia","schiena","postura"],muscle:["trapezio","romboidi","spalle"],  muscleMap:["trapezio","deltoidi"],             equipment:"elastico",  sets:3, reps:"15",    rest:45, ageMin:12, ageMax:85, difficulty:["facile","normale"],          tips:"Braccia tese, unisci le scapole al centro" },
  { id:"b08", name:"Wall Push-up",     nameIt:"Pieg. al Muro",       type:["braccia","petto"],            muscle:["pettorali","tricipiti"],         muscleMap:["pettorali","tricipiti"],           equipment:"nessuno",   sets:3, reps:"15",    rest:30, ageMin:12, ageMax:90, difficulty:["facile"],                   tips:"Per senior e principianti assoluti" },
  { id:"b09", name:"Arnold Press",     nameIt:"Arnold Press",        type:["braccia","schiena"],          muscle:["spalle","tricipiti"],            muscleMap:["deltoidi","tricipiti"],            equipment:"manubri",   sets:3, reps:"12",    rest:75, ageMin:18, ageMax:60, difficulty:["esperto"],                  tips:"Ruota i manubri durante la spinta verso l'alto" },
  { id:"b10", name:"Diamond Push-up",  nameIt:"Pieg. Diamante",      type:["braccia","petto"],            muscle:["tricipiti","pettorali"],         muscleMap:["tricipiti","pettorali"],           equipment:"tappetino", sets:3, reps:"10-12", rest:60, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Mani ravvicinate a formare un rombo" },
  // ── GAMBE ──
  { id:"g01", name:"Squat",            nameIt:"Squat",               type:["gambe","fullbody"],           muscle:["quadricipiti","glutei","femorali"],muscleMap:["quadricipiti","glutei"],          equipment:"nessuno",   sets:3, reps:"15",    rest:60, ageMin:12, ageMax:75, difficulty:["facile","normale","esperto"], tips:"Ginocchia sopra le punte, schiena neutra, scendi a 90°" },
  { id:"g02", name:"Lunge",            nameIt:"Affondo",             type:["gambe"],                      muscle:["quadricipiti","glutei","femorali"],muscleMap:["quadricipiti","glutei","femorali"],equipment:"nessuno",  sets:3, reps:"12",    rest:60, ageMin:14, ageMax:70, difficulty:["facile","normale","esperto"], tips:"Ginocchio posteriore sfiora il pavimento, busto eretto" },
  { id:"g03", name:"Glute Bridge",     nameIt:"Ponte Glutei",        type:["gambe","core"],               muscle:["glutei","femorali","lombari"],   muscleMap:["glutei","femorali","lombari"],     equipment:"tappetino", sets:3, reps:"15-20", rest:45, ageMin:12, ageMax:85, difficulty:["facile","normale"],          tips:"Spingi i fianchi in alto, contrai i glutei in cima" },
  { id:"g04", name:"Wall Sit",         nameIt:"Seduta al Muro",      type:["gambe"],                      muscle:["quadricipiti","glutei"],         muscleMap:["quadricipiti","glutei"],           equipment:"nessuno",   sets:3, reps:"45s",   rest:60, ageMin:12, ageMax:75, difficulty:["facile","normale"],          tips:"Coscia parallela al pavimento, schiena piatta al muro" },
  { id:"g05", name:"Jump Squat",       nameIt:"Squat con Salto",     type:["gambe","hiit","aerobica"],    muscle:["quadricipiti","glutei","polpacci"],muscleMap:["quadricipiti","glutei","polpacci"],equipment:"nessuno",  sets:3, reps:"12",    rest:60, ageMin:16, ageMax:55, difficulty:["normale","esperto"],         tips:"Atterraggio morbido sulle punte, subito nuovo squat" },
  { id:"g06", name:"Calf Raise",       nameIt:"Alzate Polpacci",     type:["gambe"],                      muscle:["polpacci","soleo"],              muscleMap:["polpacci"],                        equipment:"nessuno",   sets:3, reps:"20-25", rest:30, ageMin:12, ageMax:85, difficulty:["facile","normale","esperto"], tips:"Massima estensione in punta, abbassa lentamente" },
  { id:"g07", name:"Step-up",          nameIt:"Salita Gradino",      type:["gambe","aerobica"],           muscle:["glutei","quadricipiti"],         muscleMap:["glutei","quadricipiti"],           equipment:"nessuno",   sets:3, reps:"12",    rest:45, ageMin:12, ageMax:80, difficulty:["facile","normale"],          tips:"Usa un gradino o sedia stabile, spingi col tallone" },
  { id:"g08", name:"Sumo Squat",       nameIt:"Squat Sumo",          type:["gambe"],                      muscle:["glutei","abduttori","quadricipiti"],muscleMap:["glutei","quadricipiti"],         equipment:"nessuno",   sets:3, reps:"15",    rest:60, ageMin:14, ageMax:70, difficulty:["facile","normale"],          tips:"Piedi larghi al doppio delle spalle, punte a 45°" },
  { id:"g09", name:"Pistol Squat",     nameIt:"Pistol Squat Assist.",type:["gambe"],                      muscle:["quadricipiti","equilibrio"],     muscleMap:["quadricipiti","glutei"],           equipment:"nessuno",   sets:3, reps:"8",     rest:75, ageMin:18, ageMax:55, difficulty:["esperto"],                  tips:"Tieniti a un supporto, scendi lentamente su una gamba" },
  { id:"g10", name:"Resist. Leg Curl", nameIt:"Leg Curl Elastico",   type:["gambe"],                      muscle:["femorali","polpacci"],           muscleMap:["femorali","polpacci"],             equipment:"elastico",  sets:3, reps:"15",    rest:60, ageMin:14, ageMax:70, difficulty:["facile","normale","esperto"], tips:"Contrai i femorali lentamente, controlla la fase di ritorno" },
  // ── SCHIENA ──
  { id:"s01", name:"Doorway Row",      nameIt:"Rematore alla Porta", type:["schiena","braccia"],          muscle:["dorsali","bicipiti","trapezio"], muscleMap:["dorsali","bicipiti","trapezio"],   equipment:"nessuno",   sets:3, reps:"12",    rest:60, ageMin:14, ageMax:75, difficulty:["facile","normale"],          tips:"Inclina il corpo, tira il gomito verso il fianco" },
  { id:"s02", name:"Good Morning",     nameIt:"Good Morning",        type:["schiena","gambe"],            muscle:["lombari","femorali","glutei"],   muscleMap:["lombari","femorali","glutei"],     equipment:"nessuno",   sets:3, reps:"15",    rest:60, ageMin:16, ageMax:65, difficulty:["facile","normale"],          tips:"Schiena neutra, piega dall'anca non dalla colonna" },
  { id:"s03", name:"Dumbbell Row",     nameIt:"Rematore Manubrio",   type:["schiena","braccia"],          muscle:["dorsali","bicipiti"],            muscleMap:["dorsali","bicipiti"],              equipment:"manubri",   sets:3, reps:"12",    rest:60, ageMin:14, ageMax:70, difficulty:["normale","esperto"],         tips:"Ginocchio appoggiato, tira il gomito verso il soffitto" },
  { id:"s04", name:"Cat-Cow",          nameIt:"Gatto-Vacca",         type:["schiena","postura","flessibilita"],muscle:["colonna","lombari"],        muscleMap:["lombari"],                         equipment:"tappetino", sets:3, reps:"10",    rest:30, ageMin:12, ageMax:90, difficulty:["facile"],                   tips:"Respira in ogni posizione, movimenti lenti e fluidi" },
  { id:"s05", name:"Reverse Angel",    nameIt:"Angeli Inversi",      type:["schiena","postura"],          muscle:["trapezio","romboidi"],           muscleMap:["trapezio","dorsali"],              equipment:"tappetino", sets:3, reps:"12",    rest:30, ageMin:12, ageMax:85, difficulty:["facile","normale"],          tips:"Pancia in giù, braccia ai fianchi poi in alto sopra la testa" },
  { id:"s06", name:"Bent Over Row",    nameIt:"Rematore Piegato",    type:["schiena"],                    muscle:["dorsali","trapezio","bicipiti"], muscleMap:["dorsali","trapezio","bicipiti"],   equipment:"manubri",   sets:4, reps:"10-12", rest:75, ageMin:18, ageMax:60, difficulty:["normale","esperto"],         tips:"Schiena piatta a 45°, gomiti vicini al corpo" },
  { id:"s07", name:"Swimmer",          nameIt:"Nuotatore a Terra",   type:["schiena","core","postura"],   muscle:["lombari","glutei","spalle"],     muscleMap:["lombari","glutei","deltoidi"],     equipment:"tappetino", sets:3, reps:"12",    rest:30, ageMin:12, ageMax:80, difficulty:["facile","normale"],          tips:"Alterna braccio/gamba opposta, sollevamento lento" },
  // ── PETTO ──
  { id:"p01", name:"Wide Push-up",     nameIt:"Pieg. Ampi",          type:["petto","braccia"],            muscle:["pettorali","deltoidi ant."],     muscleMap:["pettorali","deltoidi"],            equipment:"tappetino", sets:3, reps:"12-15", rest:60, ageMin:14, ageMax:70, difficulty:["normale","esperto"],         tips:"Mani più larghe delle spalle, gomiti verso fuori" },
  { id:"p02", name:"Floor Press",      nameIt:"Distensione Pavimento",type:["petto"],                     muscle:["pettorali","tricipiti"],         muscleMap:["pettorali","tricipiti"],           equipment:"manubri",   sets:3, reps:"12",    rest:75, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Sdraiato, abbassa fino a sfiorare il suolo con i gomiti" },
  { id:"p03", name:"DB Fly",           nameIt:"Aperture Manubri",    type:["petto"],                      muscle:["pettorali"],                     muscleMap:["pettorali"],                       equipment:"manubri",   sets:3, reps:"12-15", rest:60, ageMin:16, ageMax:65, difficulty:["normale","esperto"],         tips:"Arco morbido, non aprire le braccia oltre le spalle" },
  { id:"p04", name:"Decline Push-up",  nameIt:"Pieg. Declinati",     type:["petto","braccia"],            muscle:["petto superiore","tricipiti"],   muscleMap:["pettorali","tricipiti"],           equipment:"nessuno",   sets:3, reps:"10-12", rest:60, ageMin:16, ageMax:60, difficulty:["esperto"],                  tips:"Piedi su sedia, mani a larghezza spalle" },
  { id:"p05", name:"Incline Push-up",  nameIt:"Pieg. Inclinati",     type:["petto","braccia"],            muscle:["petto inferiore","tricipiti"],   muscleMap:["pettorali","tricipiti"],           equipment:"nessuno",   sets:3, reps:"15",    rest:60, ageMin:12, ageMax:80, difficulty:["facile","normale"],          tips:"Mani su superficie rialzata, angolo di 30-45°" },
  // ── FLESSIBILITÀ / POSTURA ──
  { id:"f01", name:"Hip Flexor",       nameIt:"Allun. Flessori Anca",type:["flessibilita","postura"],     muscle:["flessori anca","quadricipiti"],  muscleMap:["quadricipiti"],                    equipment:"tappetino", sets:2, reps:"30s",   rest:15, ageMin:12, ageMax:90, difficulty:["facile"],                   tips:"Ginocchio a terra, spingi il bacino in avanti dolcemente" },
  { id:"f02", name:"Ham. Stretch",     nameIt:"Allun. Femorali",     type:["flessibilita"],               muscle:["femorali","lombari"],            muscleMap:["femorali","lombari"],              equipment:"tappetino", sets:2, reps:"30s",   rest:15, ageMin:12, ageMax:90, difficulty:["facile"],                   tips:"Fermati dove senti tensione, non forzare mai" },
  { id:"f03", name:"Chest Opener",     nameIt:"Apertura Petto",      type:["flessibilita","postura"],     muscle:["pettorali","bicipiti"],          muscleMap:["pettorali","bicipiti"],            equipment:"nessuno",   sets:3, reps:"30s",   rest:15, ageMin:12, ageMax:90, difficulty:["facile"],                   tips:"Mani dietro la schiena, spingi il petto in avanti" },
  { id:"f04", name:"Pigeon Pose",      nameIt:"Piccione (Yoga)",     type:["flessibilita","postura"],     muscle:["glutei","flessori anca"],        muscleMap:["glutei"],                          equipment:"tappetino", sets:2, reps:"45s",   rest:15, ageMin:14, ageMax:75, difficulty:["facile","normale"],          tips:"Respira profondamente, lascia scendere il bacino" },
  { id:"f05", name:"Thor. Rotation",   nameIt:"Rotazione Toracica",  type:["flessibilita","postura","schiena"],muscle:["dorsale toracico","spalle"],muscleMap:["dorsali","deltoidi"],              equipment:"tappetino", sets:3, reps:"10",    rest:15, ageMin:12, ageMax:85, difficulty:["facile"],                   tips:"In quadrupedia, ruota il busto aprendo il braccio" },
  { id:"f06", name:"World's Greatest", nameIt:"Grande Allungamento", type:["flessibilita","fullbody"],    muscle:["fullbody"],                      muscleMap:["quadricipiti","dorsali","deltoidi","glutei"],equipment:"tappetino",sets:2,reps:"5",rest:30,ageMin:16,ageMax:65,difficulty:["normale","esperto"],tips:"Affondo → rotazione toracica → apertura, 3 movimenti fluidi" },
  // ── HIIT ──
  { id:"h01", name:"Tabata Squat",     nameIt:"Squat Tabata",        type:["hiit","gambe"],               muscle:["quadricipiti","glutei"],         muscleMap:["quadricipiti","glutei"],           equipment:"nessuno",   sets:8, reps:"20s",   rest:10, calories:15, ageMin:18, ageMax:55, difficulty:["esperto"],         tips:"20s lavoro / 10s riposo × 8 round = 4 min totali" },
  { id:"h02", name:"Sprint In Place",  nameIt:"Sprint sul Posto",    type:["hiit","aerobica"],            muscle:["gambe","core"],                  muscleMap:["quadricipiti","addominali"],       equipment:"nessuno",   sets:6, reps:"20s",   rest:10, calories:14, ageMin:16, ageMax:55, difficulty:["normale","esperto"], tips:"Massima velocità, ginocchia alte, braccia pompate" },
  { id:"h03", name:"Battle Rope Sim.", nameIt:"Battle Rope Sim.",    type:["hiit","braccia","aerobica"],  muscle:["spalle","core","gambe"],         muscleMap:["deltoidi","core","quadricipiti"],  equipment:"elastico",  sets:5, reps:"30s",   rest:30, calories:12, ageMin:18, ageMax:55, difficulty:["normale","esperto"], tips:"Posizione atletica, alternare le braccia ritmicamente" },
  { id:"h04", name:"Inchworm",         nameIt:"Bruco",               type:["hiit","core","flessibilita"], muscle:["core","spalle","femorali"],       muscleMap:["addominali","deltoidi","femorali"],equipment:"tappetino", sets:3, reps:"8",     rest:30, calories:6, ageMin:16, ageMax:65, difficulty:["normale"],          tips:"Cammina avanti con le mani, porta i piedi alle mani" },
];

// ─────────────────────────────────────────────────────────────────────────────
// CONFIG & METADATA
// ─────────────────────────────────────────────────────────────────────────────
const TYPE_META: Record<WorkoutType, { icon: string; label: string; color: string; desc: string }> = {
  core:         { icon:"⚡", label:"Core",                    color:"#00ff87", desc:"Addominali, lombari, stabilità centro" },
  aerobica:     { icon:"💨", label:"Aerobica",                color:"#00d4ff", desc:"Cardio, resistenza, brucia grassi" },
  braccia:      { icon:"💪", label:"Rinforzo Braccia",        color:"#ff6b35", desc:"Bicipiti, tricipiti, deltoidi" },
  gambe:        { icon:"🦵", label:"Rinforzo Gambe",          color:"#ff3d71", desc:"Quadricipiti, glutei, femorali" },
  schiena:      { icon:"🗡️", label:"Schiena Forte",          color:"#a78bfa", desc:"Dorsali, lombari, trapezio" },
  petto:        { icon:"🛡️", label:"Petto & Spalle",         color:"#fbbf24", desc:"Pettorali, deltoidi, forza superiore" },
  fullbody:     { icon:"🔥", label:"Full Body",               color:"#f97316", desc:"Allenamento completo full body" },
  hiit:         { icon:"⚡", label:"HIIT",                    color:"#ec4899", desc:"Alta intensità, metabolismo accelerato" },
  flessibilita: { icon:"🌊", label:"Flessibilità",            color:"#34d399", desc:"Mobilità, stretching, yoga" },
  postura:      { icon:"🧘", label:"Postura & Rehab",         color:"#60a5fa", desc:"Correzione posturale, riabilitazione" },
};

const DIFF_META: Record<Difficulty, { label: string; icon: string; sets_mult: number }> = {
  facile:  { label:"FACILE",   icon:"○",  sets_mult:0.75 },
  normale: { label:"NORMALE",  icon:"◐",  sets_mult:1.0  },
  esperto: { label:"ESPERTO",  icon:"●",  sets_mult:1.25 },
};

const TIME_OPTIONS = [30, 45, 60, 75, 90, 120];

const WARMUP_BY_TYPE: Record<WorkoutType, string[]> = {
  core:         ["Marcia sul posto 2 min","Rotazioni busto 10x","Cat-Cow 8 rip","Inclinazioni laterali 10x"],
  aerobica:     ["Camminata lenta 3 min","Rotazioni spalle 10x","Swing gambe 10x per lato","Cerchi fianchi 10x"],
  braccia:      ["Cerchi braccia 15x","Rotazioni spalle 10x","Aperture petto 10x","Flessioni al muro 10x"],
  gambe:        ["Marcia sul posto 2 min","Rotazioni caviglie 10x","Swing gambe 10x","Squat leggero 10x"],
  schiena:      ["Cat-Cow 10 rip","Rotazioni busto 10x","Aperture petto 10x","Spalle su e giù 10x"],
  petto:        ["Cerchi braccia 15x","Aperture petto 10x","Flessioni al muro 10x","Rotazioni spalle 10x"],
  fullbody:     ["Jumping jack leggeri 30s","Rotazioni busto 10x","Squat leggero 10x","Circolo braccia 10x"],
  hiit:         ["Marcia attiva 2 min","High knees lenti 30s","Butt kicks 30s","Jumping jacks 30s"],
  flessibilita: ["Respirazione 1 min","Rotazioni collo 5x","Mobilità spalle 10x","Cerchi fianchi 10x"],
  postura:      ["Respirazione profonda 1 min","Rotazioni collo 5x","Spalle indietro 10x","Cat-Cow 10 rip"],
};

const COOLDOWN = [
  "Stretching femorali 30s per gamba","Stretching quadricipiti 30s","Apertura petto 45s",
  "Stretching collo 20s per lato","Rotazioni busto seduti 10x","Respirazione profonda 1 min",
];

function getAgeNote(age: number): string {
  if (age < 18)  return "Scheda per giovani: enfasi su tecnica, carichi leggeri, progressione graduale";
  if (age <= 35) return "Fascia ottimale per allenamenti intensi e progressione rapida";
  if (age <= 50) return "Attenzione al recupero: pause extra tra i set, focus su mobilità";
  if (age <= 65) return "Carichi moderati, priorità alla mobilità e prevenzione infortuni";
  return "Allenamento senior: movimenti controllati, no alto impatto, equilibrio e forza funzionale";
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKOUT GENERATOR
// ─────────────────────────────────────────────────────────────────────────────
function estimateExerciseMinutes(ex: Exercise): number {
  const setTime = (ex.duration ?? 40) + ex.rest;
  return Math.ceil((setTime * ex.sets) / 60);
}

function generateWorkout(type: WorkoutType, profile: UserProfile): WorkoutScheda {
  const { age, difficulty, timeAvailable } = profile;
  const warmupCooldownMins = 8;
  const workoutBudget = Math.max(5, timeAvailable - warmupCooldownMins);

  let pool = EXERCISES.filter(ex =>
    ex.type.includes(type) &&
    ex.difficulty.includes(difficulty) &&
    age >= ex.ageMin &&
    age <= ex.ageMax
  );
  if (age > 65) {
    pool = EXERCISES.filter(ex =>
      ex.type.includes(type) &&
      (ex.difficulty.includes("facile") || ex.difficulty.includes("normale")) &&
      age >= ex.ageMin && age <= ex.ageMax
    );
  }

  // Shuffle and pick exercises until budget is consumed
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const dm = DIFF_META[difficulty];
  const selected: Exercise[] = [];
  let usedMinutes = 0;

  for (const ex of shuffled) {
    const adjusted: Exercise = {
      ...ex,
      sets: Math.max(2, Math.round(ex.sets * dm.sets_mult)),
      rest: age > 65 ? Math.round(ex.rest * 1.4) : difficulty === "esperto" ? Math.round(ex.rest * 0.85) : ex.rest,
    };
    const mins = estimateExerciseMinutes(adjusted);
    if (usedMinutes + mins <= workoutBudget) {
      selected.push(adjusted);
      usedMinutes += mins;
    }
    if (selected.length >= 10) break;
  }

  // Guarantee at least 3 exercises
  if (selected.length < 3) {
    const fallback = shuffled.slice(0, 3).map(ex => ({
      ...ex,
      sets: Math.max(2, Math.round(ex.sets * dm.sets_mult)),
    }));
    return buildScheda(type, difficulty, profile, fallback);
  }

  return buildScheda(type, difficulty, profile, selected);
}

function buildScheda(type: WorkoutType, difficulty: Difficulty, profile: UserProfile, exercises: Exercise[]): WorkoutScheda {
  const totalMinutes = exercises.reduce((s, ex) => s + estimateExerciseMinutes(ex), 0) + 8;
  const totalCalories = exercises.reduce((s, ex) => s + (ex.calories ?? 5) * ex.sets, 0);

  return {
    id:            `w_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
    title:         `${TYPE_META[type].label} — ${DIFF_META[difficulty].label}`,
    type, difficulty, profile, exercises,
    totalMinutes:  Math.max(10, totalMinutes),
    totalCalories,
    warmup:        WARMUP_BY_TYPE[type],
    cooldown:      COOLDOWN.slice(0, difficulty === "facile" ? 3 : 5),
    note:          getAgeNote(profile.age),
    createdAt:     new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// TIMER HOOK
// ─────────────────────────────────────────────────────────────────────────────
function useTimer() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (running) ref.current = setInterval(() => setElapsed(e => e + 1), 1000);
    else if (ref.current) clearInterval(ref.current);
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [running]);
  const fmt = (s: number) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  return {
    elapsed, running,
    start: () => setRunning(true),
    pause: () => setRunning(false),
    reset: () => { setRunning(false); setElapsed(0); },
    fmt,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// PROFILE SETUP
// ─────────────────────────────────────────────────────────────────────────────
const LS_AGE = "trainr_age_v1";
function loadAge(): number {
  try { const v = localStorage.getItem(LS_AGE); return v ? parseInt(v, 10) : 30; } catch { return 30; }
}
function saveAge(a: number) {
  try { localStorage.setItem(LS_AGE, String(a)); } catch { /* noop */ }
}

function ProfileSetup({ onSubmit }: { onSubmit: (p: UserProfile) => void }) {
  const [age,           setAge]           = useState(() => loadAge());
  const [gender,        setGender]        = useState<Gender>("m");
  const [difficulty,    setDifficulty]    = useState<Difficulty>("normale");
  const [timeAvailable, setTimeAvailable] = useState(45);

  const handleAgeChange = (val: number) => { setAge(val); saveAge(val); };

  const AGE_OPTIONS = Array.from({ length: 90 - 12 + 1 }, (_, i) => 12 + i);

  return (
    <div className="wt-profile-wrap">
      <div className="wt-profile-card">
        <div className="wt-profile-title">IL TUO PROFILO</div>
        <div className="wt-profile-sub">Personalizza l'allenamento in base a te</div>

        {/* Age */}
        <div className="wt-field-group">
          <label className="wt-label">ETÀ</label>
          <select
            value={age}
            onChange={e => handleAgeChange(+e.target.value)}
            className="wt-select"
            style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(0,212,255,0.3)", background: "#1a1a1a", color: "#00d4ff", fontSize: 16, appearance: "auto", fontWeight: 700, fontFamily: "'Barlow Condensed',sans-serif" }}
          >
            {AGE_OPTIONS.map(a => (
              <option key={a} value={a}>{a} anni</option>
            ))}
          </select>
          <div className="wt-age-hint">
            {age < 18 ? "👶 Giovane atleta" : age <= 35 ? "💪 Adulto" : age <= 50 ? "🏃 Maturo" : age <= 65 ? "🧔 Senior" : "🧓 Over 65"}
          </div>
        </div>

        {/* Gender */}
        <div className="wt-field-group">
          <label className="wt-label">SESSO</label>
          <div className="wt-seg">
            {(["m","f","altro"] as Gender[]).map(g => (
              <button key={g} className={`wt-seg-btn${gender===g?" active":""}`} onClick={() => setGender(g)}>
                {g==="m"?"♂ Uomo":g==="f"?"♀ Donna":"⚡ Altro"}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty */}
        <div className="wt-field-group">
          <label className="wt-label">LIVELLO</label>
          <div className="wt-diff-grid">
            {(["facile","normale","esperto"] as Difficulty[]).map(d => (
              <button key={d} className={`wt-diff-btn${difficulty===d?" active":""}`} onClick={() => setDifficulty(d)}>
                <span className="wt-diff-icon">{DIFF_META[d].icon}</span>
                <span className="wt-diff-label">{DIFF_META[d].label}</span>
                <span className="wt-diff-sub">{d==="facile"?"Principiante":d==="normale"?"Intermedio":"Avanzato"}</span>
              </button>
            ))}
          </div>
        </div>

        {/* TIME AVAILABLE — NEW */}
        <div className="wt-field-group">
          <label className="wt-label">⏱ TEMPO DISPONIBILE</label>
          <div className="wt-time-grid">
            {TIME_OPTIONS.map(t => (
              <button key={t} className={`wt-time-btn${timeAvailable===t?" active":""}`}
                onClick={() => setTimeAvailable(t)}>
                {t}<span>min</span>
              </button>
            ))}
          </div>
          <div className="wt-time-hint">
            {timeAvailable <= 20
              ? "⚡ Allenamento rapido e intenso"
              : timeAvailable <= 40
                ? "🎯 Sessione equilibrata"
                : timeAvailable <= 60
                  ? "💪 Allenamento completo"
                  : "🔥 Sessione approfondita con extra volume"}
          </div>
        </div>

        <button className="wt-cta" onClick={() => onSubmit({ age, gender, difficulty, timeAvailable })}>
          INIZIA →
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKOUT TYPE GRID
// ─────────────────────────────────────────────────────────────────────────────
function WorkoutTypeGrid({ profile, onSelect }: { profile: UserProfile; onSelect: (t: WorkoutType) => void }) {
  return (
    <div className="wt-type-section">
      <div className="wt-section-header">
        <div className="wt-section-title">SCEGLI LA SCHEDA</div>
        <div className="wt-section-sub">
          {profile.age} anni · {DIFF_META[profile.difficulty].label} · ⏱ {profile.timeAvailable} min disponibili
        </div>
      </div>
      <div className="wt-type-grid">
        {(Object.entries(TYPE_META) as [WorkoutType, typeof TYPE_META[WorkoutType]][]).map(([type, meta]) => (
          <button key={type} className="wt-type-card"
            style={{ "--accent": meta.color } as React.CSSProperties}
            onClick={() => onSelect(type)}>
            <span className="wt-type-icon">{meta.icon}</span>
            <span className="wt-type-label">{meta.label}</span>
            <span className="wt-type-desc">{meta.desc}</span>
            <span className="wt-type-arrow">→</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXERCISE CARD (with muscle figure)
// ─────────────────────────────────────────────────────────────────────────────
function ExerciseCard({ ex, index, isActive, onComplete, accentColor }: {
  ex: Exercise; index: number; isActive: boolean;
  onComplete: () => void; accentColor: string;
}) {
  const [done, setDone] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleDone = () => { setDone(true); onComplete(); };

  return (
    <div className={`wt-ex-card${isActive?" active":""}${done?" done":""}`}>
      <div className="wt-ex-num">{String(index+1).padStart(2,"0")}</div>

      {/* Muscle figure */}
      <div className="wt-ex-figure" onClick={() => setExpanded(e => !e)}>
        <MuscleFigure muscles={ex.muscleMap} accent={accentColor} size={58} />
      </div>

      <div className="wt-ex-body">
        <div className="wt-ex-name">{ex.nameIt}</div>
        <div className="wt-ex-muscle">{ex.muscle.join(" · ")}</div>
        <div className="wt-ex-stats">
          <span className="wt-stat-pill">🔄 {ex.sets} serie</span>
          <span className="wt-stat-pill">{ex.reps ? `✕ ${ex.reps}` : `⏱ ${ex.duration}s`}</span>
          <span className="wt-stat-pill">⏸ {ex.rest}s</span>
          <span className="wt-stat-pill wt-equip">🏋️ {ex.equipment}</span>
        </div>
        {expanded && <div className="wt-ex-tips">💡 {ex.tips}</div>}
        {!expanded && <div className="wt-ex-tips-mini" onClick={() => setExpanded(true)}>💡 {ex.tips.slice(0,42)}…</div>}
      </div>

      {isActive && !done && (
        <button className="wt-ex-done" style={{ background: accentColor }} onClick={handleDone}>✓</button>
      )}
      {done && <div className="wt-ex-check" style={{ color: accentColor }}>✓</div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCHEDA PREVIEW
// ─────────────────────────────────────────────────────────────────────────────
function SchedaPreview({ scheda, onStart, onBack, favorites, onToggleFav }: {
  scheda: WorkoutScheda; onStart: () => void; onBack: () => void;
  favorites: WorkoutFavorite[];
  onToggleFav: (s: WorkoutScheda) => void;
}) {
  const meta   = TYPE_META[scheda.type];
  const isFav  = favorites.some(f => f.id === scheda.id);

  return (
    <div className="wt-scheda-wrap">
      <div className="wt-scheda-hero" style={{ "--accent": meta.color } as React.CSSProperties}>
        <div className="wt-hero-toprow">
          <button className="wt-back-btn" onClick={onBack}>← Indietro</button>
          <button
            className={`wt-fav-btn${isFav ? " saved" : ""}`}
            onClick={() => onToggleFav(scheda)}
            title={isFav ? "Rimuovi dai preferiti" : "Salva nei preferiti"}
          >
            {isFav ? "★ SALVATA" : "☆ SALVA"}
          </button>
        </div>
        <div className="wt-hero-icon">{meta.icon}</div>
        <div className="wt-hero-title">{scheda.title}</div>
        <div className="wt-hero-meta">
          <span>⏱ ~{scheda.totalMinutes} min</span>
          <span>🔥 ~{scheda.totalCalories} kcal</span>
          <span>💪 {scheda.exercises.length} esercizi</span>
          <span>📅 {scheda.profile.timeAvailable} min disponibili</span>
        </div>
        <div className="wt-hero-note">{scheda.note}</div>
      </div>

      <div className="wt-scheda-block">
        <div className="wt-block-title">🔥 RISCALDAMENTO</div>
        {scheda.warmup.map((w,i) => <div key={i} className="wt-block-item">• {w}</div>)}
      </div>

      {/* EXERCISES WITH FIGURES */}
      <div className="wt-scheda-block">
        <div className="wt-block-title">💪 ESERCIZI — MUSCOLI COINVOLTI</div>
        {scheda.exercises.map((ex, i) => (
          <div key={i} className="wt-preview-ex">
            {/* Muscle figure in preview */}
            <div className="wt-preview-figure">
              <MuscleFigure muscles={ex.muscleMap} accent={meta.color} size={52} />
            </div>
            <div className="wt-preview-ex-num">{i+1}</div>
            <div className="wt-preview-ex-info">
              <div className="wt-preview-ex-name">{ex.nameIt}</div>
              <div className="wt-preview-ex-detail">
                {ex.sets} serie × {ex.reps ?? `${ex.duration}s`} — {ex.rest}s riposo
              </div>
              <div className="wt-preview-ex-muscles">{ex.muscle.join(", ")}</div>
              <div className="wt-preview-ex-tip">💡 {ex.tips}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="wt-scheda-block">
        <div className="wt-block-title">🌊 DEFATICAMENTO</div>
        {scheda.cooldown.map((c,i) => <div key={i} className="wt-block-item">• {c}</div>)}
      </div>

      <div className="wt-scheda-footer">
        <button className="wt-cta wt-cta-full" onClick={onStart}>🚀 INIZIA ALLENAMENTO</button>
        <button className="wt-regen" onClick={onBack}>↺ Genera altra scheda</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ACTIVE WORKOUT
// ─────────────────────────────────────────────────────────────────────────────
function ActiveWorkout({ scheda, onFinish, onSaveHistory }: {
  scheda: WorkoutScheda;
  onFinish: () => void;
  onSaveHistory: (entry: WorkoutHistoryEntry) => void;
}) {
  const [phase,       setPhase]       = useState<"warmup"|"workout"|"cooldown"|"done">("warmup");
  const [currentEx,   setCurrentEx]   = useState(0);
  const [completed,   setCompleted]   = useState<Set<number>>(new Set());
  const [restTimer,   setRestTimer]   = useState<number|null>(null);
  const [restActive,  setRestActive]  = useState(false);
  const [historySaved, setHistorySaved] = useState(false);
  const timer    = useTimer();
  const restRef  = useRef<ReturnType<typeof setInterval>|null>(null);
  const meta     = TYPE_META[scheda.type];
  const savedRef = useRef(false);

  useEffect(() => { timer.start(); }, []); // eslint-disable-line

  const startRest = (seconds: number) => {
    setRestTimer(seconds);
    setRestActive(true);
    restRef.current = setInterval(() => {
      setRestTimer(t => {
        if (t === null || t <= 1) {
          clearInterval(restRef.current!);
          setRestActive(false);
          return null;
        }
        return t - 1;
      });
    }, 1000);
  };

  const handleComplete = useCallback((idx: number) => {
    const next = new Set(completed);
    next.add(idx);
    setCompleted(next);
    const nextIdx = scheda.exercises.findIndex((_, i) => !next.has(i) && i > idx);
    if (nextIdx >= 0) {
      startRest(scheda.exercises[idx].rest);
      setCurrentEx(nextIdx);
    } else if (next.size === scheda.exercises.length) {
      setPhase("cooldown");
    }
  }, [completed, scheda.exercises]);

  const progress = Math.round((completed.size / scheda.exercises.length) * 100);
  const timeLeft = scheda.profile.timeAvailable * 60 - timer.elapsed;

  return (
    <div className="wt-active-wrap">
      <div className="wt-active-header" style={{ "--accent": meta.color } as React.CSSProperties}>
        <div className="wt-active-title">
          <span>{meta.icon}</span>
          {scheda.title}
        </div>
        <div className="wt-active-timers">
          <div className="wt-active-timer">{timer.fmt(timer.elapsed)}</div>
          {timeLeft > 0 && (
            <div className="wt-time-remaining" style={{ color: timeLeft < 120 ? "#ef4444" : "#888" }}>
              -{timer.fmt(Math.abs(timeLeft))}
            </div>
          )}
        </div>
      </div>

      {/* Progress */}
      <div className="wt-progress-bar">
        <div className="wt-progress-fill" style={{ width:`${progress}%`, background: meta.color }} />
        <span className="wt-progress-label">{progress}%</span>
      </div>

      {/* Rest overlay */}
      {restActive && restTimer !== null && (
        <div className="wt-rest-overlay">
          <div className="wt-rest-box">
            <div className="wt-rest-label">RIPOSO</div>
            <div className="wt-rest-timer" style={{ color: meta.color }}>{restTimer}</div>
            <div className="wt-rest-sub">secondi</div>
            <button className="wt-skip-rest" onClick={() => {
              if (restRef.current) clearInterval(restRef.current);
              setRestActive(false); setRestTimer(null);
            }}>SALTA ↦</button>
          </div>
        </div>
      )}

      {/* Phase tabs */}
      <div className="wt-phase-tabs">
        {(["warmup","workout","cooldown"] as const).map(p => (
          <button key={p} className={`wt-phase-tab${phase===p?" active":""}`} onClick={() => setPhase(p)}>
            {p==="warmup"?"🔥 Riscald.":p==="workout"?"💪 Allenamento":"🌊 Defatic."}
          </button>
        ))}
      </div>

      <div className="wt-active-content">
        {phase === "warmup" && (
          <div className="wt-phase-section">
            <div className="wt-phase-title">🔥 RISCALDAMENTO</div>
            {scheda.warmup.map((w,i) => (
              <div key={i} className="wt-warmup-item">
                <span className="wt-warmup-num">{i+1}</span><span>{w}</span>
              </div>
            ))}
            <button className="wt-cta" style={{ marginTop:"20px" }} onClick={() => setPhase("workout")}>
              INIZIA ALLENAMENTO →
            </button>
          </div>
        )}

        {phase === "workout" && (
          <div className="wt-ex-list">
            {scheda.exercises.map((ex, i) => (
              <ExerciseCard key={ex.id+i} ex={ex} index={i}
                isActive={i === currentEx && !completed.has(i)}
                onComplete={() => handleComplete(i)}
                accentColor={meta.color}
              />
            ))}
            {completed.size === scheda.exercises.length && (
              <button className="wt-cta" onClick={() => setPhase("cooldown")}>DEFATICAMENTO →</button>
            )}
          </div>
        )}

        {phase === "cooldown" && (
          <div className="wt-phase-section">
            <div className="wt-phase-title">🌊 DEFATICAMENTO</div>
            {scheda.cooldown.map((c,i) => (
              <div key={i} className="wt-warmup-item">
                <span className="wt-warmup-num">{i+1}</span><span>{c}</span>
              </div>
            ))}
            <button className="wt-cta" style={{ marginTop:"20px" }} onClick={() => {
              timer.pause();
              // Auto-save history once
              if (!savedRef.current) {
                savedRef.current = true;
                const entry: WorkoutHistoryEntry = {
                  id:             `h_${Date.now()}`,
                  schedaId:       scheda.id,
                  title:          scheda.title,
                  type:           scheda.type,
                  difficulty:     scheda.difficulty,
                  completedAt:    new Date().toISOString(),
                  durationSec:    timer.elapsed,
                  exercisesDone:  completed.size,
                  exercisesTotal: scheda.exercises.length,
                  kcal:           scheda.totalCalories,
                  profile:        scheda.profile,
                };
                onSaveHistory(entry);
                setHistorySaved(true);
              }
              setPhase("done");
            }}>
              ALLENAMENTO COMPLETATO ✓
            </button>
          </div>
        )}

        {phase === "done" && (
          <div className="wt-done-screen">
            <div className="wt-done-icon" style={{ color: meta.color }}>✦</div>
            <div className="wt-done-title">OTTIMO LAVORO!</div>
            {historySaved && (
              <div className="wt-done-saved-badge">
                📋 Allenamento salvato nello storico
              </div>
            )}
            <div className="wt-done-stats">
              <div className="wt-done-stat">
                <span className="wt-done-val" style={{color:meta.color}}>{timer.fmt(timer.elapsed)}</span>
                <span className="wt-done-key">durata</span>
              </div>
              <div className="wt-done-stat">
                <span className="wt-done-val" style={{color:meta.color}}>{completed.size}</span>
                <span className="wt-done-key">esercizi</span>
              </div>
              <div className="wt-done-stat">
                <span className="wt-done-val" style={{color:meta.color}}>~{scheda.totalCalories}</span>
                <span className="wt-done-key">kcal</span>
              </div>
            </div>
            <button className="wt-cta" onClick={onFinish}>NUOVA SCHEDA →</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FAVORITES VIEW
// ─────────────────────────────────────────────────────────────────────────────
function FavoritiView({ favorites, onDelete, onLoad, onBack }: {
  favorites: WorkoutFavorite[];
  onDelete:  (id: string) => void;
  onLoad:    (s: WorkoutScheda) => void;
  onBack:    () => void;
}) {
  return (
    <div className="wt-library-wrap">
      <div className="wt-library-header">
        <button className="wt-back-btn" onClick={onBack}>← Indietro</button>
        <div className="wt-library-title">★ PREFERITI</div>
        <div className="wt-library-sub">{favorites.length} schede salvate</div>
      </div>

      {favorites.length === 0 ? (
        <div className="wt-empty">
          <div className="wt-empty-icon">☆</div>
          <div className="wt-empty-text">Nessuna scheda salvata</div>
          <div className="wt-empty-sub">Premi ☆ SALVA nell'anteprima scheda per aggiungerla qui</div>
        </div>
      ) : (
        <div className="wt-fav-list">
          {favorites.map(fav => {
            const meta = TYPE_META[fav.scheda.type];
            return (
              <div key={fav.id} className="wt-fav-card" style={{ "--accent": meta.color } as React.CSSProperties}>
                <div className="wt-fav-left">
                  <div className="wt-fav-icon">{meta.icon}</div>
                  <div className="wt-fav-info">
                    <div className="wt-fav-title">{fav.scheda.title}</div>
                    <div className="wt-fav-meta">
                      <span>⏱ ~{fav.scheda.totalMinutes} min</span>
                      <span>🔥 ~{fav.scheda.totalCalories} kcal</span>
                      <span>💪 {fav.scheda.exercises.length} esercizi</span>
                    </div>
                    <div className="wt-fav-date">
                      Salvata il {new Date(fav.savedAt).toLocaleDateString("it-IT")}
                    </div>
                  </div>
                </div>
                <div className="wt-fav-actions">
                  <button className="wt-fav-load" onClick={() => onLoad(fav.scheda)}>▶ AVVIA</button>
                  <button className="wt-fav-del" onClick={() => {
                    if (window.confirm(`Rimuovere "${fav.scheda.title}" dai preferiti?`)) onDelete(fav.id);
                  }} title="Rimuovi dai preferiti">🗑</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HISTORY VIEW
// ─────────────────────────────────────────────────────────────────────────────
function StoricoView({ history, onDelete, onClearAll, onBack }: {
  history:    WorkoutHistoryEntry[];
  onDelete:   (id: string) => void;
  onClearAll: () => void;
  onBack:     () => void;
}) {
  const fmt = (s: number) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const totalKcal = history.reduce((s, e) => s + e.kcal, 0);
  const totalMin  = history.reduce((s, e) => s + Math.round(e.durationSec / 60), 0);

  return (
    <div className="wt-library-wrap">
      <div className="wt-library-header">
        <button className="wt-back-btn" onClick={onBack}>← Indietro</button>
        <div className="wt-library-title">📋 STORICO</div>
        <div className="wt-library-sub">{history.length} allenamenti completati</div>
      </div>

      {/* Summary bar */}
      {history.length > 0 && (
        <div className="wt-hist-summary">
          <div className="wt-hist-sum-item">
            <span className="wt-hist-sum-val">{history.length}</span>
            <span className="wt-hist-sum-key">sessioni</span>
          </div>
          <div className="wt-hist-sum-item">
            <span className="wt-hist-sum-val">{totalMin}</span>
            <span className="wt-hist-sum-key">minuti totali</span>
          </div>
          <div className="wt-hist-sum-item">
            <span className="wt-hist-sum-val">{totalKcal}</span>
            <span className="wt-hist-sum-key">kcal totali</span>
          </div>
          <button className="wt-clear-all"
            onClick={() => { if (window.confirm("Cancellare tutto lo storico?")) onClearAll(); }}>
            🗑 SVUOTA
          </button>
        </div>
      )}

      {history.length === 0 ? (
        <div className="wt-empty">
          <div className="wt-empty-icon">📋</div>
          <div className="wt-empty-text">Nessun allenamento registrato</div>
          <div className="wt-empty-sub">Completa un allenamento per vederlo qui automaticamente</div>
        </div>
      ) : (
        <div className="wt-hist-list">
          {[...history].reverse().map(entry => {
            const meta = TYPE_META[entry.type];
            const date = new Date(entry.completedAt);
            const pct  = Math.round((entry.exercisesDone / entry.exercisesTotal) * 100);
            return (
              <div key={entry.id} className="wt-hist-card" style={{ "--accent": meta.color } as React.CSSProperties}>
                <div className="wt-hist-accent-bar" />
                <div className="wt-hist-main">
                  <div className="wt-hist-top">
                    <div className="wt-hist-titlerow">
                      <span className="wt-hist-icon">{meta.icon}</span>
                      <span className="wt-hist-title">{entry.title}</span>
                    </div>
                    <button className="wt-hist-del"
                      onClick={() => { if (window.confirm("Eliminare questo allenamento dallo storico?")) onDelete(entry.id); }}
                      title="Elimina">
                      🗑
                    </button>
                  </div>
                  <div className="wt-hist-meta">
                    <span className="wt-hist-pill" style={{ borderColor: meta.color, color: meta.color }}>
                      {DIFF_META[entry.difficulty].label}
                    </span>
                    <span>⏱ {fmt(entry.durationSec)}</span>
                    <span>🔥 {entry.kcal} kcal</span>
                    <span>💪 {entry.exercisesDone}/{entry.exercisesTotal} esercizi</span>
                  </div>
                  <div className="wt-hist-bottom">
                    <div className="wt-hist-pct-bar">
                      <div className="wt-hist-pct-fill" style={{ width:`${pct}%`, background: meta.color }} />
                    </div>
                    <div className="wt-hist-date">
                      {date.toLocaleDateString("it-IT", { weekday:"short", day:"numeric", month:"short" })}
                      {" — "}
                      {date.toLocaleTimeString("it-IT", { hour:"2-digit", minute:"2-digit" })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
type View = "profile" | "types" | "preview" | "active" | "favoriti" | "storico";

export default function WorkoutPlanner() {
  const [view,      setView]      = useState<View>("profile");
  const [profile,   setProfile]   = useState<UserProfile | null>(null);
  const [selType,   setSelType]   = useState<WorkoutType | null>(null);
  const [scheda,    setScheda]    = useState<WorkoutScheda | null>(null);
  const [favorites, setFavorites] = useState<WorkoutFavorite[]>(loadFavorites);
  const [history,   setHistory]   = useState<WorkoutHistoryEntry[]>(loadHistory);

  // Persist on change
  useEffect(() => saveFavorites(favorites), [favorites]);
  useEffect(() => saveHistory(history),     [history]);

  const handleProfile = (p: UserProfile) => { setProfile(p); setView("types"); };
  const handleType    = (t: WorkoutType)  => {
    setSelType(t);
    setScheda(generateWorkout(t, profile!));
    setView("preview");
  };

  const handleToggleFav = (s: WorkoutScheda) => {
    const existingIdx = favorites.findIndex(f => f.id === s.id);
    if (existingIdx >= 0) {
      setFavorites(f => f.filter((_, i) => i !== existingIdx));
    } else {
      const fav: WorkoutFavorite = {
        id:      s.id,
        scheda:  s,
        savedAt: new Date().toISOString(),
      };
      setFavorites(f => [fav, ...f]);
    }
  };

  const handleSaveHistory = (entry: WorkoutHistoryEntry) => {
    setHistory(h => [entry, ...h]);
  };

  const handleDeleteFav  = (id: string) => setFavorites(f => f.filter(x => x.id !== id));
  const handleDeleteHist = (id: string) => setHistory(h => h.filter(x => x.id !== id));
  const handleClearHist  = () => setHistory([]);

  const handleLoadFav = (s: WorkoutScheda) => {
    setScheda(s);
    setView("active");
  };

  const prevView = useRef<View>("types");
  const goBack   = () => setView(prevView.current);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,300;0,600;0,800;0,900;1,700&family=Barlow:wght@300;400;500;600&display=swap');
        *, *::before, *::after { box-sizing:border-box; margin:0; padding:0 }

        .wt-app {
          min-height:100vh; background:#0a0a0a;
          background-image: radial-gradient(ellipse at 80% 0%, rgba(0,255,135,.04) 0%, transparent 50%),
                            radial-gradient(ellipse at 20% 100%, rgba(0,212,255,.03) 0%, transparent 50%);
          color:#f0f0f0; font-family:'Barlow',sans-serif; overflow-x:hidden;
        }
        .wt-nav {
          display:flex; align-items:center; justify-content:space-between;
          padding:14px 20px; border-bottom:1px solid #222;
          max-width:700px; margin:0 auto; gap:8px;
        }
        .wt-logo { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:900; letter-spacing:3px; color:#00ff87; flex-shrink:0 }
        .wt-nav-right { display:flex; align-items:center; gap:6px; flex-wrap:wrap; justify-content:flex-end }
        .wt-nav-profile { font-size:12px; color:#888; letter-spacing:1px; }
        .wt-nav-change  { margin-left:8px; color:#00ff87; cursor:pointer; }
        .wt-nav-icon-btn {
          background:transparent; border:1px solid #333; color:#888;
          font-family:'Barlow Condensed',sans-serif; font-size:11px; font-weight:600;
          letter-spacing:2px; padding:5px 10px; cursor:pointer; transition:all .15s;
          display:flex; align-items:center; gap:5px; white-space:nowrap;
        }
        .wt-nav-icon-btn:hover { border-color:#f0f0f0; color:#f0f0f0 }
        .wt-nav-icon-btn.has-items { border-color:#00ff87; color:#00ff87 }
        .wt-nav-icon-btn .badge {
          background:#00ff87; color:#000; font-size:9px; font-weight:900;
          border-radius:2px; padding:1px 4px; min-width:16px; text-align:center;
        }

        /* Profile */
        .wt-profile-wrap { max-width:460px; margin:0 auto; padding:30px 20px 40px; }
        .wt-profile-card {
          background:#111; border:1px solid #222; padding:28px 24px;
          clip-path:polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%);
        }
        .wt-profile-title { font-family:'Barlow Condensed',sans-serif; font-size:30px; font-weight:900; letter-spacing:4px; color:#00ff87; margin-bottom:4px }
        .wt-profile-sub   { font-size:13px; color:#888; margin-bottom:28px }
        .wt-field-group   { margin-bottom:24px }
        .wt-label { display:block; font-family:'Barlow Condensed',sans-serif; font-size:12px; font-weight:600; letter-spacing:3px; color:#888; text-transform:uppercase; margin-bottom:10px }
        .wt-age-row { display:flex; align-items:center; gap:16px }
        .wt-slider { flex:1; -webkit-appearance:none; height:3px; background:#333; outline:none; border-radius:2px }
        .wt-slider::-webkit-slider-thumb { -webkit-appearance:none; width:18px; height:18px; background:#00ff87; border-radius:50%; cursor:pointer; box-shadow:0 0 10px rgba(0,255,135,.5) }
        .wt-age-val { font-family:'Barlow Condensed',sans-serif; font-size:28px; font-weight:700; color:#00ff87; min-width:70px; text-align:right }
        .wt-age-val span { font-size:13px; color:#888; margin-left:2px }
        .wt-age-hint { font-size:12px; color:#888; margin-top:6px }

        .wt-seg { display:flex; border:1px solid #333; overflow:hidden }
        .wt-seg-btn { flex:1; background:transparent; border:none; border-right:1px solid #333; color:#888; font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:600; letter-spacing:1px; padding:10px 8px; cursor:pointer; transition:all .15s; text-transform:uppercase }
        .wt-seg-btn:last-child { border-right:none }
        .wt-seg-btn.active { background:rgba(0,255,135,.1); color:#00ff87 }
        .wt-seg-btn:hover:not(.active) { background:rgba(255,255,255,.04); color:#f0f0f0 }

        .wt-diff-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:8px }
        .wt-diff-btn { background:#1a1a1a; border:1px solid #222; padding:14px 8px; cursor:pointer; transition:all .15s; display:flex; flex-direction:column; align-items:center; gap:4px; color:#888; clip-path:polygon(0 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%) }
        .wt-diff-btn.active { border-color:#00ff87; background:rgba(0,255,135,.07); color:#00ff87 }
        .wt-diff-btn:hover:not(.active) { border-color:#333; color:#f0f0f0 }
        .wt-diff-icon  { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:900 }
        .wt-diff-label { font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:700; letter-spacing:2px }
        .wt-diff-sub   { font-size:10px; letter-spacing:.5px }

        /* TIME GRID */
        .wt-time-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-bottom:8px }
        @media(min-width:380px) { .wt-time-grid { grid-template-columns:repeat(6,1fr) } }
        .wt-time-btn { background:#1a1a1a; border:1px solid #222; padding:6px 2px; cursor:pointer; transition:all .15s; display:flex; flex-direction:column; align-items:center; gap:1px; color:#888; font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700; clip-path:polygon(0 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%) }
        .wt-time-btn span { font-size:8px; letter-spacing:1px; font-weight:400 }
        .wt-time-btn.active { border-color:#00d4ff; background:rgba(0,212,255,.1); color:#00d4ff }
        .wt-time-btn:hover:not(.active) { border-color:#333; color:#f0f0f0 }
        .wt-time-hint { font-size:12px; color:#888; letter-spacing:.5px; margin-top:4px }

        .wt-cta { width:100%; background:#00ff87; border:none; color:#000; font-family:'Barlow Condensed',sans-serif; font-size:18px; font-weight:900; letter-spacing:4px; text-transform:uppercase; padding:16px; cursor:pointer; transition:all .15s; clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%); margin-top:10px }
        .wt-cta:hover { background:#33ffaa; box-shadow:0 0 30px rgba(0,255,135,.4) }
        .wt-cta-full  { clip-path:none }

        /* Type grid */
        .wt-type-section { max-width:700px; margin:0 auto; padding:24px 16px 40px }
        .wt-section-header { margin-bottom:20px }
        .wt-section-title { font-family:'Barlow Condensed',sans-serif; font-size:32px; font-weight:900; letter-spacing:4px }
        .wt-section-sub   { font-size:13px; color:#888; margin-top:2px; letter-spacing:1px }
        .wt-type-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:10px }
        .wt-type-card { background:#111; border:1px solid #222; padding:18px 16px; cursor:pointer; transition:all .2s; display:grid; grid-template-areas:"icon label arrow" "icon desc arrow"; grid-template-columns:40px 1fr 24px; align-items:center; gap:2px 12px; text-align:left; color:#f0f0f0; clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%); position:relative; overflow:hidden }
        .wt-type-card::before { content:''; position:absolute; left:0; top:0; bottom:0; width:3px; background:var(--accent,#00ff87); opacity:0; transition:opacity .2s }
        .wt-type-card:hover { border-color:var(--accent,#00ff87); background:#1a1a1a }
        .wt-type-card:hover::before { opacity:1 }
        .wt-type-card:hover .wt-type-arrow { color:var(--accent,#00ff87) }
        .wt-type-icon  { grid-area:icon; font-size:24px; text-align:center }
        .wt-type-label { grid-area:label; font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700; letter-spacing:1px; text-transform:uppercase }
        .wt-type-desc  { grid-area:desc; font-size:11px; color:#888; line-height:1.3 }
        .wt-type-arrow { grid-area:arrow; font-size:16px; color:#444; transition:color .2s }

        /* Scheda preview */
        .wt-scheda-wrap { max-width:700px; margin:0 auto; padding:0 0 40px }
        .wt-scheda-hero { background:#111; border-bottom:3px solid var(--accent,#00ff87); padding:20px 20px 20px; position:relative }
        .wt-hero-toprow { display:flex; justify-content:space-between; align-items:center; margin-bottom:14px }
        .wt-back-btn { background:transparent; border:1px solid #333; color:#888; font-family:'Barlow Condensed',sans-serif; font-size:13px; letter-spacing:1px; padding:6px 14px; cursor:pointer; transition:all .15s }
        .wt-back-btn:hover { color:#f0f0f0; border-color:#f0f0f0 }

        /* Favorite star button */
        .wt-fav-btn { font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:700; letter-spacing:2px; padding:7px 16px; cursor:pointer; transition:all .2s; border:1px solid #555; color:#888; background:transparent }
        .wt-fav-btn:hover { border-color:#fbbf24; color:#fbbf24 }
        .wt-fav-btn.saved { border-color:#fbbf24; color:#fbbf24; background:rgba(251,191,36,.1); box-shadow:0 0 16px rgba(251,191,36,.25); animation:favPop .3s ease }
        @keyframes favPop { 0%{transform:scale(1)}50%{transform:scale(1.08)}100%{transform:scale(1)} }

        .wt-hero-icon  { font-size:40px; margin-bottom:8px }
        .wt-hero-title { font-family:'Barlow Condensed',sans-serif; font-size:28px; font-weight:900; letter-spacing:3px; color:var(--accent,#00ff87); text-transform:uppercase; margin-bottom:10px }
        .wt-hero-meta  { display:flex; gap:16px; flex-wrap:wrap; font-size:13px; color:#888; margin-bottom:10px }
        .wt-hero-note  { font-size:12px; color:#888; border-left:2px solid var(--accent,#00ff87); padding-left:10px; margin-top:8px; line-height:1.5 }
        .wt-scheda-block { padding:20px 20px 0 }
        .wt-block-title { font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:700; letter-spacing:3px; color:#888; text-transform:uppercase; margin-bottom:12px; padding-bottom:8px; border-bottom:1px solid #222 }
        .wt-block-item  { font-size:14px; color:#888; padding:5px 0; border-bottom:1px solid rgba(255,255,255,.03) }

        .wt-preview-ex { display:flex; gap:10px; align-items:flex-start; padding:14px 0; border-bottom:1px solid #1a1a1a }
        .wt-preview-figure { flex-shrink:0; width:56px; display:flex; justify-content:center }
        .wt-preview-ex-num  { font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:700; color:#00ff87; min-width:24px; line-height:1; padding-top:2px; flex-shrink:0 }
        .wt-preview-ex-info { flex:1; min-width:0 }
        .wt-preview-ex-name { font-family:'Barlow Condensed',sans-serif; font-size:17px; font-weight:700; letter-spacing:.5px; margin-bottom:2px }
        .wt-preview-ex-detail { font-size:12px; color:#888; margin-bottom:2px }
        .wt-preview-ex-muscles { font-size:11px; color:#555; margin-bottom:4px }
        .wt-preview-ex-tip { font-size:11px; color:#666; font-style:italic; line-height:1.4 }

        .wt-scheda-footer { padding:20px; display:flex; flex-direction:column; gap:10px }
        .wt-regen { background:transparent; border:1px solid #333; color:#888; font-family:'Barlow Condensed',sans-serif; font-size:14px; font-weight:600; letter-spacing:2px; padding:12px; cursor:pointer; transition:all .15s; text-align:center }
        .wt-regen:hover { border-color:#f0f0f0; color:#f0f0f0 }

        /* Active workout */
        .wt-active-wrap { max-width:700px; margin:0 auto; min-height:100vh; position:relative }
        .wt-active-header { background:#111; padding:14px 20px; display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid var(--accent,#00ff87); position:sticky; top:0; z-index:50 }
        .wt-active-title  { font-family:'Barlow Condensed',sans-serif; font-size:18px; font-weight:700; letter-spacing:2px; text-transform:uppercase; display:flex; align-items:center; gap:10px }
        .wt-active-timers { display:flex; flex-direction:column; align-items:flex-end }
        .wt-active-timer  { font-family:'Barlow Condensed',sans-serif; font-size:26px; font-weight:700; color:var(--accent,#00ff87); letter-spacing:3px }
        .wt-time-remaining{ font-family:'Barlow Condensed',sans-serif; font-size:13px; letter-spacing:2px; margin-top:-2px }
        .wt-progress-bar  { height:4px; background:#222; position:relative }
        .wt-progress-fill { height:100%; transition:width .5s ease }
        .wt-progress-label{ position:absolute; right:12px; top:6px; font-size:10px; color:#888; letter-spacing:1px }

        /* Rest overlay */
        .wt-rest-overlay { position:fixed; inset:0; background:rgba(0,0,0,.93); z-index:200; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(6px); animation:fadeIn .2s ease }
        @keyframes fadeIn { from{opacity:0} }
        .wt-rest-box { text-align:center }
        .wt-rest-label { font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700; letter-spacing:6px; color:#888; margin-bottom:12px }
        .wt-rest-timer { font-family:'Barlow Condensed',sans-serif; font-size:110px; font-weight:900; line-height:1; letter-spacing:-4px; animation:timerPulse 1s ease-in-out infinite }
        @keyframes timerPulse { 0%,100%{opacity:1}50%{opacity:.7} }
        .wt-rest-sub { font-family:'Barlow Condensed',sans-serif; font-size:18px; letter-spacing:4px; color:#888; margin-bottom:24px }
        .wt-skip-rest { background:transparent; border:1px solid #333; color:#888; font-family:'Barlow Condensed',sans-serif; font-size:13px; letter-spacing:2px; padding:10px 24px; cursor:pointer; transition:all .15s }
        .wt-skip-rest:hover { border-color:#f0f0f0; color:#f0f0f0 }

        .wt-phase-tabs { display:flex; border-bottom:1px solid #222; padding:0 20px }
        .wt-phase-tab { background:transparent; border:none; border-bottom:2px solid transparent; color:#888; font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:600; letter-spacing:1px; padding:12px 16px; cursor:pointer; transition:all .15s; white-space:nowrap }
        .wt-phase-tab.active { color:#00ff87; border-bottom-color:#00ff87 }
        .wt-phase-tab:hover:not(.active) { color:#f0f0f0 }
        .wt-active-content { padding:20px }
        .wt-phase-title { font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:700; letter-spacing:3px; color:#f0f0f0; margin-bottom:16px; text-transform:uppercase }
        .wt-warmup-item { display:flex; gap:12px; align-items:baseline; padding:10px 0; border-bottom:1px solid #222; font-size:14px; color:#888 }
        .wt-warmup-num  { font-family:'Barlow Condensed',sans-serif; font-size:16px; font-weight:700; color:#00ff87; min-width:20px }

        /* Exercise cards */
        .wt-ex-list { display:flex; flex-direction:column; gap:10px }
        .wt-ex-card { background:#111; border:1px solid #222; padding:14px; display:flex; gap:10px; align-items:flex-start; transition:all .2s; position:relative; clip-path:polygon(0 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%) }
        .wt-ex-card.active { border-color:#00ff87; background:rgba(0,255,135,.04); box-shadow:0 0 20px rgba(0,255,135,.1) }
        .wt-ex-card.done   { opacity:.35; border-color:#222 }
        .wt-ex-num    { font-family:'Barlow Condensed',sans-serif; font-size:26px; font-weight:900; color:#333; min-width:32px; line-height:1; flex-shrink:0 }
        .wt-ex-card.active .wt-ex-num { color:#00ff87 }
        .wt-ex-figure { flex-shrink:0; width:60px; cursor:pointer; transition:transform .15s }
        .wt-ex-figure:hover { transform:scale(1.05) }
        .wt-ex-body   { flex:1; min-width:0 }
        .wt-ex-name   { font-family:'Barlow Condensed',sans-serif; font-size:19px; font-weight:700; letter-spacing:.5px; margin-bottom:2px }
        .wt-ex-muscle { font-size:11px; color:#888; margin-bottom:7px }
        .wt-ex-stats  { display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px }
        .wt-stat-pill { background:#1a1a1a; border:1px solid #222; font-size:11px; padding:3px 9px; color:#888; letter-spacing:.3px }
        .wt-equip     { color:#555 }
        .wt-ex-tips      { font-size:12px; color:#666; font-style:italic; line-height:1.4; margin-top:4px }
        .wt-ex-tips-mini { font-size:12px; color:#555; font-style:italic; cursor:pointer; margin-top:4px }
        .wt-ex-tips-mini:hover { color:#888 }
        .wt-ex-done  { border:none; color:#000; font-family:'Barlow Condensed',sans-serif; font-size:20px; font-weight:900; width:44px; height:44px; cursor:pointer; flex-shrink:0; transition:all .15s; clip-path:polygon(0 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%) }
        .wt-ex-done:hover { box-shadow:0 0 20px rgba(0,255,135,.4); filter:brightness(1.2) }
        .wt-ex-check { font-size:22px; font-weight:900; flex-shrink:0; opacity:.4 }

        /* Done screen */
        .wt-done-screen     { text-align:center; padding:40px 20px }
        .wt-done-icon       { font-size:80px; margin-bottom:16px; animation:wonPop .6s cubic-bezier(.34,1.56,.64,1) }
        @keyframes wonPop   { from{transform:scale(0);opacity:0} }
        .wt-done-title      { font-family:'Barlow Condensed',sans-serif; font-size:40px; font-weight:900; letter-spacing:6px; margin-bottom:16px }
        .wt-done-saved-badge{ background:rgba(0,255,135,.08); border:1px solid rgba(0,255,135,.3); color:#00ff87; font-size:12px; letter-spacing:1px; padding:8px 16px; margin-bottom:20px; display:inline-block; animation:badgeIn .4s .1s both ease }
        @keyframes badgeIn  { from{opacity:0;transform:translateY(-6px)} }
        .wt-done-stats      { display:flex; justify-content:center; gap:40px; margin-bottom:36px }
        .wt-done-stat       { display:flex; flex-direction:column; align-items:center; gap:4px }
        .wt-done-val        { font-family:'Barlow Condensed',sans-serif; font-size:36px; font-weight:900; letter-spacing:2px }
        .wt-done-key        { font-size:11px; color:#888; letter-spacing:2px; text-transform:uppercase }

        /* ── Favorites & History Library ── */
        .wt-library-wrap  { max-width:700px; margin:0 auto; padding:0 0 40px }
        .wt-library-header{ padding:20px 20px 16px; border-bottom:1px solid #222 }
        .wt-library-title { font-family:'Barlow Condensed',sans-serif; font-size:28px; font-weight:900; letter-spacing:4px; color:#00ff87; margin-top:12px }
        .wt-library-sub   { font-size:13px; color:#888; margin-top:4px; letter-spacing:1px }

        .wt-empty      { text-align:center; padding:60px 20px }
        .wt-empty-icon { font-size:48px; margin-bottom:12px; opacity:.3 }
        .wt-empty-text { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:700; letter-spacing:2px; color:#555; margin-bottom:8px }
        .wt-empty-sub  { font-size:13px; color:#444 }

        /* Favorites list */
        .wt-fav-list { padding:16px 20px; display:flex; flex-direction:column; gap:10px }
        .wt-fav-card { background:#111; border:1px solid #222; border-left:3px solid var(--accent,#00ff87); padding:16px; display:flex; justify-content:space-between; align-items:center; gap:12px; transition:background .15s }
        .wt-fav-card:hover { background:#161616 }
        .wt-fav-left { display:flex; gap:12px; align-items:flex-start; flex:1; min-width:0 }
        .wt-fav-icon { font-size:26px; flex-shrink:0; padding-top:2px }
        .wt-fav-info { flex:1; min-width:0 }
        .wt-fav-title{ font-family:'Barlow Condensed',sans-serif; font-size:18px; font-weight:700; letter-spacing:1px; color:var(--accent,#00ff87) }
        .wt-fav-meta { display:flex; gap:10px; flex-wrap:wrap; font-size:12px; color:#888; margin-top:4px }
        .wt-fav-date { font-size:11px; color:#444; margin-top:4px }
        .wt-fav-actions { display:flex; align-items:center; gap:8px; flex-shrink:0 }
        .wt-fav-load { background:var(--accent,#00ff87); border:none; color:#000; font-family:'Barlow Condensed',sans-serif; font-size:13px; font-weight:900; letter-spacing:2px; padding:8px 14px; cursor:pointer; transition:all .15s; clip-path:polygon(0 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%) }
        .wt-fav-load:hover { filter:brightness(1.15); box-shadow:0 0 14px rgba(0,255,135,.3) }
        .wt-fav-del  { background:transparent; border:1px solid #333; color:#555; font-size:15px; width:34px; height:34px; cursor:pointer; transition:all .15s; display:flex; align-items:center; justify-content:center }
        .wt-fav-del:hover { border-color:#ef4444; color:#ef4444 }

        /* History list */
        .wt-hist-summary { display:flex; align-items:center; gap:16px; padding:14px 20px; background:#111; border-bottom:1px solid #222; flex-wrap:wrap }
        .wt-hist-sum-item { display:flex; flex-direction:column; align-items:center; min-width:60px }
        .wt-hist-sum-val  { font-family:'Barlow Condensed',sans-serif; font-size:22px; font-weight:700; color:#00ff87 }
        .wt-hist-sum-key  { font-size:10px; color:#888; letter-spacing:1px }
        .wt-clear-all { margin-left:auto; background:transparent; border:1px solid #333; color:#555; font-family:'Barlow Condensed',sans-serif; font-size:11px; letter-spacing:2px; padding:6px 12px; cursor:pointer; transition:all .15s }
        .wt-clear-all:hover { border-color:#ef4444; color:#ef4444 }

        .wt-hist-list { padding:16px 20px; display:flex; flex-direction:column; gap:10px }
        .wt-hist-card { background:#111; border:1px solid #222; display:flex; overflow:hidden; transition:background .15s }
        .wt-hist-card:hover { background:#161616 }
        .wt-hist-accent-bar { width:3px; background:var(--accent,#00ff87); flex-shrink:0 }
        .wt-hist-main { flex:1; padding:14px 14px 12px; min-width:0 }
        .wt-hist-top  { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px }
        .wt-hist-titlerow { display:flex; align-items:center; gap:8px; flex:1; min-width:0 }
        .wt-hist-icon  { font-size:18px; flex-shrink:0 }
        .wt-hist-title { font-family:'Barlow Condensed',sans-serif; font-size:17px; font-weight:700; letter-spacing:.5px; color:#f0f0f0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
        .wt-hist-del   { background:transparent; border:1px solid #333; color:#555; font-size:13px; width:30px; height:30px; cursor:pointer; transition:all .15s; display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-left:8px }
        .wt-hist-del:hover { border-color:#ef4444; color:#ef4444 }
        .wt-hist-meta  { display:flex; gap:10px; flex-wrap:wrap; font-size:12px; color:#888; margin-bottom:10px; align-items:center }
        .wt-hist-pill  { border:1px solid; font-family:'Barlow Condensed',sans-serif; font-size:10px; font-weight:700; letter-spacing:2px; padding:2px 8px }
        .wt-hist-bottom { display:flex; flex-direction:column; gap:5px }
        .wt-hist-pct-bar  { height:2px; background:#222 }
        .wt-hist-pct-fill { height:100%; transition:width .5s ease }
        .wt-hist-date  { font-size:11px; color:#444; letter-spacing:.5px }

        ::-webkit-scrollbar { width:4px }
        ::-webkit-scrollbar-track { background:transparent }
        ::-webkit-scrollbar-thumb { background:#333 }
      `}</style>

      <div className="wt-app">
        {/* ── NAV ── */}
        <div className="wt-nav">
          <div className="wt-logo">⚡ TRAINR</div>
          <div className="wt-nav-right">
            {profile && view !== "profile" && (
              <div className="wt-nav-profile">
                {profile.age}a · {DIFF_META[profile.difficulty].label}
                <span className="wt-nav-change" onClick={() => { setView("profile"); setScheda(null); }}>CAMBIA</span>
              </div>
            )}
            <button
              className={`wt-nav-icon-btn${favorites.length > 0 ? " has-items" : ""}`}
              onClick={() => { prevView.current = view; setView("favoriti"); }}>
              ★ <span className="badge">{favorites.length}</span>
            </button>
            <button
              className={`wt-nav-icon-btn${history.length > 0 ? " has-items" : ""}`}
              onClick={() => { prevView.current = view; setView("storico"); }}>
              📋 <span className="badge">{history.length}</span>
            </button>
          </div>
        </div>

        {view === "profile"  && <ProfileSetup onSubmit={handleProfile} />}
        {view === "types"    && profile && <WorkoutTypeGrid profile={profile} onSelect={handleType} />}
        {view === "preview"  && scheda && (
          <SchedaPreview
            scheda={scheda}
            onStart={() => setView("active")}
            onBack={() => { if(selType && profile) setScheda(generateWorkout(selType, profile)); setView("types"); }}
            favorites={favorites}
            onToggleFav={handleToggleFav}
          />
        )}
        {view === "active"   && scheda && (
          <ActiveWorkout
            scheda={scheda}
            onFinish={() => { setScheda(null); setView("types"); }}
            onSaveHistory={handleSaveHistory}
          />
        )}
        {view === "favoriti" && (
          <FavoritiView
            favorites={favorites}
            onDelete={handleDeleteFav}
            onLoad={handleLoadFav}
            onBack={goBack}
          />
        )}
        {view === "storico"  && (
          <StoricoView
            history={history}
            onDelete={handleDeleteHist}
            onClearAll={handleClearHist}
            onBack={goBack}
          />
        )}
      </div>
    </>
  );
}
