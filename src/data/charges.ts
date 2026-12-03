import { addDays, firstCollectionOnOrAfter, rentForPeriod, type ISODate } from '../domain';
import type { ChargeRow, Snapshot } from './types';

export function dueRegularCharges(d: Snapshot, today: ISODate): ChargeRow[] {
  const existing = new Set(
    d.charge.filter((c) => c.type === 'regular' || c.type === 'prorata').map((c) => `${c.occupancy_id}|${c.period_start}`),
  );
  const settled = new Set(d.charge.filter((c) => c.type === 'adjustment').map((c) => `${c.occupancy_id}|${c.period_start}`));
  const out: ChargeRow[] = [];
  for (const o of d.occupancy) {
    if (o.move_in > today) continue;
    const room = d.room.find((r) => r.id === o.room_id);
    const property = room && d.property.find((p) => p.id === room.property_id);
    if (!property) continue;
    const changes = d.rent_change
      .filter((c) => c.occupancy_id === o.id)
      .map((c) => ({ effectiveDate: c.effective_date, newRent: c.new_rent }));
    let date = firstCollectionOnOrAfter(property.anchor_date, o.move_in);
    if (date === o.move_in) date = addDays(date, 14);
    for (; date <= today && (!o.move_out || date < o.move_out); date = addDays(date, 14)) {
      if (existing.has(`${o.id}|${date}`) || settled.has(`${o.id}|${date}`)) continue;
      out.push({
        id: crypto.randomUUID(),
        occupancy_id: o.id,
        date,
        amount: rentForPeriod(property.anchor_date, date, o.rent_fortnight, changes),
        type: 'regular',
        period_start: date,
        period_end: addDays(date, 13),
        note: '',
      });
    }
  }
  return out;
}
