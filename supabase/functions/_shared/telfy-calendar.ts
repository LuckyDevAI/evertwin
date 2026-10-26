import ICAL from 'ical.js';

type CalTime = InstanceType<typeof ICAL.Time>;
export interface TelfyCalendarEvent {
  uid: string; summary: string; description: string; location: string | null;
  dtstart: string; dtend: string | null; allDay: boolean; source_id: string;
}

// Resolve floating and IANA times without depending on the server's timezone.
export function calendarInstant(time: CalTime, timezone: string): string | null {
  const zone = time.zone?.tzid;
  if (zone === 'UTC' || (zone && zone !== 'floating' && time.zone.component)) return time.toJSDate().toISOString();
  const tz = zone && zone !== 'floating' ? zone : timezone;
  const target = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute, time.second);
  let value = target;
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    for (let n = 0; n < 4; n++) {
      const p = fmt.formatToParts(new Date(value));
      const part = (type: string) => Number(p.find(x => x.type === type)?.value);
      const actual = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'));
      if (actual === target) return new Date(value).toISOString();
      value += target - actual;
    }
  } catch { return null; }
  return null; // Nonexistent DST wall times must not silently move an event.
}

export function parseTelfyCalendar(text: string, timezone: string, now = new Date(), purpose: 'alerts' | 'display' = 'alerts'): TelfyCalendarEvent[] {
  const root = new ICAL.Component(ICAL.parse(text));
  ICAL.TimezoneService.reset(); // Never reuse another account's custom VTIMEZONE definition.
  for (const zone of root.getAllSubcomponents('vtimezone')) {
    ICAL.TimezoneService.register(new ICAL.Timezone(zone));
  }
  const components = root.getAllSubcomponents('vevent');
  const start = now.getTime() - 30 * 86400000;
  const end = purpose === 'alerts' ? now.getTime() + 32 * 86400000 : Infinity;
  const rows = new Map<string, TelfyCalendarEvent>();
  for (const component of components) {
    const event = new ICAL.Event(component);
    if (event.isRecurrenceException() || String(component.getFirstPropertyValue('status')).toUpperCase() === 'CANCELLED') continue;
    for (const exception of components) {
      if (exception !== component && exception.getFirstPropertyValue('uid') === event.uid && exception.hasProperty('recurrence-id')) event.relateException(new ICAL.Event(exception));
    }
    const iterator = event.isRecurring() ? event.iterator() : null;
    let iterations = 0;
    let displayed = 0;
    while (iterations++ < 50000) {
      const occurrence = iterator ? iterator.next() : event.startDate;
      if (!occurrence) break;
      const recurrenceZone = component.getFirstProperty('dtstart')?.getParameter('tzid');
      const nominal = calendarInstant(occurrence, typeof recurrenceZone === 'string' ? recurrenceZone : timezone);
      if (nominal && new Date(nominal).getTime() > end) break;
      const details = event.getOccurrenceDetails(occurrence);
      const actual = details.item;
      const propertyZone = actual.component.getFirstProperty('dtstart')?.getParameter('tzid');
      const effectiveZone = typeof propertyZone === 'string' ? propertyZone : timezone;
      const date = calendarInstant(details.startDate, effectiveZone);
      if (date && new Date(date).getTime() >= start && new Date(date).getTime() <= end && String(actual.component.getFirstPropertyValue('status')).toUpperCase() !== 'CANCELLED') {
        const source_id = `${event.uid}:${occurrence.toString()}`;
        rows.set(source_id, { source_id, uid: event.uid, summary: actual.summary || 'Senza titolo', description: actual.description || '', location: actual.location || null, dtstart: date, dtend: calendarInstant(details.endDate, effectiveZone), allDay: details.startDate.isDate });
        if (purpose !== 'display' || new Date(date).getTime() >= now.getTime()) displayed++;
      }
      if (!iterator) break;
      // Expand only the next 100 upcoming occurrences per series for display,
      // not infinite recurrence rules. One-off appointments have no future date cap.
      if (purpose === 'display' && displayed >= 100) break;
      if (iterations === 50000) throw new Error('Calendario con troppe ricorrenze: sincronizzazione non completata');
    }
    if (purpose === 'display' && rows.size > 100) {
      // Busy calendars must never hide upcoming events: keep every event from the
      // past 30 days, then cap the future at the 100 nearest upcoming ones.
      const nowMs = now.getTime();
      const past = [...rows.values()].filter((row) => new Date(row.dtstart).getTime() < nowMs)
        .sort((a, b) => b.dtstart.localeCompare(a.dtstart));
      const future = [...rows.values()].filter((row) => new Date(row.dtstart).getTime() >= nowMs)
        .sort((a, b) => a.dtstart.localeCompare(b.dtstart));
      rows.clear();
      for (const row of past.slice(0, 100)) rows.set(row.source_id, row);
      for (const row of future.slice(0, 100)) rows.set(row.source_id, row);
    }
  }
  if (rows.size > 2000) throw new Error('Troppi eventi: sincronizzazione non completata');
  return [...rows.values()].sort((a, b) => a.dtstart.localeCompare(b.dtstart));
}