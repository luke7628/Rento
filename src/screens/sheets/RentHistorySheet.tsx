import { useState } from 'react';
import { changeRent, currentRent, propertyOfRoom, useData, type Occupancy } from '../../data';
import { firstCollectionOnOrAfter, nextCollection } from '../../domain';
import { BottomSheet, Button, Chip, formatMoney } from '../../ui';
import { formatDateLong } from '../../ui/format';
import { DateInput, Field, FieldGroup, MoneyInput } from '../common';
import { useToday } from '../hooks/useToday';

export function RentHistorySheet({ occupancy, tenantName, open, onClose }: { occupancy: Occupancy; tenantName: string; open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title={`Rent history · ${tenantName}`} showCloseButton>
      {open ? <Body occupancy={occupancy} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Body({ occupancy, onClose }: { occupancy: Occupancy; onClose: () => void }) {
  const d = useData();
  const today = useToday();
  const anchor = propertyOfRoom(d, occupancy.room_id)!.anchor_date;
  const rent = currentRent(d, occupancy, today);
  const [newRent, setNewRent] = useState(rent);
  const [from, setFrom] = useState(nextCollection(anchor, today));
  const rows = [
    ...d.rent_change
      .filter((c) => c.occupancy_id === occupancy.id)
      .map((c) => ({ id: c.id, rent: c.new_rent, from: firstCollectionOnOrAfter(anchor, c.effective_date) })),
    { id: 'base', rent: occupancy.rent_fortnight, from: occupancy.move_in },
  ].sort((a, b) => b.from.localeCompare(a.from));
  const currentId = rows.find((r) => r.from <= today)?.id;

  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant border border-light-outline-variant/60 overflow-hidden">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center justify-between px-gutter-lg py-gutter-md">
            <span>
              <span className="block font-body text-body-md text-light-on-surface tabular-nums">{formatMoney(r.rent)} / fortnight</span>
              <span className="block font-body text-body-sm text-light-on-surface-variant">
                {r.id === 'base' ? 'Since' : r.from > today ? 'From' : 'Effective from'} {formatDateLong(r.from)}
              </span>
            </span>
            {r.id === currentId ? <Chip tone="green">Current</Chip> : r.from > today ? <Chip tone="blue">Scheduled</Chip> : null}
          </li>
        ))}
      </ul>

      <FieldGroup title="Change rent · applies from next period">
        <Field label="New rent">
          <MoneyInput value={newRent} onChange={setNewRent} />
        </Field>
        <Field label="Effective from" hint={`Applies ${formatDateLong(firstCollectionOnOrAfter(anchor, from))}`}>
          <DateInput value={from} onChange={setFrom} />
        </Field>
      </FieldGroup>
      <Button
        fullWidth
        disabled={newRent <= 0 || newRent === rent}
        onClick={async () => {
          await changeRent({ occupancyId: occupancy.id, effectiveDate: from, newRent });
          onClose();
        }}
      >
        Change rent
      </Button>
    </div>
  );
}
