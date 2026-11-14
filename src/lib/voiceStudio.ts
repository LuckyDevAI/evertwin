export type VSAsset = { name: string; size: number; browser_download_url: string; download_count?: number };
export type VSRelease = { tag_name: string; html_url: string; body: string; assets: VSAsset[] };
export type VSPlatform = 'windows' | 'mac' | 'linux' | 'android' | 'ios';

export const VS_API = 'https://api.github.com/repos/debpalash/VoiceStudio/releases/latest';
export const VS_LOCAL = 'http://127.0.0.1:3900';
const base = 'https://github.com/debpalash/VoiceStudio/releases/download/v0.5.8/';
export const VS_FALLBACK: VSRelease = {
  tag_name: 'v0.5.8', html_url: 'https://github.com/debpalash/VoiceStudio/releases/tag/v0.5.8', body: '',
  assets: [
    { name: 'VoiceStudio-0.5.8-android.apk', size: 131e6, browser_download_url: base + 'VoiceStudio-0.5.8-android.apk' },
  ],
};

const rules: Record<VSPlatform, RegExp> = {
  windows: /\.(exe|msi)$/i, mac: /\.dmg$/i, linux: /\.(AppImage|deb)$/i, android: /\.apk$/i, ios: /\.ipa$/i,
};

export function detectPlatform(ua: string): VSPlatform {
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Mac/i.test(ua)) return 'mac';
  if (/Linux/i.test(ua)) return 'linux';
  return 'windows';
}

export function pickAssets(assets: VSAsset[], p: VSPlatform): VSAsset[] {
  return assets.filter(a => rules[p].test(a.name) && !/blockmap/i.test(a.name));
}

export async function fetchRelease(): Promise<VSRelease> {
  try {
    const r = await fetch(VS_API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error();
    const j = await r.json();
    if (!Array.isArray(j.assets)) throw new Error();
    return j as VSRelease;
  } catch { return VS_FALLBACK; }
}

export async function isLocalRunning(): Promise<boolean> {
  try {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 1500);
    const r = await fetch(`${VS_LOCAL}/v1/models`, { signal: c.signal }); clearTimeout(t);
    return r.ok;
  } catch { return false; }
}

export async function synthesizeLocal(text: string, voice = 'default'): Promise<Blob> {
  const r = await fetch(`${VS_LOCAL}/v1/audio/speech`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'tts-1', input: text, voice, response_format: 'wav' }),
  });
  if (!r.ok) throw new Error('VoiceStudio non ha risposto');
  return r.blob();
}
