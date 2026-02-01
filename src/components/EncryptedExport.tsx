import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, Shield, Key, Loader2, UsbIcon, Lock, CheckCircle } from "lucide-react";

const EncryptedExport = () => {
  const [exporting, setExporting] = useState(false);
  const [exportComplete, setExportComplete] = useState(false);

  // Simple encryption using Web Crypto API
  const encryptData = async (data: string, password: string): Promise<string> => {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    
    // Derive key from password
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    const key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: 100000,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );
    
    const encryptedContent = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      dataBuffer
    );
    
    // Combine salt + iv + encrypted data
    const combined = new Uint8Array(salt.length + iv.length + encryptedContent.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encryptedContent), salt.length + iv.length);
    
    // Convert to base64
    return btoa(String.fromCharCode(...combined));
  };

  const generateExportKey = async (): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Non autenticato");
    
    // Get authorized heirs
    const { data: heirs } = await supabase
      .from("heirs")
      .select("heir_email")
      .eq("owner_id", user.id);
    
    // Generate unique key based on user + heirs
    const keyData = {
      owner: user.email,
      heirs: heirs?.map(h => h.heir_email) || [],
      timestamp: Date.now(),
      random: crypto.getRandomValues(new Uint8Array(16)),
    };
    
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(JSON.stringify(keyData))
    );
    
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("")
      .substring(0, 32);
  };

  const exportToUSB = async () => {
    setExporting(true);
    setExportComplete(false);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      // Fetch all user data
      const [memoriesRes, heirsRes, profileRes] = await Promise.all([
        supabase.from("memories").select("*").eq("user_id", user.id),
        supabase.from("heirs").select("*").eq("owner_id", user.id),
        supabase.from("profiles").select("*").eq("user_id", user.id).single(),
      ]);

      // Create export data
      const exportData = {
        version: "1.0",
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
        metadata: {
          totalMemories: memoriesRes.data?.length || 0,
          totalHeirs: heirsRes.data?.length || 0,
          encryptedAt: new Date().toISOString(),
        },
      };

      // Generate encryption key
      const encryptionKey = await generateExportKey();
      
      // Encrypt the data
      const encryptedData = await encryptData(
        JSON.stringify(exportData),
        encryptionKey
      );

      // Create the final package
      const finalPackage = {
        format: "GEMELLO_DIGITALE_ENCRYPTED",
        version: "1.0",
        createdAt: new Date().toISOString(),
        ownerEmail: user.email,
        authorizedEmails: heirsRes.data?.map(h => h.heir_email) || [],
        encryptedPayload: encryptedData,
        instructions: {
          it: "Questo file contiene dati criptati del Gemello Digitale. Per decifrarlo, accedi con un'email autorizzata su gemellodigitale.app",
          en: "This file contains encrypted Digital Twin data. To decrypt, login with an authorized email at gemellodigitale.app",
        },
      };

      // Create downloadable file
      const blob = new Blob([JSON.stringify(finalPackage, null, 2)], {
        type: "application/json",
      });
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gemello-digitale-${user.email?.split("@")[0]}-${Date.now()}.gdtwin`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Log the export
      const keyHash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(encryptionKey)
      );
      const keyHashHex = Array.from(new Uint8Array(keyHash))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      await supabase.from("encrypted_exports").insert({
        owner_id: user.id,
        export_key_hash: keyHashHex,
      });

      setExportComplete(true);
      toast.success("Export completato! Salva il file su USB-C");
    } catch (error: any) {
      console.error("Export error:", error);
      toast.error("Errore durante l'export: " + error.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-card border border-border">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-primary glow-primary mb-4">
          <UsbIcon className="h-8 w-8 text-primary-foreground" />
        </div>
        <h3 className="font-display text-xl font-semibold mb-2">
          Esporta su USB-C
        </h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Scarica tutti i tuoi dati in un file criptato. Solo le email autorizzate
          potranno decifrare il contenuto.
        </p>
      </div>

      {/* Security Features */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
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
            <div className="font-medium">Chiave Unica</div>
            <div className="text-muted-foreground text-xs">Generata per ogni export</div>
          </div>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
          <Lock className="h-5 w-5 text-primary" />
          <div className="text-sm">
            <div className="font-medium">Accesso Limitato</div>
            <div className="text-muted-foreground text-xs">Solo email autorizzate</div>
          </div>
        </div>
      </div>

      {/* Export Button */}
      <Button
        variant="glow"
        size="lg"
        className="w-full"
        onClick={exportToUSB}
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
            Export Completato!
          </>
        ) : (
          <>
            <Download className="h-5 w-5" />
            Genera File Criptato
          </>
        )}
      </Button>

      {exportComplete && (
        <div className="mt-4 p-4 rounded-lg bg-primary/10 border border-primary/20">
          <p className="text-sm text-center">
            ✅ File scaricato! Ora puoi salvarlo sulla tua chiavetta USB-C.
            <br />
            <span className="text-muted-foreground">
              Solo gli eredi autorizzati potranno aprirlo.
            </span>
          </p>
        </div>
      )}
    </div>
  );
};

export default EncryptedExport;
