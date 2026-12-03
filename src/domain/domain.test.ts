import { describe, expect, it } from 'vitest';
import {
  balance,
  balanceText,
  bondSettlement,
  collectionDates,
  defaultBond,
  moveInCharge,
  moveOutSettlement,
  periodStart,
  rentForPeriod,
  summarize,
  tileState,
  type Charge,
  type Payment,
} from './index';

const ANCHOR = '2026-12-06';

describe('period', () => {
  it('finds period start before and after anchor', () => {
    expect(periodStart(ANCHOR, '2026-12-06')).toBe('2026-12-06');
    expect(periodStart(ANCHOR, '2026-12-19')).toBe('2026-12-06');
    expect(periodStart(ANCHOR, '2026-12-20')).toBe('2026-12-20');
    expect(periodStart(ANCHOR, '2026-12-05')).toBe('2026-11-22');
  });

  it('lists collection dates in range', () => {
    expect(collectionDates(ANCHOR, '2026-12-07', '2027-01-03')).toEqual(['2026-12-20', '2027-01-03']);
  });
});

describe('move-in', () => {
  it('prorates mid-period, move-in day billed', () => {
    const c = moveInCharge(ANCHOR, '2026-12-09', 540);
    expect(c).toMatchObject({ days: 11, amount: 424, type: 'prorata', periodEnd: '2026-12-19' });
  });

  it('charges a full fortnight on a collection Sunday', () => {
    const c = moveInCharge(ANCHOR, '2026-12-20', 540);
    expect(c).toMatchObject({ days: 14, amount: 540, type: 'regular', periodEnd: '2027-01-02' });
  });

  it('computes default bond from weeks', () => {
    expect(defaultBond(540, 2)).toBe(540);
    expect(defaultBond(540, 3)).toBe(810);
  });
});

describe('rent changes', () => {
  const changes = [{ effectiveDate: '2026-12-09', newRent: 460 }];

  it('applies from the next period', () => {
    expect(rentForPeriod(ANCHOR, '2026-12-06', 440, changes)).toBe(440);
    expect(rentForPeriod(ANCHOR, '2026-12-20', 440, changes)).toBe(460);
  });

  it('applies on the same day when effective on a collection date', () => {
    expect(rentForPeriod(ANCHOR, '2026-12-20', 440, [{ effectiveDate: '2026-12-20', newRent: 480 }])).toBe(480);
  });

  it('uses the latest applicable change', () => {
    const many = [
      { effectiveDate: '2027-01-03', newRent: 500 },
      { effectiveDate: '2026-12-09', newRent: 460 },
    ];
    expect(rentForPeriod(ANCHOR, '2026-12-20', 440, many)).toBe(460);
    expect(rentForPeriod(ANCHOR, '2027-01-03', 440, many)).toBe(500);
  });
});

describe('move-out', () => {
  it('bills days stayed, move-out day not billed', () => {
    const r = moveOutSettlement({
      anchor: ANCHOR,
      moveIn: '2025-09-07',
      moveOut: '2026-12-13',
      rentFortnight: 440,
      balance: 440,
      chargedForFinalPeriod: 440,
    });
    expect(r).toMatchObject({ billedDays: 7, billed: 220, adjustment: -220, settlement: 220 });
  });

  it('refunds when the period was paid in advance', () => {
    const r = moveOutSettlement({
      anchor: ANCHOR,
      moveIn: '2025-09-07',
      moveOut: '2026-12-13',
      rentFortnight: 440,
      balance: 0,
      chargedForFinalPeriod: 440,
    });
    expect(r.settlement).toBe(-220);
  });

  it('settles exactly on a Sunday after the new charge was generated', () => {
    const r = moveOutSettlement({
      anchor: ANCHOR,
      moveIn: '2025-09-07',
      moveOut: '2026-12-20',
      rentFortnight: 440,
      balance: 440,
      chargedForFinalPeriod: 440,
    });
    expect(r).toMatchObject({ billedDays: 0, billed: 0, adjustment: -440, settlement: 0 });
  });

  it('handles move-in and move-out in the same period', () => {
    const r = moveOutSettlement({
      anchor: ANCHOR,
      moveIn: '2026-12-09',
      moveOut: '2026-12-16',
      rentFortnight: 540,
      balance: 0,
      chargedForFinalPeriod: 424,
    });
    expect(r).toMatchObject({ finalPeriodStart: '2026-12-09', billedDays: 7, billed: 270, adjustment: -154, settlement: -154 });
  });

  it('settles bond separately', () => {
    expect(bondSettlement(440, [0, 0])).toEqual({ refund: 440, shortfall: 0 });
    expect(bondSettlement(440, [300, 200])).toEqual({ refund: 0, shortfall: 60 });
  });
});

describe('ledger', () => {
  const charges: Charge[] = [
    { date: '2026-11-22', amount: 440, type: 'regular', periodStart: '2026-11-22' },
    { date: '2026-12-06', amount: 440, type: 'regular', periodStart: '2026-12-06' },
  ];
  const pay = (amount: number, paidAt: string, voided = false): Payment => ({ amount, method: 'cash', paidAt, voided });

  it('ignores voided payments', () => {
    expect(balance(charges, [pay(440, '2026-11-22'), pay(440, '2026-12-06', true)])).toBe(440);
  });

  it('classifies tile states', () => {
    const today = '2026-12-06';
    const occ = { moveIn: '2025-09-07' };
    const s = (payments: Payment[]) => summarize(charges, payments, '2026-12-06');
    expect(tileState(s([pay(440, '2026-11-22'), pay(440, '2026-12-06')]), occ, today)).toBe('paid');
    expect(tileState(s([pay(440, '2026-11-22')]), occ, today)).toBe('due');
    expect(tileState(s([pay(440, '2026-11-22'), pay(220, '2026-12-06')]), occ, today)).toBe('partial');
    expect(tileState(s([pay(220, '2026-11-22')]), occ, today)).toBe('overdue');
    expect(s([pay(220, '2026-11-22')]).arrears).toBe(220);
    expect(tileState(null, null, today)).toBe('vacant');
    expect(tileState(s([]), { moveIn: '2026-12-09' }, today)).toBe('incoming');
  });

  it('formats balance as text', () => {
    expect(balanceText(220)).toBe('Owes $220');
    expect(balanceText(-1220)).toBe('Credit $1,220');
    expect(balanceText(0)).toBe('Settled');
  });
});
