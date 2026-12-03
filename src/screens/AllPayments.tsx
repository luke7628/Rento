import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { paymentsOf, useData, voidPayment, type PaymentRow } from '../data';
import { BottomSheet, Button, NavBar, formatMoney } from '../ui';
import { formatDate } from '../ui/format';
import { Empty, Page } from './common';
import { PaymentLine } from './TenantProfile';

const REVEAL = 88;

export function AllPayments() {
  const { occupancyId = '' } = useParams();
  const d = useData();
  const [open, setOpen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<PaymentRow | null>(null);
  const occ = d.occupancy.find((o) => o.id === occupancyId);
  const tenant = d.tenant.find((t) => t.id === occ?.tenant_id);
  const payments = paymentsOf(d, occupancyId);

  return (
    <>
      <NavBar backLabel={tenant?.name ?? 'Back'} backTo={`/tenants/${occupancyId}`} title="All payments" />
      <Page>
        {payments.length === 0 ? (
          <Empty>No payments yet.</Empty>
        ) : (
          <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant overflow-hidden">
            {payments.map((p) =>
              p.voided ? (
                <PaymentLine key={p.id} p={p} />
              ) : (
                <SwipeRow key={p.id} open={open === p.id} onOpen={(v) => setOpen(v ? p.id : null)} onVoid={() => setConfirm(p)}>
                  <PaymentLine p={p} />
                </SwipeRow>
              ),
            )}
          </ul>
        )}
        <p className="text-center font-body text-body-sm text-light-on-surface-variant">Swipe left on a payment to void it.</p>
      </Page>

      <BottomSheet open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Void payment">
        {confirm ? (
          <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
            <p className="font-body text-body-md text-light-on-surface">
              Void {formatMoney(confirm.amount)} payment from {formatDate(confirm.paid_at)}? It stays in the history marked as voided.
            </p>
            <Button
              fullWidth
              variant="destructive"
              className="bg-error-container"
              onClick={async () => {
                await voidPayment(confirm.id);
                setConfirm(null);
                setOpen(null);
              }}
            >
              Void payment
            </Button>
            <Button fullWidth variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </div>
        ) : null}
      </BottomSheet>
    </>
  );
}

function SwipeRow({ open, onOpen, onVoid, children }: { open: boolean; onOpen: (v: boolean) => void; onVoid: () => void; children: ReactNode }) {
  const start = useRef<{ x: number; y: number; base: number } | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const offset = drag ?? (open ? -REVEAL : 0);

  return (
    <li className="relative overflow-hidden">
      <button
        type="button"
        onClick={onVoid}
        className="absolute inset-y-0 right-0 w-[88px] bg-error text-on-error font-label text-label-lg cursor-pointer"
        tabIndex={open ? 0 : -1}
      >
        Void
      </button>
      <div
        className="relative bg-light-surface-container-lowest touch-pan-y select-none"
        style={{ transform: `translateX(${offset}px)`, transition: drag === null ? 'transform 200ms ease' : 'none' }}
        onPointerDown={(e) => {
          start.current = { x: e.clientX, y: e.clientY, base: open ? -REVEAL : 0 };
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (drag === null && Math.abs(dx) < 8) return;
          if (drag === null) e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(Math.min(0, Math.max(-REVEAL * 1.3, s.base + dx)));
        }}
        onPointerUp={() => {
          if (drag !== null) onOpen(drag < -REVEAL / 2);
          else if (open) onOpen(false);
          start.current = null;
          setDrag(null);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(null);
        }}
      >
        {children}
      </div>
    </li>
  );
}
