import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { propertyOfRoom, recordPayment, useData } from '../../data';
import { sum, type PaymentMethod } from '../../domain';
import { Button, Icon, formatMoney } from '../../ui';
import { formatDateLong, parseMoney } from '../../ui/format';
import { Empty } from '../common';
import { useToday } from '../hooks/useToday';
import { SelectBox, Table, Td, TextBox, Toolbar } from './parts';
import { downloadCsv, roomOrder } from './util';

export function PaymentsTab() {
  const d = useData();
  const today = useToday();
  const [query, setQuery] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [method, setMethod] = useState<'' | PaymentMethod>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const occInfo = new Map(
    d.occupancy.map((o) => {
      const tenant = d.tenant.find((t) => t.id === o.tenant_id);
      const room = d.room.find((r) => r.id === o.room_id);
      const property = propertyOfRoom(d, o.room_id);
      return [o.id, { o, tenant, room, property }];
    }),
  );
  const profileName = (id?: string) => d.profile.find((p) => p.id === id)?.name ?? '';

  const rows = d.payment
    .map((p) => ({ p, ...occInfo.get(p.occupancy_id) }))
    .filter((r) => r.tenant && r.property)
    .filter((r) => !propertyId || r.property!.id === propertyId)
    .filter((r) => !method || r.p.method === method)
    .filter((r) => (!from || r.p.paid_at >= from) && (!to || r.p.paid_at <= to))
    .filter((r) => {
      const q = query.trim().toLowerCase();
      return !q || `${r.tenant!.name} ${r.room?.label ?? ''} ${r.p.note}`.toLowerCase().includes(q);
    })
    .sort((a, b) => b.p.paid_at.localeCompare(a.p.paid_at) || (b.p.recorded_at ?? '').localeCompare(a.p.recorded_at ?? ''));
  const total = sum(rows.filter((r) => !r.p.voided).map((r) => r.p.amount));

  const exportCsv = () =>
    downloadCsv(`payments-${today}.csv`, [
      ['Date', 'Tenant', 'Property', 'Room', 'Amount', 'Method', 'Note', 'Recorded by', 'Voided', 'Banked'],
      ...rows.map((r) => [
        r.p.paid_at,
        r.tenant!.name,
        r.property!.name,
        r.room?.label ?? '',
        r.p.amount,
        r.p.method === 'cash' ? 'Cash' : 'Transfer',
        r.p.note,
        profileName(r.p.recorded_by),
        r.p.voided ? 'Yes' : 'No',
        r.p.deposit_id ? 'Yes' : 'No',
      ]),
    ]);

  return (
    <>
      <QuickEntry />

      <Toolbar>
        <TextBox type="search" placeholder="Search tenant, room, note" value={query} onChange={(e) => setQuery(e.target.value)} className="w-56" />
        <SelectBox value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
          <option value="">All properties</option>
          {d.property.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectBox>
        <SelectBox value={method} onChange={(e) => setMethod(e.target.value as '' | PaymentMethod)}>
          <option value="">Cash and transfer</option>
          <option value="cash">Cash</option>
          <option value="transfer">Transfer</option>
        </SelectBox>
        <span className="flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface-variant">
          <TextBox type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
          to
          <TextBox type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" />
        </span>
        <span className="flex-1" />
        <Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0} className="py-gutter-sm">
          <Icon name="download" className="text-title-md" />
          Export CSV
        </Button>
      </Toolbar>

      {rows.length === 0 ? (
        <Empty>No payments match.</Empty>
      ) : (
        <Table
          head={['Date', 'Tenant', 'Property', 'Room', 'Amount', 'Method', 'Note', 'Recorded by', '']}
          foot={
            <tr>
              <Td className="font-label text-light-on-surface-variant" colSpan={4}>
                {rows.length} payments
              </Td>
              <Td className="font-label tabular-nums whitespace-nowrap">{formatMoney(total)}</Td>
              <Td colSpan={4} />
            </tr>
          }
        >
          {rows.map((r) => (
            <tr key={r.p.id} className={`hover:bg-light-surface-container-low ${r.p.voided ? 'text-light-on-surface-variant' : ''}`}>
              <Td className="whitespace-nowrap tabular-nums">{formatDateLong(r.p.paid_at)}</Td>
              <Td className="whitespace-nowrap">{r.tenant!.name}</Td>
              <Td className="whitespace-nowrap">{r.property!.name}</Td>
              <Td className="whitespace-nowrap font-label">{r.room?.label}</Td>
              <Td className={`whitespace-nowrap tabular-nums ${r.p.voided ? 'line-through' : ''}`}>{formatMoney(r.p.amount)}</Td>
              <Td className="whitespace-nowrap">
                {r.p.method === 'cash' ? 'Cash' : 'Transfer'}
                {r.p.voided ? <span className="text-error"> · Voided</span> : null}
              </Td>
              <Td className="text-light-on-surface-variant">{r.p.note}</Td>
              <Td className="whitespace-nowrap text-light-on-surface-variant">{profileName(r.p.recorded_by)}</Td>
              <Td className="text-right">
                <Link to={`/tenants/${r.p.occupancy_id}/payments`} aria-label="Open payments" className="inline-flex text-light-on-surface-variant hover:text-primary">
                  <Icon name="chevron_right" className="text-title-lg" />
                </Link>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

function QuickEntry() {
  const d = useData();
  const today = useToday();
  const tenantRef = useRef<HTMLInputElement>(null);
  const [who, setWho] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const options = d.occupancy
    .map((o) => {
      const tenant = d.tenant.find((t) => t.id === o.tenant_id);
      const room = d.room.find((r) => r.id === o.room_id);
      const property = propertyOfRoom(d, o.room_id);
      const former = Boolean(o.move_out && o.move_out <= today);
      return { id: o.id, former, property: property?.name ?? '', room: room?.label ?? '', label: `${tenant?.name ?? 'Tenant'} · ${property?.name ?? ''} ${room?.label ?? ''}${former ? ' (moved out)' : ''}` };
    })
    .sort((a, b) => Number(a.former) - Number(b.former) || a.property.localeCompare(b.property) || roomOrder(a.room, b.room));
  const match = options.find((o) => o.label === who);
  const value = parseMoney(amount);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!match) return setMessage({ ok: false, text: 'Pick a tenant from the list.' });
    if (value <= 0) return setMessage({ ok: false, text: 'Enter an amount.' });
    await recordPayment({ occupancyId: match.id, amount: value, method, paidAt: date, note: note.trim() });
    setMessage({ ok: true, text: `Saved ${formatMoney(value)} from ${match.label}.` });
    setWho('');
    setAmount('');
    setNote('');
    tenantRef.current?.focus();
  };

  return (
    <form onSubmit={submit} className="bg-light-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
      <h2 className="font-title text-title-md text-light-on-surface">Add payment</h2>
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <TextBox
          ref={tenantRef}
          list="occupancy-options"
          placeholder="Tenant"
          value={who}
          onChange={(e) => setWho(e.target.value)}
          className="flex-1 min-w-64"
          autoComplete="off"
        />
        <datalist id="occupancy-options">
          {options.map((o) => (
            <option key={o.id} value={o.label} />
          ))}
        </datalist>
        <span className="flex items-center gap-0.5">
          <span className="font-body text-body-sm text-light-on-surface-variant">$</span>
          <TextBox inputMode="numeric" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-24 tabular-nums" />
        </span>
        <TextBox type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Paid on" />
        <SelectBox value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} aria-label="Method">
          <option value="cash">Cash</option>
          <option value="transfer">Transfer</option>
        </SelectBox>
        <TextBox placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="w-48" />
        <Button type="submit" className="py-gutter-sm">
          Save
        </Button>
      </div>
      <p className={`font-body text-body-sm ${message && !message.ok ? 'text-error' : 'text-light-on-surface-variant'}`}>
        {message?.text ?? 'Type a name, pick from the list, then press Enter. The date stays set so you can enter past payments in a row.'}
      </p>
    </form>
  );
}
