import { addDays, diffDays, maxDate, type ISODate } from './dates';
import { firstCollectionOnOrAfter, nextCollection, periodStart, PERIOD_DAYS } from './period';

export interface RentChange {
  effectiveDate: ISODate;
  newRent: number;
}

export function prorate(rentFortnight: number, days: number): number {
  return Math.round((rentFortnight * days) / PERIOD_DAYS);
}

export function rentForPeriod(
  anchor: ISODate,
  start: ISODate,
  baseRent: number,
  changes: RentChange[],
): number {
  let rent = baseRent;
  let appliedFrom = '';
  for (const c of changes) {
    const from = firstCollectionOnOrAfter(anchor, c.effectiveDate);
    if (from <= start && from >= appliedFrom) {
      rent = c.newRent;
      appliedFrom = from;
    }
  }
  return rent;
}

export interface MoveInCharge {
  amount: number;
  days: number;
  periodStart: ISODate;
  periodEnd: ISODate;
  type: 'regular' | 'prorata';
}

export function moveInCharge(anchor: ISODate, moveIn: ISODate, rentFortnight: number): MoveInCharge {
  const next = nextCollection(anchor, moveIn);
  const days = diffDays(next, moveIn);
  return {
    amount: prorate(rentFortnight, days),
    days,
    periodStart: moveIn,
    periodEnd: addDays(next, -1),
    type: days === PERIOD_DAYS ? 'regular' : 'prorata',
  };
}

export function defaultBond(rentFortnight: number, weeks: number): number {
  return Math.round((rentFortnight / 2) * weeks);
}

export interface MoveOutInput {
  anchor: ISODate;
  moveIn: ISODate;
  moveOut: ISODate;
  rentFortnight: number;
  balance: number;
  chargedForFinalPeriod: number;
}

export interface MoveOutResult {
  finalPeriodStart: ISODate;
  billedDays: number;
  billed: number;
  adjustment: number;
  settlement: number;
}

export function moveOutSettlement(i: MoveOutInput): MoveOutResult {
  const finalPeriodStart = maxDate(periodStart(i.anchor, i.moveOut), i.moveIn);
  const billedDays = Math.min(PERIOD_DAYS, Math.max(0, diffDays(i.moveOut, finalPeriodStart)));
  const billed = prorate(i.rentFortnight, billedDays);
  const adjustment = billed - i.chargedForFinalPeriod;
  return {
    finalPeriodStart,
    billedDays,
    billed,
    adjustment,
    settlement: i.balance + adjustment,
  };
}

export interface BondResult {
  refund: number;
  shortfall: number;
}

export function bondSettlement(held: number, deductions: number[]): BondResult {
  const remaining = held - deductions.reduce((a, b) => a + b, 0);
  return { refund: Math.max(0, remaining), shortfall: Math.max(0, -remaining) };
}
