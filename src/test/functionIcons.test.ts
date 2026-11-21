import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const showcaseSrc = fs.readFileSync(
  path.join(root, "src/components/FunctionsShowcase.tsx"),
  "utf8"
);
const iconsSrc = fs.readFileSync(
  path.join(root, "src/lib/functionIcons3d.ts"),
  "utf8"
);
const homeSrc = fs.readFileSync(path.join(root, "src/pages/Home.tsx"), "utf8");

/** Labels of functions marked "In arrivo" (not clickable, no icon needed). */
const upcomingLabels = new Set(
  [
    ...homeSrc
      .match(/\{\/\* Funzioni in arrivo \*\/[\s\S]*?\.map\(\(\{ icon, label \}\)/)![0]
      .matchAll(/label:\s*"([^"]+)"/g),
  ].map((m) => m[1])
);

/** label -> tab map declared in FunctionsShowcase. */
const labelToTab = Object.fromEntries(
  [
    ...showcaseSrc
      .match(/const labelToTab[\s\S]*?\n\};/)![0]
      .matchAll(/"([^"]+)":\s*"([^"]+)"/g),
  ].map((m) => [m[1], m[2]])
) as Record<string, string>;

/** label -> game map (sub-features of the "games" tab). */
const labelToGame = Object.fromEntries(
  [
    ...showcaseSrc
      .match(/const labelToGame[\s\S]*?\n\};/)![0]
      .matchAll(/"([^"]+)":\s*"([^"]+)"/g),
  ].map((m) => [m[1], m[2]])
) as Record<string, string>;

/** All labels rendered as clickable tiles (dalle sole categorie). */
const categoriesBlock = showcaseSrc.match(
  /const categories: Category\[\][\s\S]*?\n\];/
)![0];
const activeLabels = [
  ...new Set(
    [...categoriesBlock.matchAll(/label:\s*"([^"]+)"/g)].map((m) => m[1])
  ),
].filter((l) => !upcomingLabels.has(l));

/** label -> 3D icon import map. */
const iconMap = Object.fromEntries(
  [
    ...iconsSrc
      .match(/export const functionIcons3d[\s\S]*?\n\};/)![0]
      .matchAll(/"([^"]+)":\s*(\w+)(?:\.url)?,/g),
  ].map((m) => [m[1], m[2]])
) as Record<string, string>;

/** import identifier -> asset path. */
const iconImports = Object.fromEntries(
  [...iconsSrc.matchAll(/import\s+(\w+)\s+from\s+"@\/assets\/([^"]+)"/g)].map(
    (m) => [m[1], m[2]]
  )
) as Record<string, string>;

/** Tabs actually rendered by Home.renderTabContent. */
const handledTabs = new Set(
  [...homeSrc.matchAll(/tab === "([a-zA-Z]+)"/g)].map((m) => m[1])
);

describe("Icone funzioni → funzione corrispondente", () => {
  it("trova tutte le funzioni attive", () => {
    expect(activeLabels.length).toBeGreaterThan(30);
  });

  it.each(activeLabels)("«%s» ha un tab associato", (label) => {
    expect(labelToTab[label], `manca labelToTab["${label}"]`).toBeTruthy();
  });

  it.each(activeLabels)("«%s» apre un tab renderizzato in Home", (label) => {
    const tab = labelToTab[label];
    expect(handledTabs.has(tab), `Home non renderizza il tab "${tab}"`).toBe(
      true
    );
  });

  it.each(activeLabels)("«%s» ha un'icona 3D mappata ed esistente", (label) => {
    const ident = iconMap[label];
    expect(ident, `manca functionIcons3d["${label}"]`).toBeTruthy();
    const asset = iconImports[ident];
    expect(asset, `import mancante per ${ident}`).toBeTruthy();
    expect(
      fs.existsSync(path.join(root, "src/assets", asset)),
      `file icona mancante: src/assets/${asset}`
    ).toBe(true);
  });

  it("nessuna icona 3D punta a una funzione inesistente", () => {
    const orphans = Object.keys(iconMap).filter(
      (l) => !activeLabels.includes(l)
    );
    expect(orphans).toEqual([]);
  });

  it("nessuna icona 3D è riusata da due funzioni diverse", () => {
    const used = Object.values(iconMap);
    const dupes = used.filter((v, i) => used.indexOf(v) !== i);
    expect(dupes).toEqual([]);
  });

  it("i giochi passano il parametro game corretto", () => {
    for (const [label, game] of Object.entries(labelToGame)) {
      expect(activeLabels).toContain(label);
      expect(labelToTab[label]).toBe("games");
      expect(game).toMatch(/^[a-z]+$/);
    }
  });

  it("le funzioni In arrivo non sono cliccabili (nessun tab)", () => {
    for (const label of upcomingLabels) {
      expect(labelToTab[label]).toBeUndefined();
    }
  });
});
