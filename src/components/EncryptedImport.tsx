import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Upload, Lock, Loader2, CheckCircle, FileUp, Eye, EyeOff, AlertTriangle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface BackupPackage {
  format: string;
  version: string;
  encryptionMethod: string;
  encryptedPayload: string;
  ownerEmail?: string;
}

interface ExportData {
  version: string;
  format: string;
  owner: { email: string; profile: any };
  memories: any[];
  stories: any[];
  music: any[];
  work: any[];
  sport: any[];
  authorizedHeirs: any[];
}

const EncryptedImport = () => {
  const [file, setFile] = useState<File | null>(null);
  const [accessCode, setAccessCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [done, setDone] = useState(false);
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const decryptWithCode = async (encryptedBase64: string, code: string): Promise<string> => {
    const raw = atob(encryptedBase64);
    const combined = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) combined[i] = raw.charCodeAt(i);

    const salt = combined.slice(0, 16);
    const iv = combined.slice(16, 28);
    const ciphertext = combined.slice(28);

    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw", encoder.encode(code), "PBKDF2", false, ["deriveKey"]
    );
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
    return new TextDecoder().decode(decrypted);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.endsWith(".gdtwin")) {
      toast.error("Seleziona un file .gdtwin valido");
      return;
    }
    setFile(f);
    setDone(false);
    setStats(null);
  };

  const handleRestore = async () => {
    if (!file || accessCode.length !== 10) return;
    setRestoring(true);
    setProgress(0);
    setDone(false);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      // Step 1: Read file
      setStage("Lettura file...");
      setProgress(10);
      const text = await file.text();
      const pkg: BackupPackage = JSON.parse(text);

      if (pkg.format !== "GEMELLO_DIGITALE_BACKUP_V2") {
        throw new Error("Formato file non valido");
      }

      // Step 2: Decrypt
      setStage("Decrittazione in corso...");
      setProgress(30);
      let data: ExportData;
      try {
        const json = await decryptWithCode(pkg.encryptedPayload, accessCode);
        data = JSON.parse(json);
      } catch {
        throw new Error("Codice di accesso errato o file corrotto");
      }

      if (data.format !== "GEMELLO_DIGITALE_BACKUP") {
        throw new Error("Contenuto backup non valido");
      }

      const restored: Record<string, number> = {};

      // Step 3: Restore profile
      setStage("Ripristino profilo...");
      setProgress(40);
      if (data.owner?.profile) {
        const p = data.owner.profile;
        await supabase.from("profiles").upsert({
          user_id: user.id,
          display_name: p.display_name,
          first_name: p.first_name,
          last_name: p.last_name,
          birth_date: p.birth_date,
          phone: p.phone,
          email: user.email,
        }, { onConflict: "user_id" });
        restored.profilo = 1;
      }

      // Step 4: Restore memories
      setStage("Ripristino ricordi...");
      setProgress(50);
      if (data.memories?.length) {
        for (const m of data.memories) {
          await supabase.from("memories").upsert({
            id: m.id,
            user_id: user.id,
            title: m.title,
            description: m.description,
            file_path: m.file_path,
            file_type: m.file_type,
            year: m.year,
          }, { onConflict: "id" });
        }
        restored.ricordi = data.memories.length;
      }

      // Step 5: Restore stories
      setStage("Ripristino storie...");
      setProgress(60);
      if (data.stories?.length) {
        for (const s of data.stories) {
          await supabase.from("stories").upsert({
            id: s.id,
            user_id: user.id,
            title: s.title,
            content: s.content,
            story_date: s.story_date,
          }, { onConflict: "id" });
        }
        restored.storie = data.stories.length;
      }

      // Step 6: Restore music
      setStage("Ripristino musica...");
      setProgress(70);
      if (data.music?.length) {
        for (const m of data.music) {
          await supabase.from("music_preferences").upsert({
            id: m.id,
            user_id: user.id,
            title: m.title,
            artist: m.artist,
            album: m.album,
            genre: m.genre,
            source: m.source,
            source_url: m.source_url,
          }, { onConflict: "id" });
        }
        restored.musica = data.music.length;
      }

      // Step 7: Restore work
      setStage("Ripristino lavoro...");
      setProgress(80);
      if (data.work?.length) {
        for (const w of data.work) {
          await supabase.from("work_experiences").upsert({
            id: w.id,
            user_id: user.id,
            company: w.company,
            role: w.role,
            description: w.description,
            start_date: w.start_date,
            end_date: w.end_date,
            is_current: w.is_current,
            sector: w.sector,
            skills: w.skills,
            notes: w.notes,
          }, { onConflict: "id" });
        }
        restored.lavoro = data.work.length;
      }

      // Step 8: Restore sport
      setStage("Ripristino sport...");
      setProgress(90);
      if (data.sport?.length) {
        for (const s of data.sport) {
          await supabase.from("sport_activities").upsert({
            id: s.id,
            user_id: user.id,
            activity_type: s.activity_type,
            title: s.title,
            description: s.description,
            duration_minutes: s.duration_minutes,
            distance_km: s.distance_km,
            calories: s.calories,
            activity_date: s.activity_date,
            notes: s.notes,
          }, { onConflict: "id" });
        }
        restored.sport = data.sport.length;
      }

      setProgress(100);
      setStage("Completato!");
      setDone(true);
      setStats(restored);
      toast.success("Backup ripristinato con successo!");
    } catch (error: any) {
      console.error("Restore error:", error);
      toast.error(error.message || "Errore durante il ripristino");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-card border border-border space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-primary glow-primary mb-4">
          <Upload className="h-8 w-8 text-primary-foreground" />
        </div>
        <h3 className="font-display text-xl font-semibold mb-2">Ripristina Backup</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Carica un file .gdtwin e inserisci il codice a 10 caratteri per ripristinare i tuoi dati.
        </p>
      </div>

      {/* Step 1: File Upload */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">1</span>
          Seleziona il file di backup
        </div>
        <div
          className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".gdtwin"
            className="hidden"
            onChange={handleFileSelect}
          />
          {file ? (
            <div className="flex items-center justify-center gap-2 text-primary">
              <FileUp className="h-5 w-5" />
              <span className="font-medium">{file.name}</span>
              <span className="text-xs text-muted-foreground">({(file.size / 1024).toFixed(1)} KB)</span>
            </div>
          ) : (
            <div className="space-y-2">
              <FileUp className="h-8 w-8 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Clicca per selezionare un file .gdtwin</p>
            </div>
          )}
        </div>
      </div>

      {/* Step 2: Access Code */}
      {file && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">2</span>
            Inserisci il codice di accesso
          </div>
          <div className="relative">
            <Input
              type={showCode ? "text" : "password"}
              placeholder="Codice a 10 caratteri"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value.toUpperCase().slice(0, 10))}
              className="font-mono text-center text-lg tracking-[0.2em] pr-10"
              maxLength={10}
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setShowCode(!showCode)}
            >
              {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            {accessCode.length}/10 caratteri
          </p>
        </div>
      )}

      {/* Step 3: Restore */}
      {file && accessCode.length === 10 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">3</span>
            Avvia il ripristino
          </div>

          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground">
              I dati esistenti con lo stesso ID verranno sovrascritti. Questa operazione non è reversibile.
            </p>
          </div>

          <Button
            variant="glow"
            size="lg"
            className="w-full"
            onClick={handleRestore}
            disabled={restoring || done}
          >
            {restoring ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                {stage}
              </>
            ) : done ? (
              <>
                <CheckCircle className="h-5 w-5" />
                Ripristino Completato!
              </>
            ) : (
              <>
                <Lock className="h-5 w-5" />
                Decifra e Ripristina
              </>
            )}
          </Button>

          {restoring && <Progress value={progress} className="h-2" />}
        </div>
      )}

      {/* Results */}
      {done && stats && (
        <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 space-y-2">
          <p className="text-sm font-medium text-center">✅ Dati ripristinati:</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(stats).map(([key, val]) => (
              <div key={key} className="text-center p-2 rounded-lg bg-secondary/50">
                <div className="text-lg font-bold text-primary">{val}</div>
                <div className="text-xs text-muted-foreground capitalize">{key}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default EncryptedImport;
