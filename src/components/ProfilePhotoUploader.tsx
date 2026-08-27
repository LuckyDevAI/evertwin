import { useState, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Camera, Loader2, Upload, User, Trash2 } from "lucide-react";
import { useSignedAvatarUrl, invalidateAvatarUrl } from "@/lib/avatarUrl";

const ProfilePhotoUploader = () => {
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const { url: avatarUrl, refresh: refreshAvatar } = useSignedAvatarUrl(avatarPath);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("avatar_url, display_name")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      
      if (data) {
        setAvatarPath(data.avatar_url ?? null);
        setDisplayName(data.display_name);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);

      const file = event.target.files?.[0];
      if (!file) {
        setUploading(false);
        return;
      }

      // Validate file type
      const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
      if (!allowedTypes.includes(file.type)) {
        toast.error("Formato non supportato. Usa JPG, PNG o GIF.");
        setUploading(false);
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("L'immagine deve essere inferiore a 5MB");
        setUploading(false);
        return;
      }

      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        console.error("Auth error:", authError);
        toast.error("Devi effettuare il login per caricare una foto");
        setUploading(false);
        return;
      }

      console.log("Upload: user authenticated:", user.id);

      // Use a fixed filename to always overwrite
      const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const fileName = `${user.id}/avatar.${fileExt}`;

      console.log("Upload: uploading to path:", fileName, "size:", file.size, "type:", file.type);

      // First, try to remove any existing avatar files to avoid conflicts
      const possibleExts = ["jpg", "jpeg", "png", "gif", "webp"];
      const filesToRemove = possibleExts.map(ext => `${user.id}/avatar.${ext}`);
      
      await supabase.storage
        .from("profile-avatars")
        .remove(filesToRemove);

      console.log("Upload: cleaned old files");

      // Upload new file
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("profile-avatars")
        .upload(fileName, file, { 
          cacheControl: "3600",
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) {
        console.error("Storage upload error:", JSON.stringify(uploadError));
        toast.error(`Errore upload: ${uploadError.message}`);
        setUploading(false);
        return;
      }

      console.log("Upload: success, path:", uploadData?.path);

      // Il bucket è privato: salviamo il path e generiamo un URL firmato
      invalidateAvatarUrl(fileName);

      // Update profile with avatar path
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: fileName })
        .eq("user_id", user.id);

      if (updateError) {
        console.error("Profile update error:", JSON.stringify(updateError));
        toast.error(`Errore aggiornamento profilo: ${updateError.message}`);
        setUploading(false);
        return;
      }

      setAvatarPath(fileName);
      toast.success("Foto profilo aggiornata!");
    } catch (error: any) {
      console.error("Upload catch error:", error?.message, error?.statusCode, JSON.stringify(error));
      toast.error(`Errore: ${error?.message || "Errore sconosciuto"}`);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeAvatar = async () => {
    try {
      setUploading(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      // Remove from storage
      const { error: deleteError } = await supabase.storage
        .from("profile-avatars")
        .remove([`${user.id}/avatar.jpg`, `${user.id}/avatar.png`, `${user.id}/avatar.jpeg`, `${user.id}/avatar.webp`]);

      if (deleteError) console.warn("Storage delete warning:", deleteError);

      // Update profile
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      invalidateAvatarUrl(avatarPath);
      setAvatarPath(null);
      toast.success("Foto profilo rimossa");
    } catch (error: any) {
      console.error("Error removing avatar:", error);
      toast.error("Errore durante la rimozione");
    } finally {
      setUploading(false);
    }
  };

  const getInitials = () => {
    if (displayName) {
      return displayName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
    }
    return "GT";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-xl font-semibold flex items-center gap-2">
          <Camera className="h-5 w-5 text-primary" />
          Foto del Titolare
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Carica una foto che ti rappresenti nel tuo Gemello Digitale
        </p>
      </div>

      {/* Avatar Preview */}
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <Avatar className="h-40 w-40 border-4 border-primary/30 rounded-2xl">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt="Foto profilo" onError={refreshAvatar} className="object-cover" />
            ) : null}
            <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-4xl font-display rounded-2xl">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-2xl">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
        </div>

        {/* Suggestion Box */}
        <div className="p-4 rounded-lg bg-secondary/50 border border-border max-w-md text-center">
          <User className="h-5 w-5 text-primary mx-auto mb-2" />
          <p className="text-sm font-medium">Consiglio</p>
          <p className="text-xs text-muted-foreground mt-1">
            Per risultati migliori, carica una foto a <strong>mezzo busto</strong> o a <strong>figura intera</strong>. 
            La foto verrà mostrata nel tuo Gemello Digitale e agli eredi.
          </p>
        </div>

        {/* Upload Controls */}
        <div className="flex gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpeg,.jpg,.png,.gif"
            onChange={uploadAvatar}
            className="hidden"
            disabled={uploading}
          />
          
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            variant="glow"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {avatarUrl ? "Cambia Foto" : "Carica Foto"}
          </Button>

          {avatarUrl && (
            <Button
              onClick={removeAvatar}
              disabled={uploading}
              variant="outline"
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Rimuovi
            </Button>
          )}
        </div>

        {/* Format hints */}
        <p className="text-xs text-muted-foreground text-center">
          Formati supportati: JPG, PNG, GIF • Max 5MB
        </p>
      </div>
    </div>
  );
};

export default ProfilePhotoUploader;
