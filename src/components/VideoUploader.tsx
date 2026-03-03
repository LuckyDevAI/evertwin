import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Video, Upload, Trash2, Play, Calendar, Loader2, Zap, Camera, Mic, StopCircle, Shield, MapPin } from "lucide-react";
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
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [permissionStatus, setPermissionStatus] = useState<{ camera: string; mic: string; location: string }>({ camera: "prompt", mic: "prompt", location: "prompt" });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();
  const { checkQuota, refresh: refreshQuota, usage, formatBytes, getUsagePercent } = useStorageQuota();
  const { convert, isLoading: isConverterLoading, isConverting, progress: conversionProgress, error: conversionError } = useVideoConverter();

  // Don't auto-check permissions on mount — on iOS/Capacitor it triggers native camera dialog

  const checkPermissions = useCallback(async () => {
    try {
      const camPerm = await navigator.permissions.query({ name: "camera" as PermissionName });
      const micPerm = await navigator.permissions.query({ name: "microphone" as PermissionName });
      let locState = "prompt";
      try {
        const locPerm = await navigator.permissions.query({ name: "geolocation" as PermissionName });
        locState = locPerm.state;
        locPerm.onchange = () => setPermissionStatus(p => ({ ...p, location: locPerm.state }));
      } catch { /* geolocation permission query not supported */ }
      setPermissionStatus({ camera: camPerm.state, mic: micPerm.state, location: locState });
      camPerm.onchange = () => setPermissionStatus(p => ({ ...p, camera: camPerm.state }));
      micPerm.onchange = () => setPermissionStatus(p => ({ ...p, mic: micPerm.state }));
    } catch {
      // permissions API not supported
    }
  }, []);

  const requestPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach(t => t.stop());
      // Request geolocation
      navigator.geolocation.getCurrentPosition(() => {}, () => {});
      checkPermissions();
      toast({ title: "Permessi concessi!", description: "Fotocamera, microfono e posizione attivi" });
    } catch {
      toast({ title: "Permessi negati", description: "Abilita fotocamera, microfono e posizione nelle impostazioni del browser", variant: "destructive" });
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.play();
      }
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm" });
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => handleRecordingComplete();
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => setRecordingTime(t => t + 1), 1000);
      checkPermissions();
    } catch {
      toast({ title: "Errore", description: "Impossibile accedere a fotocamera/microfono", variant: "destructive" });
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    streamRef.current?.getTracks().forEach(t => t.stop());
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    setIsRecording(false);
    if (videoPreviewRef.current) videoPreviewRef.current.srcObject = null;
  };

  const handleRecordingComplete = () => {
    const blob = new Blob(chunksRef.current, { type: "video/webm" });
    const file = new File([blob], `registrazione_${Date.now()}.webm`, { type: "video/webm" });
    setSelectedFile(file);
    if (!title) setTitle(`Video ${new Date().toLocaleDateString("it-IT")}`);
    toast({ title: "Video registrato!", description: `Durata: ${formatTime(recordingTime)}. Premi Carica per salvare.` });
  };

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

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
      
      // Generate signed URLs for each video
      const videosWithUrls = await Promise.all(
        ((data as unknown as VideoItem[]) || []).map(async (video) => {
          // If file_path is already a full URL (legacy), keep it; otherwise generate signed URL
          if (video.file_path.startsWith("http")) {
            return video;
          }
          const { data: signedData } = await supabase.storage
            .from("videos")
            .createSignedUrl(video.file_path, 3600); // 1 hour expiry
          return { ...video, file_path: signedData?.signedUrl || video.file_path };
        })
      );
      
      setVideos(videosWithUrls);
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

      const { error: insertError } = await supabase
        .from("videos" as any)
        .insert({
          user_id: userData.user.id,
          title: title.trim(),
          description: description.trim() || null,
          file_path: fileName,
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

  const handleDelete = async (id: string, _filePath: string) => {
    try {
      // Get original file path from DB before deleting
      const { data: videoRecord } = await supabase
        .from("videos" as any)
        .select("file_path")
        .eq("id", id)
        .maybeSingle();
      
      const storagePath = (videoRecord as any)?.file_path;
      if (storagePath) {
        // Handle both legacy full URLs and new storage paths
        const fileName = storagePath.startsWith("http") 
          ? storagePath.split("/videos/")[1]?.split("?")[0]
          : storagePath;
        if (fileName) {
          await supabase.storage.from("videos").remove([fileName]);
        }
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

      {/* Permissions Banner */}
      {(permissionStatus.camera !== "granted" || permissionStatus.mic !== "granted" || permissionStatus.location !== "granted") && (
        <div className="p-4 border border-primary/30 rounded-xl bg-primary/5 space-y-2">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <h4 className="font-medium text-sm">Permessi richiesti</h4>
          </div>
          <p className="text-xs text-muted-foreground">Per registrare video brevi serve l'accesso a fotocamera, microfono e posizione.</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`px-2 py-0.5 rounded-full ${permissionStatus.camera === "granted" ? "bg-green-500/20 text-green-400" : "bg-muted text-muted-foreground"}`}>
              <Camera className="h-3 w-3 inline mr-1" />Fotocamera: {permissionStatus.camera === "granted" ? "✓" : "—"}
            </span>
            <span className={`px-2 py-0.5 rounded-full ${permissionStatus.mic === "granted" ? "bg-green-500/20 text-green-400" : "bg-muted text-muted-foreground"}`}>
              <Mic className="h-3 w-3 inline mr-1" />Microfono: {permissionStatus.mic === "granted" ? "✓" : "—"}
            </span>
            <span className={`px-2 py-0.5 rounded-full ${permissionStatus.location === "granted" ? "bg-green-500/20 text-green-400" : "bg-muted text-muted-foreground"}`}>
              <MapPin className="h-3 w-3 inline mr-1" />Posizione: {permissionStatus.location === "granted" ? "✓" : "—"}
            </span>
          </div>
          <Button size="sm" variant="outline" onClick={requestPermissions} className="mt-1">
            <Shield className="h-3 w-3 mr-1" /> Concedi permessi
          </Button>
        </div>
      )}

      {/* Record Video */}
      <div className="p-4 border border-border rounded-xl bg-secondary/20 space-y-3">
        <h4 className="font-medium text-sm flex items-center gap-2">
          <Camera className="h-4 w-4 text-primary" /> Registra adesso
        </h4>
        <p className="text-xs text-muted-foreground">720p H.264, risparmia fino al 70% di spazio</p>
        {isRecording && (
          <div className="relative rounded-lg overflow-hidden bg-black aspect-video">
            <video ref={videoPreviewRef} muted playsInline className="w-full h-full object-cover" />
            <div className="absolute top-3 right-3 flex items-center gap-2 bg-destructive/90 text-destructive-foreground px-3 py-1 rounded-full text-xs font-medium animate-pulse">
              <span className="w-2 h-2 bg-destructive-foreground rounded-full" />
              REC {formatTime(recordingTime)}
            </div>
          </div>
        )}
        <Button
          onClick={isRecording ? stopRecording : startRecording}
          variant={isRecording ? "destructive" : "outline"}
          className="w-full"
          disabled={uploading || isConverting}
        >
          {isRecording ? (
            <><StopCircle className="h-4 w-4 mr-2" /> Ferma registrazione ({formatTime(recordingTime)})</>
          ) : (
            <><Camera className="h-4 w-4 mr-2" /> Registra video breve</>
          )}
        </Button>
        {selectedFile && selectedFile.name.startsWith("registrazione_") && (
          <p className="text-xs text-green-400">✓ Video registrato pronto per il caricamento ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</p>
        )}
      </div>

      {/* Upload Form */}
      <div className="space-y-3 p-4 border border-border rounded-xl bg-secondary/20">
        <div>
          <Label htmlFor="video-file">Seleziona Video da file</Label>
          <Input
            id="video-file"
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="cursor-pointer"
          />
          {selectedFile && !selectedFile.name.startsWith("registrazione_") && (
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
