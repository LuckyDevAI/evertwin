import { useState, useEffect } from "react";
import { Briefcase, Plus, Trash2, Loader2, Pencil } from "lucide-react";
import ContentPrivacyMenu from "@/components/ContentPrivacyMenu";
import { useLanguage } from "@/hooks/useLanguage";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface WorkExperience {
  id: string;
  company: string;
  role: string | null;
  sector: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean | null;
  skills: string[] | null;
}

const emptyForm = {
  company: "",
  role: "",
  sector: "",
  description: "",
  start_date: "",
  end_date: "",
  is_current: false,
  skills: "",
};

const WorkManager = () => {
  const { t } = useLanguage();
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const fetchExperiences = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("work_experiences")
      .select("*")
      .eq("user_id", user.id)
      .order("start_date", { ascending: false });
    setExperiences(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchExperiences(); }, []);

  const startEdit = (w: WorkExperience) => {
    setEditingId(w.id);
    setForm({
      company: w.company,
      role: w.role || "",
      sector: w.sector || "",
      description: w.description || "",
      start_date: w.start_date || "",
      end_date: w.end_date || "",
      is_current: w.is_current || false,
      skills: w.skills?.join(", ") || "",
    });
    setShowForm(true);
  };

  const saveExperience = async () => {
    if (!form.company.trim()) { toast.error("Inserisci il nome dell'azienda"); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setSaving(true);
    const payload = {
      company: form.company.trim(),
      role: form.role || null,
      sector: form.sector || null,
      description: form.description || null,
      start_date: form.start_date || null,
      end_date: form.is_current ? null : (form.end_date || null),
      is_current: form.is_current,
      skills: form.skills ? form.skills.split(",").map(s => s.trim()).filter(Boolean) : null,
    };
    try {
      const { error } = editingId
        ? await supabase.from("work_experiences").update(payload).eq("id", editingId)
        : await supabase.from("work_experiences").insert({ ...payload, user_id: user.id });
      if (error) throw error;
      toast.success(editingId ? "Aggiornata!" : "Esperienza salvata!");
      setForm(emptyForm);
      setShowForm(false);
      setEditingId(null);
      fetchExperiences();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteExperience = async (id: string) => {
    const { error } = await supabase.from("work_experiences").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Eliminata!"); fetchExperiences(); }
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="text-center py-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
          <Briefcase className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-lg font-semibold">{t('work.title')}</h3>
        <p className="text-muted-foreground text-sm">{t('work.description')}</p>
      </div>

      <Button onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(!showForm); }} variant="outline" className="w-full">
        <Plus className="h-4 w-4 mr-2" /> Aggiungi esperienza
      </Button>

      {showForm && (
        <div className="space-y-3 p-4 rounded-xl bg-secondary/30 border border-border">
          <Input placeholder="Azienda *" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          <Input placeholder="Ruolo" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          <Input placeholder="Settore" value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Data inizio</Label>
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Data fine</Label>
              <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} disabled={form.is_current} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={form.is_current} onCheckedChange={(v) => setForm({ ...form, is_current: v })} />
            <Label className="text-sm">Lavoro attuale</Label>
          </div>
          <Input placeholder="Competenze (separate da virgola)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
          <Textarea placeholder="Descrizione (opzionale)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Button onClick={saveExperience} disabled={saving} className="w-full">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} {editingId ? "Aggiorna" : "Salva"}
          </Button>
        </div>
      )}

      {experiences.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">Nessuna esperienza lavorativa</p>
      ) : (
        <div className="space-y-2">
          {experiences.map((w) => (
            <div key={w.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border">
              <div>
                <p className="font-medium text-sm">{w.company}{w.role ? ` — ${w.role}` : ''}</p>
                <p className="text-xs text-muted-foreground">
                  {w.sector && `${w.sector} • `}
                  {w.start_date && new Date(w.start_date).toLocaleDateString('it-IT')}
                  {w.is_current ? ' — Presente' : w.end_date ? ` — ${new Date(w.end_date).toLocaleDateString('it-IT')}` : ''}
                </p>
                {w.skills?.length ? <p className="text-xs text-primary mt-1">{w.skills.join(', ')}</p> : null}
              </div>
              <div className="flex items-center gap-1">
                <ContentPrivacyMenu contentId={w.id} />
                <Button variant="ghost" size="icon" onClick={() => startEdit(w)}>
                  <Pencil className="h-4 w-4 text-primary" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => deleteExperience(w.id)}>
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

export default WorkManager;
