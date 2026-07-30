import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Trash2,
  Camera,
  Phone,
  Mail,
  Link as LinkIcon,
  Users,
  Pencil,
} from "lucide-react";

export interface FamilyMember {
  id: string;
  user_id: string;
  name: string;
  relation_label: string;
  generation: number;
  position: number;
  photo_url: string | null;
  phone: string | null;
  email: string | null;
  link: string | null;
  notes: string | null;
  birth_year: string | null;
  is_deceased: boolean;
}

/** Standard starting model — mirrors the "Avi e Prole" icon. */
const DEFAULT_MODEL: Array<Pick<FamilyMember, "relation_label" | "generation" | "position">> = [
  { relation_label: "Bisnonno", generation: -3, position: 0 },
  { relation_label: "Bisnonna", generation: -3, position: 1 },
  { relation_label: "Nonno paterno", generation: -2, position: 0 },
  { relation_label: "Nonna paterna", generation: -2, position: 1 },
  { relation_label: "Nonno materno", generation: -2, position: 2 },
  { relation_label: "Nonna materna", generation: -2, position: 3 },
  { relation_label: "Padre", generation: -1, position: 0 },
  { relation_label: "Madre", generation: -1, position: 1 },
  { relation_label: "Zio", generation: -1, position: 2 },
  { relation_label: "Zia", generation: -1, position: 3 },
  { relation_label: "Io", generation: 0, position: 0 },
  { relation_label: "Coniuge", generation: 0, position: 1 },
  { relation_label: "Fratello", generation: 0, position: 2 },
  { relation_label: "Sorella", generation: 0, position: 3 },
  { relation_label: "Figlio", generation: 1, position: 0 },
  { relation_label: "Figlia", generation: 1, position: 1 },
  { relation_label: "Nipote", generation: 2, position: 0 },
];

const GENERATION_LABELS: Record<number, string> = {
  [-4]: "Avi",
  [-3]: "Bisnonni",
  [-2]: "Nonni",
  [-1]: "Genitori e Zii",
  0: "Io, Coniugi e Fratelli e Sorelle",
  1: "Figli",
  2: "Nipoti",
  3: "Pronipoti",
};

const genLabel = (g: number) =>
  GENERATION_LABELS[g] ?? (g < 0 ? `Ascendenti ${Math.abs(g)}` : `Progenie ${g}`);

const BUCKET = "profile-avatars";

const FamilyTreeBuilder = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<FamilyMember | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resolvePhotos = useCallback(async (rows: FamilyMember[]) => {
    const withPhoto = rows.filter((r) => r.photo_url);
    if (withPhoto.length === 0) {
      setPhotos({});
      return;
    }
    const entries = await Promise.all(
      withPhoto.map(async (r) => {
        const { data } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(r.photo_url as string, 3600);
        return [r.id, data?.signedUrl ?? ""] as const;
      }),
    );
    setPhotos(Object.fromEntries(entries.filter(([, url]) => url)));
  }, []);

  const seedDefaultModel = useCallback(async (userId: string) => {
    const rows = DEFAULT_MODEL.map((m) => ({ ...m, user_id: userId, name: "" }));
    const { data, error } = await supabase
      .from("family_tree_members")
      .insert(rows)
      .select("*");
    if (error) throw error;
    return (data ?? []) as FamilyMember[];
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("family_tree_members")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_deleted", false)
        .order("generation", { ascending: true })
        .order("position", { ascending: true });
      if (error) throw error;

      let rows = (data ?? []) as FamilyMember[];
      if (rows.length === 0) rows = await seedDefaultModel(user.id);

      setMembers(rows);
      await resolvePhotos(rows);
    } catch (e) {
      console.error("Family tree load error:", e);
      toast.error("Impossibile caricare l'albero genealogico");
    } finally {
      setLoading(false);
    }
  }, [resolvePhotos, seedDefaultModel]);

  useEffect(() => {
    load();
  }, [load]);

  const generations = useMemo(() => {
    const map = new Map<number, FamilyMember[]>();
    for (const m of members) {
      const list = map.get(m.generation) ?? [];
      list.push(m);
      map.set(m.generation, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [members]);

  const addMember = async (generation: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const position =
      Math.max(-1, ...members.filter((m) => m.generation === generation).map((m) => m.position)) + 1;
    const { data, error } = await supabase
      .from("family_tree_members")
      .insert({ user_id: user.id, generation, position, name: "", relation_label: "Parente" })
      .select("*")
      .single();
    if (error) {
      toast.error("Errore nell'aggiunta");
      return;
    }
    const row = data as FamilyMember;
    setMembers((prev) => [...prev, row]);
    setEditing(row);
  };

  const saveMember = async () => {
    if (!editing) return;
    try {
      setSaving(true);
      const { id, user_id, ...fields } = editing;
      const { error } = await supabase
        .from("family_tree_members")
        .update(fields)
        .eq("id", id);
      if (error) throw error;
      setMembers((prev) => prev.map((m) => (m.id === id ? editing : m)));
      toast.success("Membro aggiornato");
      setEditing(null);
    } catch (e) {
      console.error(e);
      toast.error("Salvataggio non riuscito");
    } finally {
      setSaving(false);
    }
  };

  const deleteMember = async (member: FamilyMember) => {
    const { error } = await supabase
      .from("family_tree_members")
      .update({ is_deleted: true })
      .eq("id", member.id);
    if (error) {
      toast.error("Eliminazione non riuscita");
      return;
    }
    setMembers((prev) => prev.filter((m) => m.id !== member.id));
    setEditing(null);
    toast.success("Membro rimosso");
  };

  const resetTree = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from("family_tree_members")
      .update({ is_deleted: true })
      .eq("user_id", user.id)
      .eq("is_deleted", false);
    const rows = await seedDefaultModel(user.id);
    setMembers(rows);
    setPhotos({});
    toast.success("Modello standard ripristinato");
  };

  const uploadPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !editing) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Usa JPG, PNG o WEBP");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Massimo 5MB");
      return;
    }
    try {
      setUploading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/family/${editing.id}.${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
      setEditing({ ...editing, photo_url: path });
      if (signed?.signedUrl) setPhotos((p) => ({ ...p, [editing.id]: signed.signedUrl }));
      toast.success("Foto caricata");
    } catch (e) {
      console.error(e);
      toast.error("Upload non riuscito");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Albero Genealogico</h2>
        </div>
        <Button variant="outline" size="sm" onClick={resetTree}>
          Modello standard
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-card/60 px-4 py-2 text-center text-xs uppercase tracking-[0.3em] text-muted-foreground">
        Ascendenti
      </div>

      <div className="space-y-6">
        {generations.map(([gen, list]) => (
          <section key={gen} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground/80">{genLabel(gen)}</h3>
              <Button variant="ghost" size="sm" onClick={() => addMember(gen)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {list.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setEditing(m)}
                  className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-card/70 p-3 text-center transition-colors hover:border-primary/60"
                >
                  <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-primary/40 bg-secondary">
                    {photos[m.id] ? (
                      <img
                        src={photos[m.id]}
                        alt={m.name || m.relation_label}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xl font-semibold text-muted-foreground">
                        {(m.name || m.relation_label || "?").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="absolute bottom-0 right-0 rounded-full bg-background/90 p-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <Pencil className="h-3 w-3 text-primary" />
                    </span>
                  </div>
                  <span className="line-clamp-1 text-xs font-semibold">
                    {m.name || "Aggiungi nome"}
                  </span>
                  <span className="line-clamp-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {m.relation_label}
                  </span>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    {m.phone && <Phone className="h-3 w-3" />}
                    {m.email && <Mail className="h-3 w-3" />}
                    {m.link && <LinkIcon className="h-3 w-3" />}
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card/60 px-4 py-2 text-center text-xs uppercase tracking-[0.3em] text-muted-foreground">
        Progenie
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={() => addMember(Math.min(0, ...members.map((m) => m.generation)) - 1)}>
          <Plus className="mr-1 h-4 w-4" /> Ascendente
        </Button>
        <Button variant="outline" onClick={() => addMember(Math.max(0, ...members.map((m) => m.generation)) + 1)}>
          <Plus className="mr-1 h-4 w-4" /> Discendente
        </Button>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Modifica membro</DialogTitle>
          </DialogHeader>

          {editing && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 overflow-hidden rounded-full border-2 border-primary/40 bg-secondary">
                  {photos[editing.id] ? (
                    <img src={photos[editing.id]} alt={editing.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-2xl text-muted-foreground">
                      {(editing.name || editing.relation_label || "?").charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={uploadPhoto}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading ? (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="mr-1 h-4 w-4" />
                    )}
                    Foto
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ft-name">Nome</Label>
                <Input
                  id="ft-name"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="Nome e cognome"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="ft-rel">Parentela</Label>
                  <Input
                    id="ft-rel"
                    value={editing.relation_label}
                    onChange={(e) => setEditing({ ...editing, relation_label: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ft-year">Anno di nascita</Label>
                  <Input
                    id="ft-year"
                    value={editing.birth_year ?? ""}
                    onChange={(e) => setEditing({ ...editing, birth_year: e.target.value })}
                    placeholder="1950"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ft-phone">Telefono</Label>
                <Input
                  id="ft-phone"
                  value={editing.phone ?? ""}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  placeholder="+39 ..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ft-email">Email</Label>
                <Input
                  id="ft-email"
                  type="email"
                  value={editing.email ?? ""}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ft-link">Link</Label>
                <Input
                  id="ft-link"
                  value={editing.link ?? ""}
                  onChange={(e) => setEditing({ ...editing, link: e.target.value })}
                  placeholder="https://..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ft-notes">Note</Label>
                <Textarea
                  id="ft-notes"
                  rows={3}
                  value={editing.notes ?? ""}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="ft-deceased">Ricordo (deceduto)</Label>
                <Switch
                  id="ft-deceased"
                  checked={editing.is_deceased}
                  onCheckedChange={(v) => setEditing({ ...editing, is_deceased: v })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="ft-gen">Generazione</Label>
                  <Input
                    id="ft-gen"
                    type="number"
                    value={editing.generation}
                    onChange={(e) =>
                      setEditing({ ...editing, generation: parseInt(e.target.value || "0", 10) })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ft-pos">Posizione</Label>
                  <Input
                    id="ft-pos"
                    type="number"
                    value={editing.position}
                    onChange={(e) =>
                      setEditing({ ...editing, position: parseInt(e.target.value || "0", 10) })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="destructive"
              onClick={() => editing && deleteMember(editing)}
              disabled={saving}
            >
              <Trash2 className="mr-1 h-4 w-4" /> Elimina
            </Button>
            <Button onClick={saveMember} disabled={saving}>
              {saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FamilyTreeBuilder;
