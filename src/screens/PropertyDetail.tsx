import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { saveProperty, useData, type Property } from '../data';
import { weekday } from '../domain';
import { ListGroup, ListRow, NavBar, PropertyLogo } from '../ui';
import { DateInput, Field, FieldGroup, Input, Page } from './common';
import { useToday } from './hooks/useToday';

export function PropertyDetail() {
  const { propertyId = '' } = useParams();
  const d = useData();
  const existing = d.property.find((p) => p.id === propertyId);
  if (propertyId !== 'new' && !existing) return null;
  return <Form key={propertyId} existing={existing} />;
}

function Form({ existing }: { existing?: Property }) {
  const navigate = useNavigate();
  const today = useToday();
  const lastSunday = (() => {
    const day = weekday(today);
    const dt = new Date(`${today}T00:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() - day);
    return dt.toISOString().slice(0, 10);
  })();
  const [name, setName] = useState(existing?.name ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [anchor, setAnchor] = useState(existing?.anchor_date ?? lastSunday);
  const sundayOk = weekday(anchor) === 0;
  const valid = name.trim() && sundayOk;

  const save = async () => {
    if (!valid) return;
    const id = await saveProperty({ id: existing?.id, name: name.trim(), address: address.trim(), collect_weekday: 0, anchor_date: anchor });
    navigate(existing ? '/settings' : `/settings/properties/${id}/layout`, { replace: true });
  };

  return (
    <>
      <NavBar
        backLabel="Settings"
        backTo="/settings"
        title={existing?.name ?? 'New property'}
        right={
          <button type="button" disabled={!valid} onClick={save} className="font-label text-label-lg text-primary disabled:opacity-40 cursor-pointer">
            Save
          </button>
        }
      />
      <Page>
        <FieldGroup title="Details">
          <Field label="Logo" hint="Image upload coming later">
            <PropertyLogo name={name || 'New'} size={36} />
          </Field>
          <Field label="Name">
            <Input value={name} placeholder="Maple St" onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Address">
            <Input value={address} placeholder="Optional" onChange={(e) => setAddress(e.target.value)} />
          </Field>
          <Field label="Collection day">Sunday</Field>
          <Field
            label="Cycle anchor date"
            hint={sundayOk ? 'Any collection Sunday' : <span className="text-error">Must be a Sunday</span>}
          >
            <DateInput value={anchor} onChange={setAnchor} />
          </Field>
        </FieldGroup>
        {existing ? (
          <ListGroup>
            <ListRow label="Edit room layout" chevron to={`/settings/properties/${existing.id}/layout`} />
          </ListGroup>
        ) : null}
      </Page>
    </>
  );
}
