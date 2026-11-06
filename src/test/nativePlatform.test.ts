import { describe, it, expect, afterEach } from "vitest";
import { getNativeShell } from "@/lib/nativePlatform";

afterEach(() => {
  delete (window as any).WTN;
});

describe("nativePlatform", () => {
  it("riconosce il browser normale come web", () => {
    expect(getNativeShell()).toBe("web");
  });
  it("riconosce WebToNative quando c'è il suo ponte", () => {
    (window as any).WTN = {};
    expect(getNativeShell()).toBe("wtn");
  });
});
