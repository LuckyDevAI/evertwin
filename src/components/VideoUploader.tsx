import { useState, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Video, Upload, Trash2, Play, Calendar, Loader2, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useStorageQuota, STORAGE_LIMITS_DISPLAY } from "@/hooks/useStorageQuota";
import { useVideoConverter } from "@/hooks/useVideoConverter";

interface VideoItem {
  id: string;
  title: string;
  description: string | null;
  file_path: string;
  video_date: string | null;
  duration_seconds: number | null;
  created_at: string;
}

interface VideoUploaderProps {
  onSave?: () => void;
}

const VideoUploader = ({ onSave }: VideoUploaderProps) => {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoDate, setVideoDate] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [enableCompression, setEnableCompression] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { checkQuota, refresh: refreshQuota, usage, formatBytes, getUsagePercent } = useStorageQuota();
  const { convert, isLoading: isConverterLoading, isConverting, progress: conversionProgress, error: conversionError } = useVideoConverter();

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { data, error } = await supabase
        .from("videos" as any)
        .select("*")
        .eq("user_id", userData.user.id)
        .order("video_date", { ascending: false, nullsFirst: false });

      if (error) throw error;
      setVideos((data as unknown as VideoItem[]) || []);
    } catch (error) {
      console.error("Error fetching videos:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("video/")) {
        toast({
          title: "Errore",
          description: "Seleziona un file video valido",
          variant: "destructive",
        });
        return;
      }

      // Check storage quota
      const quotaCheck = checkQuota("videos", file.size);
      if (!quotaCheck.allowed) {
        toast({
          title: "Spazio insufficiente",
          description: quotaCheck.message,
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !title.trim()) {
      toast({
        title: "Errore",
        description: "Seleziona un video e inserisci un titolo",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Utente non autenticato");

      // Convert video if compression is enabled
      let fileToUpload = selectedFile;
      if (enableCompression) {
        const convertedFile = await convert(selectedFile);
        if (convertedFile) {
          fileToUpload = convertedFile;
          
          // Show compression results
          if (convertedFile.size < selectedFile.size) {
            const savings = ((selectedFile.size - convertedFile.size) / selectedFile.size * 100).toFixed(0);
            toast({
              title: "Video compresso!",
              description: `Risparmiato ${savings}% di spazio (${formatBytes(selectedFile.size)} → ${formatBytes(convertedFile.size)})`,
            });
          }
        }
      }

      // Re-check quota with final file size
      const quotaCheck = checkQuota("videos", fileToUpload.size);
      if (!quotaCheck.allowed) {
        toast({
          title: "Spazio insufficiente",
          description: quotaCheck.message,
          variant: "destructive",
        });
        setUploading(false);
        return;
      }

      const fileExt = fileToUpload.name.split(".").pop();
      const fileName = `${userData.user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("videos")
        .upload(fileName, fileToUpload);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("videos")
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase
        .from("videos" as any)
        .insert({
          user_id: userData.user.id,
          title: title.trim(),
          description: description.trim() || null,
          file_path: urlData.publicUrl,
          video_date: videoDate || null,
        });

      if (insertError) throw insertError;

      toast({ title: "Video caricato!" });
      resetForm();
      fetchVideos();
      refreshQuota();
      onSave?.();
    } catch (error) {
      console.error("Error uploading video:", error);
      toast({
        title: "Errore",
        description: "Impossibile caricare il video",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, filePath: string) => {
    try {
      // Extract file name from URL
      const fileName = filePath.split("/videos/")[1];
      if (fileName) {
        await supabase.storage.from("videos").remove([fileName]);
      }

      const { error } = await supabase
        .from("videos" as any)
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast({ title: "Video eliminato" });
      fetchVideos();
      refreshQuota();
    } catch (error) {
      console.error("Error deleting video:", error);
      toast({
        title: "Errore",
        description: "Impossibile eliminare il video",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setVideoDate("");
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-primary mb-3">
          <Video className="h-6 w-6 text-primary-foreground" />
        </div>
        <h3 className="font-display text-lg font-semibold">I Tuoi Video</h3>
        <p className="text-sm text-muted-foreground">
          Carica i video dei momenti più importanti
        </p>
        <div className="mt-2 text-xs text-muted-foreground">
          Spazio usato: {formatBytes(usage.videos)} / {STORAGE_LIMITS_DISPLAY.videos} ({getUsagePercent("videos").toFixed(0)}%)
        </div>
      </div>

      {/* Upload Form */}
      <div className="space-y-3 p-4 border border-border rounded-xl bg-secondary/20">
        <div>
          <Label htmlFor="video-file">Seleziona Video</Label>
          <Input
            id="video-file"
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="cursor-pointer"
          />
          {selectedFile && (
            <p className="text-xs text-muted-foreground mt-1">
              {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
            </p>
          )}
        </div>

        {/* Compression Toggle */}
        <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg border border-primary/20">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">Comprimi video</p>
                <span className="text-[10px] px-1.5 py-0.5 bg-primary/20 text-primary rounded-full font-medium">Consigliato</span>
              </div>
              <p className="text-xs text-muted-foreground">720p H.264, risparmia fino al 70% di spazio</p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={enableCompression}
              onChange={(e) => setEnableCompression(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-muted rounded-full peer peer-checked:bg-primary transition-colors peer-focus:ring-2 peer-focus:ring-primary/20 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
          </label>
        </div>

        {/* Conversion Progress */}
        {(isConverterLoading || isConverting) && (
          <div className="p-3 bg-secondary/50 rounded-lg space-y-2">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span className="text-sm">{conversionProgress.message}</span>
            </div>
            <Progress value={conversionProgress.percent} className="h-2" />
          </div>
        )}

        {conversionError && (
          <p className="text-xs text-destructive">{conversionError}</p>
        )}

        <div>
          <Label htmlFor="video-title">Titolo</Label>
          <Input
            id="video-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Es: Vacanze al mare 2023"
          />
        </div>

        <div>
          <Label htmlFor="video-date">Data (opzionale)</Label>
          <Input
            id="video-date"
            type="date"
            value={videoDate}
            onChange={(e) => setVideoDate(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="video-description">Descrizione (opzionale)</Label>
          <Textarea
            id="video-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrivi questo momento..."
            className="min-h-[80px]"
          />
        </div>

        <Button
          onClick={handleUpload}
          disabled={uploading || isConverting || isConverterLoading || !selectedFile}
          className="w-full"
        >
          {isConverterLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Caricamento convertitore...
            </>
          ) : isConverting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Conversione in corso...
            </>
          ) : uploading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Caricamento...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              {enableCompression ? "Comprimi e Carica" : "Carica Video"}
            </>
          )}
        </Button>
      </div>

      {/* Videos List */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto">
        {videos.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Video className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Nessun video ancora.</p>
            <p className="text-sm">Carica il tuo primo video!</p>
          </div>
        ) : (
          videos.map((video) => (
            <div
              key={video.id}
              className="p-4 border border-border rounded-xl bg-card hover:border-primary/50 transition-colors"
            >
              <div className="flex justify-between items-start">
                <div
                  className="flex-1 cursor-pointer"
                  onClick={() => setSelectedVideo(video)}
                >
                  <div className="flex items-center gap-2">
                    <Play className="h-4 w-4 text-primary" />
                    <h4 className="font-medium">{video.title}</h4>
                  </div>
                  {video.video_date && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(video.video_date).toLocaleDateString("it-IT", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                  )}
                  {video.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {video.description}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(video.id, video.file_path)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Video Player Modal */}
      {selectedVideo && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-background/95 backdrop-blur-md p-4"
          onClick={() => setSelectedVideo(null)}
        >
          <div
            className="relative max-w-4xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedVideo(null)}
              className="absolute -top-10 right-0 text-muted-foreground hover:text-foreground"
            >
              Chiudi ✕
            </button>
            <video
              src={selectedVideo.file_path}
              controls
              autoPlay
              className="w-full max-h-[70vh] rounded-xl"
            />
            <div className="mt-4 text-center">
              <h3 className="font-display text-xl font-bold">
                {selectedVideo.title}
              </h3>
              {selectedVideo.description && (
                <p className="text-muted-foreground mt-2">
                  {selectedVideo.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoUploader;
