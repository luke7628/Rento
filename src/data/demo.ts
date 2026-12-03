import { addDays, moveInCharge, periodStart, type ISODate } from '../domain';
import { dueRegularCharges } from './charges';
import { emptySnapshot } from './local';
import type { Occupancy, PaymentRow, Room, Snapshot, Tenant } from './types';

type Layout = [label: string, kind: Room['kind'], floor: number, x: number, y: number, w: number];

const LAYOUT: Layout[] = [
  ['R1', 'room', 0, 0, 0, 1],
  ['R2', 'room', 0, 1, 0, 1],
  ['R3', 'room', 0, 2, 0, 1],
  ['Living / Kitchen', 'common', 0, 0, 1, 3],
  ['R4', 'room', 0, 0, 2, 1],
  ['R5', 'room', 0, 1, 2, 1],
  ['Bath', 'common', 0, 2, 2, 1],
  ['R6', 'room', 1, 0, 0, 1],
  ['R7', 'room', 1, 1, 0, 1],
  ['R8', 'room', 1, 2, 0, 1],
  ['Laundry', 'common', 1, 0, 1, 3],
  ['R9', 'room', 1, 0, 2, 1],
  ['R10', 'room', 1, 1, 2, 1],
  ['Bath', 'common', 1, 2, 2, 1],
];

type Plan = { name: string; rent: number; status: 'paid' | 'due' | 'partial' | 'overdue' | 'vacant' | 'incoming'; method?: 'cash' | 'transfer' };

const PROPERTIES: { name: string; address: string; cycleOffset: number; rooms: Plan[] }[] = [
  {
    name: 'Maple St',
    address: '14 Maple St, Newtown',
    cycleOffset: 0,
    rooms: [
      { name: 'Tom Nguyen', rent: 460, status: 'paid' },
      { name: 'Ben Carter', rent: 480, status: 'overdue' },
      { name: 'Mia Wong', rent: 440, status: 'paid' },
      { name: 'Sara Lee', rent: 440, status: 'partial', method: 'transfer' },
      { name: 'Chloe Martin', rent: 460, status: 'due' },
      { name: 'Jack Wilson', rent: 460, status: 'overdue' },
      { name: 'Liam Chen', rent: 540, status: 'incoming' },
      { name: '', rent: 540, status: 'vacant' },
      { name: 'Ava Brown', rent: 450, status: 'paid', method: 'transfer' },
      { name: 'Ruby Singh', rent: 450, status: 'paid' },
    ],
  },
  {
    name: 'Oak Ave',
    address: '7 Oak Ave, Marrickville',
    cycleOffset: 0,
    rooms: [
      { name: 'Noah Patel', rent: 520, status: 'paid' },
      { name: 'Emma Davis', rent: 540, status: 'paid', method: 'transfer' },
      { name: 'Oliver Kim', rent: 500, status: 'due' },
      { name: 'Grace Liu', rent: 540, status: 'paid' },
      { name: 'Ethan Hall', rent: 520, status: 'overdue' },
      { name: 'Zoe Clark', rent: 560, status: 'paid' },
      { name: 'Lucas Young', rent: 560, status: 'paid', method: 'transfer' },
      { name: '', rent: 540, status: 'vacant' },
      { name: 'Isla King', rent: 520, status: 'partial' },
      { name: 'Max Scott', rent: 540, status: 'paid' },
    ],
  },
  {
    name: 'Birch Rd',
    address: '22 Birch Rd, Ashfield',
    cycleOffset: 7,
    rooms: [
      { name: 'Henry Adams', rent: 460, status: 'paid' },
      { name: 'Mila Baker', rent: 460, status: 'due' },
      { name: 'Leo Turner', rent: 480, status: 'paid' },
      { name: '', rent: 480, status: 'vacant' },
      { name: 'Ella Green', rent: 460, status: 'paid', method: 'transfer' },
      { name: 'Jacob Hill', rent: 440, status: 'due' },
      { name: 'Ivy Ward', rent: 440, status: 'paid' },
      { name: 'Sam Cooper', rent: 460, status: 'due' },
      { name: 'Ruby Evans', rent: 460, status: 'paid' },
      { name: 'Finn Morris', rent: 480, status: 'paid' },
    ],
  },
];

export function demoSnapshot(today: ISODate): Snapshot {
  const s = emptySnapshot();
  const lastSunday = addDays(today, -new Date(`${today}T00:00:00Z`).getUTCDay());
  const payments: PaymentRow[] = [];
  const plans = new Map<string, Plan>();

  for (const p of PROPERTIES) {
    const propertyId = crypto.randomUUID();
    const anchor = addDays(lastSunday, -p.cycleOffset);
    s.property.push({ id: propertyId, name: p.name, address: p.address, collect_weekday: 0, anchor_date: anchor });
    let i = 0;
    for (const [label, kind, floor, x, y, w] of LAYOUT) {
      const plan = kind === 'room' ? p.rooms[i++] : undefined;
      const room: Room = {
        id: crypto.randomUUID(),
        property_id: propertyId,
        label,
        kind,
        floor,
        x,
        y,
        w,
        h: 1,
        default_rent: plan ? plan.rent : null,
      };
      s.room.push(room);
      if (!plan || plan.status === 'vacant') continue;
      const tenant: Tenant = { id: crypto.randomUUID(), name: plan.name, phone: '', requirements: '', notes: '' };
      const start = plan.status === 'incoming' ? addDays(today, 5) : addDays(periodStart(anchor, today), -14 * (6 + (i % 5)));
      const occ: Occupancy = {
        id: crypto.randomUUID(),
        tenant_id: tenant.id,
        room_id: room.id,
        move_in: start,
        move_out: null,
        rent_fortnight: plan.rent,
        bond_weeks: 2,
        bond_amount: plan.rent,
        bond_lodged: true,
        agreed_terms: '',
        notes: '',
      };
      s.tenant.push(tenant);
      s.occupancy.push(occ);
      plans.set(occ.id, plan);
      const c = moveInCharge(anchor, start, plan.rent);
      s.charge.push({ id: crypto.randomUUID(), occupancy_id: occ.id, date: start, amount: c.amount, type: c.type, period_start: c.periodStart, period_end: c.periodEnd, note: '' });
    }
  }

  s.charge.push(...dueRegularCharges(s, today));

  for (const o of s.occupancy) {
    const plan = plans.get(o.id)!;
    if (plan.status === 'incoming') continue;
    const anchor = s.property.find((p) => s.room.some((r) => r.id === o.room_id && r.property_id === p.id))!.anchor_date;
    const current = periodStart(anchor, today);
    const charges = s.charge.filter((c) => c.occupancy_id === o.id);
    for (const c of charges) {
      const isCurrent = c.date >= current;
      const isPrevious = c.date >= addDays(current, -14) && !isCurrent;
      let amount = c.amount;
      if (isCurrent && plan.status === 'due') continue;
      if (isCurrent && plan.status === 'overdue') continue;
      if (isPrevious && plan.status === 'overdue') amount = Math.round(c.amount / 2);
      if (isCurrent && plan.status === 'partial') amount = Math.round(c.amount / 2);
      const method = plan.method ?? 'cash';
      payments.push({
        id: crypto.randomUUID(),
        occupancy_id: o.id,
        amount,
        method,
        paid_at: c.date,
        note: '',
        recorded_at: `${c.date}T09:00:00Z`,
        voided: false,
        voided_by: null,
        voided_at: null,
        deposit_id: null,
      });
    }
  }

  const depositCutoff = addDays(today, -14);
  for (const p of s.property) {
    const occIds = new Set(s.occupancy.filter((o) => s.room.some((r) => r.id === o.room_id && r.property_id === p.id)).map((o) => o.id));
    const old = payments.filter((x) => occIds.has(x.occupancy_id) && x.method === 'cash' && x.paid_at < depositCutoff);
    if (old.length === 0) continue;
    const depositId = crypto.randomUUID();
    s.cash_deposit.push({ id: depositId, property_id: p.id, amount: old.reduce((a, b) => a + b.amount, 0), date: depositCutoff });
    old.forEach((x) => (x.deposit_id = depositId));
  }

  s.payment = payments;
  s.profile.push({ id: 'demo-user', name: 'Demo', role: 'admin' });
  return s;
}
