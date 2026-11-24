import { describe, it, expect } from "vitest";
import { buildAppIntentUrl, readReturnTokens, ANDROID_RETURN_PATH } from "@/lib/androidOAuth";

describe("Android Google return", () => {
  it("reads tokens from the hash", () => {
    expect(readReturnTokens("https://gemellodigitale.io/auth/android-return#access_token=a&refresh_token=r")).toEqual({ access_token: "a", refresh_token: "r" });
  });
  it("builds an intent for the app package with tokens in the query", () => {
    const u = buildAppIntentUrl("gemellodigitale.io", { access_token: "a", refresh_token: "r" });
    expect(u).toBe(`intent://gemellodigitale.io${ANDROID_RETURN_PATH}?access_token=a&refresh_token=r#Intent;scheme=https;package=com.wnapp.id1771341379219;end`);
  });
});
