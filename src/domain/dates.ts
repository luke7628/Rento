export type ISODate = string;

const DAY_MS = 86_400_000;

function toUtc(d: ISODate): number {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
}

function fromUtc(ms: number): ISODate {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(d: ISODate, n: number): ISODate {
  return fromUtc(toUtc(d) + n * DAY_MS);
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUtc(a) - toUtc(b)) / DAY_MS);
}

export function weekday(d: ISODate): number {
  return new Date(toUtc(d)).getUTCDay();
}

export function todayIn(timeZone = 'Australia/Sydney', now = new Date()): ISODate {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function maxDate(a: ISODate, b: ISODate): ISODate {
  return a > b ? a : b;
}
