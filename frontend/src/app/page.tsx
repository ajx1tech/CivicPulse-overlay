import Link from 'next/link';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-concrete px-4 text-center">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-ink/40">
          AI for Better Living and Smarter Communities
        </p>
        <h1 className="mt-2 font-display text-5xl font-bold uppercase leading-none text-ink">CivicPulse</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-ink/60">
          Report a civic issue and watch AI classify it instantly, or step into the officials' control room to see
          the city-wide picture.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/report"
          className="rounded-sm bg-hazard px-6 py-3 font-display text-lg font-bold uppercase tracking-wide text-ink"
        >
          Report an issue
        </Link>
        <Link
          href="/dashboard"
          className="rounded-sm border-2 border-ink px-6 py-3 font-display text-lg font-bold uppercase tracking-wide text-ink"
        >
          Officials sign in
        </Link>
      </div>
    </main>
  );
}
