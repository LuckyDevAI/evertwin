import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");
const appID = "HU4W662PZQ.com.lucadev3ai.gemellodigitale";
const paths = [
  "public/.well-known/apple-app-site-association",
  "public/apple-app-site-association",
];

describe("Collegamento Apple dell'app iPhone esistente", () => {
  it.each(paths)("%s associa le passkey al Team ID e Bundle ID iOS", (file) => {
    const association = JSON.parse(read(file));
    expect(association.webcredentials.apps).toEqual([appID]);
  });

  it.each(paths)("%s associa i link alla stessa app senza intercettare OAuth", (file) => {
    const association = JSON.parse(read(file));
    expect(association.applinks.details).toEqual([
      {
        appID,
        paths: [
          "NOT /~oauth",
          "NOT /~oauth/*",
          "NOT /auth/*",
          "NOT /login",
          "NOT /logout",
          "NOT /.well-known/*",
          "*",
        ],
      },
    ]);
  });

  it("mantiene identiche le copie del collegamento Apple", () => {
    expect(read(paths[0])).toBe(read(paths[1]));
  });

  it("mantiene l'identità Android separata da quella iPhone", () => {
    const androidAssociations = JSON.parse(read("public/.well-known/assetlinks.json"));
    expect(androidAssociations[0].target.package_name).toBe("com.wnapp.id1771341379219");
  });
});