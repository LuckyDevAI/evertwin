import { unzipSync, zipSync } from "fflate";

/** Retired creative files and obsolete all-plan collages must not be distributed. */
export function currentPromoArchive(bytes: Uint8Array): Uint8Array {
  const files = unzipSync(bytes);
  const current = Object.fromEntries(Object.entries(files).filter(([name]) =>
    !/(^|\/)(silver|argento|argent)([._-]|$)/i.test(name) && !/(^|\/)wide[-_]/i.test(name)));
  if (!Object.keys(current).some(name => /\.png$/i.test(name))) throw new Error("Nessun banner attuale disponibile");
  return zipSync(current, { level: 0 });
}