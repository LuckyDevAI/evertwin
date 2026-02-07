import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { 
  Heart, 
  Activity, 
  Pill, 
  FileText, 
  Plus, 
  Loader2, 
  Trash2,
  Upload,
  Scale,
  Thermometer,
  Moon,
  Footprints,
  Flame,
  Dumbbell,
  Stethoscope,
  AlertCircle,
  Syringe,
  Calendar,
  Eye,
  Bell,
  ClipboardList
} from "lucide-react";
import { encryptData, decryptData } from "@/lib/healthCrypto";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import HealthDocumentShare from "@/components/HealthDocumentShare";
import HealthAppImport from "@/components/HealthAppImport";
import HealthPrescriptions from "@/components/HealthPrescriptions";
import HealthMedicationReminders from "@/components/HealthMedicationReminders";
import HealthMetricsChart from "@/components/HealthMetricsChart";

interface HealthDataManagerProps {
  password: string;
  salt: string;
  sessionToken: string;
}

interface MetricData {
  id: string;
  type: string;
  value: any;
  unit: string;
  recordedAt: string;
}

interface ActivityData {
  id: string;
  type: string;
  value: any;
  unit: string;
  recordedAt: string;
  duration?: number;
}

interface MedicalRecord {
  id: string;
  type: string;
  name: string;
  details: string;
  date: string;
}

interface HealthDocument {
  id: string;
  fileName: string;
  fileType: string;
  documentType: string;
  documentDate: string;
  notes: string;
}

const HealthDataManager = ({ password, salt }: HealthDataManagerProps) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("metrics");
  
  // Data states
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [activities, setActivities] = useState<ActivityData[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);

  // Form states
  const [newMetric, setNewMetric] = useState({
    type: "weight",
    value: "",
    unit: "kg",
    recordedAt: new Date().toISOString().split("T")[0],
  });

  const [newActivity, setNewActivity] = useState({
    type: "steps",
    value: "",
    unit: "passi",
    duration: "",
    recordedAt: new Date().toISOString().split("T")[0],
  });

  const [newMedicalRecord, setNewMedicalRecord] = useState({
    type: "condition",
    name: "",
    details: "",
    date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadMetrics(),
        loadActivities(),
        loadMedicalRecords(),
        loadDocuments(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const loadMetrics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("health_metrics")
        .select("*")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: false });

      if (error) throw error;

      const decryptedMetrics = await Promise.all(
        (data || []).map(async (item) => {
          const decrypted = await decryptData(item.encrypted_data, password, salt);
          return {
            id: item.id,
            type: item.metric_type,
            ...decrypted,
            recordedAt: item.recorded_at,
          };
        })
      );

      setMetrics(decryptedMetrics);
    } catch (error) {
      console.error("Error loading metrics:", error);
    }
  };

  const loadActivities = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("health_activities")
        .select("*")
        .eq("user_id", user.id)
        .order("recorded_at", { ascending: false });

      if (error) throw error;

      const decryptedActivities = await Promise.all(
        (data || []).map(async (item) => {
          const decrypted = await decryptData(item.encrypted_data, password, salt);
          return {
            id: item.id,
            type: item.activity_type,
            ...decrypted,
            recordedAt: item.recorded_at,
          };
        })
      );

      setActivities(decryptedActivities);
    } catch (error) {
      console.error("Error loading activities:", error);
    }
  };

  const loadMedicalRecords = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("health_medical_records")
        .select("*")
        .eq("user_id", user.id)
        .order("record_date", { ascending: false });

      if (error) throw error;

      const decryptedRecords = await Promise.all(
        (data || []).map(async (item) => {
          const decrypted = await decryptData(item.encrypted_data, password, salt);
          return {
            id: item.id,
            type: item.record_type,
            ...decrypted,
            date: item.record_date || "",
          };
        })
      );

      setMedicalRecords(decryptedRecords);
    } catch (error) {
      console.error("Error loading medical records:", error);
    }
  };

  const loadDocuments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("health_documents")
        .select("*")
        .eq("user_id", user.id)
        .order("document_date", { ascending: false });

      if (error) throw error;

      setDocuments(
        (data || []).map((item) => ({
          id: item.id,
          fileName: item.file_name,
          fileType: item.file_type,
          documentType: item.document_type,
          documentDate: item.document_date || "",
          notes: item.notes || "",
        }))
      );
    } catch (error) {
      console.error("Error loading documents:", error);
    }
  };

  const saveMetric = async () => {
    if (!newMetric.value) {
      toast.error("Inserisci un valore");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const dataToEncrypt = {
        value: parseFloat(newMetric.value),
        unit: newMetric.unit,
      };

      const encryptedData = await encryptData(dataToEncrypt, password, salt);

      const { error } = await supabase.from("health_metrics").insert({
        user_id: user.id,
        encrypted_data: encryptedData,
        metric_type: newMetric.type,
        recorded_at: new Date(newMetric.recordedAt).toISOString(),
      });

      if (error) throw error;

      toast.success("Dato salvato!");
      setNewMetric({ ...newMetric, value: "" });
      await loadMetrics();
    } catch (error: any) {
      console.error("Error saving metric:", error);
      toast.error("Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const saveActivity = async () => {
    if (!newActivity.value) {
      toast.error("Inserisci un valore");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const dataToEncrypt = {
        value: parseFloat(newActivity.value),
        unit: newActivity.unit,
        duration: newActivity.duration ? parseInt(newActivity.duration) : undefined,
      };

      const encryptedData = await encryptData(dataToEncrypt, password, salt);

      const { error } = await supabase.from("health_activities").insert({
        user_id: user.id,
        encrypted_data: encryptedData,
        activity_type: newActivity.type,
        recorded_at: new Date(newActivity.recordedAt).toISOString(),
      });

      if (error) throw error;

      toast.success("Attività salvata!");
      setNewActivity({ ...newActivity, value: "", duration: "" });
      await loadActivities();
    } catch (error: any) {
      console.error("Error saving activity:", error);
      toast.error("Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const saveMedicalRecord = async () => {
    if (!newMedicalRecord.name) {
      toast.error("Inserisci un nome");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const dataToEncrypt = {
        name: newMedicalRecord.name,
        details: newMedicalRecord.details,
      };

      const encryptedData = await encryptData(dataToEncrypt, password, salt);

      const { error } = await supabase.from("health_medical_records").insert({
        user_id: user.id,
        encrypted_data: encryptedData,
        record_type: newMedicalRecord.type,
        record_date: newMedicalRecord.date || null,
      });

      if (error) throw error;

      toast.success("Record medico salvato!");
      setNewMedicalRecord({ ...newMedicalRecord, name: "", details: "" });
      await loadMedicalRecords();
    } catch (error: any) {
      console.error("Error saving medical record:", error);
      toast.error("Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const deleteMetric = async (id: string) => {
    try {
      const { error } = await supabase.from("health_metrics").delete().eq("id", id);
      if (error) throw error;
      setMetrics(metrics.filter((m) => m.id !== id));
      toast.success("Eliminato");
    } catch (error) {
      console.error("Error deleting metric:", error);
      toast.error("Errore durante l'eliminazione");
    }
  };

  const deleteActivity = async (id: string) => {
    try {
      const { error } = await supabase.from("health_activities").delete().eq("id", id);
      if (error) throw error;
      setActivities(activities.filter((a) => a.id !== id));
      toast.success("Eliminato");
    } catch (error) {
      console.error("Error deleting activity:", error);
      toast.error("Errore durante l'eliminazione");
    }
  };

  const deleteMedicalRecord = async (id: string) => {
    try {
      const { error } = await supabase.from("health_medical_records").delete().eq("id", id);
      if (error) throw error;
      setMedicalRecords(medicalRecords.filter((r) => r.id !== id));
      toast.success("Eliminato");
    } catch (error) {
      console.error("Error deleting record:", error);
      toast.error("Errore durante l'eliminazione");
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      const doc = documents.find(d => d.id === id);
      if (doc) {
        // Delete from storage first
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.storage.from("health-documents").remove([`${user.id}/${id}`]);
        }
      }
      
      const { error } = await supabase.from("health_documents").delete().eq("id", id);
      if (error) throw error;
      setDocuments(documents.filter((d) => d.id !== id));
      toast.success("Documento eliminato");
    } catch (error) {
      console.error("Error deleting document:", error);
      toast.error("Errore durante l'eliminazione");
    }
  };

  const viewDocument = async (id: string) => {
    try {
      const doc = documents.find(d => d.id === id);
      if (!doc) return;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get document record to find the actual file path
      const { data: docRecord } = await supabase
        .from("health_documents")
        .select("encrypted_file_path")
        .eq("id", id)
        .single();

      if (!docRecord) {
        toast.error("Documento non trovato");
        return;
      }

      const { data } = await supabase.storage
        .from("health-documents")
        .createSignedUrl(docRecord.encrypted_file_path, 300); // 5 min expiry

      if (data?.signedUrl) {
        window.open(data.signedUrl, "_blank");
      } else {
        toast.error("Impossibile aprire il documento");
      }
    } catch (error) {
      console.error("Error viewing document:", error);
      toast.error("Errore durante l'apertura");
    }
  };

  const handleDocumentUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Il file deve essere inferiore a 10MB");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("health-documents")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase.from("health_documents").insert({
        user_id: user.id,
        encrypted_file_path: fileName,
        file_name: file.name,
        file_type: file.type,
        document_type: "report",
        document_date: new Date().toISOString().split("T")[0],
      });

      if (dbError) throw dbError;

      toast.success("Documento caricato!");
      await loadDocuments();
    } catch (error: any) {
      console.error("Error uploading document:", error);
      toast.error("Errore durante il caricamento");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getMetricIcon = (type: string) => {
    switch (type) {
      case "weight": return <Scale className="h-4 w-4" />;
      case "blood_pressure": return <Heart className="h-4 w-4" />;
      case "heart_rate": return <Activity className="h-4 w-4" />;
      case "temperature": return <Thermometer className="h-4 w-4" />;
      default: return <Heart className="h-4 w-4" />;
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "steps": return <Footprints className="h-4 w-4" />;
      case "calories": return <Flame className="h-4 w-4" />;
      case "workout": return <Dumbbell className="h-4 w-4" />;
      case "sleep": return <Moon className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const getMedicalRecordIcon = (type: string) => {
    switch (type) {
      case "condition": return <Stethoscope className="h-4 w-4" />;
      case "allergy": return <AlertCircle className="h-4 w-4" />;
      case "medication": return <Pill className="h-4 w-4" />;
      case "visit": return <Calendar className="h-4 w-4" />;
      case "vaccine": return <Syringe className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Health App Import Section */}
      <HealthAppImport 
        password={password}
        salt={salt}
        onImportComplete={loadAllData}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="metrics" className="text-xs">
            <Scale className="h-3 w-3 mr-1" />
            Metriche
          </TabsTrigger>
          <TabsTrigger value="activities" className="text-xs">
            <Activity className="h-3 w-3 mr-1" />
            Attività
          </TabsTrigger>
          <TabsTrigger value="prescriptions" className="text-xs">
            <ClipboardList className="h-3 w-3 mr-1" />
            Ricette
          </TabsTrigger>
          <TabsTrigger value="reminders" className="text-xs">
            <Bell className="h-3 w-3 mr-1" />
            Farmaci
          </TabsTrigger>
          <TabsTrigger value="medical" className="text-xs">
            <Pill className="h-3 w-3 mr-1" />
            Medici
          </TabsTrigger>
          <TabsTrigger value="documents" className="text-xs">
            <FileText className="h-3 w-3 mr-1" />
            Documenti
          </TabsTrigger>
        </TabsList>

        {/* METRICS TAB */}
        <TabsContent value="metrics" className="space-y-4">
          {/* Charts */}
          <HealthMetricsChart metrics={metrics} />
          <div className="p-4 rounded-lg bg-secondary/50 border border-border space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select
                  value={newMetric.type}
                  onValueChange={(v) => setNewMetric({ ...newMetric, type: v })}
                >
                  <SelectTrigger className="bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weight">Peso</SelectItem>
                    <SelectItem value="blood_pressure">Pressione</SelectItem>
                    <SelectItem value="heart_rate">Battito</SelectItem>
                    <SelectItem value="temperature">Temperatura</SelectItem>
                    <SelectItem value="glucose">Glicemia</SelectItem>
                    <SelectItem value="oxygen">Ossigeno</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Valore</Label>
                <Input
                  type="number"
                  value={newMetric.value}
                  onChange={(e) => setNewMetric({ ...newMetric, value: e.target.value })}
                  placeholder="Es: 70"
                  className="bg-card"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Unità</Label>
                <Input
                  value={newMetric.unit}
                  onChange={(e) => setNewMetric({ ...newMetric, unit: e.target.value })}
                  className="bg-card"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Data</Label>
                <Input
                  type="date"
                  value={newMetric.recordedAt}
                  onChange={(e) => setNewMetric({ ...newMetric, recordedAt: e.target.value })}
                  className="bg-card"
                />
              </div>
            </div>
            <Button onClick={saveMetric} disabled={saving} size="sm" className="w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Aggiungi Metrica
            </Button>
          </div>

          {/* Metrics List */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {metrics.map((metric) => (
              <div
                key={metric.id}
                className="flex items-center justify-between p-3 rounded-lg bg-card border border-border"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-primary/10 text-primary">
                    {getMetricIcon(metric.type)}
                  </div>
                  <div>
                    <div className="font-medium">
                      {metric.value} {metric.unit}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(metric.recordedAt)}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteMetric(metric.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {metrics.length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                Nessuna metrica registrata
              </p>
            )}
          </div>
        </TabsContent>

        {/* ACTIVITIES TAB */}
        <TabsContent value="activities" className="space-y-4">
          <div className="p-4 rounded-lg bg-secondary/50 border border-border space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select
                  value={newActivity.type}
                  onValueChange={(v) => setNewActivity({ ...newActivity, type: v })}
                >
                  <SelectTrigger className="bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="steps">Passi</SelectItem>
                    <SelectItem value="calories">Calorie</SelectItem>
                    <SelectItem value="workout">Allenamento</SelectItem>
                    <SelectItem value="sleep">Sonno</SelectItem>
                    <SelectItem value="distance">Distanza</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Valore</Label>
                <Input
                  type="number"
                  value={newActivity.value}
                  onChange={(e) => setNewActivity({ ...newActivity, value: e.target.value })}
                  placeholder="Es: 10000"
                  className="bg-card"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Durata (min)</Label>
                <Input
                  type="number"
                  value={newActivity.duration}
                  onChange={(e) => setNewActivity({ ...newActivity, duration: e.target.value })}
                  placeholder="Opzionale"
                  className="bg-card"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Data</Label>
                <Input
                  type="date"
                  value={newActivity.recordedAt}
                  onChange={(e) => setNewActivity({ ...newActivity, recordedAt: e.target.value })}
                  className="bg-card"
                />
              </div>
            </div>
            <Button onClick={saveActivity} disabled={saving} size="sm" className="w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Aggiungi Attività
            </Button>
          </div>

          {/* Activities List */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className="flex items-center justify-between p-3 rounded-lg bg-card border border-border"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-green-500/10 text-green-500">
                    {getActivityIcon(activity.type)}
                  </div>
                  <div>
                    <div className="font-medium">
                      {activity.value} {activity.unit}
                      {activity.duration && ` • ${activity.duration} min`}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(activity.recordedAt)}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteActivity(activity.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {activities.length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                Nessuna attività registrata
              </p>
            )}
          </div>
        </TabsContent>

        {/* PRESCRIPTIONS TAB (Ricette/Referti) */}
        <TabsContent value="prescriptions" className="space-y-4">
          <HealthPrescriptions 
            password={password} 
            salt={salt} 
            onUpdate={loadAllData}
          />
        </TabsContent>

        {/* MEDICATION REMINDERS TAB (Promemoria Farmaci) */}
        <TabsContent value="reminders" className="space-y-4">
          <HealthMedicationReminders 
            password={password} 
            salt={salt} 
            onUpdate={loadAllData}
          />
        </TabsContent>

        {/* MEDICAL RECORDS TAB */}
        <TabsContent value="medical" className="space-y-4">
          <div className="p-4 rounded-lg bg-secondary/50 border border-border space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select
                  value={newMedicalRecord.type}
                  onValueChange={(v) => setNewMedicalRecord({ ...newMedicalRecord, type: v })}
                >
                  <SelectTrigger className="bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="condition">Patologia</SelectItem>
                    <SelectItem value="allergy">Allergia</SelectItem>
                    <SelectItem value="medication">Farmaco</SelectItem>
                    <SelectItem value="visit">Visita</SelectItem>
                    <SelectItem value="vaccine">Vaccino</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Data</Label>
                <Input
                  type="date"
                  value={newMedicalRecord.date}
                  onChange={(e) => setNewMedicalRecord({ ...newMedicalRecord, date: e.target.value })}
                  className="bg-card"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Nome</Label>
              <Input
                value={newMedicalRecord.name}
                onChange={(e) => setNewMedicalRecord({ ...newMedicalRecord, name: e.target.value })}
                placeholder="Es: Diabete tipo 2, Aspirina, ecc."
                className="bg-card"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Dettagli</Label>
              <Textarea
                value={newMedicalRecord.details}
                onChange={(e) => setNewMedicalRecord({ ...newMedicalRecord, details: e.target.value })}
                placeholder="Note aggiuntive..."
                className="bg-card min-h-[60px]"
              />
            </div>
            <Button onClick={saveMedicalRecord} disabled={saving} size="sm" className="w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Aggiungi Record
            </Button>
          </div>

          {/* Medical Records List */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {medicalRecords.map((record) => (
              <div
                key={record.id}
                className="flex items-center justify-between p-3 rounded-lg bg-card border border-border"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-amber-500/10 text-amber-500">
                    {getMedicalRecordIcon(record.type)}
                  </div>
                  <div>
                    <div className="font-medium">{record.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {record.date && formatDate(record.date)}
                      {record.details && ` • ${record.details.substring(0, 30)}...`}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteMedicalRecord(record.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {medicalRecords.length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                Nessun record medico
              </p>
            )}
          </div>
        </TabsContent>

        {/* DOCUMENTS TAB */}
        <TabsContent value="documents" className="space-y-4">
          <div className="p-4 rounded-lg bg-secondary/50 border border-border">
            <Label className="cursor-pointer flex flex-col items-center gap-2 py-4">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Clicca per caricare un documento
              </span>
              <span className="text-xs text-muted-foreground">
                PDF, immagini • Max 10MB
              </span>
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={handleDocumentUpload}
                className="hidden"
                disabled={saving}
              />
            </Label>
          </div>

          {/* Documents List */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 rounded-lg bg-card border border-border"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-blue-500/10 text-blue-500">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-medium text-sm truncate max-w-[150px]">
                      {doc.fileName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {doc.documentDate && formatDate(doc.documentDate)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <HealthDocumentShare
                    documentId={doc.id}
                    fileName={doc.fileName}
                    filePath={doc.id}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => viewDocument(doc.id)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteDocument(doc.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            {documents.length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                Nessun documento caricato
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default HealthDataManager;
