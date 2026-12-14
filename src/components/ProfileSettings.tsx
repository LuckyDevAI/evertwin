import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Calendar, Loader2, AlertCircle, LogOut, Cloud, CheckCircle2 } from "lucide-react";
import DeleteAccountButton from "@/components/DeleteAccountButton";
import AIConsentToggle from "@/components/AIConsentToggle";
import { useLanguage } from "@/hooks/useLanguage";
import { updateProfileFields } from "@/lib/profileSync";
import { BiometricSettings } from "@/components/BiometricAccess";
import PermissionsCenter from "@/components/PermissionsCenter";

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
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [profile, setProfile] = useState<ProfileData>({
    birth_date: null,
    death_date: null,
    release_mode: "death",
    release_active: false,
  });
  const { t } = useLanguage();
  const userIdRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchProfile();
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      userIdRef.current = user.id;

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
      // Allow auto-save only after first hydration to avoid overwriting on mount
      setTimeout(() => { hydratedRef.current = true; }, 0);
    }
  };

  // Auto-save on every profile change (debounced) → sync in cloud
  useEffect(() => {
    if (!hydratedRef.current || !userIdRef.current) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveStatus("saving");
    saveTimerRef.current = setTimeout(async () => {
      try {
        const ok = await updateProfileFields({
          birth_date: profile.birth_date || null,
          death_date: profile.death_date || null,
          release_mode: profile.release_mode,
          release_active: profile.release_active,
        });
        if (!ok) throw new Error("update failed");
        setSaveStatus("saved");
        onSave?.();
        if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
        savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 1800);
      } catch (error: any) {
        console.error("Error auto-saving profile:", error);
        toast.error(t('settings.error'));
        setSaveStatus("idle");
      }
    }, 600);
  }, [profile, onSave, t]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BiometricSettings />
      <div className="space-y-2">
        <p className="font-semibold text-sm">Permessi / Permissions</p>
        <PermissionsCenter />
      </div>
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

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {saveStatus === "saving" ? (
          <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvataggio in cloud…</>
        ) : saveStatus === "saved" ? (
          <><CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Sincronizzato</>
        ) : (
          <><Cloud className="h-3.5 w-3.5" /> Le modifiche vengono salvate automaticamente in cloud</>
        )}
      </div>

      {/* AI Consent Toggle — always reachable (Apple App Review) */}
      <AIConsentToggle />

      {/* Esci dall'account + Cancella Account */}
      <div id="delete-account" className="pt-8 space-y-4">

        {/* Esci dall'account — sfondo giallo */}
        <Button
          variant="outline"
          size="lg"
          className="w-full text-base font-bold bg-yellow-500 hover:bg-yellow-600 text-black border-yellow-600 gap-2"
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = "/";
          }}
        >
          <LogOut className="h-5 w-5" />
          Esci dall'account
        </Button>

        {/* Cancella il mio account — sfondo rosso */}
        <DeleteAccountButton />
      </div>
    </div>
  );
};

export default ProfileSettings;
