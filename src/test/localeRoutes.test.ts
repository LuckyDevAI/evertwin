import { describe, it, expect } from "vitest";
import { hreflangAlternates, localizedPath } from "@/lib/localeRoutes";

describe("localized routes", () => {
  it("builds /it/ and /en/ paths", () => {
    expect(localizedPath("it")).toBe("/it/");
    expect(localizedPath("en", "plans")).toBe("/en/plans");
  });
  it("emits reciprocal hreflang with x-default on English", () => {
    expect(hreflangAlternates()).toEqual([
      { hreflang: "it", href: "https://gemellodigitale.io/it/" },
      { hreflang: "en", href: "https://gemellodigitale.io/en/" },
      { hreflang: "x-default", href: "https://gemellodigitale.io/en/" },
    ]);
  });
});

import { LOCALIZED_PAGES } from "@/lib/localizedPages";
describe("localized sections", () => {
  it("covers plans, faq and privacy in Italian and English", () => {
    expect(LOCALIZED_PAGES.map((p) => p.suffix)).toEqual(["/plans", "/faq", "/privacy"]);
    for (const p of LOCALIZED_PAGES) { expect(p.seo.it.title).toBeTruthy(); expect(p.seo.en.title).toBeTruthy(); }
  });
});
