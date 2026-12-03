export interface LocalPoint { local: string; offset: string }
function parts(instant: string, zone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(instant));
}
export function localDate(instant: string, zone: string): string {
  const values = parts(instant, zone), get = (type: Intl.DateTimeFormatPartTypes) => values.find(part => part.type === type)!.value;
  return `${get('year').padStart(4, '0')}-${get('month')}-${get('day')}`;
}
export function toInstant(point: LocalPoint, zone: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(point.local) || !/^[+-]\d{2}:\d{2}$/.test(point.offset)) throw new Error('Wymagana lokalna data/godzina i jawny offset.');
  const date = point.local.slice(0, 10), calendar = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0, 10) !== date) throw new Error('Niepoprawna data kalendarzowa.');
  const value = new Date(`${point.local}${point.offset}`);
  if (!Number.isFinite(value.getTime())) throw new Error('Niepoprawny czas lub offset.');
  const iso = value.toISOString(), values = parts(iso, zone), get = (type: Intl.DateTimeFormatPartTypes) => values.find(part => part.type === type)!.value;
  if (`${localDate(iso, zone)}T${get('hour')}:${get('minute')}:${get('second')}` !== point.local) throw new Error('Godzina nie istnieje w tej strefie lub wybrany offset jest niepoprawny.');
  return iso;
}
export function formatInstant(instant: string, zone: string): string {
  return new Intl.DateTimeFormat('pl-PL', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'longOffset', hourCycle: 'h23' }).format(new Date(instant));
}
export function calendarRange(anchor: string, view: 'day' | 'week' | 'month') {
  const date = new Date(`${anchor}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== anchor) throw new Error('Wybierz poprawną datę widoku.');
  const start = new Date(date), end = new Date(date);
  if (view === 'week') { start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7); end.setTime(start.getTime()); end.setUTCDate(end.getUTCDate() + 6); }
  if (view === 'month') { start.setUTCDate(1); end.setUTCDate(1); end.setUTCMonth(end.getUTCMonth() + 1); end.setUTCDate(0); }
  const result = { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
  if (result.start.length !== 10 || result.end.length !== 10) throw new Error('Zakres kalendarza poza obsługiwanymi datami.');
  return result;
}
