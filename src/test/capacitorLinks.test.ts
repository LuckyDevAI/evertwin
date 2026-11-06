import { describe, it, expect } from "vitest";
import { isExternalWebUrl } from "@/lib/capacitorLinks";
const o = "https://gemellodigitale.io";
describe("Link esterni nell'app Capacitor", () => {
  it("apre fuori dall'app i siti di terzi", () => {
    expect(isExternalWebUrl("https://www.youtube.com/watch?v=1", o)).toBe(true);
  });
  it("tiene dentro l'app le pagine del gemello e i domini del progetto", () => {
    expect(isExternalWebUrl("/home", o)).toBe(false);
    expect(isExternalWebUrl("https://evertwin.ai/plans", o)).toBe(false);
  });
  it("lascia al telefono chiamate ed email", () => {
    expect(isExternalWebUrl("tel:+39123", o)).toBe(false);
    expect(isExternalWebUrl("mailto:info@mailcripty.com", o)).toBe(false);
  });
});
