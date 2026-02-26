import { useState, useEffect, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ExternalLink, Lightbulb, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";

const HowToChat = lazy(() => import("@/components/HowToChat"));

interface Tip {
  id: string;
  title: string;
  url: string;
  category: string;
  description: string | null;
  created_at: string;
}

const CATEGORIES = [
  { value: "wikipedia", label: "Wikipedia" },
  { value: "youtube", label: "YouTube" },
  { value: "wikihow", label: "wikiHow" },
  { value: "recensioni", label: "Recensioni" },
  { value: "tutorial", label: "Tutorial" },
  { value: "notizie", label: "Notizie" },
  { value: "altro", label: "Altro" },
];

const TipsManager = () => {
  const [tips, setTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("altro");
  const [description, setDescription] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    fetchTips();
  }, []);

  const fetchTips = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("tips")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) setTips(data);
    setLoading(false);
  };

  const resetForm = () => {
    setTitle("");
    setUrl("");
    setCategory("altro");
    setDescription("");
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (tip: Tip) => {
    setTitle(tip.title);
    setUrl(tip.url);
    setCategory(tip.category);
    setDescription(tip.description || "");
    setEditingId(tip.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !url.trim()) {
      toast({ title: "Compila titolo e URL", variant: "destructive" });
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (editingId) {
      const { error } = await supabase.from("tips").update({
        title: title.trim(),
        url: url.trim(),
        category,
        description: description.trim() || null,
      }).eq("id", editingId);

      if (error) {
        toast({ title: "Errore nell'aggiornamento", variant: "destructive" });
      } else {
        toast({ title: "Consiglio aggiornato!" });
        resetForm();
        fetchTips();
      }
    } else {
      const { error } = await supabase.from("tips").insert({
        user_id: user.id,
        title: title.trim(),
        url: url.trim(),
        category,
        description: description.trim() || null,
      });

      if (error) {
        toast({ title: "Errore nel salvataggio", variant: "destructive" });
      } else {
        toast({ title: "Consiglio salvato!" });
        resetForm();
        fetchTips();
      }
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("tips").delete().eq("id", id);
    if (!error) {
      setTips(tips.filter(t => t.id !== id));
      toast({ title: "Eliminato" });
    }
  };

  const getCategoryIcon = (cat: string) => {
    const map: Record<string, string> = {
      wikipedia: "📚",
      youtube: "🎬",
      wikihow: "🛠️",
      recensioni: "⭐",
      tutorial: "📖",
      notizie: "📰",
      altro: "🔗",
    };
    return map[cat] || "🔗";
  };

  const filtered = filterCategory === "all" ? tips : tips.filter(t => t.category === filterCategory);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-display font-bold flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-primary" />
          Consigli
        </h3>
        <Button size="sm" onClick={() => { if (showForm && !editingId) { resetForm(); } else { resetForm(); setShowForm(true); } }}>
          <Plus className="h-4 w-4 mr-1" />
          Aggiungi
        </Button>
      </div>

      {showForm && (
        <div className="border border-border rounded-lg p-4 space-y-3 bg-secondary/30">
          <Input
            placeholder="Titolo del consiglio"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
          />
          <Input
            placeholder="https://..."
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            maxLength={2000}
          />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => (
                <SelectItem key={c.value} value={c.value}>
                  {getCategoryIcon(c.value)} {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            placeholder="Descrizione breve (opzionale)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            className="min-h-[60px]"
          />
           <div className="flex gap-2">
            <Button size="sm" onClick={handleSave}>{editingId ? "Aggiorna" : "Salva"}</Button>
            <Button size="sm" variant="ghost" onClick={resetForm}>Annulla</Button>
          </div>
        </div>
      )}

      {/* Filter */}
      {tips.length > 0 && (
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtra" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tutti</SelectItem>
            {CATEGORIES.map(c => (
              <SelectItem key={c.value} value={c.value}>
                {getCategoryIcon(c.value)} {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">
          {tips.length === 0 ? "Nessun consiglio salvato. Aggiungi link utili da Wikipedia, YouTube, wikiHow e altro!" : "Nessun risultato per questo filtro."}
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map(tip => (
            <div key={tip.id} className="flex items-start gap-3 border border-border rounded-lg p-3 hover:bg-secondary/20 transition-colors">
              <span className="text-xl mt-0.5">{getCategoryIcon(tip.category)}</span>
              <div className="flex-1 min-w-0">
                <a
                  href={tip.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-sm hover:text-primary transition-colors flex items-center gap-1"
                >
                  {tip.title}
                  <ExternalLink className="h-3 w-3 flex-shrink-0" />
                </a>
                {tip.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{tip.description}</p>
                )}
                <p className="text-[10px] text-muted-foreground mt-1">
                  {CATEGORIES.find(c => c.value === tip.category)?.label || tip.category}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <Button variant="ghost" size="sm" onClick={() => handleEdit(tip)} className="text-muted-foreground hover:text-primary">
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(tip.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chatbot Come fare per... */}
      <div className="border-t border-border pt-4 mt-4">
        <Suspense fallback={<div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
          <HowToChat />
        </Suspense>
      </div>
    </div>
  );
};

export default TipsManager;
