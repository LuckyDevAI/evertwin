import { useState, useEffect } from "react";
import { Dumbbell, Plus, Trash2, Loader2, Pencil } from "lucide-react";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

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

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="text-center py-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
          <Dumbbell className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-lg font-semibold">{t('sport.title')}</h3>
        <p className="text-muted-foreground text-sm">{t('sport.description')}</p>
      </div>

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
