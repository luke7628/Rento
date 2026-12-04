import { useEffect, useRef, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { startStore, useAuth, useSyncState } from '../data';
import { AllPayments } from '../screens/AllPayments';
import { Collect } from '../screens/Collect';
import { DataPage } from '../screens/data/DataPage';
import { FloorPlan } from '../screens/FloorPlan';
import { Home } from '../screens/Home';
import { LayoutEditor } from '../screens/LayoutEditor';
import { PropertyDetail } from '../screens/PropertyDetail';
import { Settings } from '../screens/Settings';
import { ComingSoon, NoAccess, SignIn } from '../screens/SignIn';
import { TenantProfile } from '../screens/TenantProfile';
import { AppShell } from './AppShell';
import { DevUiPage } from './DevUiPage';

export function App() {
  const auth = useAuth();

  if (auth.status === 'loading') return null;
  if (auth.status === 'no-access') return <NoAccess email={auth.email} />;
  if (auth.status === 'signed-out') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<SignIn />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <Store>
      <BrowserRouter>
        <SyncBanner />
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/collect" element={<Collect />} />
            <Route path="/collect/:propertyId" element={<FloorPlan />} />
            <Route path="/tenants/:occupancyId" element={<TenantProfile />} />
            <Route path="/tenants/:occupancyId/payments" element={<AllPayments />} />
            <Route path="/bills" element={<ComingSoon title="Bills" />} />
            <Route path="/maintenance" element={<ComingSoon title="Maintenance" />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/data" element={<DataPage />} />
            <Route path="/settings/properties/:propertyId" element={<PropertyDetail />} />
            <Route path="/settings/properties/:propertyId/layout" element={<LayoutEditor />} />
            {import.meta.env.DEV ? <Route path="/dev/ui" element={<DevUiPage />} /> : null}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </Store>
  );
}

function Store({ children }: { children: ReactNode }) {
  const started = useRef(false);
  const sync = useSyncState();
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void startStore();
  }, []);
  return sync.ready ? children : null;
}

function SyncBanner() {
  const s = useSyncState();
  if (s.online && s.pending === 0) return null;
  const text = !s.online ? `Offline${s.pending ? ` · ${s.pending} changes waiting` : ''}` : s.syncing ? 'Syncing…' : `${s.pending} changes waiting`;
  return (
    <div className="sticky top-0 z-40 max-w-[430px] mx-auto bg-light-surface-container-high text-center py-1 font-label text-label-sm text-light-on-surface-variant pt-[max(4px,env(safe-area-inset-top))]">
      {text}
    </div>
  );
}

export default App;
