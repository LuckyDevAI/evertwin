import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Dumbbell, Plus, Trash2, Loader2, Pencil, Apple, Upload, Smartphone, Timer } from "lucide-react";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const WorkoutPlanner = lazy(() => import("./WorkoutPlanner"));
const TabataTimer = lazy(() => import("./TabataTimer"));

interface SportActivity {
  id: string;
  activity_type: string;
  title: string | null;
  description: string | null;
  duration_minutes: number | null;
  distance_km: number | null;
  calories: number | null;
  activity_date: string | null;
}

const ACTIVITY_TYPES = ["Corsa", "Ciclismo", "Nuoto", "Palestra", "Yoga", "Calcio", "Tennis", "Basket", "Escursionismo", "Altro"];

const emptyForm = {
  activity_type: "Corsa",
  title: "",
  description: "",
  duration_minutes: "",
  distance_km: "",
  calories: "",
  activity_date: new Date().toISOString().split("T")[0],
};

const SportManager = () => {
  const { t } = useLanguage();
  const [activities, setActivities] = useState<SportActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [importing, setImporting] = useState(false);
  const [importSource, setImportSource] = useState<string | null>(null);
  const [showWorkoutPlanner, setShowWorkoutPlanner] = useState(false);
  const [showTabata, setShowTabata] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchActivities = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("sport_activities")
      .select("*")
      .eq("user_id", user.id)
      .order("activity_date", { ascending: false });
    setActivities(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchActivities(); }, []);

  const startEdit = (a: SportActivity) => {
    setEditingId(a.id);
    setForm({
      activity_type: a.activity_type,
      title: a.title || "",
      description: a.description || "",
      duration_minutes: a.duration_minutes?.toString() || "",
      distance_km: a.distance_km?.toString() || "",
      calories: a.calories?.toString() || "",
      activity_date: a.activity_date || new Date().toISOString().split("T")[0],
    });
    setShowForm(true);
  };

  const saveActivity = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    const payload = {
      activity_type: form.activity_type,
      title: form.title || null,
      description: form.description || null,
      duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
      distance_km: form.distance_km ? parseFloat(form.distance_km) : null,
      calories: form.calories ? parseInt(form.calories) : null,
      activity_date: form.activity_date || null,
    };
    try {
      const { error } = editingId
        ? await supabase.from("sport_activities").update(payload).eq("id", editingId)
        : await supabase.from("sport_activities").insert({ ...payload, user_id: user.id });
      if (error) throw error;
      toast.success(editingId ? "Aggiornata!" : "Attività salvata!");
      setForm(emptyForm);
      setShowForm(false);
      setEditingId(null);
      fetchActivities();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteActivity = async (id: string) => {
    const { error } = await supabase.from("sport_activities").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Eliminata!"); fetchActivities(); }
  };

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const content = await file.text();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      let imported = 0;

      if (file.name.endsWith(".xml") || importSource === "apple") {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(content, "text/xml");
        const records = xmlDoc.querySelectorAll("Record");
        const sportTypes: Record<string, string> = {
          "HKQuantityTypeIdentifierStepCount": "Corsa",
          "HKQuantityTypeIdentifierDistanceWalkingRunning": "Corsa",
          "HKQuantityTypeIdentifierDistanceCycling": "Ciclismo",
          "HKQuantityTypeIdentifierDistanceSwimming": "Nuoto",
          "HKQuantityTypeIdentifierActiveEnergyBurned": "Palestra",
          "HKQuantityTypeIdentifierAppleExerciseTime": "Palestra",
        };
        const entries: any[] = [];
        records.forEach((rec) => {
          const type = rec.getAttribute("type") || "";
          const mapped = sportTypes[type];
          if (mapped) {
            entries.push({
              user_id: user.id,
              activity_type: mapped,
              title: type.replace("HKQuantityTypeIdentifier", ""),
              duration_minutes: type.includes("ExerciseTime") ? parseInt(rec.getAttribute("value") || "0") : null,
              distance_km: type.includes("Distance") ? parseFloat(rec.getAttribute("value") || "0") : null,
              calories: type.includes("EnergyBurned") ? parseInt(rec.getAttribute("value") || "0") : null,
              activity_date: rec.getAttribute("startDate")?.split("T")[0] || null,
            });
          }
        });
        const last50 = entries.slice(-50);
        for (const entry of last50) {
          const { error } = await supabase.from("sport_activities").insert(entry);
          if (!error) imported++;
        }
      } else {
        // Google Fit JSON
        try {
          const data = JSON.parse(content);
          const items = Array.isArray(data) ? data : [];
          for (const item of items.slice(-50)) {
            const payload = {
              user_id: user.id,
              activity_type: item.activityType || "Altro",
              title: item.name || item.activityType || null,
              duration_minutes: item.duration ? Math.round(item.duration / 60000) : null,
              distance_km: item.distance ? item.distance / 1000 : null,
              calories: item.calories || null,
              activity_date: item.startTime?.split("T")[0] || item.date || null,
            };
            const { error } = await supabase.from("sport_activities").insert(payload);
            if (!error) imported++;
          }
        } catch { /* ignore parse errors */ }
      }

      if (imported > 0) {
        toast.success(`Importate ${imported} attività!`);
        fetchActivities();
      } else {
        toast.error("Nessuna attività sportiva trovata nel file");
      }
    } catch (e: any) {
      toast.error("Errore durante l'importazione");
    } finally {
      setImporting(false);
      setImportSource(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const triggerImport = (source: string) => {
    setImportSource(source);
    fileInputRef.current?.click();
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  if (showTabata) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => setShowTabata(false)} className="w-full">
          ← Torna alle attività
        </Button>
        <Suspense fallback={<div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}>
          <TabataTimer />
        </Suspense>
      </div>
    );
  }

  if (showWorkoutPlanner) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => setShowWorkoutPlanner(false)} className="w-full">
          ← Torna alle attività
        </Button>
        <Suspense fallback={<div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}>
          <WorkoutPlanner />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center py-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
          <Dumbbell className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-lg font-semibold">{t('sport.title')}</h3>
        <p className="text-muted-foreground text-sm">{t('sport.description')}</p>
      </div>

      {/* Generatore Schede Allenamento */}
      <Button onClick={() => setShowWorkoutPlanner(true)} variant="glow" className="w-full">
        <Dumbbell className="h-4 w-4 mr-2" /> 🏋️ Generatore Schede Palestra
      </Button>

      {/* Tabata Timer */}
      <Button onClick={() => setShowTabata(true)} variant="outline-glow" className="w-full">
        <Timer className="h-4 w-4 mr-2" /> ⏱️ Tabata Timer
      </Button>

      {/* Collegamento App Salute / Google Fit */}
      <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
        <div className="flex items-center gap-2 mb-3">
          <Smartphone className="h-5 w-5 text-primary" />
          <h4 className="font-semibold text-sm">Importa attività</h4>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => triggerImport("apple")}
            disabled={importing}
            className="flex items-center gap-2 p-3 rounded-lg bg-card border border-border hover:border-primary/50 transition-all text-left group"
          >
            <div className="p-1.5 rounded-md bg-zinc-800 group-hover:bg-zinc-700 transition-colors">
              <Apple className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-xs">Apple Fitness</div>
              <div className="text-[10px] text-muted-foreground truncate">File XML</div>
            </div>
            {importing && importSource === "apple" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3 text-muted-foreground" />}
          </button>
          <button
            onClick={() => triggerImport("google")}
            disabled={importing}
            className="flex items-center gap-2 p-3 rounded-lg bg-card border border-border hover:border-primary/50 transition-all text-left group"
          >
            <div className="p-1.5 rounded-md bg-blue-500/20 group-hover:bg-blue-500/30 transition-colors">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-xs">Google Fit</div>
              <div className="text-[10px] text-muted-foreground truncate">File JSON</div>
            </div>
            {importing && importSource === "google" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3 text-muted-foreground" />}
          </button>
        </div>
      </div>

      <input ref={fileInputRef} type="file" accept=".xml,.json" onChange={handleFileImport} className="hidden" />

      <Button onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(!showForm); }} variant="outline" className="w-full">
        <Plus className="h-4 w-4 mr-2" /> Aggiungi attività
      </Button>

      {showForm && (
        <div className="space-y-3 p-4 rounded-xl bg-secondary/30 border border-border">
          <Select value={form.activity_type} onValueChange={(v) => setForm({ ...form, activity_type: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ACTIVITY_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input placeholder="Titolo (opzionale)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-3 gap-2">
            <Input type="number" placeholder="Durata (min)" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} />
            <Input type="number" placeholder="Distanza (km)" value={form.distance_km} onChange={(e) => setForm({ ...form, distance_km: e.target.value })} />
            <Input type="number" placeholder="Calorie" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} />
          </div>
          <Input type="date" value={form.activity_date} onChange={(e) => setForm({ ...form, activity_date: e.target.value })} />
          <Textarea placeholder="Note (opzionale)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Button onClick={saveActivity} disabled={saving} className="w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} {editingId ? "Aggiorna" : "Salva"}
          </Button>
        </div>
      )}

      {activities.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">Nessuna attività registrata</p>
      ) : (
        <div className="space-y-2">
          {activities.map((a) => (
            <div key={a.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
              <div>
                <p className="font-medium text-sm">{a.activity_type}{a.title ? ` — ${a.title}` : ''}</p>
                <p className="text-xs text-muted-foreground">
                  {a.activity_date && new Date(a.activity_date).toLocaleDateString('it-IT')}
                  {a.duration_minutes ? ` • ${a.duration_minutes} min` : ''}
                  {a.distance_km ? ` • ${a.distance_km} km` : ''}
                  {a.calories ? ` • ${a.calories} kcal` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <ContentPrivacyMenu contentId={a.id} />
                <Button variant="ghost" size="icon" onClick={() => startEdit(a)}>
                  <Pencil className="h-4 w-4 text-primary" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => deleteActivity(a.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SportManager;
