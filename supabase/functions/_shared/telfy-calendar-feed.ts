import { parseTelfyCalendar } from './telfy-calendar.ts';
export function safeCalendarUrl(raw: string) {
  const url = new URL(raw.replace(/^webcal:/i, 'https:'));
  const h = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) throw new Error('URL calendario non consentito');
  if (h.includes(':') && (h === '::1' || h === '::' || /^(f[cd]|fe[89ab]|::ffff:)/i.test(h))) throw new Error('URL calendario non consentito');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
    const [a,b] = h.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 100 && b >= 64 && b <= 127) throw new Error('URL calendario non consentito');
  }
  const allowed = ['calendar.google.com','www.google.com','icloud.com','outlook.office365.com','outlook.office.com','outlook.live.com','calendar.yahoo.com','export.calendar.yahoo.com','fastmail.com','calendar.zoho.com','calendar.zoho.eu', ...(((globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno?.env.get('CALENDAR_ALLOWED_HOSTS')) ?? '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean)];
  if (!allowed.some(a => h === a || h.endsWith('.' + a))) throw new Error('Fornitore calendario non supportato');
  return url;
}
async function decrypt(encoded: string | null | undefined, keyHex: string) {
  if (!encoded) return '';
  if (!keyHex) throw new Error('Credenziali calendario non disponibili');
  const combined = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  const padded = keyHex.padEnd(64, '0').substring(0,64);
  const bytes = Uint8Array.from(padded.match(/../g) ?? [], x => parseInt(x, 16));
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: combined.slice(0,12) }, key, combined.slice(12)));
}
type CalendarConnection = { calendar_url: string; username?: string | null; password?: string | null };
async function fetchCalendarText(connection: CalendarConnection, key: string, encrypted: boolean) {
  let url = safeCalendarUrl(connection.calendar_url);
  const username = encrypted ? await decrypt(connection.username, key) : connection.username;
  const password = encrypted ? await decrypt(connection.password, key) : connection.password;
  const original = url.origin;
  for (let hop = 0; hop < 6; hop++) {
    const headers: Record<string,string> = { Accept: 'text/calendar', 'User-Agent': 'Gemello-Calendar/1.0' };
    if (username && password && url.origin === original) headers.Authorization = `Basic ${btoa(`${username}:${password}`)}`;
    const response = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(15000) });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) throw new Error('Redirect calendario non valido');
      url = safeCalendarUrl(new URL(location, url).toString()); continue;
    }
    if (!response.ok) throw new Error('Calendario non raggiungibile o accesso negato');
    if (Number(response.headers.get('content-length')) > 5000000) throw new Error('Calendario troppo grande');
    const text = await response.text();
    if (text.length > 5000000) throw new Error('Calendario troppo grande');
    return text;
  }
  throw new Error('Troppi redirect del calendario');
}

export async function loadTelfyCalendar(connection: CalendarConnection, key: string, timezone: string, now = new Date(), encrypted = true) {
  return parseTelfyCalendar(await fetchCalendarText(connection, key, encrypted), timezone, now);
}

export async function loadCalendarView(connection: CalendarConnection, key: string, timezone: string, now = new Date(), encrypted = true) {
  const text = await fetchCalendarText(connection, key, encrypted);
  return {
    events: parseTelfyCalendar(text, timezone, now, 'display'),
    alertEvents: parseTelfyCalendar(text, timezone, now),
  };
}