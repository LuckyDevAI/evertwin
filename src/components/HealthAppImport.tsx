import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { 
  Smartphone, 
  Upload, 
  Apple, 
  Loader2,
  FileJson,
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import { encryptData } from "@/lib/healthCrypto";
import { supabase } from "@/integrations/supabase/client";

interface HealthAppImportProps {
  password: string;
  salt: string;
  onImportComplete: () => void;
}

interface ParsedHealthData {
  metrics: Array<{
    type: string;
    value: number;
    unit: string;
    recordedAt: string;
  }>;
  activities: Array<{
    type: string;
    value: number;
    unit: string;
    recordedAt: string;
    duration?: number;
  }>;
}

const HealthAppImport = ({ password, salt, onImportComplete }: HealthAppImportProps) => {
  const [importing, setImporting] = useState(false);
  const [importSource, setImportSource] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseAppleHealthXML = (xmlContent: string): ParsedHealthData => {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlContent, "text/xml");
    
    const result: ParsedHealthData = { metrics: [], activities: [] };
    
    // Parse Record elements (metrics)
    const records = xmlDoc.querySelectorAll("Record");
    records.forEach((record) => {
      const type = record.getAttribute("type") || "";
      const value = parseFloat(record.getAttribute("value") || "0");
      const unit = record.getAttribute("unit") || "";
      const startDate = record.getAttribute("startDate") || "";
      
      // Map Apple Health types to our types
      const typeMapping: Record<string, { type: string; category: "metric" | "activity" }> = {
        "HKQuantityTypeIdentifierBodyMass": { type: "weight", category: "metric" },
        "HKQuantityTypeIdentifierHeight": { type: "height", category: "metric" },
        "HKQuantityTypeIdentifierHeartRate": { type: "heart_rate", category: "metric" },
        "HKQuantityTypeIdentifierBloodPressureSystolic": { type: "blood_pressure_systolic", category: "metric" },
        "HKQuantityTypeIdentifierBloodPressureDiastolic": { type: "blood_pressure_diastolic", category: "metric" },
        "HKQuantityTypeIdentifierBloodGlucose": { type: "blood_sugar", category: "metric" },
        "HKQuantityTypeIdentifierBodyTemperature": { type: "temperature", category: "metric" },
        "HKQuantityTypeIdentifierOxygenSaturation": { type: "oxygen_saturation", category: "metric" },
        "HKQuantityTypeIdentifierStepCount": { type: "steps", category: "activity" },
        "HKQuantityTypeIdentifierDistanceWalkingRunning": { type: "walking", category: "activity" },
        "HKQuantityTypeIdentifierActiveEnergyBurned": { type: "calories", category: "activity" },
        "HKQuantityTypeIdentifierAppleExerciseTime": { type: "exercise", category: "activity" },
      };
      
      const mapping = typeMapping[type];
      if (mapping && !isNaN(value)) {
        if (mapping.category === "metric") {
          result.metrics.push({
            type: mapping.type,
            value,
            unit: unit || "unità",
            recordedAt: startDate,
          });
        } else {
          result.activities.push({
            type: mapping.type,
            value,
            unit: unit || "unità",
            recordedAt: startDate,
          });
        }
      }
    });
    
    // Limit to last 100 entries per category to avoid overwhelming
    result.metrics = result.metrics.slice(-100);
    result.activities = result.activities.slice(-100);
    
    return result;
  };

  const parseGoogleFitJSON = (jsonContent: string): ParsedHealthData => {
    const result: ParsedHealthData = { metrics: [], activities: [] };
    
    try {
      const data = JSON.parse(jsonContent);
      
      // Google Fit export format varies, handle common structures
      if (Array.isArray(data)) {
        data.forEach((item: any) => {
          if (item.fitnessActivity || item.activityType) {
            result.activities.push({
              type: item.activityType || "exercise",
              value: item.duration || item.value || 0,
              unit: "minuti",
              recordedAt: item.startTime || item.date || new Date().toISOString(),
              duration: item.duration,
            });
          } else if (item.weight || item.heartRate || item.steps) {
            if (item.weight) {
              result.metrics.push({
                type: "weight",
                value: item.weight,
                unit: "kg",
                recordedAt: item.date || new Date().toISOString(),
              });
            }
            if (item.heartRate) {
              result.metrics.push({
                type: "heart_rate",
                value: item.heartRate,
                unit: "bpm",
                recordedAt: item.date || new Date().toISOString(),
              });
            }
            if (item.steps) {
              result.activities.push({
                type: "steps",
                value: item.steps,
                unit: "passi",
                recordedAt: item.date || new Date().toISOString(),
              });
            }
          }
        });
      }
      
      // Limit entries
      result.metrics = result.metrics.slice(-100);
      result.activities = result.activities.slice(-100);
    } catch (e) {
      console.error("Error parsing Google Fit JSON:", e);
    }
    
    return result;
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const content = await file.text();
      let parsedData: ParsedHealthData;

      if (file.name.endsWith(".xml") || importSource === "apple") {
        parsedData = parseAppleHealthXML(content);
      } else {
        parsedData = parseGoogleFitJSON(content);
      }

      if (parsedData.metrics.length === 0 && parsedData.activities.length === 0) {
        toast.error("Nessun dato valido trovato nel file");
        return;
      }

      // Save to database
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      let savedMetrics = 0;
      let savedActivities = 0;

      // Save metrics
      for (const metric of parsedData.metrics) {
        try {
          const encryptedData = await encryptData(
            { value: metric.value, unit: metric.unit },
            password,
            salt
          );

          await supabase.from("health_metrics").insert({
            user_id: user.id,
            encrypted_data: encryptedData,
            metric_type: metric.type,
            recorded_at: new Date(metric.recordedAt).toISOString(),
          });
          savedMetrics++;
        } catch (e) {
          console.error("Error saving metric:", e);
        }
      }

      // Save activities
      for (const activity of parsedData.activities) {
        try {
          const encryptedData = await encryptData(
            { value: activity.value, unit: activity.unit, duration: activity.duration },
            password,
            salt
          );

          await supabase.from("health_activities").insert({
            user_id: user.id,
            encrypted_data: encryptedData,
            activity_type: activity.type,
            recorded_at: new Date(activity.recordedAt).toISOString(),
          });
          savedActivities++;
        } catch (e) {
          console.error("Error saving activity:", e);
        }
      }

      toast.success(
        `Importati ${savedMetrics} metriche e ${savedActivities} attività!`
      );
      onImportComplete();
    } catch (error: any) {
      console.error("Error importing health data:", error);
      toast.error("Errore durante l'importazione");
    } finally {
      setImporting(false);
      setImportSource(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const triggerFileSelect = (source: string) => {
    setImportSource(source);
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
        <div className="flex items-center gap-3 mb-3">
          <Smartphone className="h-5 w-5 text-primary" />
          <h4 className="font-semibold">Importa da App Salute</h4>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Importa i tuoi dati esportati dalle app di salute. I dati verranno criptati e salvati in modo sicuro.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Apple Health */}
          <button
            onClick={() => triggerFileSelect("apple")}
            disabled={importing}
            className="flex items-center gap-3 p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all text-left group"
          >
            <div className="p-2 rounded-lg bg-zinc-800 group-hover:bg-zinc-700 transition-colors">
              <Apple className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="font-medium">Apple Health</div>
              <div className="text-xs text-muted-foreground">
                File XML esportato
              </div>
            </div>
            {importing && importSource === "apple" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 text-muted-foreground" />
            )}
          </button>

          {/* Google Fit */}
          <button
            onClick={() => triggerFileSelect("google")}
            disabled={importing}
            className="flex items-center gap-3 p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all text-left group"
          >
            <div className="p-2 rounded-lg bg-blue-500/20 group-hover:bg-blue-500/30 transition-colors">
              <svg className="h-6 w-6 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <div className="flex-1">
              <div className="font-medium">Google Fit</div>
              <div className="text-xs text-muted-foreground">
                File JSON esportato
              </div>
            </div>
            {importing && importSource === "google" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 text-muted-foreground" />
            )}
          </button>

          {/* Generic Health Data */}
          <button
            onClick={() => triggerFileSelect("generic")}
            disabled={importing}
            className="flex items-center gap-3 p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all text-left group sm:col-span-2"
          >
            <div className="p-2 rounded-lg bg-secondary group-hover:bg-secondary/80 transition-colors">
              <FileJson className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <div className="font-medium">Altro file salute</div>
              <div className="text-xs text-muted-foreground">
                Importa file XML o JSON da altre app
              </div>
            </div>
            {importing && importSource === "generic" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </div>
      </div>

      {/* Instructions */}
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-medium text-amber-500 mb-1">Come esportare i dati:</p>
            <ul className="text-muted-foreground space-y-1">
              <li><strong>Apple Health:</strong> Apri l'app Salute → Profilo → Esporta tutti i dati sanitari</li>
              <li><strong>Google Fit:</strong> Vai su takeout.google.com → Seleziona Fit → Esporta</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xml,.json"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  );
};

export default HealthAppImport;
