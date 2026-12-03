import type { ISODate } from './dates';

export type ChargeType = 'regular' | 'prorata' | 'refund' | 'adjustment';
export type PaymentMethod = 'cash' | 'transfer';

export interface Charge {
  date: ISODate;
  amount: number;
  type: ChargeType;
  periodStart: ISODate | null;
}

export interface Payment {
  amount: number;
  method: PaymentMethod;
  paidAt: ISODate;
  voided: boolean;
}

export type TileState = 'vacant' | 'incoming' | 'paid' | 'due' | 'partial' | 'overdue';

export function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

export function activePayments(payments: Payment[]): Payment[] {
  return payments.filter((p) => !p.voided);
}

export function balance(charges: Charge[], payments: Payment[]): number {
  return sum(charges.map((c) => c.amount)) - sum(activePayments(payments).map((p) => p.amount));
}

export interface LedgerSummary {
  balance: number;
  currentCharges: number;
  arrears: number;
  paidThisPeriod: number;
}

export function summarize(charges: Charge[], payments: Payment[], currentPeriodStart: ISODate): LedgerSummary {
  const bal = balance(charges, payments);
  const currentCharges = sum(
    charges.filter((c) => c.date >= currentPeriodStart).map((c) => c.amount),
  );
  const paidThisPeriod = sum(
    activePayments(payments)
      .filter((p) => p.paidAt >= currentPeriodStart)
      .map((p) => p.amount),
  );
  return {
    balance: bal,
    currentCharges,
    arrears: Math.max(0, bal - Math.max(0, currentCharges)),
    paidThisPeriod,
  };
}

export function tileState(
  s: LedgerSummary | null,
  occupancy: { moveIn: ISODate } | null,
  today: ISODate,
): TileState {
  if (!occupancy || !s) return 'vacant';
  if (occupancy.moveIn > today) return 'incoming';
  if (s.balance <= 0) return 'paid';
  if (s.arrears > 0) return 'overdue';
  if (s.paidThisPeriod > 0) return 'partial';
  return 'due';
}

export function balanceText(amount: number): string {
  const abs = Math.abs(amount).toLocaleString('en-AU');
  if (amount > 0) return `Owes $${abs}`;
  if (amount < 0) return `Credit $${abs}`;
  return 'Settled';
}
