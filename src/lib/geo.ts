/**
 * Helper posizione approssimata.
 *
 * Google Play (scadenza 28/10/2026): le app devono usare l'ambito minimo
 * consigliato per la posizione. Qui forziamo sempre `enableHighAccuracy: false`
 * (posizione approssimata) e una cache generosa, così nessuna funzione dell'app
 * richiede mai la posizione precisa.
 */

export interface ApproximateCoords {
  latitude: number;
  longitude: number;
}

const DEFAULT_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 10000,
  maximumAge: 5 * 60 * 1000,
};

export function isGeolocationSupported(): boolean {
  return typeof navigator !== "undefined" && "geolocation" in navigator;
}

/** Richiede la posizione approssimata dell'utente (mai ad alta precisione). */
export function getApproximatePosition(
  options?: Pick<PositionOptions, "timeout" | "maximumAge">,
): Promise<GeolocationPosition> {
  if (!isGeolocationSupported()) {
    return Promise.reject(new Error("Geolocalizzazione non supportata su questo dispositivo"));
  }
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      ...DEFAULT_OPTIONS,
      ...options,
      enableHighAccuracy: false,
    });
  });
}

/** Come sopra, ma restituisce direttamente le coordinate. */
export async function getApproximateCoords(
  options?: Pick<PositionOptions, "timeout" | "maximumAge">,
): Promise<ApproximateCoords> {
  const position = await getApproximatePosition(options);
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}
