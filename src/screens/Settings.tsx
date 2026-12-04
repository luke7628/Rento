import { useState } from 'react';
import { demoMode, signOut, useData, useInvites, useSyncState } from '../data';
import { BottomSheet, Button, Chip, ListGroup, ListRow, NavBar } from '../ui';
import { Field, FieldGroup, Input, Page } from './common';

export function Settings() {
  const d = useData();
  const sync = useSyncState();
  const { invites, invite, remove } = useInvites();
  const [inviting, setInviting] = useState(false);

  const syncText = demoMode
    ? 'Demo data'
    : !sync.online
      ? `Offline · ${sync.pending} waiting`
      : sync.pending > 0
        ? `${sync.pending} changes waiting`
        : 'All changes synced';

  return (
    <>
      <NavBar backLabel="Collect" backTo="/collect" title="Settings" />
      <Page>
        <ListGroup title="Properties">
          {d.property.map((p) => (
            <ListRow key={p.id} label={p.name} description={p.address} chevron to={`/settings/properties/${p.id}`} />
          ))}
          <ListRow label="Add property" leftIcon="add" tone="primary" to="/settings/properties/new" />
        </ListGroup>

        <ListGroup title="Data">
          <ListRow label="Manage data" description="All properties, tenants and payments" leftIcon="table_view" chevron to="/settings/data" />
        </ListGroup>

        <ListGroup title="Family">
          {d.profile.map((p) => (
            <ListRow key={p.id} label={p.name} value={p.role === 'admin' ? 'Admin' : p.role === 'viewer' ? 'Viewer' : 'Collector'} />
          ))}
          {invites
            .filter((i) => i.role !== 'admin')
            .map((i) => (
              <ListRow key={i.email} label={i.email} value="Invited · Remove" onClick={() => void remove(i.email)} />
            ))}
          {!demoMode ? <ListRow label="Invite member" leftIcon="person_add" tone="primary" onClick={() => setInviting(true)} /> : null}
        </ListGroup>

        <ListGroup title="Sync">
          <ListRow label="Status" value={demoMode ? <Chip tone="gray">Demo data</Chip> : syncText} />
          {sync.failed.length > 0 ? (
            <ListRow label={`${sync.failed.length} changes were rejected`} description={sync.failed[0].message} tone="destructive" />
          ) : null}
        </ListGroup>

        <Button variant="destructive" onClick={() => void signOut()}>
          {demoMode ? 'Reset demo data' : 'Sign out'}
        </Button>
      </Page>

      <BottomSheet open={inviting} onClose={() => setInviting(false)} title="Invite member" showCloseButton>
        {inviting ? <InviteBody onInvite={invite} onClose={() => setInviting(false)} /> : null}
      </BottomSheet>
    </>
  );
}

function InviteBody({ onInvite, onClose }: { onInvite: (email: string) => Promise<string | null>; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
      <FieldGroup>
        <Field label="Email">
          <Input type="email" autoFocus value={email} placeholder="name@example.com" onChange={(e) => setEmail(e.target.value)} />
        </Field>
      </FieldGroup>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        They can then sign in with this email and will see all properties as a collector.
      </p>
      {error ? <p className="font-body text-body-sm text-error">{error}</p> : null}
      <Button
        fullWidth
        disabled={!/^\S+@\S+\.\S+$/.test(email)}
        onClick={async () => {
          const e = await onInvite(email);
          if (e) setError(e);
          else onClose();
        }}
      >
        Invite
      </Button>
    </div>
  );
}
