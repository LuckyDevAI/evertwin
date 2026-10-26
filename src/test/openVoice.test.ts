import { describe, it, expect } from "vitest";
import {
  isOpenVoiceEnabled,
  isOpenVoiceNotConfigured,
  OpenVoiceNotConfiguredError,
} from "@/lib/openVoice";

describe("openVoice connector", () => {
  it("è disabilitato se la configurazione manca", () => {
    expect(isOpenVoiceEnabled({})).toBe(false);
    expect(isOpenVoiceEnabled({ features: {} })).toBe(false);
    expect(
      isOpenVoiceEnabled({ features: { openSourceConnector: {} } }),
    ).toBe(false);
  });

  it("è disabilitato quando enabled è false", () => {
    expect(
      isOpenVoiceEnabled({
        features: { openSourceConnector: { enabled: false } },
      }),
    ).toBe(false);
  });

  it("è abilitato solo con enabled === true", () => {
    expect(
      isOpenVoiceEnabled({
        features: { openSourceConnector: { enabled: true } },
      }),
    ).toBe(true);
  });

  it("riconosce l'errore di servizio non configurato", () => {
    expect(isOpenVoiceNotConfigured(new OpenVoiceNotConfiguredError())).toBe(
      true,
    );
    expect(
      isOpenVoiceNotConfigured(new Error("openvoice_not_configured")),
    ).toBe(true);
    expect(isOpenVoiceNotConfigured(new Error("altro errore"))).toBe(false);
    expect(isOpenVoiceNotConfigured(null)).toBe(false);
  });
});
