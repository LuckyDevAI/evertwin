import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Bell,
  Plus,
  Loader2,
  Trash2,
  Pill,
  Syringe,
  Calendar,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { encryptData, decryptData } from "@/lib/healthCrypto";
import { notifyDeviceAlertsChanged } from "@/lib/deviceAlertSchedule";

interface HealthMedicationRemindersProps {
  password: string;
  salt: string;
  onUpdate?: () => void;
}

interface MedicationReminder {
  id: string;
  type: string;
  name: string;
  dosage: string;
  notes: string;
  remindTime: string;
  daysOfWeek: number[];
  isActive: boolean;
  startDate: string;
  endDate: string;
  lastTriggeredAt?: string;
}

const DAYS = [
  { value: 0, label: "Dom", short: "D" },
  { value: 1, label: "Lun", short: "L" },
  { value: 2, label: "Mar", short: "M" },
  { value: 3, label: "Mer", short: "M" },
  { value: 4, label: "Gio", short: "G" },
  { value: 5, label: "Ven", short: "V" },
  { value: 6, label: "Sab", short: "S" },
];

const HealthMedicationReminders = ({ password, salt, onUpdate }: HealthMedicationRemindersProps) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reminders, setReminders] = useState<MedicationReminder[]>([]);

  const [newReminder, setNewReminder] = useState({
    type: "medication",
    name: "",
    dosage: "",
    notes: "",
    remindTime: "08:00",
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6] as number[],
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
  });

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("health_reminders")
        .select("*")
        .eq("user_id", user.id)
        .order("remind_time", { ascending: true });

      if (error) throw error;

      const decryptedReminders = await Promise.all(
        (data || []).map(async (item) => {
          const decrypted = await decryptData(item.encrypted_data, password, salt);
          return {
            id: item.id,
            type: item.reminder_type,
            remindTime: item.remind_time,
            daysOfWeek: item.days_of_week || [0, 1, 2, 3, 4, 5, 6],
            isActive: item.is_active ?? true,
            startDate: item.start_date || "",
            endDate: item.end_date || "",
            lastTriggeredAt: item.last_triggered_at,
            ...decrypted,
          };
        })
      );

      setReminders(decryptedReminders);
    } catch (error) {
      console.error("Error loading reminders:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveReminder = async () => {
    if (!newReminder.name) {
      toast.error("Inserisci il nome del farmaco");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const dataToEncrypt = {
        name: newReminder.name,
        dosage: newReminder.dosage,
        notes: newReminder.notes,
      };

      const encryptedData = await encryptData(dataToEncrypt, password, salt);

      const { error } = await supabase.from("health_reminders").insert({
        user_id: user.id,
        encrypted_data: encryptedData,
        reminder_type: newReminder.type,
        remind_time: newReminder.remindTime,
        days_of_week: newReminder.daysOfWeek,
        start_date: newReminder.startDate || null,
        end_date: newReminder.endDate || null,
        is_active: true,
      });

      if (error) throw error;

      toast.success("Promemoria salvato!");
      notifyDeviceAlertsChanged();
      setNewReminder({
        type: "medication",
        name: "",
        dosage: "",
        notes: "",
        remindTime: "08:00",
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        startDate: new Date().toISOString().split("T")[0],
        endDate: "",
      });
      await loadReminders();
      onUpdate?.();
    } catch (error: any) {
      console.error("Error saving reminder:", error);
      toast.error("Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const toggleReminder = async (id: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from("health_reminders")
        .update({ is_active: isActive })
        .eq("id", id);

      if (error) throw error;

      setReminders(reminders.map((r) => 
        r.id === id ? { ...r, isActive } : r
      ));
      toast.success(isActive ? "Promemoria attivato" : "Promemoria disattivato");
      notifyDeviceAlertsChanged();
    } catch (error) {
      console.error("Error toggling reminder:", error);
      toast.error("Errore durante l'aggiornamento");
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      const { error } = await supabase.from("health_reminders").delete().eq("id", id);
      if (error) throw error;
      setReminders(reminders.filter((r) => r.id !== id));
      toast.success("Eliminato");
      notifyDeviceAlertsChanged();
      onUpdate?.();
    } catch (error) {
      console.error("Error deleting reminder:", error);
      toast.error("Errore durante l'eliminazione");
    }
  };

  const toggleDay = (day: number) => {
    const newDays = newReminder.daysOfWeek.includes(day)
      ? newReminder.daysOfWeek.filter((d) => d !== day)
      : [...newReminder.daysOfWeek, day].sort();
    setNewReminder({ ...newReminder, daysOfWeek: newDays });
  };

  const formatTime = (time: string) => {
    return time.slice(0, 5);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getDaysLabel = (days: number[]) => {
    if (days.length === 7) return "Ogni giorno";
    if (days.length === 5 && !days.includes(0) && !days.includes(6)) return "Lun-Ven";
    if (days.length === 2 && days.includes(0) && days.includes(6)) return "Weekend";
    return days.map((d) => DAYS[d].short).join(", ");
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "medication":
        return <Pill className="h-4 w-4" />;
      case "injection":
        return <Syringe className="h-4 w-4" />;
      case "checkup":
        return <Calendar className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Add New Reminder Form */}
      <div className="p-4 rounded-lg bg-secondary/50 border border-border space-y-3">
        <h3 className="text-sm font-medium flex items-center gap-2">
          <Bell className="h-4 w-4" />
          Nuovo Promemoria Farmaco
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Tipo</Label>
            <Select
              value={newReminder.type}
              onValueChange={(v) => setNewReminder({ ...newReminder, type: v })}
            >
              <SelectTrigger className="bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="medication">Farmaco</SelectItem>
                <SelectItem value="injection">Iniezione</SelectItem>
                <SelectItem value="checkup">Controllo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Orario</Label>
            <Input
              type="time"
              value={newReminder.remindTime}
              onChange={(e) => setNewReminder({ ...newReminder, remindTime: e.target.value })}
              className="bg-card"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Nome Farmaco</Label>
          <Input
            value={newReminder.name}
            onChange={(e) => setNewReminder({ ...newReminder, name: e.target.value })}
            placeholder="Es: Tachipirina, Cardioaspirina..."
            className="bg-card"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Dosaggio</Label>
          <Input
            value={newReminder.dosage}
            onChange={(e) => setNewReminder({ ...newReminder, dosage: e.target.value })}
            placeholder="Es: 1 compressa, 10 gocce..."
            className="bg-card"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Giorni</Label>
          <div className="flex gap-1">
            {DAYS.map((day) => (
              <button
                key={day.value}
                onClick={() => toggleDay(day.value)}
                className={`w-8 h-8 rounded-full text-xs font-medium transition-colors ${
                  newReminder.daysOfWeek.includes(day.value)
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                }`}
              >
                {day.short}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Data Inizio</Label>
            <Input
              type="date"
              value={newReminder.startDate}
              onChange={(e) => setNewReminder({ ...newReminder, startDate: e.target.value })}
              className="bg-card"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Data Fine (opz.)</Label>
            <Input
              type="date"
              value={newReminder.endDate}
              onChange={(e) => setNewReminder({ ...newReminder, endDate: e.target.value })}
              className="bg-card"
            />
          </div>
        </div>

        <Button onClick={saveReminder} disabled={saving} size="sm" className="w-full">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Aggiungi Promemoria
        </Button>
      </div>

      {/* Reminders List */}
      <div className="space-y-2 max-h-80 overflow-y-auto">
        {reminders.map((reminder) => (
          <div
            key={reminder.id}
            className={`p-3 rounded-lg bg-card border ${
              reminder.isActive ? "border-border" : "border-border/50 opacity-60"
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-full ${
                  reminder.isActive
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}>
                  {getTypeIcon(reminder.type)}
                </div>
                <div className="flex-1">
                  <div className="font-medium flex items-center gap-2">
                    {reminder.name}
                    {reminder.dosage && (
                      <span className="text-xs text-muted-foreground">({reminder.dosage})</span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3 w-3" />
                      <span className="font-medium">{formatTime(reminder.remindTime)}</span>
                      <span>•</span>
                      <span>{getDaysLabel(reminder.daysOfWeek)}</span>
                    </div>
                    {(reminder.startDate || reminder.endDate) && (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {reminder.startDate && formatDate(reminder.startDate)}
                        {reminder.endDate && ` → ${formatDate(reminder.endDate)}`}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={reminder.isActive}
                  onCheckedChange={(checked) => toggleReminder(reminder.id, checked)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteReminder(reminder.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}
        {reminders.length === 0 && (
          <div className="text-center py-8 space-y-2">
            <Bell className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="text-muted-foreground">Nessun promemoria farmaco impostato</p>
            <p className="text-xs text-muted-foreground">
              Aggiungi un promemoria per ricordarti di prendere i tuoi farmaci
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HealthMedicationReminders;
