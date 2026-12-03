import { useCallback, useEffect, useRef, useState } from 'react';
import { recordPayment } from '../../data';

export interface PendingQuickPay {
  key: number;
  occupancyId: string;
  amount: number;
  label: string;
  paidAt: string;
}

export function useQuickPay() {
  const [pending, setPending] = useState<PendingQuickPay | null>(null);
  const ref = useRef<PendingQuickPay | null>(null);

  const flush = useCallback(() => {
    const p = ref.current;
    ref.current = null;
    setPending(null);
    if (p) void recordPayment({ occupancyId: p.occupancyId, amount: p.amount, method: 'cash', paidAt: p.paidAt });
  }, []);

  const start = useCallback(
    (p: Omit<PendingQuickPay, 'key'>) => {
      flush();
      const next = { ...p, key: Date.now() };
      ref.current = next;
      setPending(next);
    },
    [flush],
  );

  const undo = useCallback(() => {
    ref.current = null;
    setPending(null);
  }, []);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  return { pending, start, undo, flush };
}
