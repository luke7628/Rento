import { addDays, firstCollectionOnOrAfter, maxDate, moveInCharge, moveOutSettlement, periodStart, sum, type ISODate, type PaymentMethod } from '../domain';
import { dueRegularCharges } from './charges';
import { chargesOf, occupancyBalance, propertyOfRoom } from './selectors';
import { commit } from './store';
import type { Op, Property, Room, Snapshot, Tenant } from './types';

const uid = () => crypto.randomUUID();

let currentUserId: string | null = null;
export function setCurrentUser(id: string | null) {
  currentUserId = id;
}

export function recordPayment(i: {
  occupancyId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: ISODate;
  note?: string;
}): Promise<string> {
  const id = uid();
  return commit([
    {
      kind: 'insert',
      table: 'payment',
      row: {
        id,
        occupancy_id: i.occupancyId,
        amount: i.amount,
        method: i.method,
        paid_at: i.paidAt,
        note: i.note ?? '',
        voided: false,
        voided_by: null,
        voided_at: null,
        deposit_id: null,
      },
    },
  ]).then(() => id);
}

export function voidPayment(paymentId: string): Promise<void> {
  return commit([
    {
      kind: 'update',
      table: 'payment',
      id: paymentId,
      patch: { voided: true, voided_by: currentUserId, voided_at: new Date().toISOString() },
    },
  ]);
}

export function moveIn(
  d: Snapshot,
  i: {
    roomId: string;
    tenant: Pick<Tenant, 'name'> & Partial<Pick<Tenant, 'phone' | 'notes' | 'requirements'>>;
    moveIn: ISODate;
    rent: number;
    bondWeeks: number;
    bondAmount: number;
    bondLodged?: boolean;
    today: ISODate;
    openingBalance?: number;
  },
): Promise<void> {
  const property = propertyOfRoom(d, i.roomId);
  if (!property) throw new Error('Room has no property');
  const tenantId = uid();
  const occupancyId = uid();
  const c = moveInCharge(property.anchor_date, i.moveIn, i.rent);
  const ops: Op[] = [
    {
      kind: 'insert',
      table: 'tenant',
      row: { id: tenantId, name: i.tenant.name, phone: i.tenant.phone ?? '', notes: i.tenant.notes ?? '', requirements: i.tenant.requirements ?? '' },
    },
    {
      kind: 'insert',
      table: 'occupancy',
      row: {
        id: occupancyId,
        tenant_id: tenantId,
        room_id: i.roomId,
        move_in: i.moveIn,
        move_out: null,
        rent_fortnight: i.rent,
        bond_weeks: i.bondWeeks,
        bond_amount: i.bondAmount,
        bond_lodged: i.bondLodged ?? false,
        agreed_terms: '',
        notes: '',
      },
    },
    {
      kind: 'insert',
      table: 'charge',
      row: {
        id: uid(),
        occupancy_id: occupancyId,
        date: i.moveIn,
        amount: c.amount,
        type: c.type,
        period_start: c.periodStart,
        period_end: c.periodEnd,
        note: '',
      },
    },
  ];
  if (i.moveIn < i.today) {
    const occupancy = ops[1].kind === 'insert' ? (ops[1].row as unknown as Snapshot['occupancy'][number]) : null;
    const charge = ops[2].kind === 'insert' ? (ops[2].row as unknown as Snapshot['charge'][number]) : null;
    const past = dueRegularCharges({ ...d, occupancy: [occupancy!], charge: [charge!], rent_change: [] }, i.today);
    for (const row of past) ops.push({ kind: 'insert', table: 'charge', row: { ...row } });
    const charged = c.amount + sum(past.map((x) => x.amount));
    const adjustment = (i.openingBalance ?? 0) - charged;
    if (adjustment !== 0) {
      ops.push({
        kind: 'insert',
        table: 'charge',
        row: { id: uid(), occupancy_id: occupancyId, date: maxDate(i.moveIn, addDays(periodStart(property.anchor_date, i.today), -1)), amount: adjustment, type: 'adjustment', period_start: null, period_end: null, note: 'Opening balance' },
      });
    }
  }
  return commit(ops);
}

export function previewMoveOut(d: Snapshot, occupancyId: string, moveOut: ISODate) {
  const o = d.occupancy.find((x) => x.id === occupancyId)!;
  const property = propertyOfRoom(d, o.room_id)!;
  const rent = currentRentAt(d, occupancyId, moveOut);
  const base = moveOutSettlement({
    anchor: property.anchor_date,
    moveIn: o.move_in,
    moveOut,
    rentFortnight: rent,
    balance: occupancyBalance(d, occupancyId),
    chargedForFinalPeriod: 0,
  });
  const charged = sum(
    chargesOf(d, occupancyId)
      .filter((c) => (c.type === 'regular' || c.type === 'prorata') && c.period_start === base.finalPeriodStart)
      .map((c) => c.amount),
  );
  return moveOutSettlement({
    anchor: property.anchor_date,
    moveIn: o.move_in,
    moveOut,
    rentFortnight: rent,
    balance: occupancyBalance(d, occupancyId),
    chargedForFinalPeriod: charged,
  });
}

function currentRentAt(d: Snapshot, occupancyId: string, date: ISODate): number {
  const o = d.occupancy.find((x) => x.id === occupancyId)!;
  const property = propertyOfRoom(d, o.room_id)!;
  let rent = o.rent_fortnight;
  let from = '';
  for (const c of d.rent_change.filter((x) => x.occupancy_id === occupancyId)) {
    const applies = firstCollectionOnOrAfter(property.anchor_date, c.effective_date);
    if (applies <= date && applies >= from) {
      rent = c.new_rent;
      from = applies;
    }
  }
  return rent;
}

export function moveOut(
  d: Snapshot,
  i: { occupancyId: string; moveOut: ISODate; refundPaid: boolean; bondNote: string },
): Promise<void> {
  const r = previewMoveOut(d, i.occupancyId, i.moveOut);
  const o = d.occupancy.find((x) => x.id === i.occupancyId)!;
  const ops: Op[] = [
    {
      kind: 'update',
      table: 'occupancy',
      id: i.occupancyId,
      patch: { move_out: i.moveOut, notes: [o.notes, i.bondNote].filter(Boolean).join('\n') },
    },
  ];
  if (r.adjustment !== 0) {
    ops.push({
      kind: 'insert',
      table: 'charge',
      row: {
        id: uid(),
        occupancy_id: i.occupancyId,
        date: i.moveOut,
        amount: r.adjustment,
        type: 'adjustment',
        period_start: r.finalPeriodStart,
        period_end: i.moveOut,
        note: `Move-out: ${r.billedDays} days billed`,
      },
    });
  }
  if (i.refundPaid && r.settlement < 0) {
    ops.push({
      kind: 'insert',
      table: 'charge',
      row: {
        id: uid(),
        occupancy_id: i.occupancyId,
        date: i.moveOut,
        amount: -r.settlement,
        type: 'refund',
        period_start: null,
        period_end: null,
        note: 'Rent refund on move-out',
      },
    });
  }
  return commit(ops);
}

export function changeRent(i: { occupancyId: string; effectiveDate: ISODate; newRent: number }): Promise<void> {
  return commit([
    {
      kind: 'insert',
      table: 'rent_change',
      row: { id: uid(), occupancy_id: i.occupancyId, effective_date: i.effectiveDate, new_rent: i.newRent },
    },
  ]);
}

export function updateTenant(id: string, patch: Partial<Omit<Tenant, 'id'>>): Promise<void> {
  return commit([{ kind: 'update', table: 'tenant', id, patch }]);
}

export function updateOccupancy(
  id: string,
  patch: Partial<{ bond_weeks: number; bond_amount: number; bond_lodged: boolean; notes: string; agreed_terms: string }>,
): Promise<void> {
  return commit([{ kind: 'update', table: 'occupancy', id, patch }]);
}

export function saveProperty(p: Partial<Property> & Omit<Property, 'id'>): Promise<string> {
  const id = p.id ?? uid();
  const { id: _omit, ...rest } = p;
  void _omit;
  const op: Op = p.id
    ? { kind: 'update', table: 'property', id, patch: rest }
    : { kind: 'insert', table: 'property', row: { id, ...rest } };
  return commit([op]).then(() => id);
}

export function saveRooms(d: Snapshot, propertyId: string, rooms: Room[]): Promise<void> {
  const existing = d.room.filter((r) => r.property_id === propertyId);
  const ops: Op[] = [];
  for (const r of rooms) {
    const prev = existing.find((e) => e.id === r.id);
    if (!prev) ops.push({ kind: 'insert', table: 'room', row: { ...r, property_id: propertyId } });
    else if (JSON.stringify(prev) !== JSON.stringify(r)) {
      const { id, ...patch } = r;
      ops.push({ kind: 'update', table: 'room', id, patch });
    }
  }
  for (const e of existing) {
    if (!rooms.some((r) => r.id === e.id)) {
      if (d.occupancy.some((o) => o.room_id === e.id)) throw new Error(`Room ${e.label} has tenancy history and cannot be deleted`);
      ops.push({ kind: 'delete', table: 'room', id: e.id });
    }
  }
  return commit(ops);
}

export function newRoomId(): string {
  return uid();
}

export function logCashDeposit(i: { propertyId: string; date: ISODate; paymentIds: string[]; amount: number }): Promise<void> {
  const depositId = uid();
  return commit([
    { kind: 'insert', table: 'cash_deposit', row: { id: depositId, property_id: i.propertyId, amount: i.amount, date: i.date } },
    ...i.paymentIds.map((id): Op => ({ kind: 'update', table: 'payment', id, patch: { deposit_id: depositId } })),
  ]);
}
