import { Link, useNavigate } from 'react-router-dom';
import { propertySummary, useData } from '../data';
import { Chip, Icon, LargeTitle, formatMoney } from '../ui';
import { formatDate } from '../ui/format';
import { Card, Empty, Page } from './common';
import { useToday } from './hooks/useToday';

export function Collect() {
  const d = useData();
  const today = useToday();
  const navigate = useNavigate();
  return (
    <>
      <LargeTitle
        title="Collect"
        right={
          <Link to="/settings" aria-label="Settings" className="p-gutter-xs text-light-on-surface">
            <Icon name="settings" className="text-title-lg" />
          </Link>
        }
      />
      <Page>
        {d.property.length === 0 ? <Empty>No properties yet. Add one in Settings.</Empty> : null}
        <div className="flex flex-col gap-gutter-md">
          {d.property.map((p) => {
            const s = propertySummary(d, p, today);
            const pct = s.due > 0 ? Math.min(100, (s.collected / s.due) * 100) : 0;
            return (
              <Card key={p.id} onClick={() => navigate(`/collect/${p.id}`)}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-headline text-headline-md text-light-on-surface">{p.name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {s.collectionDate === today ? 'Collection today' : `Next collection ${formatDate(s.nextCollectionDate)}`}
                    </p>
                  </div>
                  <Icon name="chevron_right" className="text-light-on-surface-variant text-title-lg" />
                </div>
                <p className="font-title text-title-md text-light-on-surface tabular-nums mt-gutter-md">
                  {formatMoney(s.collected)} of {formatMoney(s.due)}
                </p>
                <div className="h-1.5 rounded-full bg-light-surface-container-high mt-gutter-sm overflow-hidden">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
                {s.overdueCount || s.vacantCount ? (
                  <div className="flex gap-gutter-xs mt-gutter-md">
                    {s.overdueCount ? <Chip tone="red">{s.overdueCount} overdue</Chip> : null}
                    {s.vacantCount ? <Chip tone="gray">{s.vacantCount} vacant</Chip> : null}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </Page>
    </>
  );
}
