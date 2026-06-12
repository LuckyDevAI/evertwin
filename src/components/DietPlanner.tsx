/**
 * DietPlanner.tsx
 *
 * ⚠️  SQL SUPABASE — esegui questo nel tuo progetto Lovable (SQL Editor) prima di usare il componente:
 *
 *   create table public.saved_diets (
 *     id uuid primary key default gen_random_uuid(),
 *     user_id uuid references auth.users(id) on delete cascade,
 *     profile_name text not null,
 *     profile jsonb not null,
 *     plan jsonb not null,
 *     created_at timestamptz default now()
 *   );
 *   alter table public.saved_diets enable row level security;
 *   create policy "own_diets" on public.saved_diets
 *     for all using (auth.uid() = user_id);
 *
 *  Importa il componente nella tua app così:
 *    import DietPlanner from "@/components/DietPlanner";
 *    <DietPlanner />
 */

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Trash2, Save, RefreshCw, ChevronDown, ChevronUp,
  Pill, Clock, Apple, Scale, Flame, Dumbbell, Leaf,
} from "lucide-react";

// ═══════════════════════════════════════════════════════════════════
//  TYPES
// ═══════════════════════════════════════════════════════════════════
type Sex = "M" | "F";
type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
type DietGoal =
  | "lose_weight"
  | "maintain"
  | "gain_muscle"
  | "lose_fat"
  | "vegan"
  | "high_protein"
  | "zone"
  | "intermittent";

interface DietProfile {
  name: string;
  sex: Sex;
  age: number;
  currentWeight: number;
  targetWeight: number;
  height: number;
  activityLevel: ActivityLevel;
  goal: DietGoal;
}

interface FoodItem {
  name: string;
  amount: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface Meal {
  name: string;
  time: string;
  foods: FoodItem[];
  notes?: string;
}

interface DayPlan {
  day: string;
  meals: Meal[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

interface Supplement {
  name: string;
  dosage: string;
  timing: string;
  reason: string;
  priority: "essenziale" | "consigliato" | "opzionale";
}

interface DietPlan {
  id?: string;
  profileName: string;
  profile: DietProfile;
  dailyCalories: number;
  macros: { protein: number; carbs: number; fat: number };
  weekPlan: DayPlan[];
  supplements: Supplement[];
  notes: string[];
  createdAt?: string;
}

// ═══════════════════════════════════════════════════════════════════
//  CALCOLI (Harris-Benedict + Mifflin-St Jeor ibrido)
// ═══════════════════════════════════════════════════════════════════
function calcBMR(p: DietProfile): number {
  return p.sex === "M"
    ? 88.362 + 13.397 * p.currentWeight + 4.799 * p.height - 5.677 * p.age
    : 447.593 + 9.247 * p.currentWeight + 3.098 * p.height - 4.33 * p.age;
}

const ACT_MULT: Record<ActivityLevel, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9,
};

const calcTDEE = (p: DietProfile) => Math.round(calcBMR(p) * ACT_MULT[p.activityLevel]);

function calcTargetCals(p: DietProfile): number {
  const t = calcTDEE(p);
  const needsLoss = p.currentWeight > p.targetWeight;
  const needsGain  = p.currentWeight < p.targetWeight;
  switch (p.goal) {
    case "lose_weight":  return Math.max(1200, t - 500);
    case "maintain":     return t;
    case "gain_muscle":  return t + (needsGain ? 400 : 200);
    case "lose_fat":     return Math.max(1400, t - 300);
    case "vegan":        return needsLoss ? Math.max(1300, t - 400) : needsGain ? t + 300 : t;
    case "high_protein": return needsLoss ? Math.max(1400, t - 300) : t;
    case "zone":         return Math.round(t * 0.95);
    case "intermittent": return Math.max(1400, t - 400);
    default:             return t;
  }
}

function calcMacros(goal: DietGoal, cals: number) {
  const r: Record<DietGoal, [number, number, number]> = {
    lose_weight:   [.30, .40, .30],
    maintain:      [.25, .50, .25],
    gain_muscle:   [.35, .45, .20],
    lose_fat:      [.35, .35, .30],
    vegan:         [.20, .55, .25],
    high_protein:  [.40, .35, .25],
    zone:          [.30, .40, .30],
    intermittent:  [.30, .40, .30],
  };
  const [p, c, f] = r[goal];
  return {
    protein: Math.round(cals * p / 4),
    carbs:   Math.round(cals * c / 4),
    fat:     Math.round(cals * f / 9),
  };
}

// ═══════════════════════════════════════════════════════════════════
//  FOOD BUILDER  — valori base per 1800 kcal/die, scalati con s
// ═══════════════════════════════════════════════════════════════════
type FD = { n: string; g: number; u?: string; cal: number; p: number; c: number; f: number };

function sf(fd: FD, s: number): FoodItem {
  const scaled = Math.round(fd.g * s);
  const ratio  = scaled / fd.g;
  return {
    name:     fd.n,
    amount:   `${scaled}${fd.u ?? "g"}`,
    calories: Math.round(fd.cal * ratio),
    protein:  Math.round(fd.p  * ratio * 10) / 10,
    carbs:    Math.round(fd.c  * ratio * 10) / 10,
    fat:      Math.round(fd.f  * ratio * 10) / 10,
  };
}

function totalMeal(foods: FoodItem[]): Pick<FoodItem, "calories"|"protein"|"carbs"|"fat"> {
  return foods.reduce(
    (a, f) => ({ calories: a.calories+f.calories, protein: a.protein+f.protein, carbs: a.carbs+f.carbs, fat: a.fat+f.fat }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

function buildDay(day: string, meals: Meal[]): DayPlan {
  const all = meals.flatMap(m => m.foods);
  const tot = totalMeal(all);
  return { day, meals, totalCalories: tot.calories, totalProtein: tot.protein, totalCarbs: tot.carbs, totalFat: tot.fat };
}

// ═══════════════════════════════════════════════════════════════════
//  PIANI ALIMENTARI — 7 giorni per obiettivo
// ═══════════════════════════════════════════════════════════════════

const DAYS = ["Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato","Domenica"];

function buildWeek(goal: DietGoal, s: number): DayPlan[] {
  // ─────────────────────────────── POOL COMUNI ───────────────────
  const BF: Meal[][] = [
    [{ name: "Colazione", time: "07:30", foods: [
      sf({ n:"Fiocchi d'avena",          g:60,  cal:222, p:8,  c:38, f:4  }, s),
      sf({ n:"Latte parzialmente scremato", g:200, u:"ml", cal:92, p:6, c:9, f:3 }, s),
      sf({ n:"Mirtilli freschi",          g:100, cal:57,  p:1,  c:14, f:0  }, s),
      sf({ n:"Miele millefiori",          g:10,  cal:30,  p:0,  c:8,  f:0  }, s),
    ]}],
    [{ name: "Colazione", time: "07:30", foods: [
      sf({ n:"Yogurt greco 0% grassi",   g:200, cal:118, p:20, c:8,  f:0  }, s),
      sf({ n:"Frutti di bosco misti",    g:100, cal:43,  p:1,  c:10, f:0  }, s),
      sf({ n:"Noci sgusciate",            g:20,  cal:131, p:3,  c:3,  f:13 }, s),
    ]}],
    [{ name: "Colazione", time: "07:30", foods: [
      sf({ n:"Uova intere",              g:110, cal:163, p:13, c:1,  f:11 }, s),
      sf({ n:"Spinaci freschi saltati",  g:80,  cal:20,  p:3,  c:1,  f:0  }, s),
      sf({ n:"Pane integrale tostato",   g:50,  cal:122, p:4,  c:23, f:2  }, s),
    ]}],
    [{ name: "Colazione", time: "07:30", foods: [
      sf({ n:"Ricotta di mucca parzialmente scremata", g:100, cal:138, p:11, c:4, f:9 }, s),
      sf({ n:"Pane di segale",           g:50,  cal:112, p:4,  c:22, f:1  }, s),
      sf({ n:"Miele integrale",          g:10,  cal:30,  p:0,  c:8,  f:0  }, s),
      sf({ n:"Banana media",             g:80,  cal:71,  p:1,  c:18, f:0  }, s),
    ]}],
    [{ name: "Colazione", time: "07:30", foods: [
      sf({ n:"Fiocchi d'avena",          g:50,  cal:185, p:7,  c:32, f:4  }, s),
      sf({ n:"Banana media",             g:100, cal:89,  p:1,  c:23, f:0  }, s),
      sf({ n:"Latte di mandorla non zuccherato", g:200, u:"ml", cal:52, p:1, c:4, f:4 }, s),
      sf({ n:"Semi di chia",             g:10,  cal:49,  p:2,  c:4,  f:3  }, s),
    ]}],
    [{ name: "Colazione", time: "07:30", foods: [
      sf({ n:"Albumi d'uovo",            g:120, cal:62,  p:13, c:1,  f:0  }, s),
      sf({ n:"Avocado maturo",           g:60,  cal:96,  p:1,  c:4,  f:9  }, s),
      sf({ n:"Pane integrale tostato",   g:40,  cal:98,  p:3,  c:18, f:1  }, s),
      sf({ n:"Pomodorini ciliegino",     g:80,  cal:18,  p:1,  c:4,  f:0  }, s),
    ]}],
    [{ name: "Colazione", time: "07:30", foods: [
      sf({ n:"Yogurt greco 2%",          g:180, cal:122, p:18, c:7,  f:3  }, s),
      sf({ n:"Granola senza zuccheri aggiunti", g:30, cal:128, p:3, c:20, f:4 }, s),
      sf({ n:"Fragole fresche",          g:100, cal:32,  p:1,  c:8,  f:0  }, s),
    ]}],
  ];

  const SP_MATT: FoodItem[][] = [
    [sf({ n:"Mela Golden",              g:150, cal:78, p:0, c:20, f:0 }, s), sf({ n:"Mandorle",                  g:15,  cal:87, p:3, c:3,  f:8 }, s)],
    [sf({ n:"Pera Williams",            g:150, cal:75, p:0, c:20, f:0 }, s)],
    [sf({ n:"Carote baby",              g:150, cal:52, p:1, c:12, f:0 }, s), sf({ n:"Hummus di ceci",             g:30,  cal:74, p:2, c:6,  f:5 }, s)],
    [sf({ n:"Kiwi",                     g:150, cal:90, p:2, c:22, f:1 }, s)],
    [sf({ n:"Mix mandorle e noci",      g:25,  cal:152, p:4, c:5, f:13 }, s)],
    [sf({ n:"Yogurt magro alla frutta", g:125, cal:77, p:4, c:14, f:1 }, s)],
    [sf({ n:"Pesca o albicocche",       g:150, cal:60, p:1, c:15, f:0 }, s)],
  ];

  const SP_POM: FoodItem[][] = [
    [sf({ n:"Yogurt greco 0%",          g:125, cal:73, p:13, c:5, f:0 }, s)],
    [sf({ n:"Mela Fuji",                g:130, cal:68, p:0,  c:18, f:0 }, s)],
    [sf({ n:"Cetrioli con sale e limone", g:200, cal:30, p:1, c:7, f:0 }, s)],
    [sf({ n:"Pera Conference",          g:130, cal:65, p:0,  c:17, f:0 }, s)],
    [sf({ n:"Mandorle tostate non salate", g:20, cal:116, p:4, c:4, f:10 }, s)],
    [sf({ n:"Fiocchi di latte magri",   g:100, cal:97, p:11, c:4,  f:4 }, s)],
    [sf({ n:"Pomodorini + mozzarella light", g:100, cal:98, p:8, c:4, f:6 }, s)],
  ];

  const snackM = (i: number): Meal => ({
    name: "Spuntino mattina", time: "10:30",
    foods: SP_MATT[i % 7],
  });
  const snackP = (i: number): Meal => ({
    name: "Spuntino pomeriggio", time: "16:30",
    foods: SP_POM[i % 7],
  });

  // ─────────────────────────────── PRANZI ───────────────────────
  type LunchDinner = (s: number) => FoodItem[];

  const PRANZI: LunchDinner[] = [
    s => [sf({n:"Pasta integrale",g:80,cal:280,p:11,c:55,f:2},s), sf({n:"Pomodori pelati in umido",g:200,cal:42,p:2,c:10,f:0},s), sf({n:"Basilico e aglio",g:10,cal:4,p:0,c:1,f:0},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Petto di pollo alla griglia",g:150,cal:165,p:31,c:0,f:4},s), sf({n:"Riso integrale bollito",g:80,cal:272,p:6,c:57,f:2},s), sf({n:"Zucchine grigliate",g:200,cal:40,p:3,c:6,f:0},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Tonno in acqua sgocciolato",g:120,cal:132,p:28,c:0,f:2},s), sf({n:"Ceci bolliti",g:150,cal:182,p:11,c:27,f:3},s), sf({n:"Pomodorini",g:150,cal:34,p:1,c:8,f:0},s), sf({n:"Cipolla rossa",g:50,cal:21,p:1,c:5,f:0},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Zuppa di lenticchie rosse",g:250,u:"ml",cal:215,p:14,c:35,f:2},s), sf({n:"Pane integrale",g:50,cal:122,p:4,c:23,f:2},s)],
    s => [sf({n:"Filetto di merluzzo al forno",g:180,cal:162,p:36,c:0,f:2},s), sf({n:"Patate al forno con rosmarino",g:150,cal:128,p:3,c:28,f:0},s), sf({n:"Broccoli al vapore",g:200,cal:54,p:5,c:10,f:1},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Petto di tacchino",g:160,cal:184,p:36,c:0,f:3},s), sf({n:"Orzo perlato",g:70,cal:242,p:7,c:50,f:1},s), sf({n:"Peperoni arrostiti",g:200,cal:56,p:2,c:13,f:0},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Quinoa tricolore",g:80,cal:304,p:11,c:55,f:5},s), sf({n:"Feta (formaggio greco)",g:40,cal:106,p:6,c:1,f:9},s), sf({n:"Cetrioli",g:100,cal:15,p:1,c:3,f:0},s), sf({n:"Olive nere",g:30,cal:43,p:0,c:1,f:4},s), sf({n:"Succo di limone",g:15,u:"ml",cal:4,p:0,c:1,f:0},s)],
  ];

  const CENE: LunchDinner[] = [
    s => [sf({n:"Salmone atlantico al forno",g:160,cal:301,p:35,c:0,f:18},s), sf({n:"Spinaci freschi saltati in padella",g:200,cal:46,p:6,c:5,f:1},s), sf({n:"Limone e olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Petto di pollo al forno con erbe",g:160,cal:176,p:33,c:0,f:4},s), sf({n:"Verdure miste grigliate",g:300,cal:87,p:3,c:18,f:1},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Merluzzo in umido al pomodoro",g:180,cal:162,p:36,c:0,f:2},s), sf({n:"Cavolfiore al vapore",g:250,cal:63,p:5,c:13,f:1},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Uova intere + albumi (frittata)",g:150,cal:210,p:19,c:1,f:14},s), sf({n:"Funghi champignon trifolati",g:200,cal:44,p:5,c:7,f:1},s), sf({n:"Spinaci",g:100,cal:23,p:3,c:3,f:0},s), sf({n:"Olio EVO",g:5,u:"ml",cal:45,p:0,c:0,f:5},s)],
    s => [sf({n:"Sogliola al vapore con limone",g:200,cal:178,p:38,c:0,f:2},s), sf({n:"Fagiolini al vapore",g:200,cal:54,p:3,c:11,f:0},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Bistecca di manzo magra (fesa)",g:160,cal:256,p:38,c:0,f:11},s), sf({n:"Insalata mista (lattuga, rucola)",g:150,cal:25,p:2,c:4,f:0},s), sf({n:"Pomodori ramati",g:100,cal:20,p:1,c:4,f:0},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Passato di verdure (minestrone)",g:300,u:"ml",cal:120,p:5,c:22,f:2},s), sf({n:"Pane integrale",g:40,cal:98,p:3,c:18,f:1},s), sf({n:"Parmigiano grattugiato",g:10,cal:40,p:4,c:0,f:3},s)],
  ];

  // ─────────────────────────────── POOL VEGANO ──────────────────
  const PRANZI_VEGAN: LunchDinner[] = [
    s => [sf({n:"Lenticchie rosse in umido",g:200,cal:230,p:16,c:38,f:2},s), sf({n:"Riso basmati integrale",g:70,cal:238,p:5,c:50,f:2},s), sf({n:"Spinaci saltati",g:150,cal:35,p:4,c:4,f:0},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Ceci arrosto con curcuma",g:180,cal:219,p:13,c:32,f:4},s), sf({n:"Quinoa",g:70,cal:266,p:10,c:48,f:4},s), sf({n:"Cavolo riccio (kale)",g:100,cal:49,p:4,c:10,f:1},s), sf({n:"Limone e olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Pasta integrale",g:80,cal:280,p:11,c:55,f:2},s), sf({n:"Fagioli borlotti",g:150,cal:177,p:11,c:30,f:1},s), sf({n:"Pomodori freschi",g:200,cal:40,p:2,c:9,f:0},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Tofu al forno con tamari",g:180,cal:162,p:20,c:3,f:8},s), sf({n:"Riso integrale",g:80,cal:272,p:6,c:57,f:2},s), sf({n:"Bok choy saltato",g:150,cal:30,p:3,c:4,f:0},s)],
    s => [sf({n:"Farro perlato",g:80,cal:274,p:11,c:55,f:2},s), sf({n:"Zucchine grigliate",g:200,cal:40,p:3,c:6,f:0},s), sf({n:"Cannellini bolliti",g:100,cal:121,p:8,c:20,f:1},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Insalata di tempeh e avocado",g:100,cal:193,p:19,c:8,f:10},s), sf({n:"Avocado",g:80,cal:128,p:2,c:5,f:12},s), sf({n:"Pomodorini",g:150,cal:34,p:1,c:8,f:0},s), sf({n:"Pane di segale",g:50,cal:112,p:4,c:22,f:1},s)],
    s => [sf({n:"Zuppa miso con tofu e alghe",g:300,u:"ml",cal:130,p:10,c:15,f:4},s), sf({n:"Riso integrale",g:80,cal:272,p:6,c:57,f:2},s)],
  ];

  const CENE_VEGAN: LunchDinner[] = [
    s => [sf({n:"Stufato di ceci e pomodoro",g:250,cal:255,p:14,c:38,f:5},s), sf({n:"Pane integrale",g:50,cal:122,p:4,c:23,f:2},s)],
    s => [sf({n:"Tofu grigliato",g:180,cal:162,p:20,c:3,f:8},s), sf({n:"Verdure miste grigliate",g:300,cal:87,p:3,c:18,f:1},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Minestrone di verdure e legumi",g:350,u:"ml",cal:175,p:9,c:30,f:3},s), sf({n:"Pane di segale",g:40,cal:90,p:3,c:18,f:1},s)],
    s => [sf({n:"Burger di lenticchie fatto in casa",g:180,cal:198,p:13,c:30,f:4},s), sf({n:"Insalata verde",g:200,cal:30,p:2,c:6,f:0},s), sf({n:"Senape e olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Falafel al forno",g:150,cal:333,p:13,c:32,f:17},s), sf({n:"Insalata di cavolo e carote",g:200,cal:60,p:2,c:14,f:0},s), sf({n:"Tahini (pasta di sesamo)",g:15,cal:89,p:3,c:3,f:8},s)],
    s => [sf({n:"Pasta integrale al pesto di basilico",g:80,cal:280,p:11,c:55,f:2},s), sf({n:"Pinoli tostati",g:15,cal:100,p:2,c:3,f:10},s), sf({n:"Basilico fresco",g:10,cal:2,p:0,c:0,f:0},s)],
    s => [sf({n:"Zucca al forno con spezie",g:250,cal:98,p:3,c:24,f:0},s), sf({n:"Ceci tostati",g:100,cal:121,p:6,c:18,f:2},s), sf({n:"Rucola e olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
  ];

  // ─────────────────────────────── POOL HIGH-PROTEIN ─────────────
  const PRANZI_HP: LunchDinner[] = [
    s => [sf({n:"Petto di pollo",g:200,cal:220,p:41,c:0,f:5},s), sf({n:"Riso bianco",g:80,cal:280,p:6,c:62,f:0},s), sf({n:"Broccoli al vapore",g:200,cal:54,p:5,c:10,f:1},s)],
    s => [sf({n:"Tonno in acqua",g:200,cal:220,p:46,c:0,f:3},s), sf({n:"Pasta integrale",g:70,cal:245,p:10,c:48,f:2},s), sf({n:"Pomodori",g:150,cal:30,p:1,c:7,f:0},s)],
    s => [sf({n:"Bistecca di manzo (fesa)",g:200,cal:320,p:47,c:0,f:14},s), sf({n:"Patate dolci al forno",g:150,cal:135,p:2,c:31,f:0},s), sf({n:"Insalata verde",g:150,cal:25,p:2,c:4,f:0},s)],
    s => [sf({n:"Salmone al vapore",g:180,cal:339,p:39,c:0,f:20},s), sf({n:"Orzo",g:70,cal:242,p:7,c:50,f:1},s), sf({n:"Fagiolini",g:200,cal:54,p:3,c:11,f:0},s)],
    s => [sf({n:"Petto di tacchino",g:200,cal:230,p:45,c:0,f:4},s), sf({n:"Quinoa",g:80,cal:304,p:11,c:55,f:5},s), sf({n:"Zucchine",g:200,cal:40,p:3,c:6,f:0},s)],
    s => [sf({n:"Uova sode",g:150,cal:222,p:18,c:1,f:16},s), sf({n:"Ceci bolliti",g:150,cal:182,p:11,c:27,f:3},s), sf({n:"Insalata pomodori e cetrioli",g:200,cal:45,p:2,c:10,f:0},s)],
    s => [sf({n:"Merluzzo al forno",g:200,cal:180,p:40,c:0,f:2},s), sf({n:"Riso integrale",g:80,cal:272,p:6,c:57,f:2},s), sf({n:"Asparagi al vapore",g:200,cal:44,p:5,c:8,f:1},s)],
  ];

  const CENE_HP: LunchDinner[] = [
    s => [sf({n:"Petto di pollo",g:180,cal:198,p:37,c:0,f:4},s), sf({n:"Verdure miste grigliate",g:300,cal:87,p:3,c:18,f:1},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Filetto di branzino al forno",g:200,cal:180,p:38,c:0,f:4},s), sf({n:"Spinaci",g:200,cal:46,p:6,c:5,f:1},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Frittata di albumi (4) con verdure",g:200,cal:143,p:24,c:5,f:3},s), sf({n:"Insalata di pomodori",g:200,cal:40,p:2,c:9,f:0},s)],
    s => [sf({n:"Bistecca di tonno al forno",g:180,cal:201,p:40,c:0,f:4},s), sf({n:"Fagiolini al vapore",g:200,cal:54,p:3,c:11,f:0},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Petto di tacchino arrosto",g:180,cal:207,p:40,c:0,f:4},s), sf({n:"Broccoli saltati in padella",g:250,cal:68,p:6,c:13,f:1},s)],
    s => [sf({n:"Salmone alla griglia",g:160,cal:301,p:35,c:0,f:18},s), sf({n:"Asparagi",g:200,cal:44,p:5,c:8,f:1},s), sf({n:"Limone",g:20,u:"ml",cal:5,p:0,c:2,f:0},s)],
    s => [sf({n:"Uova intere + albumi (omelette)",g:180,cal:252,p:23,c:1,f:17},s), sf({n:"Funghi",g:200,cal:44,p:5,c:7,f:1},s), sf({n:"Olio EVO",g:5,u:"ml",cal:45,p:0,c:0,f:5},s)],
  ];

  // ─────────────────────────────── POOL MASSA MUSCOLARE ──────────
  const PRANZI_MG: LunchDinner[] = [
    s => [sf({n:"Pasta integrale",g:100,cal:350,p:13,c:68,f:2},s), sf({n:"Petto di pollo",g:180,cal:198,p:37,c:0,f:4},s), sf({n:"Pomodorini e basilico",g:150,cal:34,p:1,c:8,f:0},s), sf({n:"Olio EVO",g:12,u:"ml",cal:108,p:0,c:0,f:12},s)],
    s => [sf({n:"Riso integrale",g:100,cal:340,p:7,c:71,f:2},s), sf({n:"Salmone al vapore",g:180,cal:339,p:39,c:0,f:20},s), sf({n:"Broccoli al vapore",g:200,cal:54,p:5,c:10,f:1},s)],
    s => [sf({n:"Pane integrale",g:80,cal:195,p:7,c:37,f:2},s), sf({n:"Tonno in acqua",g:160,cal:176,p:37,c:0,f:3},s), sf({n:"Avocado",g:80,cal:128,p:2,c:5,f:12},s), sf({n:"Pomodoro",g:120,cal:24,p:1,c:5,f:0},s)],
    s => [sf({n:"Orzo perlato",g:100,cal:346,p:10,c:71,f:2},s), sf({n:"Petto di tacchino",g:200,cal:230,p:45,c:0,f:4},s), sf({n:"Verdure miste grigliate",g:200,cal:58,p:2,c:12,f:1},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Pasta di farro",g:100,cal:340,p:13,c:66,f:2},s), sf({n:"Carne macinata di manzo (5% grassi)",g:150,cal:208,p:32,c:0,f:8},s), sf({n:"Passata di pomodoro",g:150,cal:38,p:2,c:8,f:0},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Riso bianco",g:100,cal:350,p:7,c:77,f:1},s), sf({n:"Petti di pollo alla griglia",g:200,cal:220,p:41,c:0,f:5},s), sf({n:"Spinaci saltati",g:150,cal:35,p:4,c:4,f:0},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Quinoa",g:100,cal:380,p:14,c:69,f:6},s), sf({n:"Uova sode",g:150,cal:222,p:18,c:1,f:16},s), sf({n:"Ceci bolliti",g:120,cal:146,p:9,c:22,f:2},s), sf({n:"Pomodori",g:150,cal:30,p:1,c:7,f:0},s)],
  ];

  const CENE_MG: LunchDinner[] = [
    s => [sf({n:"Bistecca di manzo (controlfiletto)",g:200,cal:320,p:40,c:0,f:17},s), sf({n:"Patate dolci al forno",g:200,cal:180,p:3,c:41,f:0},s), sf({n:"Insalata verde",g:150,cal:25,p:2,c:4,f:0},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Salmone al forno",g:200,cal:376,p:44,c:0,f:22},s), sf({n:"Riso integrale",g:80,cal:272,p:6,c:57,f:2},s), sf({n:"Asparagi",g:200,cal:44,p:5,c:8,f:1},s)],
    s => [sf({n:"Petto di pollo",g:200,cal:220,p:41,c:0,f:5},s), sf({n:"Pasta integrale",g:80,cal:280,p:11,c:55,f:2},s), sf({n:"Zucchine",g:200,cal:40,p:3,c:6,f:0},s), sf({n:"Olio EVO",g:10,u:"ml",cal:90,p:0,c:0,f:10},s)],
    s => [sf({n:"Merluzzo al forno",g:220,cal:198,p:44,c:0,f:2},s), sf({n:"Lenticchie",g:150,cal:182,p:13,c:30,f:1},s), sf({n:"Cavolfiore",g:200,cal:50,p:4,c:10,f:0},s)],
    s => [sf({n:"Spiedini di manzo e peperoni",g:200,cal:280,p:38,c:6,f:12},s), sf({n:"Patate al forno",g:150,cal:128,p:3,c:28,f:0},s), sf({n:"Olio EVO",g:8,u:"ml",cal:72,p:0,c:0,f:8},s)],
    s => [sf({n:"Uova intere (3) + albumi (2)",g:200,cal:276,p:27,c:1,f:18},s), sf({n:"Prosciutto cotto (alta qualità)",g:60,cal:82,p:12,c:1,f:4},s), sf({n:"Insalata e pomodori",g:200,cal:45,p:2,c:10,f:0},s)],
    s => [sf({n:"Polpette di tacchino al forno",g:200,cal:240,p:44,c:2,f:6},s), sf({n:"Orzo",g:80,cal:277,p:8,c:57,f:1},s), sf({n:"Verdure grigliate",g:200,cal:58,p:2,c:12,f:1},s)],
  ];

  // ─────────────────────────────── COSTRUZIONE PIANO ─────────────
  return DAYS.map((dayName, i) => {
    const bf = BF[i % 7][0];

    let meals: Meal[];

    if (goal === "intermittent") {
      // 16:8 — nessuna colazione, pasto alle 12:00, spuntino alle 15:00, cena alle 19:30
      const pranzoFoods = [...PRANZI[i % 7](s)];
      // aggiungi carboidrati extra per compensare colazione mancante
      const extraCarb = sf({n:"Pane integrale",g:40,cal:98,p:3,c:18,f:1}, s);
      meals = [
        { name: "Primo pasto (break-fast)", time: "12:00", foods: [...pranzoFoods, extraCarb], notes: "Finestra alimentare aperta — abbina acqua o tè fino alle 12:00" },
        { name: "Spuntino", time: "15:30", foods: SP_POM[i % 7] },
        { name: "Pasto serale", time: "19:30", foods: CENE[i % 7](s), notes: "Ultimo pasto — chiudi la finestra alimentare entro le 20:00" },
      ];
    } else if (goal === "vegan") {
      meals = [
        bf,
        snackM(i),
        { name: "Pranzo", time: "13:00", foods: PRANZI_VEGAN[i % 7](s) },
        snackP(i),
        { name: "Cena", time: "19:30", foods: CENE_VEGAN[i % 7](s) },
      ];
    } else if (goal === "high_protein") {
      meals = [
        bf,
        snackM(i),
        { name: "Pranzo", time: "13:00", foods: PRANZI_HP[i % 7](s) },
        snackP(i),
        { name: "Cena", time: "19:30", foods: CENE_HP[i % 7](s) },
      ];
    } else if (goal === "gain_muscle") {
      meals = [
        bf,
        { name: "Spuntino mattina", time: "10:30", foods: [
          sf({n:"Ricotta magra",g:100,cal:138,p:11,c:4,f:9}, s),
          sf({n:"Pane integrale",g:40,cal:98,p:3,c:18,f:1}, s),
          sf({n:"Banana",g:100,cal:89,p:1,c:23,f:0}, s),
        ]},
        { name: "Pranzo", time: "13:00", foods: PRANZI_MG[i % 7](s) },
        { name: "Spuntino pomeriggio", time: "16:30", foods: [
          sf({n:"Yogurt greco 2%",g:200,cal:136,p:20,c:8,f:3}, s),
          sf({n:"Fiocchi d'avena",g:30,cal:111,p:4,c:19,f:2}, s),
          sf({n:"Miele",g:8,cal:24,p:0,c:6,f:0}, s),
        ]},
        { name: "Cena", time: "19:30", foods: CENE_MG[i % 7](s) },
      ];
    } else {
      // lose_weight, maintain, lose_fat, zone — base pool con scale differente gestita dal caller
      meals = [
        bf,
        snackM(i),
        { name: "Pranzo", time: "13:00", foods: PRANZI[i % 7](s) },
        snackP(i),
        { name: "Cena", time: "19:30", foods: CENE[i % 7](s) },
      ];
    }

    return buildDay(dayName, meals);
  });
}

// ═══════════════════════════════════════════════════════════════════
//  INTEGRATORI
// ═══════════════════════════════════════════════════════════════════
function getSupplements(profile: DietProfile): Supplement[] {
  const supp: Supplement[] = [];
  const { age, goal, sex } = profile;

  // Universali
  supp.push({ name: "Omega-3 (EPA + DHA)", dosage: "1-2 g/die", timing: "Dopo il pasto principale", reason: "Salute cardiovascolare, riduzione infiammazione", priority: "essenziale" });
  supp.push({ name: "Vitamina D3 (+ K2)", dosage: "2000-4000 UI D3 + 100 mcg K2", timing: "Mattina con un pasto grasso", reason: "Carenza molto diffusa in Italia, fondamentale per immunità e ossa", priority: "essenziale" });

  // Over 40
  if (age >= 40) {
    supp.push({ name: "Magnesio glicinato o citrato", dosage: "300-400 mg/die", timing: "Sera prima di dormire", reason: "Supporta sonno, contrazione muscolare e metabolismo glucidico", priority: "essenziale" });
  }

  // Over 50
  if (age >= 50) {
    supp.push({ name: "Vitamina B12 metilcobalamina", dosage: "1000 mcg/die (sublinguale)", timing: "Mattina a digiuno", reason: "Assorbimento ridotto con l'età; fondamentale per sistema nervoso e produzione di globuli rossi", priority: "essenziale" });
    supp.push({ name: "Calcio citrato", dosage: "500-600 mg/die (divisi in 2 dosi)", timing: "Lontano dai pasti principali", reason: "Prevenzione osteoporosi, soprattutto nelle donne in post-menopausa", priority: sex === "F" ? "essenziale" : "consigliato" });
    supp.push({ name: "CoQ10 (Coenzima Q10)", dosage: "100-200 mg/die", timing: "Con un pasto ricco di grassi", reason: "Declina con l'età; supporta produzione energia cellulare e salute cardiaca", priority: "consigliato" });
    supp.push({ name: "Curcumina con piperina", dosage: "500 mg/die", timing: "Con il pasto serale", reason: "Potente antiossidante e antinfiammatorio; aiuta recupero muscolare e articolare", priority: "consigliato" });
    supp.push({ name: "Collagene idrolizzato (tipo I e III)", dosage: "10 g/die", timing: "Mattina a digiuno o post-workout con vitamina C", reason: "Supporta articolazioni, pelle e tessuto connettivo", priority: "consigliato" });
  }

  // Over 60
  if (age >= 60) {
    supp.push({ name: "Vitamina K2 MK-7 (se non già inclusa con D3)", dosage: "150 mcg/die", timing: "Con pasto grasso", reason: "Dirige il calcio verso le ossa evitando calcificazioni arteriose", priority: "essenziale" });
    supp.push({ name: "Zinco", dosage: "10-15 mg/die", timing: "Con il pasto", reason: "Immunità, produzione testosterone, guarigione tissutale", priority: "consigliato" });
  }

  // Per obiettivo
  if (goal === "gain_muscle") {
    supp.push({ name: "Creatina monoidrato", dosage: "3-5 g/die", timing: "Post-allenamento o mattina", reason: "Migliora forza, recupero e sintesi proteica muscolare", priority: "essenziale" });
    supp.push({ name: "BCAA (2:1:1 leucina:isoleucina:valina)", dosage: "5-10 g/die", timing: "Durante o subito dopo l'allenamento", reason: "Riduce catabolismo muscolare e accelera recupero", priority: "consigliato" });
  }

  if (goal === "lose_weight" || goal === "lose_fat") {
    supp.push({ name: "L-Carnitina tartrato", dosage: "1-2 g/die", timing: "Prima dell'allenamento o del pasto", reason: "Favorisce utilizzo dei grassi come fonte energetica", priority: "opzionale" });
    supp.push({ name: "Estratto di tè verde (EGCG)", dosage: "400-500 mg/die", timing: "Mattina o pre-allenamento", reason: "Leggero effetto termogenico, antiossidante", priority: "opzionale" });
    supp.push({ name: "Berberina", dosage: "500 mg x2/die", timing: "Prima dei pasti principali", reason: "Migliora sensibilità insulinica e gestione glicemica", priority: age >= 45 ? "consigliato" : "opzionale" });
  }

  if (goal === "vegan") {
    supp.push({ name: "Vitamina B12 metilcobalamina (se non già presente)", dosage: "1000 mcg/die", timing: "Mattina", reason: "Assente negli alimenti vegetali — carenza grave se non integrata", priority: "essenziale" });
    supp.push({ name: "Ferro bisglicinato", dosage: "18-25 mg/die", timing: "A digiuno con vitamina C", reason: "Il ferro non-eme vegetale ha bassa biodisponibilità", priority: "consigliato" });
    supp.push({ name: "Omega-3 da olio di alghe (DHA + EPA)", dosage: "500-1000 mg DHA/die", timing: "Con il pasto", reason: "Fonte vegana diretta di DHA/EPA senza dipendenza dalla conversione ALA", priority: "essenziale" });
    supp.push({ name: "Zinco bisglicato", dosage: "10-15 mg/die", timing: "Con il pasto", reason: "Ridotta biodisponibilità da fonti vegetali per fitati", priority: "consigliato" });
    supp.push({ name: "Iodio (alghe kombu o integratore)", dosage: "150 mcg/die", timing: "Con il pasto", reason: "Spesso carente nelle diete vegane senza sale iodato", priority: "consigliato" });
  }

  if (goal === "high_protein") {
    supp.push({ name: "Proteine del siero del latte (Whey Isolate)", dosage: "25-30 g per dose", timing: "Post-allenamento o colazione", reason: "Rapido assorbimento e profilo aminoacidico completo", priority: "consigliato" });
    supp.push({ name: "Creatina monoidrato", dosage: "3-5 g/die", timing: "Post-allenamento o mattina", reason: "Amplifica benefici della dieta proteica per forza e composizione corporea", priority: "consigliato" });
  }

  // Rimuovi duplicati per nome
  const seen = new Set<string>();
  return supp.filter(s => {
    const key = s.name.split(" ")[0];
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ═══════════════════════════════════════════════════════════════════
//  GENERATORE PIANO COMPLETO
// ═══════════════════════════════════════════════════════════════════
function generateDietPlan(profile: DietProfile): DietPlan {
  const dailyCals  = calcTargetCals(profile);
  const macroNums  = calcMacros(profile.goal, dailyCals);
  const scale      = dailyCals / 1800;
  const weekPlan   = buildWeek(profile.goal, scale);
  const supplements = getSupplements(profile);

  const GOAL_LABELS: Record<DietGoal, string> = {
    lose_weight:  "Dimagrimento",
    maintain:     "Mantenimento",
    gain_muscle:  "Aumento massa muscolare",
    lose_fat:     "Riduzione massa grassa",
    vegan:        "Dieta vegana",
    high_protein: "Dieta proteica",
    zone:         "Dieta a zona (40/30/30)",
    intermittent: "Digiuno intermittente 16:8",
  };

  const notes: string[] = [
    `Obiettivo: ${GOAL_LABELS[profile.goal]}`,
    `Fabbisogno calorico di mantenimento (TDEE): ~${calcTDEE(profile)} kcal/die`,
    `Target calorico personalizzato: ${dailyCals} kcal/die`,
    `Macro: Proteine ${macroNums.protein}g · Carboidrati ${macroNums.carbs}g · Grassi ${macroNums.fat}g`,
    "Bevi almeno 1,5–2 litri di acqua al giorno.",
    "Usa olio EVO a crudo il più possibile per preservare i polifenoli.",
    "Le porzioni sono orientative — adattale in base alla fame reale.",
  ];

  if (profile.goal === "intermittent") {
    notes.push("Digiuno 16 ore (es. 20:00–12:00 del giorno seguente). Sono consentiti acqua, caffè e tè amari durante il digiuno.");
  }
  if (profile.goal === "zone") {
    notes.push("Dieta a zona: ogni pasto è composto per ~40% da carboidrati, 30% proteine, 30% grassi. Mantieni costante questo rapporto a ogni pasto.");
  }
  if (profile.goal === "gain_muscle") {
    notes.push("Per la crescita muscolare è essenziale allenarsi con i pesi almeno 3 volte/settimana e dormire 7–9 ore per notte.");
  }
  if (profile.currentWeight > profile.targetWeight) {
    const kgDiff = (profile.currentWeight - profile.targetWeight).toFixed(1);
    notes.push(`Percorso stimato: ~${Math.ceil(Number(kgDiff) / 0.5)} settimane a ritmo sano (−0.5 kg/settimana). Non accelerare il processo.`);
  }

  return {
    profileName: profile.name,
    profile,
    dailyCalories: dailyCals,
    macros: macroNums,
    weekPlan,
    supplements,
    notes,
  };
}

// ═══════════════════════════════════════════════════════════════════
//  REACT COMPONENTS
// ═══════════════════════════════════════════════════════════════════

// ── MacroBar ────────────────────────────────────────────────────────
function MacroBar({ macros, calories }: { macros: { protein: number; carbs: number; fat: number }; calories: number }) {
  const total = macros.protein * 4 + macros.carbs * 4 + macros.fat * 9;
  const pPct  = Math.round(macros.protein * 4 / total * 100);
  const cPct  = Math.round(macros.carbs   * 4 / total * 100);
  const fPct  = 100 - pPct - cPct;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm font-medium text-gray-700">
        <span className="flex items-center gap-1"><Flame className="w-4 h-4 text-orange-500" />{calories} kcal/die</span>
        <span className="text-xs text-gray-500">P {macros.protein}g · C {macros.carbs}g · G {macros.fat}g</span>
      </div>
      <div className="flex h-3 rounded-full overflow-hidden">
        <div style={{ width: `${pPct}%` }} className="bg-blue-500 transition-all" title={`Proteine ${pPct}%`}/>
        <div style={{ width: `${cPct}%` }} className="bg-amber-400 transition-all" title={`Carboidrati ${cPct}%`}/>
        <div style={{ width: `${fPct}%` }} className="bg-emerald-500 transition-all" title={`Grassi ${fPct}%`}/>
      </div>
      <div className="flex gap-4 text-xs text-gray-500">
        <span><span className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-1"/>Proteine {pPct}%</span>
        <span><span className="inline-block w-2 h-2 rounded-full bg-amber-400 mr-1"/>Carboidrati {cPct}%</span>
        <span><span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1"/>Grassi {fPct}%</span>
      </div>
    </div>
  );
}

// ── MealCard ────────────────────────────────────────────────────────
function MealCard({ meal }: { meal: Meal }) {
  const [open, setOpen] = useState(false);
  const tot = totalMeal(meal.foods);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400 shrink-0" />
          <span className="font-medium text-sm text-gray-800">{meal.name}</span>
          <span className="text-xs text-gray-400 ml-1">{meal.time}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-orange-600">{tot.calories} kcal</span>
          {open ? <ChevronUp className="w-4 h-4 text-gray-400"/> : <ChevronDown className="w-4 h-4 text-gray-400"/>}
        </div>
      </button>
      {open && (
        <div className="p-3 space-y-2 bg-white">
          {meal.foods.map((f, i) => (
            <div key={i} className="flex justify-between items-start text-sm">
              <div>
                <span className="font-medium text-gray-700">{f.name}</span>
                <span className="text-gray-400 ml-2">{f.amount}</span>
              </div>
              <div className="text-xs text-gray-500 text-right shrink-0 ml-2">
                {f.calories} kcal · P{f.protein}g C{f.carbs}g G{f.fat}g
              </div>
            </div>
          ))}
          {meal.notes && (
            <p className="text-xs text-blue-600 bg-blue-50 rounded p-2 mt-2">💡 {meal.notes}</p>
          )}
          <div className="flex justify-between text-xs font-semibold text-gray-600 border-t pt-2 mt-2">
            <span>Totale pasto</span>
            <span>{tot.calories} kcal · P{tot.protein.toFixed(0)}g C{tot.carbs.toFixed(0)}g G{tot.fat.toFixed(0)}g</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── DayCard ─────────────────────────────────────────────────────────
function DayCard({ day }: { day: DayPlan }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 transition-colors text-left"
      >
        <span className="font-semibold text-gray-800">{day.day}</span>
        <div className="flex items-center gap-3">
          <div className="text-xs text-gray-600 hidden sm:flex gap-2">
            <span className="text-blue-600">P{day.totalProtein.toFixed(0)}g</span>
            <span className="text-amber-600">C{day.totalCarbs.toFixed(0)}g</span>
            <span className="text-emerald-600">G{day.totalFat.toFixed(0)}g</span>
          </div>
          <span className="text-sm font-bold text-orange-600">{day.totalCalories} kcal</span>
          {open ? <ChevronUp className="w-4 h-4 text-gray-500"/> : <ChevronDown className="w-4 h-4 text-gray-500"/>}
        </div>
      </button>
      {open && (
        <div className="p-4 space-y-2 bg-white">
          {day.meals.map((m, i) => <MealCard key={i} meal={m} />)}
        </div>
      )}
    </div>
  );
}

// ── SupplementsCard ──────────────────────────────────────────────────
function SupplementsCard({ supplements }: { supplements: Supplement[] }) {
  const [open, setOpen] = useState(false);
  const priorityColor: Record<string, string> = {
    essenziale: "bg-red-100 text-red-700",
    consigliato: "bg-yellow-100 text-yellow-700",
    opzionale: "bg-gray-100 text-gray-600",
  };
  return (
    <div className="border border-purple-200 rounded-xl overflow-hidden shadow-sm">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 bg-purple-50 hover:bg-purple-100 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <Pill className="w-5 h-5 text-purple-600" />
          <span className="font-semibold text-gray-800">Integratori consigliati</span>
          <span className="bg-purple-200 text-purple-700 text-xs px-2 py-0.5 rounded-full">{supplements.length}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-500"/> : <ChevronDown className="w-4 h-4 text-gray-500"/>}
      </button>
      {open && (
        <div className="p-4 space-y-3 bg-white">
          <p className="text-xs text-gray-500">⚠️ Consulta sempre il tuo medico prima di iniziare un'integrazione, soprattutto se assumi farmaci.</p>
          {supplements.map((s, i) => (
            <div key={i} className="p-3 rounded-lg border border-gray-100 bg-gray-50">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-sm text-gray-800">{s.name}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityColor[s.priority]}`}>{s.priority}</span>
              </div>
              <div className="text-xs text-gray-600 space-y-0.5">
                <p><strong>Dose:</strong> {s.dosage}</p>
                <p><strong>Quando:</strong> {s.timing}</p>
                <p className="text-gray-500 italic">{s.reason}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── DietPlanDisplay ──────────────────────────────────────────────────
function DietPlanDisplay({ plan, onSave, isSaving }: { plan: DietPlan; onSave: () => void; isSaving: boolean }) {
  const GOAL_LABELS: Record<DietGoal, string> = {
    lose_weight: "🏃 Dimagrimento", maintain: "⚖️ Mantenimento", gain_muscle: "💪 Massa muscolare",
    lose_fat: "🔥 Riduzione grassi", vegan: "🌱 Vegana", high_protein: "🥩 Proteica",
    zone: "🎯 Zona (40/30/30)", intermittent: "⏰ Digiuno 16:8",
  };
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-green-600 to-emerald-700 rounded-2xl p-6 text-white">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold">{plan.profileName}</h2>
            <p className="text-green-100 text-sm mt-1">{GOAL_LABELS[plan.profile.goal]}</p>
            <p className="text-green-200 text-xs mt-0.5">
              {plan.profile.sex === "M" ? "Uomo" : "Donna"} · {plan.profile.age} anni · {plan.profile.currentWeight} kg → {plan.profile.targetWeight} kg
            </p>
          </div>
          <button
            onClick={onSave}
            disabled={isSaving}
            className="flex items-center gap-2 bg-white/20 hover:bg-white/30 transition-colors px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>}
            Salva dieta
          </button>
        </div>
        <div className="mt-4">
          <MacroBar macros={plan.macros} calories={plan.dailyCalories} />
          <p className="text-[11px] text-green-100 mt-2 leading-snug">
            Calorie stimate con formula <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener noreferrer" className="underline">Mifflin-St Jeor (Am J Clin Nutr, 1990)</a> e fattori PAL <a href="https://www.fao.org/4/y5686e/y5686e07.htm" target="_blank" rel="noopener noreferrer" className="underline">FAO/WHO/UNU</a>. Macronutrienti basati su <a href="https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values" target="_blank" rel="noopener noreferrer" className="underline">EFSA DRV</a> e <a href="https://www.who.int/publications/i/item/9789241549028" target="_blank" rel="noopener noreferrer" className="underline">linee guida WHO</a>. Solo a scopo informativo — non sostituisce un medico.
          </p>
        </div>

      </div>

      {plan.notes.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1">
          {plan.notes.map((n, i) => (
            <p key={i} className="text-sm text-amber-800">• {n}</p>
          ))}
        </div>
      )}

      <div>
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Apple className="w-5 h-5 text-green-600"/>Piano settimanale
        </h3>
        <div className="space-y-3">
          {plan.weekPlan.map((day, i) => <DayCard key={i} day={day}/>)}
        </div>
      </div>

      <SupplementsCard supplements={plan.supplements}/>
    </div>
  );
}

// ── SavedDietsList ───────────────────────────────────────────────────
function SavedDietsList({ onLoad }: { onLoad: (plan: DietPlan) => void }) {
  const [diets, setDiets]   = useState<DietPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen]     = useState(false);

  useEffect(() => {
    fetchDiets();
  }, []);

  async function fetchDiets() {
    setLoading(true);
    const { data } = await supabase
      .from("saved_diets")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) {
      setDiets(data.map((r: any) => ({
        ...r.plan, id: r.id, profileName: r.profile_name,
        profile: r.profile, createdAt: r.created_at,
      })));
    }
    setLoading(false);
  }

  async function deleteDiet(id: string) {
    await supabase.from("saved_diets").delete().eq("id", id);
    setDiets(prev => prev.filter(d => d.id !== id));
  }

  if (loading) return <p className="text-sm text-gray-400 text-center py-4">Caricamento diete salvate…</p>;
  if (diets.length === 0) return <p className="text-sm text-gray-400 text-center py-4">Nessuna dieta salvata ancora.</p>;

  return (
    <div className="space-y-2">
      <button onClick={() => setOpen(o => !o)} className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900">
        <Scale className="w-4 h-4"/>
        Diete salvate ({diets.length})
        {open ? <ChevronUp className="w-4 h-4"/> : <ChevronDown className="w-4 h-4"/>}
      </button>
      {open && (
        <div className="space-y-2">
          {diets.map(d => (
            <div key={d.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-white hover:bg-gray-50">
              <div className="min-w-0">
                <p className="font-medium text-sm text-gray-800 truncate">{d.profileName}</p>
                <p className="text-xs text-gray-500">{d.dailyCalories} kcal/die · {new Date(d.createdAt!).toLocaleDateString("it-IT")}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <button onClick={() => onLoad(d)} className="text-xs text-green-600 hover:text-green-800 font-medium px-2 py-1 rounded border border-green-200 hover:border-green-400">Carica</button>
                <button onClick={() => deleteDiet(d.id!)} className="text-red-400 hover:text-red-600 p-1"><Trash2 className="w-4 h-4"/></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── MedicalSourcesPanel ──────────────────────────────────────────────
function MedicalSourcesPanel() {
  const [open, setOpen] = useState(false);
  const sources = [
    { label: "WHO — Healthy diet (Fact sheet & guidelines)", url: "https://www.who.int/publications/i/item/9789241549028" },
    { label: "WHO — Nutrition topic page", url: "https://www.who.int/health-topics/nutrition" },
    { label: "EFSA — Dietary Reference Values (EU)", url: "https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values" },
    { label: "NIH — Office of Dietary Supplements Fact Sheets", url: "https://ods.od.nih.gov/factsheets/list-all/" },
    { label: "CDC — Nutrition", url: "https://www.cdc.gov/nutrition/index.html" },
    { label: "Harvard T.H. Chan School of Public Health — The Nutrition Source", url: "https://nutritionsource.hsph.harvard.edu/" },
    { label: "FAO/WHO/UNU — Human energy requirements (PAL factors)", url: "https://www.fao.org/4/y5686e/y5686e07.htm" },
    { label: "Mifflin MD, St Jeor ST, et al. — Predictive equation for REE (Am J Clin Nutr, 1990)", url: "https://pubmed.ncbi.nlm.nih.gov/2305711/" },
  ];
  return (
    <div className="sticky top-0 z-20 rounded-xl border border-blue-300 bg-blue-50 text-blue-900 text-xs p-3 leading-relaxed shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex items-center justify-between w-full text-left font-semibold text-sm"
        aria-expanded={open}
      >
        <span>📚 Fonti scientifiche</span>
        {open ? <ChevronUp className="w-4 h-4"/> : <ChevronDown className="w-4 h-4"/>}
      </button>
      {open && (
        <ul className="list-disc pl-4 mt-2 space-y-1">
          {sources.map((s, i) => (
            <li key={i}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.label}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── DietForm ─────────────────────────────────────────────────────────
const GOAL_OPTIONS: { value: DietGoal; label: string; desc: string }[] = [
  { value: "lose_weight",  label: "🏃 Dimagrimento",        desc: "Deficit calorico moderato (−500 kcal/die)" },
  { value: "maintain",     label: "⚖️ Mantenimento",         desc: "Calorie di mantenimento" },
  { value: "gain_muscle",  label: "💪 Massa muscolare",      desc: "Surplus calorico + alto apporto proteico" },
  { value: "lose_fat",     label: "🔥 Riduzione grassi",     desc: "Deficit leggero + alta sazietà" },
  { value: "vegan",        label: "🌱 Vegana",               desc: "Solo alimenti di origine vegetale" },
  { value: "high_protein", label: "🥩 Proteica",             desc: "40% calorie da proteine" },
  { value: "zone",         label: "🎯 Zona (40/30/30)",      desc: "Macro equilibrate: 40% C · 30% P · 30% G" },
  { value: "intermittent", label: "⏰ Digiuno 16:8",         desc: "Finestra alimentare 12:00–20:00" },
];

const ACT_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: "sedentary",   label: "Sedentario (poco o nessun movimento)" },
  { value: "light",       label: "Leggero (1–3 allenamenti/settimana)" },
  { value: "moderate",    label: "Moderato (3–5 allenamenti/settimana)" },
  { value: "active",      label: "Attivo (6–7 allenamenti intensi/settimana)" },
  { value: "very_active", label: "Molto attivo (doppi allenamenti, lavoro fisico)" },
];

const INITIAL_PROFILE: DietProfile = {
  name: "", sex: "M", age: 35, currentWeight: 75,
  targetWeight: 70, height: 175, activityLevel: "moderate", goal: "lose_weight",
};

function DietForm({ onGenerate }: { onGenerate: (p: DietProfile) => void }) {
  const [profile, setProfile] = useState<DietProfile>(INITIAL_PROFILE);
  const set = (k: keyof DietProfile) => (v: string | number) =>
    setProfile(prev => ({ ...prev, [k]: v }));

  const field = "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none";
  const label = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <form
      onSubmit={e => { e.preventDefault(); onGenerate(profile); }}
      className="space-y-5 bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
        <Dumbbell className="w-5 h-5 text-green-600"/>Crea il tuo piano alimentare
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className={label}>Nome del profilo</label>
          <input className={field} placeholder="es. Piano marzo 2026" value={profile.name}
            onChange={e => set("name")(e.target.value)} required />
        </div>

        <div>
          <label className={label}>Sesso</label>
          <select className={field} value={profile.sex} onChange={e => set("sex")(e.target.value as Sex)}>
            <option value="M">Uomo</option>
            <option value="F">Donna</option>
          </select>
        </div>

        <div>
          <label className={label}>Età</label>
          <input type="number" className={field} min={15} max={100} value={profile.age}
            onChange={e => set("age")(Number(e.target.value))} required/>
        </div>

        <div>
          <label className={label}>Altezza (cm)</label>
          <input type="number" className={field} min={140} max={220} value={profile.height}
            onChange={e => set("height")(Number(e.target.value))} required/>
        </div>

        <div>
          <label className={label}>Peso attuale (kg)</label>
          <input type="number" step="0.1" className={field} min={30} max={300} value={profile.currentWeight}
            onChange={e => set("currentWeight")(Number(e.target.value))} required/>
        </div>

        <div>
          <label className={label}>Peso desiderato (kg)</label>
          <input type="number" step="0.1" className={field} min={30} max={300} value={profile.targetWeight}
            onChange={e => set("targetWeight")(Number(e.target.value))} required/>
        </div>

        <div className="sm:col-span-2">
          <label className={label}>Livello di attività fisica</label>
          <select className={field} value={profile.activityLevel}
            onChange={e => set("activityLevel")(e.target.value as ActivityLevel)}>
            {ACT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className={label}>Obiettivo</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {GOAL_OPTIONS.map(o => (
              <button
                type="button" key={o.value}
                onClick={() => set("goal")(o.value)}
                className={`text-left px-3 py-2.5 rounded-lg border transition-all text-sm ${
                  profile.goal === o.value
                    ? "border-green-500 bg-green-50 text-green-800"
                    : "border-gray-200 hover:border-gray-300 text-gray-700"
                }`}
              >
                <div className="font-medium">{o.label}</div>
                <div className="text-xs text-gray-500 mt-0.5">{o.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="submit"
        className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 rounded-xl transition-all shadow-sm text-sm flex items-center justify-center gap-2"
      >
        <Leaf className="w-4 h-4"/>Genera piano settimanale
      </button>
    </form>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  MAIN COMPONENT (default export)
// ═══════════════════════════════════════════════════════════════════
export default function DietPlanner() {
  const [plan, setPlan]       = useState<DietPlan | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  function handleGenerate(profile: DietProfile) {
    const newPlan = generateDietPlan(profile);
    setPlan(newPlan);
    setSavedMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave() {
    if (!plan) return;
    setIsSaving(true);
    setSavedMsg("");
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("saved_diets").insert([{
      user_id:      user?.id ?? "",
      profile_name: plan.profileName,
      profile:      plan.profile as unknown as import("@/integrations/supabase/types").Json,
      plan:         plan as unknown as import("@/integrations/supabase/types").Json,
    }]);
    setIsSaving(false);
    setSavedMsg(error ? "❌ Errore nel salvataggio." : "✅ Dieta salvata con successo!");
    setTimeout(() => setSavedMsg(""), 3000);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Leaf className="w-7 h-7 text-green-600"/>Dieta Smart
        </h1>
        <p className="text-gray-500 text-sm mt-1">Piani alimentari personalizzati con alimenti semplici e naturali.</p>
      </div>

      <div className="rounded-xl border-2 border-red-400 bg-red-50 text-red-900 text-sm p-4 leading-relaxed">
        <p className="font-bold text-base mb-2">⚠️ Disclaimer medico — Solo a scopo informativo</p>
        <p className="mb-2">
          Questo strumento <strong>non sostituisce</strong> il parere di un medico, nutrizionista o dietista. Non è un dispositivo medico e non fornisce diagnosi, cure o terapie. Consulta un professionista sanitario prima di modificare la tua alimentazione o assumere integratori.
        </p>
        <p className="font-semibold mt-3 mb-1">📚 Fonti scientifiche (Apple Guideline 1.4.1):</p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>BMR — <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener noreferrer" className="underline font-semibold">Mifflin MD, St Jeor ST et al., Am J Clin Nutr 1990;51(2):241-7</a></li>
          <li>Attività fisica (PAL) — <a href="https://www.fao.org/4/y5686e/y5686e07.htm" target="_blank" rel="noopener noreferrer" className="underline font-semibold">FAO/WHO/UNU 2001 Expert Consultation</a></li>
          <li>Macronutrienti — <a href="https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values" target="_blank" rel="noopener noreferrer" className="underline font-semibold">EFSA Dietary Reference Values</a></li>
          <li>Linee guida nutrizionali — <a href="https://www.who.int/publications/i/item/9789241549028" target="_blank" rel="noopener noreferrer" className="underline font-semibold">WHO Healthy Diet 2018</a></li>
          <li>LARN — <a href="https://sinu.it/larn/" target="_blank" rel="noopener noreferrer" className="underline font-semibold">Società Italiana di Nutrizione Umana (SINU)</a></li>
        </ul>
      </div>

      <MedicalSourcesPanel />




      <SavedDietsList onLoad={d => { setPlan(d); setSavedMsg(""); }} />

      {savedMsg && (
        <div className="text-sm text-center font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg p-2">
          {savedMsg}
        </div>
      )}

      {plan
        ? (
          <div className="space-y-6">
            <DietPlanDisplay plan={plan} onSave={handleSave} isSaving={isSaving}/>
            <button
              onClick={() => setPlan(null)}
              className="w-full flex items-center justify-center gap-2 border border-gray-300 rounded-xl py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4"/>Crea un nuovo piano
            </button>
          </div>
        )
        : <DietForm onGenerate={handleGenerate}/>
      }
    </div>
  );
}
