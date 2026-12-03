import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { propertySummary, roomTile, roomsOf, useData, type RoomTile } from '../data';
import { BottomSheet, Icon, NavBar, Segmented, Toggle, UndoBar, formatMoney } from '../ui';
import { firstName, floorLabel, formatDate } from '../ui/format';
import { Empty } from './common';
import { CashDepositSheet } from './sheets/CashDepositSheet';
import { MoveInSheet } from './sheets/MoveInSheet';
import { PaymentSheet } from './sheets/PaymentSheet';
import { useQuickPay } from './hooks/useQuickPay';
import { useToday } from './hooks/useToday';

const QUICK_KEY = 'rent.quickMode';

export function FloorPlan() {
  const { propertyId = '' } = useParams();
  const d = useData();
  const today = useToday();
  const navigate = useNavigate();
  const property = d.property.find((p) => p.id === propertyId);
  const rooms = roomsOf(d, propertyId);
  const floors = useMemo(() => [...new Set(rooms.map((r) => r.floor))].sort((a, b) => a - b), [rooms]);
  const [floor, setFloor] = useState<number | null>(null);
  const current = floor ?? floors[0] ?? 0;
  const [quick, setQuick] = useState(() => localStorage.getItem(QUICK_KEY) === '1');
  const [legend, setLegend] = useState(false);
  const [deposit, setDeposit] = useState(false);
  const [payFor, setPayFor] = useState<string | null>(null);
  const [moveInRoom, setMoveInRoom] = useState<string | null>(null);
  const qp = useQuickPay();

  if (!property) return <Empty>Property not found.</Empty>;

  const summary = propertySummary(d, property, today);
  const tiles = rooms.filter((r) => r.floor === current).map((r) => roomTile(d, r, today));
  const cols = Math.max(3, ...tiles.map((t) => t.room.x + t.room.w));
  const rows = Math.max(1, ...tiles.map((t) => t.room.y + t.room.h));
  const pendingAmount = qp.pending ? qp.pending.amount : 0;

  const onTap = (t: RoomTile) => {
    if (t.state === 'common') return;
    if (t.state === 'vacant') return setMoveInRoom(t.room.id);
    if (t.state === 'incoming') return navigate(`/tenants/${t.occupancy!.id}`);
    const isPending = qp.pending?.occupancyId === t.occupancy!.id;
    if (quick && !isPending && t.amountDue > 0) {
      return qp.start({
        occupancyId: t.occupancy!.id,
        amount: t.amountDue,
        label: `Cash ${formatMoney(t.amountDue)} recorded · ${firstName(t.tenant?.name)}`,
        paidAt: today,
      });
    }
    setPayFor(t.room.id);
  };

  const payTile = payFor ? roomTile(d, d.room.find((r) => r.id === payFor)!, today) : null;
  const moveInTarget = moveInRoom ? d.room.find((r) => r.id === moveInRoom) : undefined;

  return (
    <div className="flex-1 flex flex-col">
      <NavBar
        backLabel="Collect"
        backTo="/collect"
        title={property.name}
        subtitle={formatDate(summary.collectionDate)}
        right={
          <button type="button" aria-label="Legend" onClick={() => setLegend(true)} className="p-gutter-xs cursor-pointer">
            <Icon name="info" className="text-title-lg" />
          </button>
        }
      />
      <div className="flex-1 flex flex-col gap-gutter-md px-page-margin pt-gutter-md pb-36">
        {floors.length > 1 ? (
          <Segmented
            options={floors.map((f) => ({ value: String(f), label: floorLabel(f) }))}
            value={String(current)}
            onChange={(v) => setFloor(Number(v))}
          />
        ) : null}
        {tiles.length === 0 ? (
          <Empty>No rooms yet. Edit the layout in Settings.</Empty>
        ) : (
          <div
            className="flex-1 grid gap-tile-gap bg-light-surface-container-lowest rounded-lg p-gutter-sm"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(88px, 1fr))` }}
          >
            {tiles.map((t) => (
              <Tile
                key={t.room.id}
                tile={t}
                pendingPaid={qp.pending?.occupancyId === t.occupancy?.id && Boolean(t.occupancy)}
                onTap={() => onTap(t)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="fixed bottom-[72px] inset-x-0 z-20 max-w-[430px] mx-auto px-page-margin pb-gutter-sm flex flex-col gap-gutter-sm">
        {qp.pending ? (
          <UndoBar key={qp.pending.key} message={qp.pending.label} durationMs={5000} onUndo={qp.undo} onDone={qp.flush} />
        ) : null}
        <div className="flex items-center justify-between gap-gutter-sm bg-light-surface-container-lowest/95 backdrop-blur-md rounded-lg px-gutter-lg py-gutter-sm border border-light-outline-variant">
          <div className="min-w-0">
            <p className="font-label text-label-lg text-light-on-surface tabular-nums whitespace-nowrap">
              {formatMoney(summary.collected + pendingAmount)} of {formatMoney(summary.due)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
              {formatMoney(summary.undepositedCash + pendingAmount)} undeposited
            </p>
          </div>
          <div className="flex items-center gap-gutter-md shrink-0 whitespace-nowrap">
            <Toggle
              label="Quick"
              checked={quick}
              onChange={(v) => {
                setQuick(v);
                localStorage.setItem(QUICK_KEY, v ? '1' : '0');
              }}
            />
            <button type="button" onClick={() => setDeposit(true)} className="font-label text-label-lg text-primary cursor-pointer">
              Deposit
            </button>
          </div>
        </div>
      </div>

      <BottomSheet open={legend} onClose={() => setLegend(false)} title="Legend" showCloseButton>
        <ul className="flex flex-col gap-gutter-md pb-gutter-md">
          {LEGEND.map(([cls, label, desc]) => (
            <li key={label} className="flex items-center gap-gutter-md">
              <span className={`w-6 h-6 rounded-sm ${cls}`} />
              <span className="font-body text-body-md text-light-on-surface">{label}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">{desc}</span>
            </li>
          ))}
        </ul>
      </BottomSheet>

      <PaymentSheet tile={payTile} onClose={() => setPayFor(null)} />
      <MoveInSheet room={moveInTarget} onClose={() => setMoveInRoom(null)} />
      <CashDepositSheet open={deposit} summary={summary} onClose={() => setDeposit(false)} />
    </div>
  );
}

const LEGEND: [string, string, string][] = [
  ['bg-status-green-bg', 'Paid', 'Nothing due'],
  ['bg-light-surface-container-lowest border border-light-outline', 'Due', 'Rent due this period'],
  ['bg-status-amber-bg', 'Partial', 'Part paid this period'],
  ['bg-status-red-bg', 'Overdue', 'Owes from a previous period'],
  ['bg-status-blue-bg', 'Incoming', 'Moving in soon'],
  ['bg-status-gray-bg', 'Vacant', 'No tenant'],
  ['border border-dashed border-light-outline', 'Common area', ''],
];

const STYLE: Record<RoomTile['state'], { box: string; text: string; icon?: string; filled?: boolean }> = {
  paid: { box: 'bg-status-green-bg', text: 'text-status-green-text', icon: 'check_circle' },
  due: { box: 'bg-light-surface-container-lowest border border-light-outline', text: 'text-light-on-surface' },
  partial: { box: 'bg-status-amber-bg', text: 'text-status-amber-text', icon: 'clock_loader_40' },
  overdue: { box: 'bg-status-red-bg', text: 'text-status-red-text', icon: 'error' },
  incoming: { box: 'bg-status-blue-bg', text: 'text-status-blue-text', icon: 'arrow_forward' },
  vacant: { box: 'bg-status-gray-bg', text: 'text-status-gray-text' },
  common: { box: 'border border-dashed border-light-outline', text: 'text-light-on-surface-variant' },
};

function Tile({ tile: t, pendingPaid, onTap }: { tile: RoomTile; pendingPaid: boolean; onTap: () => void }) {
  const state = pendingPaid ? 'paid' : t.state;
  const s = STYLE[state];
  const style = { gridColumn: `${t.room.x + 1} / span ${t.room.w}`, gridRow: `${t.room.y + 1} / span ${t.room.h}` };

  if (state === 'common') {
    return (
      <div style={style} className={`rounded-md flex items-center justify-center text-center p-gutter-sm ${s.box}`}>
        <span className="font-body text-body-sm text-light-on-surface-variant">{t.room.label}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      style={style}
      onClick={onTap}
      className={`rounded-md p-gutter-sm flex flex-col justify-between text-left cursor-pointer active:scale-[0.98] transition-transform ${s.box}`}
    >
      <span className={`flex items-start justify-between w-full font-label text-label-sm ${s.text}`}>
        <span>{t.room.label}</span>
        {state === 'due' ? <span className="text-status-red-text">Due</span> : s.icon ? <Icon name={s.icon} size={16} /> : null}
      </span>
      <span className="min-w-0">
        {state === 'vacant' ? (
          <>
            <span className="block font-label text-label-lg text-light-on-surface">Vacant</span>
            {t.room.default_rent ? (
              <span className={`block font-body text-body-sm ${s.text}`}>{formatMoney(t.room.default_rent)} / fortnight</span>
            ) : null}
          </>
        ) : (
          <>
            <span className="block font-label text-label-lg text-light-on-surface truncate">{firstName(t.tenant?.name)}</span>
            {state === 'incoming' ? (
              <span className={`block font-body text-body-sm ${s.text}`}>{formatDate(t.occupancy!.move_in)}</span>
            ) : state === 'due' || state === 'partial' || state === 'overdue' ? (
              <span className={`block font-label text-label-md tabular-nums ${state === 'due' ? 'text-light-on-surface' : s.text}`}>
                {formatMoney(t.amountDue)}
              </span>
            ) : null}
          </>
        )}
      </span>
    </button>
  );
}
