import { useState, useRef, useCallback } from 'react';

interface UseAudioRecorderOptions {
  sampleRate?: number;
  channels?: number;
  onDataAvailable?: (data: Float32Array) => void;
}

export function useAudioRecorder(options: UseAudioRecorderOptions = {}) {
  const { sampleRate = 16000, channels = 1, onDataAvailable } = options;
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const startTimeRef = useRef<number>(0);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { sampleRate, channelCount: channels, echoCancellation: true, noiseSuppression: true },
    });
    streamRef.current = stream;

    const ctx = new AudioContext({ sampleRate });
    contextRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;
    chunksRef.current = [];

    processor.onaudioprocess = (e) => {
      const pcm = new Float32Array(e.inputBuffer.getChannelData(0));
      chunksRef.current.push(pcm);
      onDataAvailable?.(pcm);
    };

    source.connect(processor);
    processor.connect(ctx.destination);

    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);

    setIsRecording(true);
  }, [sampleRate, channels, onDataAvailable]);

  const stop = useCallback((): Float32Array => {
    if (timerRef.current) clearInterval(timerRef.current);
    processorRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    contextRef.current?.close();

    setIsRecording(false);

    const totalLength = chunksRef.current.reduce((s, c) => s + c.length, 0);
    const merged = new Float32Array(totalLength);
    let offset = 0;
    for (const chunk of chunksRef.current) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    chunksRef.current = [];
    return merged;
  }, []);

  const cancel = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    processorRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    contextRef.current?.close();
    chunksRef.current = [];
    setIsRecording(false);
    setDuration(0);
  }, []);

  return { isRecording, duration, start, stop, cancel };
}
