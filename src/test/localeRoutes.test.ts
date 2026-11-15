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
