/** Nome del sensore biometrico del dispositivo in uso: Face ID su iPhone/iPad, Impronta su Android. */
export type DeviceBiometricKind = "faceid" | "fingerprint" | "generic";

export function deviceBiometricKind(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): DeviceBiometricKind {
  if (/iPhone|iPad|iPod/i.test(ua)) return "faceid";
  if (/Android/i.test(ua)) return "fingerprint";
  return "generic";
}

export function deviceBiometricName(kind: DeviceBiometricKind = deviceBiometricKind()): string {
  return kind === "faceid" ? "Face ID" : kind === "fingerprint" ? "Impronta" : "passkey";
}
