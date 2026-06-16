// Generic background ticker — i timer nei Web Worker sono molto meno
// throttled dei setInterval sul main thread quando l'app è in background.
// Supporta due modalità:
//   - {type:'start', payload:{interval: ms}}  → posta 'tick' a intervalli regolari
//   - {type:'schedule', payload:{id, fireAt}} → posta 'fire' (con id) all'istante fireAt
//   - {type:'cancel', payload:{id}}           → annulla la schedulazione
//   - {type:'stop'}                            → ferma tutto

let tickerId = null;
const scheduled = new Map(); // id → timeoutId

self.onmessage = (e) => {
  const { type, payload } = e.data || {};
  if (type === 'start') {
    if (tickerId) clearInterval(tickerId);
    const interval = Math.max(1000, Number(payload?.interval) || 10000);
    tickerId = setInterval(() => postMessage({ type: 'tick' }), interval);
  } else if (type === 'stop') {
    if (tickerId) clearInterval(tickerId);
    tickerId = null;
    for (const t of scheduled.values()) clearTimeout(t);
    scheduled.clear();
  } else if (type === 'schedule') {
    const { id, fireAt } = payload || {};
    if (!id || !fireAt) return;
    const existing = scheduled.get(id);
    if (existing) clearTimeout(existing);
    const delay = Math.max(0, fireAt - Date.now());
    const tid = setTimeout(() => {
      scheduled.delete(id);
      postMessage({ type: 'fire', id });
    }, delay);
    scheduled.set(id, tid);
  } else if (type === 'cancel') {
    const id = payload?.id;
    const tid = scheduled.get(id);
    if (tid) {
      clearTimeout(tid);
      scheduled.delete(id);
    }
  }
};
