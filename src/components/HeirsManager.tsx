import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { UserPlus, Trash2, Users, Mail, Heart, Building, Users2, Star, Loader2 } from "lucide-react";

interface Heir {
  id: string;
  heir_email: string;
  heir_name: string | null;
  relationship: string | null;
  notes: string | null;
  created_at: string;
}

const relationshipOptions = [
  { value: "erede", label: "Erede", icon: Star },
  { value: "famiglia", label: "Famiglia", icon: Heart },
  { value: "amico", label: "Amico", icon: Users },
  { value: "società", label: "Società", icon: Building },
  { value: "club", label: "Club", icon: Users2 },
  { value: "altro", label: "Altro", icon: UserPlus },
];

interface HeirsManagerProps {
  onSave?: () => void;
}

const HeirsManager = ({ onSave }: HeirsManagerProps) => {
  const [heirs, setHeirs] = useState<Heir[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [showForm, setShowForm] = useState(false);
  
  // Form state
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetchHeirs();
  }, []);

  const fetchHeirs = async () => {
    try {
      const { data, error } = await supabase
        .from("heirs")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHeirs(data || []);
    } catch (error) {
      console.error("Error fetching heirs:", error);
    } finally {
      setLoading(false);
    }
  };

  const addHeir = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast.error("Inserisci un'email valida");
      return;
    }

    setAdding(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const { error } = await supabase.from("heirs").insert({
        owner_id: user.id,
        heir_email: email.trim().toLowerCase(),
        heir_name: name.trim() || null,
        relationship: relationship || null,
        notes: notes.trim() || null,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("Questa email è già stata aggiunta");
        } else {
          throw error;
        }
        return;
      }

      toast.success("Erede aggiunto con successo!");
      
      // Reset form
      setEmail("");
      setName("");
      setRelationship("");
      setNotes("");
      setShowForm(false);
      
      fetchHeirs();
      onSave?.();
    } catch (error: any) {
      console.error("Error adding heir:", error);
      toast.error("Errore durante l'aggiunta dell'erede");
    } finally {
      setAdding(false);
    }
  };

  const removeHeir = async (id: string) => {
    try {
      const { error } = await supabase.from("heirs").delete().eq("id", id);
      if (error) throw error;
      
      toast.success("Erede rimosso");
      setHeirs(heirs.filter((h) => h.id !== id));
    } catch (error) {
      console.error("Error removing heir:", error);
      toast.error("Errore durante la rimozione");
    }
  };

  const getRelationshipIcon = (rel: string | null) => {
    const option = relationshipOptions.find((o) => o.value === rel);
    if (!option) return <Users className="h-4 w-4" />;
    const Icon = option.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getRelationshipLabel = (rel: string | null) => {
    const option = relationshipOptions.find((o) => o.value === rel);
    return option?.label || "Non specificato";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-xl font-semibold flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            I Tuoi Eredi Digitali
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Queste persone avranno accesso al tuo gemello digitale
          </p>
        </div>
        
        {!showForm && (
          <Button variant="glow" size="sm" onClick={() => setShowForm(true)}>
            <UserPlus className="h-4 w-4" />
            Aggiungi Erede
          </Button>
        )}
      </div>

      {/* Add Heir Form */}
      {showForm && (
        <form
          onSubmit={addHeir}
          className="p-4 rounded-xl bg-secondary/50 border border-border space-y-4"
        >
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">
                Email *
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="email@esempio.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-card border-border"
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">
                Nome
              </label>
              <Input
                placeholder="Nome (opzionale)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-card border-border"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground mb-1 block">
              Relazione
            </label>
            <Select value={relationship} onValueChange={setRelationship}>
              <SelectTrigger className="bg-card border-border">
                <SelectValue placeholder="Seleziona tipo di relazione" />
              </SelectTrigger>
              <SelectContent>
                {relationshipOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center gap-2">
                      <option.icon className="h-4 w-4" />
                      {option.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-muted-foreground mb-1 block">
              Note
            </label>
            <Textarea
              placeholder="Note personali (opzionale)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-card border-border resize-none"
              rows={2}
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" variant="glow" disabled={adding}>
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              Aggiungi
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowForm(false)}
            >
              Annulla
            </Button>
          </div>
        </form>
      )}

      {/* Heirs List */}
      {heirs.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nessun erede aggiunto</p>
          <p className="text-sm mt-1">
            Aggiungi le email delle persone che avranno accesso al tuo gemello digitale
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {heirs.map((heir) => (
            <div
              key={heir.id}
              className="flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  {getRelationshipIcon(heir.relationship)}
                </div>
                <div>
                  <div className="font-medium">
                    {heir.heir_name || heir.heir_email}
                  </div>
                  {heir.heir_name && (
                    <div className="text-sm text-muted-foreground">
                      {heir.heir_email}
                    </div>
                  )}
                  <div className="text-xs text-primary mt-1">
                    {getRelationshipLabel(heir.relationship)}
                  </div>
                </div>
              </div>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeHeir(heir.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="text-xs text-muted-foreground text-center pt-4 border-t border-border">
        {heirs.length} {heirs.length === 1 ? "erede" : "eredi"} registrati
      </div>
    </div>
  );
};

export default HeirsManager;
