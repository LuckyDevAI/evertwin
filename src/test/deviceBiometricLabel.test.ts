import { describe, it, expect } from "vitest";
import { deviceBiometricKind, deviceBiometricName } from "@/lib/deviceBiometricLabel";

describe("etichetta biometrica per dispositivo", () => {
  it("iPhone mostra Face ID", () => {
    expect(deviceBiometricName(deviceBiometricKind("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)"))).toBe("Face ID");
  });
  it("Android (Samsung A34) mostra Impronta", () => {
    expect(deviceBiometricName(deviceBiometricKind("Mozilla/5.0 (Linux; Android 14; SM-A346B)"))).toBe("Impronta");
  });
});
