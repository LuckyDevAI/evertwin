import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Download, Shield, Key, Loader2, UsbIcon, Lock, CheckCircle, HardDrive, Mail, RefreshCw, Copy, Monitor } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { markBackupDone } from "@/components/BackupSuggestionBanner";

// Generate 10-char alphanumeric code
const generateAccessCode = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars (0,O,1,I)
  const array = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(array, (b) => chars[b % chars.length]).join("");
};

const EncryptedExport = () => {
  const [exporting, setExporting] = useState(false);
  const [exportComplete, setExportComplete] = useState(false);
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [mode, setMode] = useState<"desktop" | "usb">("desktop");

  const isNative = Capacitor.isNativePlatform();

  // AES-256 encryption using Web Crypto API
  const encryptWithCode = async (data: string, code: string): Promise<string> => {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw", encoder.encode(code), "PBKDF2", false, ["deriveKey"]
    );
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(data));
    const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encrypted), salt.length + iv.length);
    return btoa(String.fromCharCode(...combined));
  };

  const handleExport = async () => {
    setExporting(true);
    setExportComplete(false);
    setEmailSent(false);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      // Generate access code
      const code = generateAccessCode();
      setAccessCode(code);

      // Fetch all user data
      const [memoriesRes, heirsRes, profileRes, storiesRes, musicRes, workRes, sportRes] = await Promise.all([
        supabase.from("memories").select("*").eq("user_id", user.id),
        supabase.from("heirs").select("*").eq("owner_id", user.id),
        supabase.from("profiles").select("*").eq("user_id", user.id).single(),
        supabase.from("stories").select("*").eq("user_id", user.id),
        supabase.from("music_preferences").select("*").eq("user_id", user.id),
        supabase.from("work_experiences").select("*").eq("user_id", user.id),
        supabase.from("sport_activities").select("*").eq("user_id", user.id),
      ]);

      const exportData = {
        version: "2.0",
        format: "GEMELLO_DIGITALE_BACKUP",
        exportDate: new Date().toISOString(),
        owner: {
          email: user.email,
          profile: profileRes.data,
        },
        authorizedHeirs: heirsRes.data?.map(h => ({
          email: h.heir_email,
          name: h.heir_name,
          relationship: h.relationship,
        })) || [],
        memories: memoriesRes.data || [],
        stories: storiesRes.data || [],
        music: musicRes.data || [],
        work: workRes.data || [],
        sport: sportRes.data || [],
        metadata: {
          totalMemories: memoriesRes.data?.length || 0,
          totalHeirs: heirsRes.data?.length || 0,
          totalStories: storiesRes.data?.length || 0,
          encryptedAt: new Date().toISOString(),
          accessCodeRequired: true,
        },
      };

      // Encrypt with access code
      const encryptedPayload = await encryptWithCode(JSON.stringify(exportData), code);

      const finalPackage = {
        format: "GEMELLO_DIGITALE_BACKUP_V2",
        version: "2.0",
        createdAt: new Date().toISOString(),
        ownerEmail: user.email,
        encryptionMethod: "AES-256-GCM-PBKDF2",
        accessCodeLength: 10,
        encryptedPayload,
        instructions: {
          it: "Questo file contiene un backup criptato del Gemello Digitale. Per decifrarlo serve il codice di accesso a 10 caratteri inviato via email.",
          en: "This file contains an encrypted Digital Twin backup. A 10-character access code sent via email is required to decrypt it.",
        },
      };

      // Download file
      const blob = new Blob([JSON.stringify(finalPackage, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateStr = new Date().toISOString().split("T")[0];
      a.download = `gemello-backup-${user.email?.split("@")[0]}-${dateStr}.gdtwin`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Log the export
      const keyHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
      const keyHashHex = Array.from(new Uint8Array(keyHash)).map(b => b.toString(16).padStart(2, "0")).join("");

      await supabase.from("encrypted_exports").insert({
        owner_id: user.id,
        export_key_hash: keyHashHex,
      });

      setExportComplete(true);

      // Mark backup done so the suggestion banner resets
      const estimatedSize = new Blob([JSON.stringify(exportData)]).size;
      markBackupDone(estimatedSize);

      toast.success("Backup scaricato! Salva il file su disco o USB.");
    } catch (error: any) {
      console.error("Export error:", error);
      toast.error("Errore durante il backup: " + error.message);
      setAccessCode(null);
    } finally {
      setExporting(false);
    }
  };

  const sendKeyByEmail = async () => {
    if (!accessCode) return;
    setSendingEmail(true);
    try {
      const { error } = await supabase.functions.invoke("send-backup-key", {
        body: {
          backupKey: accessCode,
          backupDate: new Date().toLocaleDateString("it-IT", {
            day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
          }),
        },
      });
      if (error) throw error;
      setEmailSent(true);
      toast.success("Chiave di accesso inviata via email!");
    } catch (error: any) {
      console.error("Email error:", error);
      toast.error("Errore invio email: " + error.message);
    } finally {
      setSendingEmail(false);
    }
  };

  const copyCode = () => {
    if (!accessCode) return;
    navigator.clipboard.writeText(accessCode);
    toast.success("Codice copiato!");
  };

  const regenerateCode = () => {
    setAccessCode(generateAccessCode());
    setExportComplete(false);
    setEmailSent(false);
    toast.info("Nuovo codice generato. Esegui di nuovo il backup.");
  };

  return (
    <div className="p-6 rounded-2xl bg-card border border-border space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-primary glow-primary mb-4">
          {mode === "desktop" ? (
            <Monitor className="h-8 w-8 text-primary-foreground" />
          ) : (
            <UsbIcon className="h-8 w-8 text-primary-foreground" />
          )}
        </div>
        <h3 className="font-display text-xl font-semibold mb-2">
          Backup Gemello Digitale
        </h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Scarica un backup criptato dei tuoi dati. Un codice di accesso a 10 caratteri verrà generato e inviato alla tua email.
        </p>
      </div>

      {/* Mode Selector */}
      {!isNative && (
        <div className="flex gap-2">
          <Button
            variant={mode === "desktop" ? "default" : "outline"}
            className="flex-1"
            onClick={() => setMode("desktop")}
          >
            <HardDrive className="h-4 w-4" />
            Disco Fisso
          </Button>
          <Button
            variant={mode === "usb" ? "default" : "outline"}
            className="flex-1"
            onClick={() => setMode("usb")}
          >
            <UsbIcon className="h-4 w-4" />
            Chiavetta USB
          </Button>
        </div>
      )}

      {/* Security Features */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
          <Shield className="h-5 w-5 text-primary" />
          <div className="text-sm">
            <div className="font-medium">Crittografia AES-256</div>
            <div className="text-muted-foreground text-xs">Standard militare</div>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
          <Key className="h-5 w-5 text-primary" />
          <div className="text-sm">
            <div className="font-medium">Codice a 10 Caratteri</div>
            <div className="text-muted-foreground text-xs">Alfanumerico unico</div>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
          <Mail className="h-5 w-5 text-primary" />
          <div className="text-sm">
            <div className="font-medium">Invio via Email</div>
            <div className="text-muted-foreground text-xs">Chiave nella tua inbox</div>
          </div>
        </div>
      </div>

      {/* Step 1: Generate & Download */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">1</span>
          {mode === "desktop" ? "Genera e scarica il backup su disco" : "Genera e scarica il backup per USB"}
        </div>
        <Button
          variant="glow"
          size="lg"
          className="w-full"
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Generazione in corso...
            </>
          ) : exportComplete ? (
            <>
              <CheckCircle className="h-5 w-5" />
              Backup Scaricato!
            </>
          ) : (
            <>
              <Download className="h-5 w-5" />
              Genera Backup Criptato
            </>
          )}
        </Button>
      </div>

      {/* Access Code Display */}
      {accessCode && (
        <div className="space-y-4">
          {/* Step 2: View Code */}
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">2</span>
            Il tuo codice di accesso
          </div>
          <div className="p-4 rounded-xl bg-secondary/80 border border-primary/30">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-2">Codice di Accesso (10 caratteri)</p>
              <div className="font-mono text-2xl sm:text-3xl tracking-[0.3em] font-bold text-primary py-3">
                {accessCode}
              </div>
              <div className="flex justify-center gap-2 mt-3">
                <Button variant="outline" size="sm" onClick={copyCode}>
                  <Copy className="h-4 w-4" />
                  Copia
                </Button>
                <Button variant="outline" size="sm" onClick={regenerateCode}>
                  <RefreshCw className="h-4 w-4" />
                  Rigenera
                </Button>
              </div>
            </div>
          </div>

          {/* Step 3: Send by Email */}
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">3</span>
            Invia la chiave alla tua email
          </div>
          <Button
            variant={emailSent ? "outline" : "glow"}
            size="lg"
            className="w-full"
            onClick={sendKeyByEmail}
            disabled={sendingEmail || emailSent}
          >
            {sendingEmail ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Invio in corso...
              </>
            ) : emailSent ? (
              <>
                <CheckCircle className="h-5 w-5" />
                Email Inviata!
              </>
            ) : (
              <>
                <Mail className="h-5 w-5" />
                Invia Chiave via Email
              </>
            )}
          </Button>

          {emailSent && (
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
              <p className="text-sm text-center">
                ✅ Chiave inviata alla tua email!
                <br />
                <span className="text-muted-foreground">
                  {mode === "desktop"
                    ? "Salva il file .gdtwin sul tuo disco fisso."
                    : "Copia il file .gdtwin sulla tua chiavetta USB."}
                </span>
                <br />
                <span className="text-xs text-muted-foreground mt-1 block">
                  ⚠️ Senza il codice a 10 caratteri non potrai aprire il backup.
                </span>
              </p>
            </div>
          )}
        </div>
      )}

      {/* Warning */}
      <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
        <p className="text-xs text-center text-muted-foreground">
          <Lock className="h-3 w-3 inline mr-1" />
          Il backup è protetto con crittografia AES-256. Senza il codice di accesso i dati sono inaccessibili.
        </p>
      </div>
    </div>
  );
};

export default EncryptedExport;
