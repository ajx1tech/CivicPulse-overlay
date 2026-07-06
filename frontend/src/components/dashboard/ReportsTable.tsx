import type { Report } from '@/lib/useReports';

const SEVERITY_LABEL: Record<number, string> = { 1: 'Low', 2: 'Low', 3: 'Standard', 4: 'High', 5: 'Critical' };

export default function ReportsTable({
  reports,
  onSelect,
}: {
  reports: Report[];
  onSelect?: (report: Report) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-sm border border-ink/10 bg-paper">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-ink/10 font-mono text-[10px] uppercase tracking-widest text-ink/40">
            <th className="px-4 py-2">Category</th>
            <th className="px-4 py-2">Ward</th>
            <th className="px-4 py-2">Severity</th>
            <th className="px-4 py-2">Status</th>
            <th className="px-4 py-2">Summary</th>
            <th className="px-4 py-2">Est. days</th>
          </tr>
        </thead>
        <tbody>
          {reports.slice(0, 50).map((report) => (
            <tr
              key={report.id}
              onClick={() => onSelect?.(report)}
              className="cursor-pointer border-b border-ink/5 hover:bg-concrete"
            >
              <td className="px-4 py-2 capitalize">{report.category}</td>
              <td className="px-4 py-2 font-mono text-xs">{report.ward}</td>
              <td className="px-4 py-2">
                <span className={report.severity >= 4 ? 'font-semibold text-ember' : 'text-ink/70'}>
                  {report.severity} · {SEVERITY_LABEL[report.severity]}
                </span>
              </td>
              <td className="px-4 py-2 capitalize">{report.status.replace('_', ' ')}</td>
              <td className="px-4 py-2 text-ink/70">{report.summary}</td>
              <td className="px-4 py-2 font-mono text-xs">
                {report.predicted_resolution_days != null ? `${report.predicted_resolution_days}d` : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {reports.length === 0 && (
        <p className="px-4 py-8 text-center text-sm text-ink/40">No reports match these filters.</p>
      )}
    </div>
  );
}
