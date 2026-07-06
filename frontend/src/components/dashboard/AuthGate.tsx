'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/lib/useAuth';

export default function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, signIn } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink font-mono text-sm text-paper/50">
        Checking credentials…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-ink px-4 text-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-paper/40">CivicPulse</p>
          <h1 className="mt-1 font-display text-4xl font-bold uppercase text-paper">Control Room</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-paper/60">
            Sign in with your municipal account to see live reports, trends, and the ask-anything panel.
          </p>
        </div>
        <button
          type="button"
          onClick={() => signIn()}
          className="rounded-sm bg-hazard px-6 py-3 font-display text-lg font-bold uppercase tracking-wide text-ink"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
