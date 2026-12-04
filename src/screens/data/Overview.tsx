import { useState } from 'react';
import { Link } from 'react-router-dom';
import { currentRent, roomTile, roomsOf, updateTenant, useData, type Property, type Room } from '../../data';
import { balanceText, sum } from '../../domain';
import { Icon, PropertyLogo, formatMoney } from '../../ui';
import { floorLabel, formatDateLong } from '../../ui/format';
import { Card, Empty } from '../common';
import { useToday } from '../hooks/useToday';
import { MoveInSheet } from '../sheets/MoveInSheet';
import { EditCell, StateChip, Table, Td } from './parts';
import { roomOrder } from './util';

export function Overview() {
  const d = useData();
  const [moveInRoom, setMoveInRoom] = useState<Room>();
  return (
    <>
      {d.property.length === 0 ? <Empty>No properties yet.</Empty> : null}
      {d.property.map((p) => (
        <PropertyBlock key={p.id} property={p} onAddTenant={setMoveInRoom} />
      ))}
      <Link
        to="/settings/properties/new"
        className="self-start inline-flex items-center gap-gutter-xs rounded-md px-gutter-lg py-gutter-md font-label text-label-lg bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high"
      >
        <Icon name="add" className="text-title-md" />
        Add property
      </Link>
      <MoveInSheet room={moveInRoom} onClose={() => setMoveInRoom(undefined)} />
    </>
  );
}

function PropertyBlock({ property, onAddTenant }: { property: Property; onAddTenant: (r: Room) => void }) {
  const d = useData();
  const today = useToday();
  const rooms = roomsOf(d, property.id)
    .filter((r) => r.kind === 'room')
    .sort((a, b) => a.floor - b.floor || roomOrder(a.label, b.label));
  const tiles = rooms.map((r) => roomTile(d, r, today));
  const occupied = tiles.filter((t) => t.occupancy).length;
  const owing = sum(tiles.map((t) => Math.max(0, t.ledger?.balance ?? 0)));
  const floors = new Set(rooms.map((r) => r.floor)).size > 1;

  return (
    <section className="flex flex-col gap-gutter-sm">
      <div className="flex items-center gap-gutter-md px-gutter-xs">
        <PropertyLogo name={property.name} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="font-title text-title-md text-light-on-surface truncate">{property.name}</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant truncate">
            {[property.address, `${rooms.length} rooms`, `${occupied} occupied`, `${rooms.length - occupied} vacant`, owing > 0 ? `${formatMoney(owing)} owing` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <Link to={`/settings/properties/${property.id}`} className="font-label text-label-md text-primary shrink-0">
          Edit
        </Link>
        <Link to={`/settings/properties/${property.id}/layout`} className="font-label text-label-md text-primary shrink-0">
          Rooms
        </Link>
      </div>

      {rooms.length === 0 ? (
        <Card>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            No rooms yet.{' '}
            <Link to={`/settings/properties/${property.id}/layout`} className="text-primary font-label">
              Set up rooms
            </Link>
          </p>
        </Card>
      ) : (
        <Table head={['Room', ...(floors ? ['Floor'] : []), 'Tenant', 'Phone', 'Rent / fn', 'Since', 'Balance', 'Status', '']}>
          {tiles.map((t) => {
            const occ = t.occupancy;
            const tenant = t.tenant;
            const bal = t.ledger?.balance ?? 0;
            return (
              <tr key={t.room.id} className="hover:bg-light-surface-container-low">
                <Td className="font-label whitespace-nowrap">{t.room.label}</Td>
                {floors ? <Td className="text-light-on-surface-variant whitespace-nowrap">{floorLabel(t.room.floor)}</Td> : null}
                {occ && tenant ? (
                  <>
                    <Td>
                      <EditCell value={tenant.name} onSave={(v) => v && void updateTenant(tenant.id, { name: v })} />
                    </Td>
                    <Td>
                      <EditCell value={tenant.phone} placeholder="Add phone" onSave={(v) => void updateTenant(tenant.id, { phone: v })} />
                    </Td>
                    <Td className="tabular-nums whitespace-nowrap">{formatMoney(currentRent(d, occ, today))}</Td>
                    <Td className="tabular-nums whitespace-nowrap text-light-on-surface-variant">{formatDateLong(occ.move_in)}</Td>
                    <Td className={`tabular-nums whitespace-nowrap ${bal > 0 ? 'text-status-red-text' : ''}`}>{balanceText(bal)}</Td>
                    <Td>
                      <StateChip state={t.state === 'common' ? 'vacant' : t.state} />
                    </Td>
                    <Td className="text-right">
                      <Link to={`/tenants/${occ.id}`} aria-label={`Open ${tenant.name}`} className="inline-flex text-light-on-surface-variant hover:text-primary">
                        <Icon name="chevron_right" className="text-title-lg" />
                      </Link>
                    </Td>
                  </>
                ) : (
                  <>
                    <Td colSpan={5} className="text-light-on-surface-variant">
                      {t.room.default_rent ? `Vacant · ${formatMoney(t.room.default_rent)} / fn` : 'Vacant'}
                    </Td>
                    <Td>
                      <StateChip state="vacant" />
                    </Td>
                    <Td className="text-right">
                      <button type="button" onClick={() => onAddTenant(t.room)} className="font-label text-label-md text-primary whitespace-nowrap cursor-pointer">
                        Add tenant
                      </button>
                    </Td>
                  </>
                )}
              </tr>
            );
          })}
        </Table>
      )}
    </section>
  );
}
