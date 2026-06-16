import { useEffect, useRef } from 'react';

/**
 * Esegue `callback` a intervalli regolari usando un Web Worker dedicato,
 * che resta attivo anche quando l'app è ridotta/in background (i Web Worker
 * non sono throttled come setInterval sul main thread).
 *
 * Fallback automatico a setInterval se i Worker non sono disponibili.
 */
export function useBackgroundTicker(callback: () => void, intervalMs: number, enabled = true) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!enabled) return;
    let worker: Worker | null = null;
    let fallbackId: ReturnType<typeof setInterval> | null = null;

    try {
      worker = new Worker('/background-ticker.js');
      worker.onmessage = (e) => {
        if (e.data?.type === 'tick') cbRef.current();
      };
      worker.postMessage({ type: 'start', payload: { interval: intervalMs } });
    } catch {
      fallbackId = setInterval(() => cbRef.current(), intervalMs);
    }

    return () => {
      if (worker) {
        try { worker.postMessage({ type: 'stop' }); } catch {}
        worker.terminate();
      }
      if (fallbackId) clearInterval(fallbackId);
    };
  }, [intervalMs, enabled]);
}

/**
 * Schedula una singola callback per un istante futuro (`fireAt` in ms epoch)
 * usando un Web Worker. Sopravvive al throttling del tab in background.
 */
export function scheduleBackgroundFire(fireAt: number, onFire: () => void): () => void {
  let worker: Worker | null = null;
  let fallbackId: ReturnType<typeof setTimeout> | null = null;
  const id = `fire-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  try {
    worker = new Worker('/background-ticker.js');
    worker.onmessage = (e) => {
      if (e.data?.type === 'fire' && e.data?.id === id) onFire();
    };
    worker.postMessage({ type: 'schedule', payload: { id, fireAt } });
  } catch {
    const delay = Math.max(0, fireAt - Date.now());
    fallbackId = setTimeout(onFire, delay);
  }

  return () => {
    if (worker) {
      try { worker.postMessage({ type: 'cancel', payload: { id } }); } catch {}
      worker.terminate();
    }
    if (fallbackId) clearTimeout(fallbackId);
  };
}
