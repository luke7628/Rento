import { useState } from 'react';
import { moveOut, occupancyBalance, previewMoveOut, useData, type Occupancy } from '../../data';
import { balanceText, bondSettlement } from '../../domain';
import { BottomSheet, Button, Toggle, formatMoney } from '../../ui';
import { DateInput, Field, FieldGroup, MoneyInput } from '../common';
import { useToday } from '../hooks/useToday';

export function MoveOutSheet({ occupancy, roomLabel, open, onClose }: { occupancy: Occupancy; roomLabel: string; open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title={`Move out · ${roomLabel}`} showCloseButton>
      {open ? <Body occupancy={occupancy} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Body({ occupancy, onClose }: { occupancy: Occupancy; onClose: () => void }) {
  const d = useData();
  const today = useToday();
  const [date, setDate] = useState(today > occupancy.move_in ? today : occupancy.move_in);
  const [cleaning, setCleaning] = useState(0);
  const [damage, setDamage] = useState(0);
  const [refundPaid, setRefundPaid] = useState(true);
  const [busy, setBusy] = useState(false);
  const validDate = date > occupancy.move_in;
  const r = previewMoveOut(d, occupancy.id, validDate ? date : occupancy.move_in);
  const balance = occupancyBalance(d, occupancy.id);
  const bond = bondSettlement(occupancy.bond_amount, [cleaning, damage]);

  const confirm = async () => {
    setBusy(true);
    const bondNote = `Bond on move-out: held ${formatMoney(occupancy.bond_amount)}, cleaning ${formatMoney(cleaning)}, damage ${formatMoney(damage)}, refunded ${formatMoney(bond.refund)}${bond.shortfall ? `, tenant owes ${formatMoney(bond.shortfall)} beyond bond` : ''}`;
    await moveOut(d, { occupancyId: occupancy.id, moveOut: date, refundPaid, bondNote });
    onClose();
  };

  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <FieldGroup>
        <Field label="Move-out date" hint={validDate ? undefined : 'Must be after move-in'}>
          <DateInput value={date} min={occupancy.move_in} onChange={setDate} />
        </Field>
      </FieldGroup>

      <FieldGroup title="Rent settlement">
        <Field label={`Rent for ${r.billedDays} days stayed`}>{formatMoney(r.billed)}</Field>
        <Field label="Balance before move-out">{balanceText(balance)}</Field>
        <Field label="Result">
          <span
            className={`font-label text-label-lg ${r.settlement > 0 ? 'text-status-red-text' : r.settlement < 0 ? 'text-status-green-text' : 'text-light-on-surface'}`}
          >
            {r.settlement > 0
              ? `Tenant owes ${formatMoney(r.settlement)}`
              : r.settlement < 0
                ? `Refund to tenant ${formatMoney(-r.settlement)}`
                : 'Settled'}
          </span>
        </Field>
        {r.settlement < 0 ? (
          <Field label="Refund paid now">
            <Toggle checked={refundPaid} onChange={setRefundPaid} />
          </Field>
        ) : null}
      </FieldGroup>

      <FieldGroup title="Bond">
        <Field label="Bond held">{formatMoney(occupancy.bond_amount)}</Field>
        <Field label="Cleaning">
          <MoneyInput value={cleaning} onChange={setCleaning} />
        </Field>
        <Field label="Damage">
          <MoneyInput value={damage} onChange={setDamage} />
        </Field>
        <Field label="Bond to refund">
          <span className="font-label text-label-lg text-light-on-surface">{formatMoney(bond.refund)}</span>
        </Field>
        {bond.shortfall > 0 ? (
          <Field label="Beyond bond">
            <span className="font-label text-label-lg text-status-red-text">Tenant owes {formatMoney(bond.shortfall)}</span>
          </Field>
        ) : null}
      </FieldGroup>

      <Button fullWidth disabled={!validDate || busy} onClick={confirm}>
        Confirm move-out
      </Button>
    </div>
  );
}
