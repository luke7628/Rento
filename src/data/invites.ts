import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { demoMode } from './store';

export interface Invite {
  email: string;
  role: 'admin' | 'collector' | 'viewer';
}

export function useInvites() {
  const [invites, setInvites] = useState<Invite[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (demoMode) return;
    const { data, error: e } = await supabase.from('allowed_email').select('email, role').order('created_at');
    if (e) setError(e.message);
    else setInvites(data as Invite[]);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const invite = useCallback(
    async (email: string) => {
      const { error: e } = await supabase.from('allowed_email').insert({ email: email.trim().toLowerCase(), role: 'collector' });
      if (e) return e.message;
      await refresh();
      return null;
    },
    [refresh],
  );

  const remove = useCallback(
    async (email: string) => {
      const { error: e } = await supabase.from('allowed_email').delete().eq('email', email);
      if (e) return e.message;
      await refresh();
      return null;
    },
    [refresh],
  );

  return { invites, error, invite, remove };
}
