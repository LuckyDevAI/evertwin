// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseTelfyCalendar } from '../../supabase/functions/_shared/telfy-calendar';
import { safeCalendarUrl } from '../../supabase/functions/_shared/telfy-calendar-feed';
const feed=(...events:string[])=>`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//IT\r\n${events.join('\r\n')}\r\nEND:VCALENDAR`;
const event=(start:string,extra='')=>`BEGIN:VEVENT\r\nUID:test\r\nDTSTART${start}\r\nSUMMARY:Riunione\r\n${extra}\r\nEND:VEVENT`;
const now=new Date('2026-10-24T00:00:00Z');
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
  it.each(['http://127.0.0.1/a','http://10.0.0.1/a','http://[::1]/a','http://169.254.169.254/a'])('rifiuta destinazioni private %s',url=>expect(()=>safeCalendarUrl(url)).toThrow());
});