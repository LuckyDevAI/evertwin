/**
 * Verifica conformità Apple App Store 2.3.x:
 * Su iOS nativo non devono apparire riferimenti a Google Play, Android o evertwin.ai.
 * Su web/Android tali riferimenti restano visibili.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// Mocks condivisi
vi.mock("@/hooks/useIsNativeApp", () => ({
  useIsNativeIOS: vi.fn(),
  useIsNativeApp: vi.fn(() => false),
  useIsNativeAndroid: vi.fn(() => false),
  isNativeApp: vi.fn(() => false),
  isIOSDevice: vi.fn(() => false),
}));

vi.mock("@/hooks/useLanguage", () => ({
  useLanguage: () => ({
    t: (k: string) => k,
    language: "it",
    setLanguage: () => {},
  }),
}));

vi.mock("@/hooks/useInAppPurchases", () => ({
  useInAppPurchases: () => ({
    products: [],
    purchasing: null,
    purchase: vi.fn(),
    currentPlan: null,
    ready: false,
    restorePurchases: vi.fn(),
    loading: false,
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: null } })) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
    functions: { invoke: vi.fn() },
  },
}));

import { useIsNativeIOS, useIsNativeApp } from "@/hooks/useIsNativeApp";
import AppFooter from "@/components/AppFooter";
import PricingSection from "@/components/PricingSection";
import FrozenPlans from "@/components/FrozenPlans";

const mockedIOS = useIsNativeIOS as unknown as ReturnType<typeof vi.fn>;
const mockedNative = useIsNativeApp as unknown as ReturnType<typeof vi.fn>;

const renderWith = (ui: React.ReactNode) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe("iOS nativo — nascondere riferimenti Google Play / evertwin.ai", () => {
  beforeEach(() => {
    mockedIOS.mockReset();
    mockedNative.mockReset();
    mockedNative.mockReturnValue(false);
  });

  describe("AppFooter", () => {
    it("su iOS nativo NON mostra evertwin.ai", () => {
      mockedIOS.mockReturnValue(true);
      const { container } = renderWith(<AppFooter />);
      expect(container.textContent).not.toMatch(/evertwin\.ai/i);
      expect(container.textContent).toMatch(/Gemello 3AI/);
    });

    it("su web mostra evertwin.ai", () => {
      mockedIOS.mockReturnValue(false);
      const { container } = renderWith(<AppFooter />);
      expect(container.textContent).toMatch(/evertwin\.ai/i);
    });
  });

  describe("PricingSection", () => {
    it("su iOS nativo NON mostra badge/immagini Google Play", () => {
      mockedIOS.mockReturnValue(true);
      const { container } = renderWith(<PricingSection />);
      const imgs = Array.from(container.querySelectorAll<HTMLImageElement>("img"))
        .map((i) => `${i.getAttribute("alt") || ""} ${i.getAttribute("src") || ""}`)
        .join(" ");
      expect(imgs).not.toMatch(/google.?play/i);
      expect(container.textContent).not.toMatch(/Google Play/i);
      expect(container.textContent).not.toMatch(/Android/i);
    });

    it("su web mostra messaggio Store ufficiali (non solo App Store)", () => {
      mockedIOS.mockReturnValue(false);
      const { container } = renderWith(<PricingSection />);
      expect(container.textContent).toMatch(/Store ufficiali/i);
    });

    it("su iOS nativo mostra solo riferimento all'App Store", () => {
      mockedIOS.mockReturnValue(true);
      const { container } = renderWith(<PricingSection />);
      expect(container.textContent).toMatch(/App Store/);
    });
  });

  describe("FrozenPlans", () => {
    it("su iOS nativo NON contiene riferimenti a Google Play", () => {
      mockedIOS.mockReturnValue(true);
      mockedNative.mockReturnValue(true);
      const { container } = renderWith(<FrozenPlans userId="test" />);
      const imgs = Array.from(container.querySelectorAll<HTMLImageElement>("img"))
        .map((i) => `${i.getAttribute("alt") || ""} ${i.getAttribute("src") || ""}`)
        .join(" ");
      expect(imgs).not.toMatch(/google.?play/i);
      expect(container.textContent).not.toMatch(/Google Play/i);
    });

    it("su web mostra il badge App Store di download", () => {
      mockedIOS.mockReturnValue(false);
      mockedNative.mockReturnValue(false);
      const { container } = renderWith(<FrozenPlans userId="test" />);
      const imgs = Array.from(container.querySelectorAll<HTMLImageElement>("img"))
        .map((i) => i.getAttribute("alt") || "")
        .join(" ");
      expect(imgs).toMatch(/App Store/i);
    });
  });
});
