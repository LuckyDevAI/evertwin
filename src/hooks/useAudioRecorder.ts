import { useState, useRef } from "react";

export function useAudioRecorder(_sampleRate = 16000) {
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  async function start() {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      // Messaggio chiaro quando l'utente ha bloccato il microfono per errore
      const { micErrorMessage } = await import("@/lib/microphonePermission");
      throw new Error(micErrorMessage(err));
    }
    mediaRecorder.current = new MediaRecorder(stream);
    chunks.current = [];
    mediaRecorder.current.ondataavailable = (e) => chunks.current.push(e.data);
    mediaRecorder.current.onstop = () => {
      const blob = new Blob(chunks.current, { type: "audio/webm" });
      setAudioBlob(blob);
    };
    mediaRecorder.current.start();
    setRecording(true);
  }

  function stop() {
    mediaRecorder.current?.stop();
    mediaRecorder.current?.stream.getTracks().forEach((t) => t.stop());
    setRecording(false);
  }

  return { recording, audioBlob, start, stop };
}
