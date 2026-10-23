export const TELFY_PREALERT_RINGS = 3;
export const TELFY_RING_INTERVAL_MS = 3000;
export const TELFY_PREALERT_TIMEOUT_MS = TELFY_PREALERT_RINGS * TELFY_RING_INTERVAL_MS;

export function startTelfyRinging(ring: () => void, missed: () => void, prealert: boolean) {
  let count = 0;
  const play = () => {
    if (prealert && count >= TELFY_PREALERT_RINGS) return;
    count++;
    ring();
  };
  play();
  const interval = window.setInterval(play, TELFY_RING_INTERVAL_MS);
  const timeout = window.setTimeout(() => {
    window.clearInterval(interval);
    missed();
  }, prealert ? TELFY_PREALERT_TIMEOUT_MS : 60000);
  return () => {
    window.clearInterval(interval);
    window.clearTimeout(timeout);
  };
}