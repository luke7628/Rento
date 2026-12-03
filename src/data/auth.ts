import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { setCurrentUser } from './actions';
import { clearLocal } from './local';
import { supabase } from './supabase';
import { demoMode } from './store';

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'no-access'; email: string }
  | { status: 'signed-in'; userId: string; email: string };

async function hasAccess(userId: string): Promise<boolean> {
  const { data, error } = await supabase.from('profile').select('id').eq('id', userId).maybeSingle();
  if (error) return true;
  return Boolean(data);
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>(
    demoMode ? { status: 'signed-in', userId: 'demo-user', email: 'demo' } : { status: 'loading' },
  );
  useEffect(() => {
    if (demoMode) return;
    const apply = async (s: Session | null) => {
      setCurrentUser(s?.user.id ?? null);
      if (!s) return setState({ status: 'signed-out' });
      const email = s.user.email ?? '';
      setState((await hasAccess(s.user.id)) ? { status: 'signed-in', userId: s.user.id, email } : { status: 'no-access', email });
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => apply(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return state;
}

export async function sendSignInLink(email: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: window.location.origin },
  });
  return error ? error.message : null;
}

export async function signOut(): Promise<void> {
  await clearLocal();
  if (!demoMode) await supabase.auth.signOut();
  window.location.assign('/');
}
