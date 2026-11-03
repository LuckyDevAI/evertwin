import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Download, Pencil, Trash2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Note { id: string; file_name: string; title: string; content: string; created_at: string; }

const TwinNotesPanel = ({ onBack }: { onBack: () => void }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("twin_notes").select("id,file_name,title,content,created_at")
      .is("deleted_at", null).order("created_at", { ascending: false });
    setNotes(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const download = (n: Note) => {
    const url = URL.createObjectURL(new Blob([n.content], { type: "text/markdown" }));
    const a = document.createElement("a"); a.href = url; a.download = n.file_name; a.click();
    URL.revokeObjectURL(url);
  };
  const remove = async (n: Note) => {
    await supabase.from("twin_notes").update({ deleted_at: new Date().toISOString() }).eq("id", n.id);
    toast({ title: "Spostata nel Cestino", description: n.file_name });
    load();
  };
  const save = async (n: Note) => {
    await supabase.from("twin_notes").update({ content: draft }).eq("id", n.id);
    setEditing(null); load();
  };

  const groups = notes.reduce<Record<string, Note[]>>((acc, n) => {
    const day = new Date(n.created_at).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    (acc[day] ||= []).push(n); return acc;
  }, {});

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>← Indietro</Button>
        <h3 className="font-display text-base font-semibold">Pensieri memorizzati</h3>
        <span className="ml-auto text-xs text-muted-foreground">{notes.length}</span>
      </div>
      <p className="text-xs text-muted-foreground">Inizia un messaggio con «memorizza» per salvare un pensiero come nota.</p>
      {loading ? <p className="text-sm text-muted-foreground text-center py-6">Caricamento…</p>
        : notes.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">Nessun pensiero memorizzato</p>
        : Object.entries(groups).map(([day, list]) => (
          <div key={day} className="space-y-2">
            <p className="text-xs font-semibold uppercase text-primary">{day}</p>
            {list.map(n => (
              <div key={n.id} className="p-3 rounded-xl border border-border bg-card space-y-2">
                <div className="flex items-center gap-1">
                  <p className="text-sm font-medium truncate flex-1">{n.file_name}</p>
                  <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Correggi" onClick={() => { setEditing(n.id); setDraft(n.content); }}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Esporta" onClick={() => download(n)}><Download className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Elimina" onClick={() => remove(n)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
                {editing === n.id ? (
                  <div className="space-y-2">
                    <Textarea value={draft} onChange={e => setDraft(e.target.value)} rows={7} className="font-mono text-xs" />
                    <Button size="sm" className="gap-1" onClick={() => save(n)}><Save className="h-3.5 w-3.5" /> Salva</Button>
                  </div>
                ) : (
                  <p className="text-sm whitespace-pre-wrap">{n.content.replace(/^---[\s\S]*?---\s*/, "")}</p>
                )}
              </div>
            ))}
          </div>
        ))}
    </div>
  );
};

export default TwinNotesPanel;
