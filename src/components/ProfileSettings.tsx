import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Calendar, Loader2, Save, AlertCircle, LogOut, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useLanguage } from "@/hooks/useLanguage";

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
  const { t } = useLanguage();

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
      if (!user) throw new Error(t('common.notAuthenticated'));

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
      toast.success(t('settings.saved'));
      onSave?.();
    } catch (error: any) {
      console.error("Error saving profile:", error);
      toast.error(t('settings.error'));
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
          {t('settings.title')}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {t('settings.description')}
        </p>
      </div>

      {/* Birth Date */}
      <div className="space-y-2">
        <Label htmlFor="birth_date">{t('settings.birthDate')}</Label>
        <Input
          id="birth_date"
          type="date"
          value={profile.birth_date || ""}
          onChange={(e) => setProfile({ ...profile, birth_date: e.target.value })}
          className="bg-card border-border max-w-xs"
        />
        <p className="text-xs text-muted-foreground">
          {t('settings.birthDate.hint')}
        </p>
      </div>

      {/* Death Date (optional - can be set by family later) */}
      <div className="space-y-2">
        <Label htmlFor="death_date">{t('settings.deathDate')}</Label>
        <Input
          id="death_date"
          type="date"
          value={profile.death_date || ""}
          onChange={(e) => setProfile({ ...profile, death_date: e.target.value })}
          className="bg-card border-border max-w-xs"
        />
        <p className="text-xs text-muted-foreground">
          {t('settings.deathDate.hint')}
        </p>
      </div>

      {/* Release Mode */}
      <div className="space-y-3">
        <Label>{t('settings.releaseMode')}</Label>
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
              <span className="font-medium">{t('settings.releaseMode.death')}</span>
              <p className="text-xs text-muted-foreground mt-1">
                {t('settings.releaseMode.death.hint')}
              </p>
            </Label>
          </div>
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-secondary/50 border border-border">
            <RadioGroupItem value="next_birthday" id="next_birthday" />
            <Label htmlFor="next_birthday" className="cursor-pointer flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{t('settings.releaseMode.birthday')}</span>
                <span className="text-[10px] px-1.5 py-0.5 bg-primary/20 text-primary rounded-full font-medium">{t('common.recommended')}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {t('settings.releaseMode.birthday.hint')}
              </p>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Info Box */}
      <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 flex gap-3">
        <AlertCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-primary">{t('settings.howItWorks')}</p>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            <li>• {t('settings.howItWorks.1')}</li>
            <li>• {t('settings.howItWorks.2')}</li>
            <li>• {t('settings.howItWorks.3')}</li>
          </ul>
        </div>
      </div>

      <Button onClick={saveProfile} disabled={saving} variant="glow">
        {saving ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        {t('settings.save')}
      </Button>

      {/* Cancella Account — Apple Guideline 5.1.1(v) */}
      <div id="delete-account" className="pt-6 border-t border-destructive/30">
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 space-y-3">
          <h4 className="font-semibold text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            Eliminazione Account
          </h4>
          <p className="text-sm text-muted-foreground">
            Elimina permanentemente il tuo account e tutti i dati associati. Questa azione è irreversibile.
          </p>
          <Button
            variant="destructive"
            size="sm"
            onClick={async () => {
              if (!confirm("Sei sicuro di voler cancellare il tuo account?\n\nTutti i tuoi dati verranno eliminati in modo IRREVERSIBILE.")) return;
              if (!confirm("ULTIMA CONFERMA: questa azione non può essere annullata. Procedere?")) return;
              try {
                const { error } = await supabase.functions.invoke("admin-delete-user", {
                  body: { user_id: (await supabase.auth.getUser()).data.user?.id },
                });
                if (error) throw error;
                await supabase.auth.signOut();
                window.location.href = "/landing";
              } catch {
                toast.error("Errore nella cancellazione dell'account. Contatta il supporto.");
              }
            }}
          >
            Cancella il mio account
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
