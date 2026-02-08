import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Upload, Image, Video, X, Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useStorageQuota } from "@/hooks/useStorageQuota";
import { useVideoConverter } from "@/hooks/useVideoConverter";

// Convert image to JPEG format using Canvas
const convertToJpeg = async (file: File, quality: number = 0.85): Promise<File> => {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context not available"));
        return;
      }
      
      // Draw image on canvas
      ctx.drawImage(img, 0, 0);
      
      // Convert to JPEG blob
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Failed to convert image"));
            return;
          }
          
          // Create new file with .jpg extension
          const originalName = file.name.replace(/\.[^/.]+$/, "");
          const jpegFile = new File([blob], `${originalName}.jpg`, {
            type: "image/jpeg",
          });
          
          console.log(`Immagine convertita: ${file.name} → ${jpegFile.name} (${(file.size / 1024).toFixed(1)}KB → ${(jpegFile.size / 1024).toFixed(1)}KB)`);
          resolve(jpegFile);
        },
        "image/jpeg",
        quality
      );
    };
    
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = URL.createObjectURL(file);
  });
};

interface MemoryUploaderProps {
  onUploadComplete?: () => void;
}

const MemoryUploader = ({ onUploadComplete }: MemoryUploaderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [year, setYear] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { checkQuota, refresh: refreshQuota } = useStorageQuota();
  const { convert: convertVideo, isLoading: isLoadingFFmpeg, isConverting, progress: videoProgress } = useVideoConverter();

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    const isImage = selectedFile.type.startsWith("image/");
    const isVideo = selectedFile.type.startsWith("video/");
    
    if (!isImage && !isVideo) {
      toast.error("Formato non supportato. Usa immagini o video.");
      return;
    }

    setIsProcessing(true);
    let processedFile = selectedFile;

    try {
      // Convert images to JPEG (except if already JPEG)
      if (isImage && !selectedFile.type.includes("jpeg") && !selectedFile.type.includes("jpg")) {
        toast.info("Conversione in JPEG...");
        processedFile = await convertToJpeg(selectedFile, 0.85);
        toast.success("Immagine convertita in JPEG");
      }

      // Convert videos to MP4 H.264
      if (isVideo) {
        toast.info("Preparazione video per la compressione...");
        const convertedVideo = await convertVideo(selectedFile);
        if (convertedVideo) {
          processedFile = convertedVideo;
        }
      }

      // Check storage quota after processing
      const quotaType = isImage ? "photos" : "videos";
      const quotaCheck = checkQuota(quotaType, processedFile.size);
      if (!quotaCheck.allowed) {
        toast.error(quotaCheck.message);
        setIsProcessing(false);
        return;
      }

      setFile(processedFile);
      
      // Create preview
      if (isImage) {
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target?.result as string);
        reader.readAsDataURL(processedFile);
      } else {
        setPreview(null);
      }
    } catch (error) {
      console.error("Processing error:", error);
      toast.warning("Elaborazione fallita, uso file originale");
      setFile(selectedFile);
    } finally {
      setIsProcessing(false);
    }
  }, [checkQuota, convertVideo]);

  const handleUpload = async () => {
    if (!file || !title.trim()) {
      toast.error("Inserisci un titolo e seleziona un file.");
      return;
    }

    setIsUploading(true);

    try {
      // Generate unique filename
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `memories/${fileName}`;

      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from("life-memories")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("life-memories")
        .getPublicUrl(filePath);

      // Save metadata to database
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non autenticato");

      const { error: dbError } = await supabase.from("memories").insert({
        title: title.trim(),
        description: description.trim() || null,
        file_path: publicUrl,
        file_type: file.type.startsWith("image/") ? "image" : "video",
        year: year ? parseInt(year) : null,
        user_id: user.id,
      });

      if (dbError) throw dbError;

      toast.success("Ricordo caricato con successo!");
      
      // Reset form and refresh quota
      setFile(null);
      setPreview(null);
      setTitle("");
      setDescription("");
      setYear("");
      setIsOpen(false);
      
      refreshQuota();
      onUploadComplete?.();
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Errore durante il caricamento. Riprova.");
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setPreview(null);
    setTitle("");
    setDescription("");
    setYear("");
    setIsOpen(false);
  };

  if (!isOpen) {
    return (
      <Button 
        variant="glow" 
        size="lg" 
        onClick={() => setIsOpen(true)}
        className="group"
      >
        <Upload className="h-5 w-5 group-hover:scale-110 transition-transform" />
        Carica un Ricordo
      </Button>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto p-6 rounded-2xl bg-card border border-border backdrop-blur-md">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-display text-xl font-semibold">Nuovo Ricordo</h3>
        <button
          onClick={resetForm}
          className="p-2 rounded-lg hover:bg-secondary transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* File Upload Area */}
      <div className="mb-6">
        {/* Processing/Converting State */}
        {(isProcessing || isLoadingFFmpeg || isConverting) && (
          <div className="w-full h-40 flex flex-col items-center justify-center bg-secondary rounded-xl gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <div className="text-center">
              <p className="text-sm font-medium">{videoProgress.message || "Elaborazione in corso..."}</p>
              {videoProgress.percent > 0 && (
                <div className="mt-2 w-48">
                  <Progress value={videoProgress.percent} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">{videoProgress.percent}%</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* File Input */}
        {!file && !isProcessing && !isLoadingFFmpeg && !isConverting && (
          <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-secondary/50 transition-all">
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <div className="flex gap-2">
                <Image className="h-8 w-8" />
                <Video className="h-8 w-8" />
              </div>
              <p className="text-sm">Clicca per caricare foto o video</p>
              <p className="text-xs">JPG, PNG, GIF, MP4, WebM (max 50MB)</p>
              <p className="text-xs text-primary">Conversione automatica inclusa</p>
            </div>
            <input
              type="file"
              className="hidden"
              accept="image/*,video/*"
              onChange={handleFileSelect}
            />
          </label>
        )}

        {/* File Preview */}
        {file && !isProcessing && !isLoadingFFmpeg && !isConverting && (
          <div className="relative">
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                className="w-full h-40 object-cover rounded-xl"
              />
            ) : (
              <div className="w-full h-40 flex items-center justify-center bg-secondary rounded-xl">
                <div className="text-center text-muted-foreground">
                  <Video className="h-12 w-12 mx-auto mb-2" />
                  <p className="text-sm">{file.name}</p>
                  <p className="text-xs text-primary mt-1">Video compresso e pronto</p>
                </div>
              </div>
            )}
            <button
              onClick={() => {
                setFile(null);
                setPreview(null);
              }}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-background/80 backdrop-blur-sm hover:bg-destructive transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Form Fields */}
      <div className="space-y-4">
        <div>
          <Input
            placeholder="Titolo del ricordo *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-secondary border-border"
            disabled={isProcessing || isLoadingFFmpeg || isConverting}
          />
        </div>
        
        <div>
          <Textarea
            placeholder="Descrizione (opzionale)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-secondary border-border resize-none"
            rows={3}
            disabled={isProcessing || isLoadingFFmpeg || isConverting}
          />
        </div>

        <div>
          <Input
            type="number"
            placeholder="Anno (opzionale)"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            min="1900"
            max={new Date().getFullYear()}
            className="bg-secondary border-border"
          />
        </div>

        <Button
          variant="glow"
          className="w-full"
          onClick={handleUpload}
          disabled={!file || !title.trim() || isUploading || isProcessing || isLoadingFFmpeg || isConverting}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Caricamento...
            </>
          ) : (
            <>
              <Check className="h-5 w-5" />
              Pubblica per Sempre
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default MemoryUploader;
