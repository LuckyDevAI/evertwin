import { useState, useRef, useEffect } from "react";
import { Activity, Cpu, Database, Wifi, Camera, Loader2, Trash2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const ACCEPTED_FORMATS = ".jpeg,.jpg,.png,.gif";
const MAX_SIZE_MB = 5;

const DigitalTwinVisual = () => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchAvatar = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setIsAuthenticated(true);

      const { data } = await supabase
        .from("profiles")
        .select("avatar_url")
        .eq("user_id", user.id)
        .single();

      if (data?.avatar_url) setAvatarUrl(data.avatar_url);
    };
    fetchAvatar();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/gif"];
    if (!validTypes.includes(file.type)) {
      toast.error("Formato non supportato. Usa JPEG, PNG o GIF.");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`L'immagine deve essere inferiore a ${MAX_SIZE_MB}MB`);
      return;
    }

    try {
      setUploading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-avatars")
        .upload(fileName, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("profile-avatars")
        .getPublicUrl(fileName);

      const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("user_id", user.id);
      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      toast.success("Foto del Gemello aggiornata!");
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error("Errore durante il caricamento");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    try {
      setUploading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const { error: deleteError } = await supabase.storage
        .from("profile-avatars")
        .remove([`${user.id}/avatar.jpg`, `${user.id}/avatar.png`, `${user.id}/avatar.jpeg`, `${user.id}/avatar.gif`]);
      if (deleteError) console.warn("Storage delete warning:", deleteError);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("user_id", user.id);
      if (updateError) throw updateError;

      setAvatarUrl(null);
      toast.success("Foto del Gemello rimossa");
    } catch (error: any) {
      console.error("Remove error:", error);
      toast.error("Errore durante la rimozione");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="relative w-full max-w-lg mx-auto" style={{ paddingBottom: 'calc(100% + 3.5rem)' }}>
      {/* Outer Ring */}
      <div className="absolute inset-0 rounded-full border border-border/50 animate-spin-slow" />
      
      {/* Middle Ring */}
      <div className="absolute inset-8 rounded-full border border-primary/30" style={{ animationDirection: 'reverse' }}>
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-primary glow-primary" />
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-accent glow-accent" />
      </div>

      {/* Inner Ring */}
      <div className="absolute inset-16 rounded-full border border-accent/30 animate-spin-slow" />

      {/* Center Core - clickable for upload */}
      <div
        className={`absolute inset-24 rounded-full overflow-hidden flex items-center justify-center ${
          isAuthenticated ? "cursor-pointer group" : ""
        } ${avatarUrl ? "" : "bg-gradient-primary glow-primary"}`}
        onClick={() => isAuthenticated && fileInputRef.current?.click()}
        title={isAuthenticated ? "Clicca per caricare la tua foto" : ""}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Gemello Digitale"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-primary-foreground font-display text-xl font-bold">
            Gemello
          </div>
        )}

        {/* Upload overlay on hover */}
        {isAuthenticated && !uploading && (
          <div className="absolute inset-0 rounded-full bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
            <Camera className="h-6 w-6 text-primary" />
            <span className="text-xs text-foreground font-medium">
              {avatarUrl ? "Cambia" : "Carica"}
            </span>
            <span className="text-[10px] text-muted-foreground">
              JPG, PNG, GIF
            </span>
          </div>
        )}

        {/* Uploading spinner */}
        {uploading && (
          <div className="absolute inset-0 rounded-full bg-background/80 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FORMATS}
        onChange={handleUpload}
        className="hidden"
        disabled={uploading}
      />

      {/* Action buttons below the circle */}
      {isAuthenticated && !uploading && (
        <div className="absolute -bottom-14 left-1/2 -translate-x-1/2 flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-xs gap-1"
            onClick={() => fileInputRef.current?.click()}
          >
            {avatarUrl ? (
              <>
                <RefreshCw className="h-3 w-3" />
                Cambia
              </>
            ) : (
              <>
                <Camera className="h-3 w-3" />
                Carica Foto
              </>
            )}
          </Button>
          {avatarUrl && (
            <Button
              size="sm"
              variant="outline"
              className="text-xs gap-1 text-destructive hover:text-destructive"
              onClick={handleRemove}
            >
              <Trash2 className="h-3 w-3" />
              Rimuovi
            </Button>
          )}
        </div>
      )}

      {/* Floating Elements */}
      <div className="absolute top-4 right-8 animate-float">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Cpu className="h-6 w-6 text-primary" />
        </div>
      </div>

      <div className="absolute bottom-12 left-4 animate-float-delayed">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Database className="h-6 w-6 text-accent" />
        </div>
      </div>

      <div className="absolute top-1/3 -left-4 animate-float">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Wifi className="h-6 w-6 text-primary" />
        </div>
      </div>

      <div className="absolute bottom-1/3 -right-4 animate-float-delayed">
        <div className="p-3 rounded-xl bg-card border border-border backdrop-blur-sm">
          <Activity className="h-6 w-6 text-accent" />
        </div>
      </div>

      {/* Data Lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 400">
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(180 100% 50% / 0)" />
            <stop offset="50%" stopColor="hsl(180 100% 50% / 0.5)" />
            <stop offset="100%" stopColor="hsl(180 100% 50% / 0)" />
          </linearGradient>
        </defs>
        <path
          d="M 50 200 Q 150 100, 200 200 T 350 200"
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="2"
          strokeDasharray="10 5"
          className="animate-pulse"
        />
        <path
          d="M 200 50 Q 100 150, 200 200 T 200 350"
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="2"
          strokeDasharray="10 5"
          className="animate-pulse"
          style={{ animationDelay: '0.5s' }}
        />
      </svg>
    </div>
  );
};

export default DigitalTwinVisual;
