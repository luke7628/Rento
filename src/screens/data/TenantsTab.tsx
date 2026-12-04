import { useState } from 'react';
import { Link } from 'react-router-dom';
import { currentRent, ledgerOf, occupancyBalance, propertyOfRoom, updateTenant, useData, type Occupancy } from '../../data';
import { balanceText, tileState } from '../../domain';
import { Button, Icon, Segmented, formatMoney } from '../../ui';
import { formatDateLong } from '../../ui/format';
import { Empty } from '../common';
import { useToday } from '../hooks/useToday';
import { EditCell, SelectBox, StateChip, Table, Td, TextBox, Toolbar } from './parts';
import { downloadCsv, roomOrder } from './util';

type Show = 'current' | 'former' | 'all';

export function TenantsTab() {
  const d = useData();
  const today = useToday();
  const [show, setShow] = useState<Show>('current');
  const [query, setQuery] = useState('');
  const [propertyId, setPropertyId] = useState('');

  const isFormer = (o: Occupancy) => Boolean(o.move_out && o.move_out <= today);
  const rows = d.occupancy
    .map((o) => {
      const tenant = d.tenant.find((t) => t.id === o.tenant_id);
      const room = d.room.find((r) => r.id === o.room_id);
      const property = propertyOfRoom(d, o.room_id);
      const former = isFormer(o);
      const state = former ? ('former' as const) : tileState(ledgerOf(d, o, today), { moveIn: o.move_in }, today);
      return { o, tenant, room, property, former, state, balance: occupancyBalance(d, o.id), rent: currentRent(d, o, today) };
    })
    .filter((r) => r.tenant && r.room && r.property)
    .filter((r) => (show === 'all' ? true : show === 'former' ? r.former : !r.former))
    .filter((r) => !propertyId || r.property!.id === propertyId)
    .filter((r) => {
      const q = query.trim().toLowerCase();
      return !q || `${r.tenant!.name} ${r.tenant!.phone} ${r.room!.label}`.toLowerCase().includes(q);
    })
    .sort(
      (a, b) =>
        Number(a.former) - Number(b.former) ||
        a.property!.name.localeCompare(b.property!.name) ||
        roomOrder(a.room!.label, b.room!.label) ||
        b.o.move_in.localeCompare(a.o.move_in),
    );

  const exportCsv = () =>
    downloadCsv(`tenants-${today}.csv`, [
      ['Name', 'Phone', 'Property', 'Room', 'Move-in', 'Move-out', 'Rent per fortnight', 'Bond', 'Bond lodged', 'Balance', 'Requirements', 'Notes'],
      ...rows.map((r) => [
        r.tenant!.name,
        r.tenant!.phone,
        r.property!.name,
        r.room!.label,
        r.o.move_in,
        r.o.move_out ?? '',
        r.rent,
        r.o.bond_amount,
        r.o.bond_lodged ? 'Yes' : 'No',
        r.balance,
        r.tenant!.requirements,
        r.tenant!.notes,
      ]),
    ]);

  return (
    <>
      <Toolbar>
        <TextBox type="search" placeholder="Search name, phone, room" value={query} onChange={(e) => setQuery(e.target.value)} className="w-56" />
        <SelectBox value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
          <option value="">All properties</option>
          {d.property.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectBox>
        <Segmented
          className="w-64"
          options={[
            { value: 'current', label: 'Current' },
            { value: 'former', label: 'Former' },
            { value: 'all', label: 'All' },
          ]}
          value={show}
          onChange={setShow}
        />
        <span className="flex-1" />
        <span className="font-body text-body-sm text-light-on-surface-variant">{rows.length} tenants</span>
        <Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0} className="py-gutter-sm">
          <Icon name="download" className="text-title-md" />
          Export CSV
        </Button>
      </Toolbar>

      <p className="font-body text-body-sm text-light-on-surface-variant -mt-gutter-md px-gutter-xs">
        Click a name, phone, requirement or note to edit it. New tenants are added from an empty room under Properties.
      </p>

      {rows.length === 0 ? (
        <Empty>No tenants match.</Empty>
      ) : (
        <Table head={['Name', 'Phone', 'Property', 'Room', 'Move-in', 'Move-out', 'Rent / fn', 'Bond', 'Balance', 'Status', 'Requirements', 'Notes', '']}>
          {rows.map((r) => {
            const t = r.tenant!;
            return (
              <tr key={r.o.id} className="hover:bg-light-surface-container-low">
                <Td>
                  <EditCell value={t.name} onSave={(v) => v && void updateTenant(t.id, { name: v })} />
                </Td>
                <Td>
                  <EditCell value={t.phone} placeholder="Add phone" onSave={(v) => void updateTenant(t.id, { phone: v })} />
                </Td>
                <Td className="whitespace-nowrap">{r.property!.name}</Td>
                <Td className="whitespace-nowrap font-label">{r.room!.label}</Td>
                <Td className="whitespace-nowrap tabular-nums text-light-on-surface-variant">{formatDateLong(r.o.move_in)}</Td>
                <Td className="whitespace-nowrap tabular-nums text-light-on-surface-variant">{r.o.move_out ? formatDateLong(r.o.move_out) : '—'}</Td>
                <Td className="whitespace-nowrap tabular-nums">{formatMoney(r.rent)}</Td>
                <Td className="whitespace-nowrap tabular-nums">
                  {formatMoney(r.o.bond_amount)}
                  {r.o.bond_lodged ? <span className="text-light-on-surface-variant"> · lodged</span> : null}
                </Td>
                <Td className={`whitespace-nowrap tabular-nums ${r.balance > 0 ? 'text-status-red-text' : ''}`}>{balanceText(r.balance)}</Td>
                <Td>
                  <StateChip state={r.state} />
                </Td>
                <Td>
                  <EditCell value={t.requirements} placeholder="Add" onSave={(v) => void updateTenant(t.id, { requirements: v })} className="min-w-40" />
                </Td>
                <Td>
                  <EditCell value={t.notes} placeholder="Add" onSave={(v) => void updateTenant(t.id, { notes: v })} className="min-w-40" />
                </Td>
                <Td className="text-right">
                  <Link to={`/tenants/${r.o.id}`} aria-label={`Open ${t.name}`} className="inline-flex text-light-on-surface-variant hover:text-primary">
                    <Icon name="chevron_right" className="text-title-lg" />
                  </Link>
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}
