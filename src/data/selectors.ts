import {
  addDays,
  balance,
  periodStart,
  rentForPeriod,
  sum,
  summarize,
  tileState,
  type Charge,
  type ISODate,
  type LedgerSummary,
  type Payment,
  type TileState,
} from '../domain';
import type { ChargeRow, Occupancy, PaymentRow, Property, Room, Snapshot, Tenant } from './types';

export const toCharge = (c: ChargeRow): Charge => ({
  date: c.date,
  amount: c.amount,
  type: c.type,
  periodStart: c.period_start,
});

export const toPayment = (p: PaymentRow): Payment => ({
  amount: p.amount,
  method: p.method,
  paidAt: p.paid_at,
  voided: p.voided,
});

export function propertyOfRoom(d: Snapshot, roomId: string): Property | undefined {
  const room = d.room.find((r) => r.id === roomId);
  return room && d.property.find((p) => p.id === room.property_id);
}

export function chargesOf(d: Snapshot, occupancyId: string): ChargeRow[] {
  return d.charge.filter((c) => c.occupancy_id === occupancyId).sort((a, b) => a.date.localeCompare(b.date));
}

export function paymentsOf(d: Snapshot, occupancyId: string): PaymentRow[] {
  return d.payment
    .filter((p) => p.occupancy_id === occupancyId)
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at) || (b.recorded_at ?? '').localeCompare(a.recorded_at ?? ''));
}

export function currentRent(d: Snapshot, o: Occupancy, today: ISODate): number {
  const p = propertyOfRoom(d, o.room_id);
  if (!p) return o.rent_fortnight;
  const changes = d.rent_change
    .filter((c) => c.occupancy_id === o.id)
    .map((c) => ({ effectiveDate: c.effective_date, newRent: c.new_rent }));
  return rentForPeriod(p.anchor_date, periodStart(p.anchor_date, today), o.rent_fortnight, changes);
}

export function ledgerOf(d: Snapshot, o: Occupancy, today: ISODate): LedgerSummary {
  const p = propertyOfRoom(d, o.room_id)!;
  return summarize(
    chargesOf(d, o.id).map(toCharge),
    paymentsOf(d, o.id).map(toPayment),
    periodStart(p.anchor_date, today),
  );
}

export function occupancyBalance(d: Snapshot, occupancyId: string): number {
  return balance(chargesOf(d, occupancyId).map(toCharge), paymentsOf(d, occupancyId).map(toPayment));
}

export function roomOccupancy(d: Snapshot, roomId: string, today: ISODate): Occupancy | undefined {
  const live = d.occupancy.filter((o) => o.room_id === roomId && (!o.move_out || o.move_out > today));
  return live.find((o) => o.move_in <= today) ?? live.sort((a, b) => a.move_in.localeCompare(b.move_in))[0];
}

export interface RoomTile {
  room: Room;
  state: TileState | 'common';
  occupancy?: Occupancy;
  tenant?: Tenant;
  ledger?: LedgerSummary;
  amountDue: number;
}

export function roomTile(d: Snapshot, room: Room, today: ISODate): RoomTile {
  if (room.kind === 'common') return { room, state: 'common', amountDue: 0 };
  const occupancy = roomOccupancy(d, room.id, today);
  if (!occupancy) return { room, state: 'vacant', amountDue: 0 };
  const tenant = d.tenant.find((t) => t.id === occupancy.tenant_id);
  const ledger = ledgerOf(d, occupancy, today);
  return {
    room,
    occupancy,
    tenant,
    ledger,
    state: tileState(ledger, { moveIn: occupancy.move_in }, today),
    amountDue: Math.max(0, ledger.balance),
  };
}

export function roomsOf(d: Snapshot, propertyId: string): Room[] {
  return d.room.filter((r) => r.property_id === propertyId);
}

export interface PropertySummary {
  property: Property;
  collectionDate: ISODate;
  nextCollectionDate: ISODate;
  due: number;
  collected: number;
  arrears: number;
  overdueCount: number;
  vacantCount: number;
  undepositedCash: number;
  undepositedPayments: PaymentRow[];
}

export function propertySummary(d: Snapshot, property: Property, today: ISODate): PropertySummary {
  const tiles = roomsOf(d, property.id).map((r) => roomTile(d, r, today));
  const occupied = tiles.filter((t) => t.ledger && t.state !== 'incoming');
  const start = periodStart(property.anchor_date, today);
  const occIds = new Set(roomsOf(d, property.id).flatMap((r) => d.occupancy.filter((o) => o.room_id === r.id).map((o) => o.id)));
  const undepositedPayments = d.payment.filter(
    (p) => occIds.has(p.occupancy_id) && p.method === 'cash' && !p.voided && !p.deposit_id,
  );
  return {
    property,
    collectionDate: start,
    nextCollectionDate: addDays(start, 14),
    due: sum(occupied.map((t) => Math.max(0, t.ledger!.balance + t.ledger!.paidThisPeriod))),
    collected: sum(occupied.map((t) => t.ledger!.paidThisPeriod)),
    arrears: sum(occupied.map((t) => t.ledger!.arrears)),
    overdueCount: tiles.filter((t) => t.state === 'overdue').length,
    vacantCount: tiles.filter((t) => t.state === 'vacant').length,
    undepositedCash: sum(undepositedPayments.map((p) => p.amount)),
    undepositedPayments,
  };
}

export interface ComingUp {
  kind: 'move-in' | 'move-out';
  date: ISODate;
  occupancy: Occupancy;
  tenant?: Tenant;
  room?: Room;
  property?: Property;
}

export function comingUp(d: Snapshot, today: ISODate, days = 30): ComingUp[] {
  const until = addDays(today, days);
  const items: ComingUp[] = [];
  for (const o of d.occupancy) {
    const base = {
      occupancy: o,
      tenant: d.tenant.find((t) => t.id === o.tenant_id),
      room: d.room.find((r) => r.id === o.room_id),
      property: propertyOfRoom(d, o.room_id),
    };
    if (o.move_in >= today && o.move_in <= until) items.push({ kind: 'move-in', date: o.move_in, ...base });
    if (o.move_out && o.move_out >= today && o.move_out <= until) items.push({ kind: 'move-out', date: o.move_out, ...base });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date));
}
