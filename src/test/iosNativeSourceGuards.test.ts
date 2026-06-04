/**
 * Garanzia statica: ogni file che importa `googlePlayBadge` o menziona
 * `evertwin.ai` DEVE proteggerne l'uso con una guardia `isNativeIOS`.
 * Inoltre il `Footer` pubblico non deve contenere riferimenti Play/evertwin.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");

const GUARDED_FILES = [
  "src/components/PricingSection.tsx",
  "src/components/FrozenPlans.tsx",
  "src/pages/MyPlan.tsx",
  "src/pages/Store.tsx",
];

const FOOTER_FILES = [
  "src/components/Footer.tsx", // footer pubblico landing
];

describe("Guardie iOS native — riferimenti Google Play / evertwin.ai", () => {
  it.each(GUARDED_FILES)(
    "%s usa googlePlayBadge/evertwin solo dietro guardia isNativeIOS",
    (file) => {
      const src = read(file);
      const hasGoogle = /googlePlayBadge|Google Play/i.test(src);
      const hasEvertwin = /evertwin\.ai/i.test(src);

      if (hasGoogle || hasEvertwin) {
        // Deve importare/usare la guardia
        expect(src).toMatch(/isNativeIOS/);
        // Deve esistere almeno un'espressione condizionale che nasconda i riferimenti
        expect(src).toMatch(/!isNativeIOS|isNativeIOS\s*\?|isNativeIOS\s*&&/);
      }
    }
  );

  it.each(FOOTER_FILES)(
    "%s (footer pubblico) non contiene riferimenti Play/evertwin",
    (file) => {
      const src = read(file);
      expect(src).not.toMatch(/googlePlayBadge/);
      expect(src).not.toMatch(/Google Play/i);
      expect(src).not.toMatch(/evertwin\.ai/i);
    }
  );

  it("AppFooter rende evertwin.ai SOLO nel ramo non-iOS", () => {
    const src = read("src/components/AppFooter.tsx");
    expect(src).toMatch(/isNativeIOS\s*\?/);
    // L'occorrenza di evertwin.ai deve trovarsi nel ramo `else` (dopo il `:`)
    const match = src.match(/isNativeIOS\s*\?([\s\S]*?):([\s\S]*?)\}/);
    expect(match).not.toBeNull();
    const [, iosBranch, webBranch] = match!;
    expect(iosBranch).not.toMatch(/evertwin\.ai/i);
    expect(webBranch).toMatch(/evertwin\.ai/i);
  });

  it("Home (schermata frozen) non mostra riferimenti web ad iOS nativo", () => {
    const src = read("src/pages/Home.tsx");
    if (/evertwin\.ai|googlePlayBadge|Google Play/i.test(src)) {
      expect(src).toMatch(/isNativeIOS/);
      expect(src).toMatch(/!isNativeIOS|isNativeIOS\s*\?|isNativeIOS\s*&&/);
    }
  });
});
