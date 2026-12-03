import type { ReactNode } from 'react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { currentRent, ledgerOf, occupancyBalance, paymentsOf, propertyOfRoom, updateOccupancy, updateTenant, useData, type PaymentRow } from '../data';
import { balanceText, tileState } from '../domain';
import { BottomSheet, Button, Icon, NavBar, Segmented, Toggle, formatMoney } from '../ui';
import { formatDate, formatDateLong } from '../ui/format';
import { Card, Empty, Field, FieldGroup, MoneyInput, Page, SectionTitle } from './common';
import { MoveOutSheet } from './sheets/MoveOutSheet';
import { PaymentSheet } from './sheets/PaymentSheet';
import { RentHistorySheet } from './sheets/RentHistorySheet';
import { useToday } from './hooks/useToday';

export function TenantProfile() {
  const { occupancyId = '' } = useParams();
  const d = useData();
  const today = useToday();
  const [sheet, setSheet] = useState<'notes' | 'requirements' | 'bond' | 'rent' | 'moveout' | 'pay' | null>(null);
  const occ = d.occupancy.find((o) => o.id === occupancyId);
  if (!occ) return <Empty>Tenant not found.</Empty>;
  const tenant = d.tenant.find((t) => t.id === occ.tenant_id)!;
  const room = d.room.find((r) => r.id === occ.room_id)!;
  const property = propertyOfRoom(d, occ.room_id);
  const balance = occupancyBalance(d, occ.id);
  const payments = paymentsOf(d, occ.id);
  const movedOut = occ.move_out && occ.move_out <= today;

  return (
    <>
      <NavBar
        backLabel={property?.name ?? 'Back'}
        backTo={property ? `/collect/${property.id}` : '/collect'}
        title={tenant.name}
        right={<span className="font-label text-label-md text-light-on-surface-variant">{room.label}</span>}
      />
      <Page>
        <Card className="grid grid-cols-3 gap-gutter-sm">
          <Stat label="Since" value={formatDateLong(occ.move_in)} />
          <Stat label="Rent" value={`${formatMoney(currentRent(d, occ, today))} / fortnight`} />
          <Stat
            label="Balance"
            value={
              <span className={`flex items-center gap-1 ${balance > 0 ? 'text-status-red-text' : balance < 0 ? 'text-status-green-text' : ''}`}>
                {balance > 0 ? <span className="w-1.5 h-1.5 rounded-full bg-status-red-text" /> : null}
                {balanceText(balance)}
              </span>
            }
          />
        </Card>

        {balance > 0 ? (
          <Button fullWidth onClick={() => setSheet('pay')}>
            Record payment
          </Button>
        ) : null}

        <TextCard title="Notes" text={tenant.notes} onEdit={() => setSheet('notes')} />
        <TextCard title="Requirements" text={tenant.requirements} onEdit={() => setSheet('requirements')} />

        <section className="flex flex-col gap-gutter-sm">
          <SectionTitle
            right={
              payments.length > 3 ? (
                <Link to={`/tenants/${occ.id}/payments`} className="font-label text-label-md text-primary">
                  Show all
                </Link>
              ) : undefined
            }
          >
            Payments
          </SectionTitle>
          {payments.length === 0 ? (
            <Card>
              <p className="font-body text-body-sm text-light-on-surface-variant">No payments yet.</p>
            </Card>
          ) : (
            <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant overflow-hidden">
              {payments.slice(0, 3).map((p) => (
                <PaymentLine key={p.id} p={p} />
              ))}
            </ul>
          )}
        </section>

        <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant overflow-hidden">
          <LinkRow label="Phone" value={tenant.phone || 'Add'} onClick={() => setSheet('notes')} hidden={!tenant.phone} href={tenant.phone ? `tel:${tenant.phone}` : undefined} />
          <LinkRow label="Rent history" onClick={() => setSheet('rent')} />
          <LinkRow
            label="Bond"
            value={`${formatMoney(occ.bond_amount)} · ${occ.bond_weeks} weeks${occ.bond_lodged ? ' · Lodged' : ''}`}
            onClick={() => setSheet('bond')}
          />
        </ul>

        {movedOut ? (
          <p className="text-center font-label text-label-lg text-light-on-surface-variant">Moved out {formatDate(occ.move_out!)}</p>
        ) : occ.move_out ? (
          <p className="text-center font-label text-label-lg text-status-amber-text">Moving out {formatDate(occ.move_out)}</p>
        ) : (
          <Button variant="destructive" onClick={() => setSheet('moveout')}>
            Move out…
          </Button>
        )}
      </Page>

      <TextSheet
        open={sheet === 'notes' || sheet === 'requirements'}
        title={sheet === 'requirements' ? 'Requirements' : 'Notes & phone'}
        withPhone={sheet === 'notes'}
        phone={tenant.phone}
        text={sheet === 'requirements' ? tenant.requirements : tenant.notes}
        onClose={() => setSheet(null)}
        onSave={(text, phone) =>
          updateTenant(tenant.id, sheet === 'requirements' ? { requirements: text } : { notes: text, phone })
        }
      />
      <BondSheet open={sheet === 'bond'} occ={occ} onClose={() => setSheet(null)} />
      <RentHistorySheet open={sheet === 'rent'} occupancy={occ} tenantName={tenant.name} onClose={() => setSheet(null)} />
      <PaymentSheet
        tile={
          sheet === 'pay'
            ? (() => {
                const ledger = ledgerOf(d, occ, today);
                return { room, occupancy: occ, tenant, ledger, amountDue: Math.max(0, balance), state: tileState(ledger, { moveIn: occ.move_in }, today) };
              })()
            : null
        }
        onClose={() => setSheet(null)}
      />
      <MoveOutSheet open={sheet === 'moveout'} occupancy={occ} roomLabel={room.label} onClose={() => setSheet(null)} />
    </>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="font-label text-label-sm text-light-on-surface-variant">{label}</p>
      <div className="font-label text-label-md text-light-on-surface tabular-nums">{value}</div>
    </div>
  );
}

function TextCard({ title, text, onEdit }: { title: string; text: string; onEdit: () => void }) {
  return (
    <section className="flex flex-col gap-gutter-sm">
      <SectionTitle
        right={
          <button type="button" onClick={onEdit} className="font-label text-label-md text-primary cursor-pointer">
            Edit
          </button>
        }
      >
        {title}
      </SectionTitle>
      <Card onClick={onEdit}>
        <p className="font-body text-body-md text-light-on-surface whitespace-pre-wrap">
          {text || <span className="text-light-on-surface-variant">None</span>}
        </p>
      </Card>
    </section>
  );
}

export function PaymentLine({ p }: { p: PaymentRow }) {
  return (
    <li className="flex items-center justify-between px-gutter-lg py-gutter-md">
      <span>
        <span className={`block font-body text-body-md ${p.voided ? 'line-through text-light-on-surface-variant' : 'text-light-on-surface'}`}>
          {formatDate(p.paid_at)}
        </span>
        <span className="block font-body text-body-sm text-light-on-surface-variant">
          {p.voided ? <span className="text-status-red-text">Voided</span> : p.method === 'cash' ? 'Cash' : 'Bank transfer'}
          {p.note ? ` · ${p.note}` : ''}
        </span>
      </span>
      <span className={`font-label text-label-lg tabular-nums ${p.voided ? 'line-through text-light-on-surface-variant' : ''}`}>{formatMoney(p.amount)}</span>
    </li>
  );
}

function LinkRow({ label, value, onClick, href, hidden }: { label: string; value?: string; onClick: () => void; href?: string; hidden?: boolean }) {
  if (hidden && !href) return null;
  const cls = 'w-full flex items-center justify-between px-gutter-lg py-gutter-md text-left cursor-pointer active:bg-light-surface-container-low';
  const inner = (
    <>
      <span className="font-body text-body-md text-light-on-surface">{label}</span>
      <span className="flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface-variant tabular-nums">
        {value}
        <Icon name={href ? 'call' : 'chevron_right'} className="text-title-lg" />
      </span>
    </>
  );
  return <li>{href ? <a href={href} className={cls}>{inner}</a> : <button type="button" onClick={onClick} className={cls}>{inner}</button>}</li>;
}

function TextSheet(props: {
  open: boolean;
  title: string;
  text: string;
  phone: string;
  withPhone: boolean;
  onClose: () => void;
  onSave: (text: string, phone: string) => Promise<void>;
}) {
  return (
    <BottomSheet open={props.open} onClose={props.onClose} title={props.title} showCloseButton>
      {props.open ? <TextSheetBody key={props.title} {...props} /> : null}
    </BottomSheet>
  );
}

function TextSheetBody({ text, phone, withPhone, onClose, onSave }: { text: string; phone: string; withPhone: boolean; onClose: () => void; onSave: (text: string, phone: string) => Promise<void> }) {
  const [value, setValue] = useState(text);
  const [tel, setTel] = useState(phone);
  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      {withPhone ? (
        <FieldGroup>
          <Field label="Phone">
            <input type="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="Optional" className="w-full bg-transparent text-right outline-none font-body text-body-md text-light-on-surface" />
          </Field>
        </FieldGroup>
      ) : null}
      <textarea
        autoFocus
        rows={5}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md font-body text-body-md outline-none"
      />
      <Button
        fullWidth
        onClick={async () => {
          await onSave(value.trim(), tel.trim());
          onClose();
        }}
      >
        Save
      </Button>
    </div>
  );
}

function BondSheet({ open, occ, onClose }: { open: boolean; occ: { id: string; bond_amount: number; bond_weeks: number; bond_lodged: boolean }; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Bond" showCloseButton>
      {open ? <BondBody occ={occ} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function BondBody({ occ, onClose }: { occ: { id: string; bond_amount: number; bond_weeks: number; bond_lodged: boolean }; onClose: () => void }) {
  const [amount, setAmount] = useState(occ.bond_amount);
  const [weeks, setWeeks] = useState(String(occ.bond_weeks));
  const [lodged, setLodged] = useState(occ.bond_lodged);
  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <FieldGroup>
        <Field label="Weeks">
          <Segmented className="w-36" options={['2', '3', '4'].map((w) => ({ value: w, label: w }))} value={weeks} onChange={setWeeks} />
        </Field>
        <Field label="Amount">
          <MoneyInput value={amount} onChange={setAmount} />
        </Field>
        <Field label="Lodged">
          <Toggle checked={lodged} onChange={setLodged} />
        </Field>
      </FieldGroup>
      <Button
        fullWidth
        onClick={async () => {
          await updateOccupancy(occ.id, { bond_amount: amount, bond_weeks: Number(weeks), bond_lodged: lodged });
          onClose();
        }}
      >
        Save
      </Button>
    </div>
  );
}
