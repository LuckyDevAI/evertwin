import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("permission requests stay contextual", () => {
  it("does not mount the automatic permissions screen at app startup", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    expect(app).not.toMatch(/import\s+PermissionsWelcome\b/);
    expect(app).not.toMatch(/<PermissionsWelcome\b/);
  });

  it("keeps the permission center in the profile", () => {
    const profile = readFileSync("src/components/ProfileSettings.tsx", "utf8");
    expect(profile).toMatch(/<PermissionsCenter\s*\/>/);
  });
});