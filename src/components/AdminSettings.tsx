import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Settings, ShieldOff, Wrench, ToggleLeft, HardDrive,
  Loader2, Save, MessageCircle, Dumbbell, Music, Heart,
  BookOpen, Camera, Video, Mic, Briefcase, BarChart3,
  ShoppingCart, Globe, Bell, AlarmClock
} from "lucide-react";

const FEATURE_LABELS: Record<string, { label: string; icon: React.ElementType }> = {
  chat: { label: "Chiacchiera con me", icon: MessageCircle },
  sport: { label: "Sport", icon: Dumbbell },
  music: { label: "Musica", icon: Music },
  health: { label: "Salute", icon: Heart },
  stories: { label: "Storie", icon: BookOpen },
  memories: { label: "Ricordi", icon: Camera },
  videos: { label: "Video", icon: Video },
  voice: { label: "Campioni voce", icon: Mic },
  work: { label: "Lavoro", icon: Briefcase },
  routines: { label: "Routine", icon: BarChart3 },
  grocery: { label: "Spesa", icon: ShoppingCart },
  social: { label: "Social", icon: Globe },
  reminders: { label: "Promemoria", icon: Bell },
  alarms: { label: "Sveglie", icon: AlarmClock },
};

const PLAN_LABELS: Record<string, string> = {
  free: "FREE 10 GIORNI",
  argento: "ARGENTO",
  oro: "ORO",
  platino: "PLATINO",
  palladio: "PALLADIO",
  plutonio: "PLUTONIO",
  uranio: "URANIO",
  einstenio: "EINSTENIO",
  americio: "AMERICIO",
};

const AdminSettings = () => {
  const [settings, setSettings] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_get_settings");
    if (!error && data) {
      setSettings(data as Record<string, any>);
    } else {
      toast.error("Errore nel caricamento impostazioni");
    }
    setLoading(false);
  };

  const updateSetting = async (key: string, value: any) => {
    setSaving(key);
    const { error } = await supabase.rpc("admin_update_setting", {
      _key: key,
      _value: value,
    });
    if (error) {
      toast.error("Errore nel salvataggio");
    } else {
      toast.success("Impostazione salvata!");
      setSettings((prev) => prev ? { ...prev, [key]: value } : prev);
    }
    setSaving(null);
  };

  const toggleFeature = (featureKey: string) => {
    if (!settings) return;
    const features = { ...settings.features_config };
    features[featureKey] = !features[featureKey];
    updateSetting("features_config", features);
  };

  const updateStorageLimit = (plan: string, value: number) => {
    if (!settings) return;
    const limits = { ...settings.default_storage_limits };
    limits[plan] = value;
    updateSetting("default_storage_limits", limits);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div className="space-y-6">
      {/* Registration Toggle */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldOff className="h-5 w-5" /> Registrazioni
          </CardTitle>
          <CardDescription>Controlla se i nuovi utenti possono registrarsi</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <Label htmlFor="reg-toggle" className="text-sm">
              Nuove registrazioni {settings.registration_enabled ? "abilitate" : "disabilitate"}
            </Label>
            <Switch
              id="reg-toggle"
              checked={settings.registration_enabled === true}
              disabled={saving === "registration_enabled"}
              onCheckedChange={(checked) => updateSetting("registration_enabled", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Maintenance Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Wrench className="h-5 w-5" /> Modalità Manutenzione
          </CardTitle>
          <CardDescription>Attiva un banner di manutenzione per tutti gli utenti</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="maint-toggle" className="text-sm">
              Manutenzione {settings.maintenance_mode ? "attiva" : "disattiva"}
            </Label>
            <Switch
              id="maint-toggle"
              checked={settings.maintenance_mode === true}
              disabled={saving === "maintenance_mode"}
              onCheckedChange={(checked) => updateSetting("maintenance_mode", checked)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="maint-msg" className="text-sm">Messaggio manutenzione</Label>
            <div className="flex gap-2">
              <Textarea
                id="maint-msg"
                value={settings.maintenance_message || ""}
                onChange={(e) => setSettings((prev) => prev ? { ...prev, maintenance_message: e.target.value } : prev)}
                className="min-h-[60px]"
                placeholder="Messaggio da mostrare agli utenti..."
              />
              <Button
                size="icon"
                variant="outline"
                className="flex-shrink-0 self-end"
                disabled={saving === "maintenance_message"}
                onClick={() => updateSetting("maintenance_message", settings.maintenance_message)}
              >
                {saving === "maintenance_message" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Feature Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ToggleLeft className="h-5 w-5" /> Gestione Funzionalità
          </CardTitle>
          <CardDescription>Abilita o disabilita le singole funzionalità dell'app</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(FEATURE_LABELS).map(([key, { label, icon: Icon }]) => (
              <div
                key={key}
                className="flex items-center justify-between p-3 rounded-lg border border-border bg-card"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-sm truncate">{label}</span>
                </div>
                <Switch
                  checked={settings.features_config?.[key] !== false}
                  disabled={saving === "features_config"}
                  onCheckedChange={() => toggleFeature(key)}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Storage Limits */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <HardDrive className="h-5 w-5" /> Limiti Storage di Default
          </CardTitle>
          <CardDescription>Configura i limiti di storage predefiniti per ogni piano (in GB)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Object.entries(PLAN_LABELS).map(([plan, label]) => (
              <div key={plan} className="space-y-1">
                <Label className="text-xs text-muted-foreground">{label}</Label>
                <div className="flex gap-1">
                  <Input
                    type="number"
                    min={0}
                    value={settings.default_storage_limits?.[plan] ?? 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      setSettings((prev) => prev ? {
                        ...prev,
                        default_storage_limits: { ...prev.default_storage_limits, [plan]: val }
                      } : prev);
                    }}
                    className="h-8 text-sm"
                  />
                  <span className="text-xs text-muted-foreground self-center">GB</span>
                </div>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            disabled={saving === "default_storage_limits"}
            onClick={() => updateSetting("default_storage_limits", settings.default_storage_limits)}
          >
            {saving === "default_storage_limits" ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
            Salva limiti
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSettings;
