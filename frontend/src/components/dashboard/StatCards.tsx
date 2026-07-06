import type { Report } from '@/lib/useReports';

export default function StatCards({ reports }: { reports: Report[] }) {
  const open = reports.filter((r) => r.status !== 'resolved').length;
  const highSeverity = reports.filter((r) => r.severity >= 4 && r.status !== 'resolved').length;
  const withPrediction = reports.filter((r) => r.predicted_resolution_days != null);
  const avgPredicted = withPrediction.length
    ? withPrediction.reduce((sum, r) => sum + (r.predicted_resolution_days ?? 0), 0) / withPrediction.length
    : null;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const resolvedThisWeek = reports.filter(
    (r) => r.status === 'resolved' && r.created_at.toMillis() >= weekAgo
  ).length;

  const cards: { label: string; value: string; accent?: boolean }[] = [
    { label: 'Open reports', value: open.toLocaleString() },
    { label: 'High severity', value: highSeverity.toLocaleString(), accent: highSeverity > 0 },
    { label: 'Avg. est. resolution', value: avgPredicted ? `${avgPredicted.toFixed(1)}d` : '—' },
    { label: 'Resolved this week', value: resolvedThisWeek.toLocaleString() },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 px-6 py-4 md:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-sm border border-ink/10 bg-paper p-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink/40">{card.label}</p>
          <p className={`mt-1 font-display text-3xl font-bold ${card.accent ? 'text-ember' : 'text-ink'}`}>
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
