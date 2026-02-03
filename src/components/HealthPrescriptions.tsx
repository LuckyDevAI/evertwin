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
  FileText,
  Plus,
  Loader2,
  Trash2,
  Upload,
  Eye,
  Pill,
  Stethoscope,
  ClipboardList,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import { encryptData, decryptData } from "@/lib/healthCrypto";
import HealthDocumentShare from "@/components/HealthDocumentShare";

interface HealthPrescriptionsProps {
  password: string;
  salt: string;
  onUpdate?: () => void;
}

interface Prescription {
  id: string;
  type: string;
  name: string;
  doctor: string;
  dosage: string;
  notes: string;
  prescriptionDate: string;
  expiryDate: string;
  documentId?: string;
  documentName?: string;
}

const HealthPrescriptions = ({ password, salt, onUpdate }: HealthPrescriptionsProps) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  const [newPrescription, setNewPrescription] = useState({
    type: "medication",
    name: "",
    doctor: "",
    dosage: "",
    notes: "",
    prescriptionDate: new Date().toISOString().split("T")[0],
    expiryDate: "",
  });

  useEffect(() => {
    loadPrescriptions();
  }, []);

  const loadPrescriptions = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("health_prescriptions")
        .select("*")
        .eq("user_id", user.id)
        .order("prescription_date", { ascending: false });

      if (error) throw error;

      const decryptedPrescriptions = await Promise.all(
        (data || []).map(async (item) => {
          const decrypted = await decryptData(item.encrypted_data, password, salt);
          return {
            id: item.id,
            type: item.prescription_type,
            prescriptionDate: item.prescription_date || "",
            expiryDate: item.expiry_date || "",
            ...decrypted,
          };
        })
      );

      setPrescriptions(decryptedPrescriptions);
    } catch (error) {
      console.error("Error loading prescriptions:", error);
    } finally {
      setLoading(false);
    }
  };

  const savePrescription = async () => {
    if (!newPrescription.name) {
      toast.error("Inserisci il nome del farmaco/referto");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const dataToEncrypt = {
        name: newPrescription.name,
        doctor: newPrescription.doctor,
        dosage: newPrescription.dosage,
        notes: newPrescription.notes,
      };

      const encryptedData = await encryptData(dataToEncrypt, password, salt);

      const { error } = await supabase.from("health_prescriptions").insert({
        user_id: user.id,
        encrypted_data: encryptedData,
        prescription_type: newPrescription.type,
        prescription_date: newPrescription.prescriptionDate || null,
        expiry_date: newPrescription.expiryDate || null,
      });

      if (error) throw error;

      toast.success("Ricetta/Referto salvato!");
      setNewPrescription({
        type: "medication",
        name: "",
        doctor: "",
        dosage: "",
        notes: "",
        prescriptionDate: new Date().toISOString().split("T")[0],
        expiryDate: "",
      });
      await loadPrescriptions();
      onUpdate?.();
    } catch (error: any) {
      console.error("Error saving prescription:", error);
      toast.error("Errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const deletePrescription = async (id: string) => {
    try {
      const { error } = await supabase.from("health_prescriptions").delete().eq("id", id);
      if (error) throw error;
      setPrescriptions(prescriptions.filter((p) => p.id !== id));
      toast.success("Eliminato");
      onUpdate?.();
    } catch (error) {
      console.error("Error deleting prescription:", error);
      toast.error("Errore durante l'eliminazione");
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const isExpiringSoon = (expiryDate: string) => {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    const now = new Date();
    const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 7 && diffDays > 0;
  };

  const isExpired = (expiryDate: string) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "medication":
        return <Pill className="h-4 w-4" />;
      case "report":
        return <FileText className="h-4 w-4" />;
      case "referral":
        return <ClipboardList className="h-4 w-4" />;
      case "visit":
        return <Stethoscope className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "medication":
        return "Ricetta Farmaco";
      case "report":
        return "Referto";
      case "referral":
        return "Impegnativa";
      case "visit":
        return "Visita";
      default:
        return type;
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
      {/* Add New Prescription Form */}
      <div className="p-4 rounded-lg bg-secondary/50 border border-border space-y-3">
        <h3 className="text-sm font-medium flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Aggiungi Ricetta/Referto
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Tipo</Label>
            <Select
              value={newPrescription.type}
              onValueChange={(v) => setNewPrescription({ ...newPrescription, type: v })}
            >
              <SelectTrigger className="bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="medication">Ricetta Farmaco</SelectItem>
                <SelectItem value="report">Referto Medico</SelectItem>
                <SelectItem value="referral">Impegnativa</SelectItem>
                <SelectItem value="visit">Visita Specialistica</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Medico</Label>
            <Input
              value={newPrescription.doctor}
              onChange={(e) => setNewPrescription({ ...newPrescription, doctor: e.target.value })}
              placeholder="Dr. Rossi"
              className="bg-card"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Nome Farmaco/Esame</Label>
          <Input
            value={newPrescription.name}
            onChange={(e) => setNewPrescription({ ...newPrescription, name: e.target.value })}
            placeholder="Es: Tachipirina 1000mg, Emocromo completo..."
            className="bg-card"
          />
        </div>

        {newPrescription.type === "medication" && (
          <div className="space-y-1">
            <Label className="text-xs">Dosaggio/Posologia</Label>
            <Input
              value={newPrescription.dosage}
              onChange={(e) => setNewPrescription({ ...newPrescription, dosage: e.target.value })}
              placeholder="Es: 1 compressa 3 volte al giorno"
              className="bg-card"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Data Prescrizione</Label>
            <Input
              type="date"
              value={newPrescription.prescriptionDate}
              onChange={(e) => setNewPrescription({ ...newPrescription, prescriptionDate: e.target.value })}
              className="bg-card"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Scadenza</Label>
            <Input
              type="date"
              value={newPrescription.expiryDate}
              onChange={(e) => setNewPrescription({ ...newPrescription, expiryDate: e.target.value })}
              className="bg-card"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Note</Label>
          <Textarea
            value={newPrescription.notes}
            onChange={(e) => setNewPrescription({ ...newPrescription, notes: e.target.value })}
            placeholder="Note aggiuntive..."
            className="bg-card min-h-[60px]"
          />
        </div>

        <Button onClick={savePrescription} disabled={saving} size="sm" className="w-full">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Salva
        </Button>
      </div>

      {/* Prescriptions List */}
      <div className="space-y-2 max-h-80 overflow-y-auto">
        {prescriptions.map((prescription) => (
          <div
            key={prescription.id}
            className={`p-3 rounded-lg bg-card border ${
              isExpired(prescription.expiryDate)
                ? "border-destructive/50 bg-destructive/5"
                : isExpiringSoon(prescription.expiryDate)
                ? "border-amber-500/50 bg-amber-500/5"
                : "border-border"
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-full ${
                  prescription.type === "medication" 
                    ? "bg-green-500/10 text-green-500"
                    : prescription.type === "report"
                    ? "bg-blue-500/10 text-blue-500"
                    : "bg-purple-500/10 text-purple-500"
                }`}>
                  {getTypeIcon(prescription.type)}
                </div>
                <div className="flex-1">
                  <div className="font-medium flex items-center gap-2">
                    {prescription.name}
                    {isExpired(prescription.expiryDate) && (
                      <span className="text-xs text-destructive flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Scaduta
                      </span>
                    )}
                    {isExpiringSoon(prescription.expiryDate) && !isExpired(prescription.expiryDate) && (
                      <span className="text-xs text-amber-500 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        In scadenza
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-secondary px-2 py-0.5 rounded">{getTypeLabel(prescription.type)}</span>
                      {prescription.doctor && <span>Dr. {prescription.doctor}</span>}
                    </div>
                    {prescription.dosage && (
                      <div className="flex items-center gap-1">
                        <Pill className="h-3 w-3" />
                        {prescription.dosage}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      {prescription.prescriptionDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(prescription.prescriptionDate)}
                        </span>
                      )}
                      {prescription.expiryDate && (
                        <span className={isExpired(prescription.expiryDate) ? "text-destructive" : ""}>
                          → Scade: {formatDate(prescription.expiryDate)}
                        </span>
                      )}
                    </div>
                    {prescription.notes && (
                      <div className="text-muted-foreground mt-1">{prescription.notes}</div>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => deletePrescription(prescription.id)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        {prescriptions.length === 0 && (
          <p className="text-center text-muted-foreground py-4">
            Nessuna ricetta o referto salvato
          </p>
        )}
      </div>
    </div>
  );
};

export default HealthPrescriptions;
