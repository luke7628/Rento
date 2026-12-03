import { useState } from 'react';
import { logCashDeposit, useData, type PropertySummary } from '../../data';
import { sum } from '../../domain';
import { BottomSheet, Button, Icon, formatMoney } from '../../ui';
import { formatDate } from '../../ui/format';
import { Empty } from '../common';
import { useToday } from '../hooks/useToday';

export function CashDepositSheet({ open, summary, onClose }: { open: boolean; summary: PropertySummary; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Cash deposit" showCloseButton>
      {open ? <Body summary={summary} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Body({ summary, onClose }: { summary: PropertySummary; onClose: () => void }) {
  const d = useData();
  const today = useToday();
  const payments = summary.undepositedPayments;
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const selected = payments.filter((p) => !excluded.has(p.id));
  const total = sum(selected.map((p) => p.amount));

  const label = (occupancyId: string) => {
    const o = d.occupancy.find((x) => x.id === occupancyId);
    const t = d.tenant.find((x) => x.id === o?.tenant_id);
    const r = d.room.find((x) => x.id === o?.room_id);
    return `${t?.name ?? 'Tenant'} · ${r?.label ?? ''}`;
  };

  const toggle = (id: string) =>
    setExcluded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (payments.length === 0) return <Empty>No undeposited cash.</Empty>;

  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <div className="text-center">
        <p className="font-label text-label-md text-light-on-surface-variant">Undeposited cash · {summary.property.name}</p>
        <p className="font-display text-display-lg-mobile text-light-on-surface tabular-nums">{formatMoney(total)}</p>
      </div>
      <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant border border-light-outline-variant/60 overflow-hidden max-h-[40dvh] overflow-y-auto">
        {payments.map((p) => {
          const on = !excluded.has(p.id);
          return (
            <li key={p.id}>
              <button type="button" onClick={() => toggle(p.id)} className="w-full flex items-center gap-gutter-md px-gutter-lg py-gutter-md text-left cursor-pointer">
                <Icon name={on ? 'check_circle' : 'radio_button_unchecked'} filled={on} className={on ? 'text-primary' : 'text-light-outline'} />
                <span className="flex-1 min-w-0">
                  <span className="block font-body text-body-md text-light-on-surface truncate">{label(p.occupancy_id)}</span>
                  <span className="block font-body text-body-sm text-light-on-surface-variant">Cash · {formatDate(p.paid_at)}</span>
                </span>
                <span className="font-label text-label-lg tabular-nums">{formatMoney(p.amount)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Button
        fullWidth
        disabled={total <= 0}
        onClick={async () => {
          await logCashDeposit({ propertyId: summary.property.id, date: today, paymentIds: selected.map((p) => p.id), amount: total });
          onClose();
        }}
      >
        Mark {formatMoney(total)} deposited
      </Button>
    </div>
  );
}
