import { useState } from 'react';
import { NavBar, Segmented } from '../../ui';
import { Page } from '../common';
import { Overview } from './Overview';
import { PaymentsTab } from './PaymentsTab';
import { TenantsTab } from './TenantsTab';

type Tab = 'overview' | 'tenants' | 'payments';

export function DataPage() {
  const [tab, setTab] = useState<Tab>('overview');
  return (
    <>
      <NavBar backLabel="Settings" backTo="/settings" title="Data" />
      <Page>
        <Segmented
          className="w-full max-w-md self-center"
          ariaLabel="Data view"
          options={[
            { value: 'overview', label: 'Properties' },
            { value: 'tenants', label: 'Tenants' },
            { value: 'payments', label: 'Payments' },
          ]}
          value={tab}
          onChange={setTab}
        />
        {tab === 'overview' ? <Overview /> : tab === 'tenants' ? <TenantsTab /> : <PaymentsTab />}
      </Page>
    </>
  );
}
