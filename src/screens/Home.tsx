import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { comingUp, occupancyBalance, propertyOfRoom, propertySummary, roomTile, roomsOf, useData } from '../data';
import { sum } from '../domain';
import { Chip, Icon, LargeTitle, formatMoney } from '../ui';
import { formatDate } from '../ui/format';
import { Card, Page, SectionTitle } from './common';
import { useToday } from './hooks/useToday';

export function Home() {
  const d = useData();
  const today = useToday();
  const navigate = useNavigate();
  const month = today.slice(0, 7);
  const rent = sum(d.payment.filter((p) => !p.voided && p.paid_at.startsWith(month)).map((p) => p.amount));
  const summaries = d.property.map((p) => propertySummary(d, p, today));
  const collected = sum(summaries.map((s) => s.collected));
  const due = sum(summaries.map((s) => s.due));
  const former = d.occupancy
    .filter((o) => o.move_out && o.move_out <= today)
    .map((o) => ({ o, owes: occupancyBalance(d, o.id) }))
    .filter((x) => x.owes > 0);
  const arrears = sum(summaries.map((s) => s.arrears)) + sum(former.map((x) => x.owes));
  const vacant = sum(summaries.map((s) => s.vacantCount));
  const undeposited = sum(summaries.map((s) => s.undepositedCash));

  const overdue = d.property
    .flatMap((p) => roomsOf(d, p.id).map((r) => ({ p, t: roomTile(d, r, today) })))
    .filter(({ t }) => t.state === 'overdue')
    .map(({ p, t }) => ({
      id: t.occupancy!.id,
      title: `${t.tenant?.name ?? 'Tenant'} · ${p.name} ${t.room.label}`,
      amount: t.ledger!.arrears,
    }))
    .concat(
      former.map(({ o, owes }) => ({
        id: o.id,
        title: `${d.tenant.find((t) => t.id === o.tenant_id)?.name ?? 'Tenant'} · moved out of ${propertyOfRoom(d, o.room_id)?.name ?? ''}`,
        amount: owes,
      })),
    )
    .sort((a, b) => b.amount - a.amount);
  const shown = overdue.length > 3 ? overdue.slice(0, 2) : overdue;
  const upcoming = comingUp(d, today);

  return (
    <>
      <LargeTitle title="Home" />
      <Page>
        <Card>
          <p className="font-label text-label-md text-light-on-surface-variant">Net cash flow this month (estimated)</p>
          <p className="font-display text-display-lg-mobile text-light-on-surface tabular-nums mt-gutter-xs">{formatMoney(rent)}</p>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs tabular-nums">
            Rent {formatMoney(rent)} − Expenses $0
          </p>
        </Card>

        <div className="grid grid-cols-2 gap-gutter-md -mt-gutter-md">
          <Tile label="Collected" value={formatMoney(collected)} sub={`of ${formatMoney(due)} due`} />
          <Tile label="Arrears" value={formatMoney(arrears)} danger={arrears > 0} />
          <Tile label="Vacant rooms" value={String(vacant)} />
          <Tile label="Undeposited cash" value={formatMoney(undeposited)} />
        </div>

        {overdue.length > 0 ? (
          <section className="flex flex-col gap-gutter-sm">
            <SectionTitle>Needs attention</SectionTitle>
            <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant overflow-hidden">
              {shown.map((x) => (
                <Row
                  key={x.id}
                  onClick={() => navigate(`/tenants/${x.id}`)}
                  title={x.title}
                  right={<span className="text-status-red-text font-label text-label-lg">{formatMoney(x.amount)}</span>}
                />
              ))}
              {overdue.length > 3 ? (
                <Row onClick={() => navigate('/collect')} title={`${overdue.length - 2} more owing`} />
              ) : null}
            </ul>
          </section>
        ) : null}

        {upcoming.length > 0 ? (
          <section className="flex flex-col gap-gutter-sm">
            <SectionTitle>Coming up</SectionTitle>
            <ul className="bg-light-surface-container-lowest rounded-lg divide-y divide-light-outline-variant overflow-hidden">
              {upcoming.map((u) => (
                <Row
                  key={`${u.kind}-${u.occupancy.id}`}
                  onClick={() => navigate(`/tenants/${u.occupancy.id}`)}
                  title={`${u.property?.name ?? ''} · ${u.room?.label ?? ''}`}
                  sub={`${formatDate(u.date)} · ${u.tenant?.name ?? ''}`}
                  right={<Chip tone={u.kind === 'move-in' ? 'blue' : 'amber'}>{u.kind === 'move-in' ? 'Move-in' : 'Move-out'}</Chip>}
                />
              ))}
            </ul>
          </section>
        ) : null}
      </Page>
    </>
  );
}

function Tile({ label, value, sub, danger }: { label: string; value: string; sub?: string; danger?: boolean }) {
  return (
    <div className="bg-light-surface-container-lowest rounded-lg p-gutter-lg">
      <p className="font-label text-label-md text-light-on-surface-variant">{label}</p>
      <p className={`font-headline text-headline-md tabular-nums mt-gutter-xs ${danger ? 'text-status-red-text' : 'text-light-on-surface'}`}>{value}</p>
      {sub ? <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">{sub}</p> : null}
    </div>
  );
}

function Row({ title, sub, right, onClick }: { title: string; sub?: string; right?: ReactNode; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="w-full flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md text-left cursor-pointer active:bg-light-surface-container-low">
        <span className="min-w-0">
          <span className="block font-body text-body-md text-light-on-surface truncate">{title}</span>
          {sub ? <span className="block font-body text-body-sm text-light-on-surface-variant truncate">{sub}</span> : null}
        </span>
        <span className="flex items-center gap-gutter-xs shrink-0">
          {right}
          <Icon name="chevron_right" className="text-light-on-surface-variant text-title-lg" />
        </span>
      </button>
    </li>
  );
}
