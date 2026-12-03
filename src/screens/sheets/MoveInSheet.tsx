import { useState } from 'react';
import { moveIn, propertyOfRoom, useData, type Room } from '../../data';
import { addDays, defaultBond, moveInCharge } from '../../domain';
import { BottomSheet, Button, Segmented, formatMoney } from '../../ui';
import { formatDate } from '../../ui/format';
import { DateInput, Field, FieldGroup, Input, MoneyInput } from '../common';
import { useToday } from '../hooks/useToday';

export function MoveInSheet({ room, onClose }: { room: Room | undefined; onClose: () => void }) {
  return (
    <BottomSheet open={Boolean(room)} onClose={onClose} title={room ? `New tenant · ${room.label}` : ''} showCloseButton>
      {room ? <Body key={room.id} room={room} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Body({ room, onClose }: { room: Room; onClose: () => void }) {
  const d = useData();
  const today = useToday();
  const property = propertyOfRoom(d, room.id)!;
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(today);
  const [rent, setRent] = useState(room.default_rent ?? 0);
  const [weeks, setWeeks] = useState(2);
  const [bond, setBond] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(0);
  const existing = date < today;
  const bondAmount = bond ?? defaultBond(rent, weeks);
  const first = moveInCharge(property.anchor_date, date, rent);

  const confirm = async () => {
    setBusy(true);
    await moveIn(d, { roomId: room.id, tenant: { name: name.trim(), phone: phone.trim() }, moveIn: date, rent, bondWeeks: weeks, bondAmount, today, openingBalance: existing ? opening : undefined });
    onClose();
  };

  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <FieldGroup>
        <Field label="Name">
          <Input autoFocus value={name} placeholder="Full name" onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Phone">
          <Input type="tel" value={phone} placeholder="Optional" onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Move-in date">
          <DateInput value={date} onChange={setDate} />
        </Field>
        <Field label="Rent per fortnight">
          <MoneyInput value={rent} onChange={setRent} />
        </Field>
        <Field label="Bond">
          <Segmented
            className="w-32"
            options={['2', '3', '4'].map((w) => ({ value: w, label: `${w}w` }))}
            value={String(weeks)}
            onChange={(v) => {
              setWeeks(Number(v));
              setBond(null);
            }}
          />
          <MoneyInput value={bondAmount} onChange={setBond} />
        </Field>
        {existing ? (
          <Field label="Owes today" hint="Existing tenant: $0 if fully paid">
            <MoneyInput value={opening} onChange={setOpening} />
          </Field>
        ) : null}
      </FieldGroup>

      {existing ? null : (
      <div className="bg-light-surface-container rounded-lg p-gutter-lg">
        <p className="font-label text-label-md text-light-on-surface-variant">First payment</p>
        <p className="font-display text-display-lg-mobile text-light-on-surface tabular-nums">{formatMoney(first.amount)}</p>
        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
          {first.days === 14
            ? `Full fortnight, until ${formatDate(addDays(first.periodEnd, 1))}`
            : `${first.days} days × $${(rent / 14).toFixed(2)}, until ${formatDate(addDays(first.periodEnd, 1))}`}
        </p>
        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">Bond {formatMoney(bondAmount)} ({weeks} weeks)</p>
      </div>
      )}

      <Button fullWidth disabled={!name.trim() || rent <= 0 || busy} onClick={confirm}>
        Confirm move-in
      </Button>
    </div>
  );
}
