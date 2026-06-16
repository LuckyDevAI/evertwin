// Web Worker per il Cucù — i timer nei worker sono molto meno throttled
// quando il tab è in background rispetto a setInterval sul main thread.
let timerId = null;
let config = null; // { interval: 15|30|60, startTime: "HH:MM", endTime: "HH:MM" }
let lastChimeKey = null;

function inRange(now, startTime, endTime) {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const cur = now.getHours() * 60 + now.getMinutes();
  const s = sh * 60 + sm;
  const e = eh * 60 + em;
  if (s <= e) return cur >= s && cur < e;
  return cur >= s || cur < e;
}

function tick() {
  if (!config) return;
  const now = new Date();
  const m = now.getMinutes();
  const interval = parseInt(config.interval, 10);
  const should =
    (interval === 15 && m % 15 === 0) ||
    (interval === 30 && m % 30 === 0) ||
    (interval === 60 && m === 0);
  if (!should) return;
  if (!inRange(now, config.startTime, config.endTime)) return;
  // Dedup per minuto
  const key = `${now.toDateString()}-${now.getHours()}-${m}`;
  if (key === lastChimeKey) return;
  lastChimeKey = key;
  postMessage({ type: 'chime', time: `${String(now.getHours()).padStart(2,'0')}:${String(m).padStart(2,'0')}` });
}

self.onmessage = (e) => {
  const { type, payload } = e.data || {};
  if (type === 'start') {
    config = payload;
    if (timerId) clearInterval(timerId);
    // Check ogni 20s per intercettare il cambio di minuto
    timerId = setInterval(tick, 20000);
    tick();
  } else if (type === 'update') {
    config = payload;
  } else if (type === 'stop') {
    if (timerId) clearInterval(timerId);
    timerId = null;
    config = null;
    lastChimeKey = null;
  }
};
