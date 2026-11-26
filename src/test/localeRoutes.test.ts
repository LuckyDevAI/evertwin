import { describe, it, expect } from "vitest";
import { getRouteLanguage, hreflangAlternates, localizedPath } from "@/lib/localeRoutes";

describe("localized routes", () => {
  it("recognizes explicit English and Italian paths without matching partial prefixes", () => {
    expect(getRouteLanguage('/en/faq')).toBe('en');
    expect(getRouteLanguage('/it/')).toBe('it');
    expect(getRouteLanguage('/en')).toBe('en');
    expect(getRouteLanguage('/enough')).toBeUndefined();
    expect(getRouteLanguage('/faq')).toBeUndefined();
  });
  it("builds /it/ and /en/ paths", () => {
    expect(localizedPath("it")).toBe("/it/");
    expect(localizedPath("en", "plans")).toBe("/en/plans");
  });
  it("emits reciprocal hreflang with x-default on English", () => {
    const alts = hreflangAlternates();
    expect(alts).toHaveLength(13);
    expect(alts[0]).toEqual({ hreflang: "it", href: "https://gemellodigitale.io/it/" });
    expect(alts.find((a) => a.hreflang === "de")?.href).toBe("https://gemellodigitale.io/de/");
    expect(alts.at(-1)).toEqual({ hreflang: "x-default", href: "https://gemellodigitale.io/en/" });
  });
});

import { LOCALIZED_PAGES } from "@/lib/localizedPages";
describe("localized sections", () => {
  it("covers home, plans, faq and privacy in all 12 languages", () => {
    expect(LOCALIZED_PAGES.map((p) => p.suffix)).toEqual(["/", "/plans", "/faq", "/privacy"]);
    for (const p of LOCALIZED_PAGES) expect(Object.keys(p.seo)).toHaveLength(12);
  });
});
