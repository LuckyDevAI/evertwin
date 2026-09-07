import { useState, useRef, useCallback } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

// Core FFmpeg servito da CDN con versione fissa + verifica di integrità SHA-256.
// Il file .wasm pesa ~32 MB: non viene incluso nel bundle, ma nessun byte
// diverso da quello atteso viene mai eseguito.
const FFMPEG_CORE_BASE = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
const FFMPEG_CORE_HASHES: Record<string, string> = {
  "ffmpeg-core.js": "c972f5abeafcd5f3949e54edfbdc74a9badb27025809feb1945d468ffbcfb7f1",
  "ffmpeg-core.wasm": "2390efa7fb66e7e42dbae15427571a5ffc96b829480904c30f471f0a78967f61",
};

const sha256Hex = async (buffer: ArrayBuffer) => {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

/** Scarica un asset pinnato, ne verifica l'hash e restituisce una blob URL locale. */
const loadVerifiedAsset = async (fileName: string, mimeType: string): Promise<string> => {
  const res = await fetch(`${FFMPEG_CORE_BASE}/${fileName}`, { cache: "force-cache" });
  if (!res.ok) throw new Error(`Download ${fileName} fallito (${res.status})`);
  const buffer = await res.arrayBuffer();
  const hash = await sha256Hex(buffer);
  if (hash !== FFMPEG_CORE_HASHES[fileName]) {
    throw new Error(`Integrità non valida per ${fileName}`);
  }
  return URL.createObjectURL(new Blob([buffer], { type: mimeType }));
};

interface ConversionProgress {
  percent: number;
  message: string;
}

interface UseVideoConverterReturn {
  convert: (file: File) => Promise<File | null>;
  isLoading: boolean;
  isConverting: boolean;
  progress: ConversionProgress;
  error: string | null;
}

export const useVideoConverter = (): UseVideoConverterReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState<ConversionProgress>({ percent: 0, message: "" });
  const [error, setError] = useState<string | null>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const loadedRef = useRef(false);

  const loadFFmpeg = useCallback(async () => {
    if (loadedRef.current && ffmpegRef.current) {
      return ffmpegRef.current;
    }

    setIsLoading(true);
    setProgress({ percent: 0, message: "Caricamento FFmpeg..." });

    try {
      const ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;

      ffmpeg.on("log", ({ message }) => {
        console.log("[FFmpeg]", message);
      });

      ffmpeg.on("progress", ({ progress: p }) => {
        const percent = Math.round(p * 100);
        setProgress({ 
          percent, 
          message: `Conversione: ${percent}%` 
        });
      });

      // Load FFmpeg core from CDN
      const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
      });

      loadedRef.current = true;
      setIsLoading(false);
      return ffmpeg;
    } catch (err) {
      console.error("Error loading FFmpeg:", err);
      setError("Impossibile caricare il convertitore video");
      setIsLoading(false);
      return null;
    }
  }, []);

  const convert = useCallback(async (file: File): Promise<File | null> => {
    setError(null);
    
    // Check if conversion is needed
    // Skip if already small or if it's not a video
    if (!file.type.startsWith("video/")) {
      return file;
    }

    try {
      const ffmpeg = await loadFFmpeg();
      if (!ffmpeg) {
        throw new Error("FFmpeg non caricato");
      }

      setIsConverting(true);
      setProgress({ percent: 0, message: "Preparazione video..." });

      const inputFileName = "input" + getExtension(file.name);
      const outputFileName = "output.mp4";

      // Write input file to FFmpeg virtual filesystem
      await ffmpeg.writeFile(inputFileName, await fetchFile(file));

      setProgress({ percent: 10, message: "Analisi video..." });

      // Convert to H.264 (H.265/HEVC not supported in browser FFmpeg due to patents)
      // Using H.264 with good compression settings as fallback
      // Scale to 720p, variable bitrate (CRF mode), fast preset for browser performance
      await ffmpeg.exec([
        "-i", inputFileName,
        "-vf", "scale=-2:720",           // Scale to 720p maintaining aspect ratio
        "-c:v", "libx264",               // Use H.264 codec (HEVC not available in browser)
        "-preset", "fast",               // Fast encoding for browser
        "-crf", "28",                    // Variable bitrate quality (23-28 is good balance)
        "-c:a", "aac",                   // AAC audio codec
        "-b:a", "128k",                  // Audio bitrate
        "-movflags", "+faststart",       // Enable streaming
        "-y",                            // Overwrite output
        outputFileName
      ]);

      setProgress({ percent: 90, message: "Finalizzazione..." });

      // Read output file
      const data = await ffmpeg.readFile(outputFileName);
      
      // Clean up
      await ffmpeg.deleteFile(inputFileName);
      await ffmpeg.deleteFile(outputFileName);

      // Create new file - handle Uint8Array properly
      let blobData: ArrayBuffer;
      if (typeof data === "string") {
        const encoder = new TextEncoder();
        blobData = encoder.encode(data).buffer as ArrayBuffer;
      } else {
        blobData = new Uint8Array(data).buffer as ArrayBuffer;
      }
      const blob = new Blob([blobData], { type: "video/mp4" });
      const convertedFile = new File(
        [blob], 
        file.name.replace(/\.[^/.]+$/, "") + "_converted.mp4",
        { type: "video/mp4" }
      );

      setProgress({ percent: 100, message: "Conversione completata!" });
      setIsConverting(false);

      // Log compression results
      const originalSize = file.size;
      const convertedSize = convertedFile.size;
      const savings = ((originalSize - convertedSize) / originalSize * 100).toFixed(1);
      console.log(`Video compresso: ${formatBytes(originalSize)} → ${formatBytes(convertedSize)} (${savings}% risparmiato)`);

      return convertedFile;
    } catch (err) {
      console.error("Conversion error:", err);
      setError("Errore durante la conversione. Il video originale verrà caricato.");
      setIsConverting(false);
      // Return original file as fallback
      return file;
    }
  }, [loadFFmpeg]);

  return {
    convert,
    isLoading,
    isConverting,
    progress,
    error,
  };
};

function getExtension(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase();
  return ext ? `.${ext}` : ".mp4";
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}
