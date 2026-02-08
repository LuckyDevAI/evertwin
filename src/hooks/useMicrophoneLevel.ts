import { useState, useEffect, useRef } from 'react';

export const useMicrophoneLevel = (active: boolean) => {
  const [levels, setLevels] = useState<number[]>(new Array(5).fill(0));
  const animFrameRef = useRef<number>();
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!active) {
      setLevels(new Array(5).fill(0));
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let cancelled = false;

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;

        const ctx = new AudioContext();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(dataArray);
          // Pick 5 evenly spaced bins
          const bars = 5;
          const step = Math.floor(dataArray.length / bars);
          const newLevels = Array.from({ length: bars }, (_, i) =>
            Math.min(1, dataArray[i * step] / 255)
          );
          setLevels(newLevels);
          animFrameRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // mic permission denied, show idle bars
      }
    };

    start();

    return () => {
      cancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [active]);

  return levels;
};
