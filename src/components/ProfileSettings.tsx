import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Calendar, Loader2, Save, AlertCircle } from "lucide-react";

interface ProfileData {
  birth_date: string | null;
  death_date: string | null;
  release_mode: "death" | "next_birthday";
  release_active: boolean;
}

interface ProfileSettingsProps {
  onSave?: () => void;
}

const ProfileSettings = ({ onSave }: ProfileSettingsProps) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    birth_date: null,
    death_date: null,
    release_mode: "death",
    release_active: false,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("birth_date, death_date, release_mode, release_active")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      
      if (data) {
        setProfile({
          birth_date: data.birth_date || null,
          death_date: data.death_date || null,
          release_mode: (data.release_mode as "death" | "next_birthday") || "death",
          release_active: data.release_active || false,
        });
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const { error } = await supabase
        .from("profiles")
        .update({
          birth_date: profile.birth_date || null,
          death_date: profile.death_date || null,
          release_mode: profile.release_mode,
          release_active: profile.release_active,
        })
        .eq("user_id", user.id);

      if (error) throw error;
      toast.success("Impostazioni salvate!");
      onSave?.();
    } catch (error: any) {
      console.error("Error saving profile:", error);
      toast.error("Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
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
      <div>
        <h3 className="font-display text-xl font-semibold flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          Impostazioni Rilascio Eredità
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Configura quando i tuoi eredi potranno accedere al gemello digitale
        </p>
      </div>

      {/* Birth Date */}
      <div className="space-y-2">
        <Label htmlFor="birth_date">Data di Nascita</Label>
        <Input
          id="birth_date"
          type="date"
          value={profile.birth_date || ""}
          onChange={(e) => setProfile({ ...profile, birth_date: e.target.value })}
          className="bg-card border-border max-w-xs"
        />
        <p className="text-xs text-muted-foreground">
          Necessaria per calcolare gli anniversari
        </p>
      </div>

      {/* Death Date (optional - can be set by family later) */}
      <div className="space-y-2">
        <Label htmlFor="death_date">Data di Decesso (opzionale)</Label>
        <Input
          id="death_date"
          type="date"
          value={profile.death_date || ""}
          onChange={(e) => setProfile({ ...profile, death_date: e.target.value })}
          className="bg-card border-border max-w-xs"
        />
        <p className="text-xs text-muted-foreground">
          Può essere impostata in seguito da un familiare autorizzato
        </p>
      </div>

      {/* Release Mode */}
      <div className="space-y-3">
        <Label>Quando inviare le email agli eredi?</Label>
        <RadioGroup
          value={profile.release_mode}
          onValueChange={(value: "death" | "next_birthday") => 
            setProfile({ ...profile, release_mode: value })
          }
          className="space-y-2"
        >
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-secondary/50 border border-border">
            <RadioGroupItem value="death" id="death" />
            <Label htmlFor="death" className="cursor-pointer flex-1">
              <span className="font-medium">Dalla data del decesso</span>
              <p className="text-xs text-muted-foreground mt-1">
                Gli eredi riceveranno email ogni anniversario dalla data del decesso
              </p>
            </Label>
          </div>
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-secondary/50 border border-border">
            <RadioGroupItem value="next_birthday" id="next_birthday" />
            <Label htmlFor="next_birthday" className="cursor-pointer flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">Dal prossimo compleanno</span>
                <span className="text-[10px] px-1.5 py-0.5 bg-primary/20 text-primary rounded-full font-medium">Consigliato</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Gli eredi riceveranno email ogni anno nel giorno del tuo compleanno
              </p>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Info Box */}
      <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 flex gap-3">
        <AlertCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-primary">Come funziona</p>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            <li>• Ogni anniversario, gli eredi riceveranno un'email</li>
            <li>• L'email conterrà un codice OTP valido 7 giorni</li>
            <li>• Con il codice potranno vedere la parte pubblica del gemello</li>
          </ul>
        </div>
      </div>

      <Button onClick={saveProfile} disabled={saving} variant="glow">
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        Salva Impostazioni
      </Button>
    </div>
  );
};

export default ProfileSettings;
