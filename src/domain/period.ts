import { addDays, diffDays, type ISODate } from './dates';

export const PERIOD_DAYS = 14;

export function periodStart(anchor: ISODate, date: ISODate): ISODate {
  const offset = Math.floor(diffDays(date, anchor) / PERIOD_DAYS) * PERIOD_DAYS;
  return addDays(anchor, offset);
}

export function periodEnd(anchor: ISODate, date: ISODate): ISODate {
  return addDays(periodStart(anchor, date), PERIOD_DAYS - 1);
}

export function nextCollection(anchor: ISODate, date: ISODate): ISODate {
  return addDays(periodStart(anchor, date), PERIOD_DAYS);
}

export function isCollectionDate(anchor: ISODate, date: ISODate): boolean {
  return periodStart(anchor, date) === date;
}

export function firstCollectionOnOrAfter(anchor: ISODate, date: ISODate): ISODate {
  return isCollectionDate(anchor, date) ? date : nextCollection(anchor, date);
}

export function collectionDates(anchor: ISODate, from: ISODate, to: ISODate): ISODate[] {
  const dates: ISODate[] = [];
  for (let d = firstCollectionOnOrAfter(anchor, from); d <= to; d = addDays(d, PERIOD_DAYS)) dates.push(d);
  return dates;
}
