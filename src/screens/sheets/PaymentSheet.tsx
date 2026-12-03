import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { currentRent, recordPayment, useData, type RoomTile } from '../../data';
import { balanceText, type PaymentMethod } from '../../domain';
import { BottomSheet, Button, Chip, Icon, Segmented, formatMoney, type ChipTone } from '../../ui';
import { DateInput, Field, FieldGroup, Input } from '../common';
import { useToday } from '../hooks/useToday';

const CHIP: Partial<Record<RoomTile['state'], [ChipTone, string]>> = {
  paid: ['green', 'Paid'],
  due: ['gray', 'Due'],
  partial: ['amber', 'Partial'],
  overdue: ['red', 'Overdue'],
};

export function PaymentSheet({ tile, onClose }: { tile: RoomTile | null; onClose: () => void }) {
  return (
    <BottomSheet open={Boolean(tile?.occupancy)} onClose={onClose}>
      {tile?.occupancy ? <Body key={tile.occupancy.id} tile={tile} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Body({ tile, onClose }: { tile: RoomTile; onClose: () => void }) {
  const d = useData();
  const today = useToday();
  const navigate = useNavigate();
  const [view, setView] = useState<'main' | 'other'>('main');
  const occ = tile.occupancy!;
  const rent = currentRent(d, occ, today);
  const due = tile.amountDue;
  const chip = CHIP[tile.state];

  const pay = async (method: PaymentMethod, amount: number, paidAt = today, note = '') => {
    await recordPayment({ occupancyId: occ.id, amount, method, paidAt, note });
    onClose();
  };

  if (view === 'other') {
    return <OtherAmount tile={tile} onBack={() => setView('main')} onRecord={pay} />;
  }

  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-headline text-headline-md text-light-on-surface">{tile.tenant?.name}</p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {tile.room.label} · {formatMoney(rent)} per fortnight
          </p>
        </div>
        {chip ? <Chip tone={chip[0]}>{chip[1]}</Chip> : null}
      </div>

      <div className="text-center py-gutter-sm">
        {due > 0 ? (
          <>
            <p className="font-display text-display-lg-mobile text-light-on-surface tabular-nums">{formatMoney(due)}</p>
            <p className={`font-label text-label-md ${tile.state === 'overdue' ? 'text-status-red-text' : 'text-light-on-surface-variant'}`}>
              {tile.state === 'overdue' ? `Overdue · includes ${formatMoney(tile.ledger!.arrears)} arrears` : 'Due'}
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-display-lg-mobile text-status-green-text">Paid</p>
            <p className="font-label text-label-md text-light-on-surface-variant">{balanceText(tile.ledger?.balance ?? 0)}</p>
          </>
        )}
      </div>

      {due > 0 ? (
        <div className="flex gap-gutter-sm">
          <Button className="flex-1" onClick={() => pay('cash', due)}>
            Cash received {formatMoney(due)}
          </Button>
          <Button variant="secondary" onClick={() => pay('transfer', due)}>
            Transfer
          </Button>
        </div>
      ) : null}

      <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant border border-light-outline-variant/60 overflow-hidden">
        <SheetRow label="Other amount…" onClick={() => setView('other')} />
        <SheetRow label="View tenant profile" onClick={() => navigate(`/tenants/${occ.id}`)} />
      </ul>
    </div>
  );
}

function SheetRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="w-full flex items-center justify-between px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface cursor-pointer active:bg-light-surface-container-low">
        {label}
        <Icon name="chevron_right" className="text-light-on-surface-variant text-title-lg" />
      </button>
    </li>
  );
}

function OtherAmount({
  tile,
  onBack,
  onRecord,
}: {
  tile: RoomTile;
  onBack: () => void;
  onRecord: (method: PaymentMethod, amount: number, paidAt: string, note: string) => Promise<void>;
}) {
  const today = useToday();
  const due = tile.amountDue;
  const [amount, setAmount] = useState(due);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [paidAt, setPaidAt] = useState(today);
  const [note, setNote] = useState('');
  const after = (tile.ledger?.balance ?? 0) - amount;
  const half = Math.round(due / 2);

  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <div className="grid grid-cols-3 items-center">
        <button type="button" onClick={onBack} className="flex items-center text-primary font-label text-label-lg cursor-pointer">
          <Icon name="chevron_left" className="text-title-lg" />
          Back
        </button>
        <p className="font-title text-title-md text-center text-light-on-surface truncate">
          {tile.tenant?.name} · {tile.room.label}
        </p>
      </div>

      <div className="flex flex-col items-center gap-gutter-xs">
        <label className="flex items-baseline justify-center gap-gutter-xs">
          <span className="font-headline text-headline-md text-light-on-surface-variant">$</span>
          <input
            autoFocus
            inputMode="numeric"
            value={amount ? String(amount) : ''}
            placeholder="0"
            onChange={(e) => setAmount(Number(e.target.value.replace(/[^0-9]/g, '')) || 0)}
            className="w-40 bg-transparent text-center font-display text-display-lg-mobile text-light-on-surface tabular-nums outline-none"
          />
        </label>
        {amount > 0 && after > 0 ? (
          <p className="font-label text-label-md text-status-amber-text">Remaining after payment: {formatMoney(after)}</p>
        ) : amount > 0 && after < 0 ? (
          <p className="font-label text-label-md text-status-green-text">Credit after payment: {formatMoney(-after)}</p>
        ) : null}
        {due > 0 ? (
          <div className="flex gap-gutter-xs pt-gutter-xs">
            <button type="button" onClick={() => setAmount(due)} className="rounded-full bg-light-surface-container px-gutter-md py-gutter-xs font-label text-label-md cursor-pointer">
              {formatMoney(due)} Full
            </button>
            {half > 0 && half !== due ? (
              <button type="button" onClick={() => setAmount(half)} className="rounded-full bg-light-surface-container px-gutter-md py-gutter-xs font-label text-label-md cursor-pointer">
                {formatMoney(half)} Half
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <FieldGroup>
        <Field label="Method">
          <Segmented
            className="w-44"
            options={[
              { value: 'cash', label: 'Cash' },
              { value: 'transfer', label: 'Transfer' },
            ]}
            value={method}
            onChange={setMethod}
          />
        </Field>
        <Field label="Received">
          <DateInput value={paidAt} onChange={setPaidAt} />
        </Field>
        <Field label="Note">
          <Input value={note} placeholder="Optional" onChange={(e) => setNote(e.target.value)} />
        </Field>
      </FieldGroup>

      <Button fullWidth disabled={amount <= 0} onClick={() => onRecord(method, amount, paidAt, note)}>
        Record {formatMoney(amount)}
      </Button>
    </div>
  );
}
