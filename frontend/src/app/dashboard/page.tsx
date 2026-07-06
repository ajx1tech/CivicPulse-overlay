'use client';

import { useState } from 'react';
import AuthGate from '@/components/dashboard/AuthGate';
import ChatPanel from '@/components/dashboard/ChatPanel';
import DashboardFilters from '@/components/dashboard/DashboardFilters';
import { CategoryChart, TrendChart } from '@/components/dashboard/ReportsCharts';
import ReportsMap from '@/components/dashboard/ReportsMap';
import ReportsTable from '@/components/dashboard/ReportsTable';
import StatCards from '@/components/dashboard/StatCards';
import { useAuth } from '@/lib/useAuth';
import { type Report, type ReportFilters, useReports } from '@/lib/useReports';

function DashboardContent() {
  const { user, signOut } = useAuth();
  const [filters, setFilters] = useState<ReportFilters>({ daysBack: 30 });
  const { reports, loading, error } = useReports(filters);
  const [chatOpen, setChatOpen] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);

  return (
    <div className="min-h-screen bg-concrete">
      <header className="flex items-center justify-between bg-ink px-6 py-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-paper/40">CivicPulse</p>
          <h1 className="font-display text-2xl font-bold uppercase text-paper">Control Room</h1>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="rounded-sm bg-hazard px-4 py-2 font-display text-sm font-bold uppercase tracking-wide text-ink"
          >
            Ask CivicPulse
          </button>
          <div className="text-right">
            <p className="text-xs text-paper/60">{user?.email}</p>
            <button
              type="button"
              onClick={() => signOut()}
              className="font-mono text-[10px] uppercase text-paper/40 hover:text-paper"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <DashboardFilters filters={filters} onChange={setFilters} />
      <StatCards reports={reports} />

      {error && (
        <p className="mx-6 mb-4 rounded-sm border border-ember/30 bg-ember/5 p-3 text-xs text-ember">{error}</p>
      )}

      <div className="grid gap-4 px-6 pb-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ReportsMap reports={reports} onSelect={setSelected} />
        </div>
        <div className="space-y-4">
          <CategoryChart reports={reports} />
          <TrendChart reports={reports} />
        </div>
      </div>

      <div className="px-6 pb-10">
        {loading ? (
          <p className="font-mono text-xs text-ink/40">Loading reports…</p>
        ) : (
          <ReportsTable reports={reports} onSelect={setSelected} />
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-10 flex items-center justify-center bg-ink/40 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-md rounded-sm border-2 border-ink bg-paper p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink/50">
              Report #{selected.id.slice(0, 8)}
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold uppercase text-ink">{selected.category}</h3>
            <p className="mt-2 text-sm text-ink/80">{selected.summary}</p>
            <p className="mt-2 font-mono text-xs text-ink/60">Evidence: {selected.evidence}</p>
            <p className="mt-3 text-xs text-ink/50">
              Routed to {selected.department} · Ward {selected.ward}
            </p>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="mt-4 font-mono text-xs uppercase text-utility hover:underline"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <ChatPanel open={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGate>
      <DashboardContent />
    </AuthGate>
  );
}
