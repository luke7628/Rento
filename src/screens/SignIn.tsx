import type { ReactNode } from 'react';
import { useState } from 'react';
import { sendSignInLink, signOut } from '../data';
import { Button, Icon } from '../ui';

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[430px] mx-auto min-h-dvh flex flex-col items-center justify-center gap-gutter-lg px-page-margin">
      <div className="w-16 h-16 rounded-lg bg-primary text-on-primary flex items-center justify-center">
        <Icon name="key" size={32} />
      </div>
      <h1 className="font-display text-display-lg-mobile">Rent</h1>
      {children}
    </div>
  );
}

export function SignIn() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);

  if (state === 'sent') {
    return (
      <Shell>
        <p className="font-body text-body-md text-center text-light-on-surface">Check your email for a sign-in link.</p>
        <button type="button" onClick={() => setState('idle')} className="font-label text-label-md text-primary cursor-pointer">
          Use a different email
        </button>
      </Shell>
    );
  }

  return (
    <Shell>
      <form
        className="w-full flex flex-col gap-gutter-md"
        onSubmit={async (e) => {
          e.preventDefault();
          setState('sending');
          setError(null);
          const err = await sendSignInLink(email.trim());
          if (err) {
            setError(err);
            setState('idle');
          } else setState('sent');
        }}
      >
        <label className="bg-light-surface-container-lowest rounded-lg px-gutter-lg py-gutter-sm">
          <span className="block font-label text-label-sm text-light-on-surface-variant">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full bg-transparent font-body text-body-lg outline-none"
          />
        </label>
        <Button type="submit" fullWidth disabled={state === 'sending'}>
          Send sign-in link
        </Button>
        {error ? <p className="font-body text-body-sm text-error text-center">{error}</p> : null}
        <p className="font-body text-body-sm text-light-on-surface-variant text-center">Family members only</p>
      </form>
    </Shell>
  );
}

export function NoAccess({ email }: { email: string }) {
  return (
    <Shell>
      <p className="font-body text-body-md text-center text-light-on-surface">
        {email} hasn't been invited yet. Ask the owner to invite this email in Settings.
      </p>
      <Button variant="secondary" onClick={() => void signOut()}>
        Sign out
      </Button>
    </Shell>
  );
}

export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <header className="px-page-margin pt-gutter-xl pb-gutter-xs">
        <h1 className="font-display text-display-lg-mobile text-light-on-surface">{title}</h1>
      </header>
      <p className="px-page-margin py-gutter-xl font-body text-body-md text-light-on-surface-variant">Coming soon.</p>
    </>
  );
}
