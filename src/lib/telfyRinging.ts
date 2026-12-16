export const TELFY_PREALERT_RINGS = 10;
export const TELFY_RING_INTERVAL_MS = 3000;
export const TELFY_PREALERT_TIMEOUT_MS = TELFY_PREALERT_RINGS * TELFY_RING_INTERVAL_MS;

export function startTelfyRinging(ring: () => void, missed: () => void, _prealert: boolean) {
  let count = 0;
  const play = () => {
    if (count >= TELFY_PREALERT_RINGS) return;
    count++;
    ring();
  };
  play();
  const interval = window.setInterval(play, TELFY_RING_INTERVAL_MS);
  const timeout = window.setTimeout(() => {
    window.clearInterval(interval);
    missed();
  }, TELFY_PREALERT_TIMEOUT_MS);
  return () => {
    window.clearInterval(interval);
    window.clearTimeout(timeout);
  };
}