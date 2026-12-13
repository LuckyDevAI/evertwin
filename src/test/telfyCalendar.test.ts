// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseTelfyCalendar } from '../../supabase/functions/_shared/telfy-calendar';
import { loadCalendarView, loadTelfyCalendar, safeCalendarUrl } from '../../supabase/functions/_shared/telfy-calendar-feed';
const feed=(...events:string[])=>`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//IT\r\n${events.join('\r\n')}\r\nEND:VCALENDAR`;
const event=(start:string,extra='')=>`BEGIN:VEVENT\r\nUID:test\r\nDTSTART${start}\r\nSUMMARY:Riunione\r\n${extra}\r\nEND:VEVENT`;
const now=new Date('2026-10-24T00:00:00Z');
afterEach(() => vi.unstubAllGlobals());
describe('Telfy — calendario e orari',()=>{
  it('mantiene UTC senza convertirlo in ora locale',()=>expect(parseTelfyCalendar(feed(event(':20261024T100000Z')),'Europe/Rome',now)[0]?.dtstart).toBe('2026-10-24T10:00:00.000Z'));
  it('interpreta gli orari floating nel fuso del dispositivo',()=>expect(parseTelfyCalendar(feed(event(':20261024T100000')),'Europe/Rome',now)[0]?.dtstart).toBe('2026-10-24T08:00:00.000Z'));
  it('rispetta il TZID anche senza VTIMEZONE',()=>expect(parseTelfyCalendar(feed(event(';TZID=America/New_York:20261024T100000')),'Europe/Rome',now)[0]?.dtstart).toBe('2026-10-24T14:00:00.000Z'));
  it('non riusa il fuso personalizzato del calendario di un altro account',()=>{const zone='BEGIN:VTIMEZONE\r\nTZID:Europe/Rome\r\nBEGIN:STANDARD\r\nDTSTART:19700101T000000\r\nTZOFFSETFROM:+0500\r\nTZOFFSETTO:+0500\r\nEND:STANDARD\r\nEND:VTIMEZONE';const appointment=event(';TZID=Europe/Rome:20261024T100000');expect(parseTelfyCalendar(feed(zone,appointment),'Europe/Rome',now)[0]?.dtstart).toBe('2026-10-24T05:00:00.000Z');expect(parseTelfyCalendar(feed(appointment),'Europe/Rome',now)[0]?.dtstart).toBe('2026-10-24T08:00:00.000Z');});
  it('espande le ricorrenze e salta EXDATE',()=>{const rows=parseTelfyCalendar(feed(event(':20261024T100000Z','RRULE:FREQ=DAILY;COUNT=3\r\nEXDATE:20261025T100000Z')),'Europe/Rome',now);expect(rows.map(r=>r.dtstart)).toEqual(['2026-10-24T10:00:00.000Z','2026-10-26T10:00:00.000Z']);});
  it('gestisce un evento ricorrente spostato con chiave stabile',()=>{const original=event(':20261024T100000Z','RRULE:FREQ=DAILY;COUNT=2');const exception=event(':20261025T120000Z','RECURRENCE-ID:20261025T100000Z');const rows=parseTelfyCalendar(feed(original,exception),'Europe/Rome',now);expect(rows[1]?.dtstart).toBe('2026-10-25T12:00:00.000Z');expect(rows[1]?.source_id).toContain('10:00:00');});
  it('un’eccezione spostata oltre la finestra non elimina le ricorrenze successive',()=>{const original=event(':20261024T100000Z','RRULE:FREQ=DAILY;COUNT=3');const exception=event(':20261225T120000Z','RECURRENCE-ID:20261025T100000Z');const rows=parseTelfyCalendar(feed(original,exception),'Europe/Rome',now);expect(rows.map(r=>r.dtstart)).toEqual(['2026-10-24T10:00:00.000Z','2026-10-26T10:00:00.000Z']);});
  it('distingue eventi tutto il giorno: nessun orario inventato per chiamare',()=>expect(parseTelfyCalendar(feed(event(';VALUE=DATE:20261024')),'Europe/Rome',now)[0]?.allDay).toBe(true));
  it('esclude gli eventi cancellati',()=>expect(parseTelfyCalendar(feed(event(':20261024T100000Z','STATUS:CANCELLED')),'Europe/Rome',now)).toHaveLength(0));
  it.each(['20261205T100000Z', '20300101T100000Z'])('mostra l’appuntamento lontano %s senza limite di un mese', start => {
    const text = feed(event(`:${start}`));
    expect(parseTelfyCalendar(text, 'Europe/Rome', now, 'display')).toHaveLength(1);
    expect(parseTelfyCalendar(text, 'Europe/Rome', now)).toHaveLength(0);
  });
  it('mostra una ricorrenza che comincia sei settimane dopo', () => {
    const rows = parseTelfyCalendar(feed(event(':20261205T100000Z', 'RRULE:FREQ=WEEKLY;COUNT=2')), 'Europe/Rome', now, 'display');
    expect(rows.map(row => row.dtstart)).toEqual(['2026-12-05T10:00:00.000Z', '2026-12-12T10:00:00.000Z']);
  });
  it('mostra l’eccezione spostata oltre il mese senza perdere la chiave originale', () => {
    const text = feed(event(':20261024T100000Z', 'RRULE:FREQ=DAILY;COUNT=2'), event(':20261205T120000Z', 'RECURRENCE-ID:20261025T100000Z'));
    const rows = parseTelfyCalendar(text, 'Europe/Rome', now, 'display');
    expect(rows[1]?.dtstart).toBe('2026-12-05T12:00:00.000Z');
    expect(rows[1]?.source_id).toBe('test:2026-10-25T10:00:00Z');
  });
  it('termina le ricorrenze infinite con i prossimi 100 risultati ordinati', () => {
    const rows = parseTelfyCalendar(feed(event(':20261205T100000Z', 'RRULE:FREQ=DAILY')), 'Europe/Rome', now, 'display');
    expect(rows).toHaveLength(100);
    expect(rows[0]?.dtstart).toBe('2026-12-05T10:00:00.000Z');
    expect(rows[99]?.dtstart).toBe('2027-03-14T10:00:00.000Z');
  });
  it('seleziona i 100 eventi più vicini anche quando una serie lontana precede nel feed', () => {
    const text = feed(event(':20261205T100000Z', 'RRULE:FREQ=DAILY'), event(':20261024T100000Z').replace('UID:test', 'UID:near'));
    const rows = parseTelfyCalendar(text, 'Europe/Rome', now, 'display');
    expect(rows).toHaveLength(100);
    expect(rows[0]?.uid).toBe('near');
    expect(rows[99]?.dtstart).toBe('2027-03-13T10:00:00.000Z');
  });
  it('un calendario pieno di eventi passati non nasconde mai quelli futuri', () => {
    const past = Array.from({ length: 120 }, (_, i) => {
      const day = String(24 - (i % 25)).padStart(2, '0');
      const hour = String(i % 24).padStart(2, '0');
      return event(`:202609${day}T${hour}0000Z`).replace('UID:test', `UID:past${i}`);
    });
    const future = [event(':20261025T100000Z').replace('UID:test', 'UID:tomorrow'), event(':20261205T100000Z').replace('UID:test', 'UID:far')];
    const rows = parseTelfyCalendar(feed(...past, ...future), 'Europe/Rome', now, 'display');
    expect(rows.some(row => row.uid === 'tomorrow')).toBe(true);
    expect(rows.some(row => row.uid === 'far')).toBe(true);
    expect(rows.filter(row => new Date(row.dtstart).getTime() >= now.getTime())).toHaveLength(2);
    expect(rows.filter(row => new Date(row.dtstart).getTime() < now.getTime()).length).toBeLessThanOrEqual(100);
  });
  it('una sola lettura del feed restituisce eventi lontani ma non li passa alla preparazione Telfy', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(feed(event(':20261024T100000Z'), event(':20261205T100000Z').replace('UID:test', 'UID:far'))));
    vi.stubGlobal('fetch', fetcher);
    const result = await loadCalendarView({ calendar_url: 'https://calendar.google.com/feed' }, '', 'Europe/Rome', now, false);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.events.map(row => row.uid)).toEqual(['test', 'far']);
    expect(result.alertEvents.map(row => row.uid)).toEqual(['test']);
    fetcher.mockResolvedValue(new Response(feed(event(':20261205T100000Z'))));
    expect(await loadTelfyCalendar({ calendar_url: 'https://calendar.google.com/feed' }, '', 'Europe/Rome', now, false)).toEqual([]);
  });
  it.each(['http://127.0.0.1/a','http://10.0.0.1/a','http://[::1]/a','http://169.254.169.254/a'])('rifiuta destinazioni private %s',url=>expect(()=>safeCalendarUrl(url)).toThrow());
});
import { safeCalendarUrl } from '../../supabase/functions/_shared/telfy-calendar-feed';
describe('Calendario — fornitori ammessi', () => {
  it('rifiuta siti non appartenenti a un fornitore di calendari', () => {
    expect(() => safeCalendarUrl('https://evil.example/feed.ics')).toThrow();
    expect(safeCalendarUrl('webcal://p01-caldav.icloud.com/x.ics').hostname).toBe('p01-caldav.icloud.com');
  });
});
