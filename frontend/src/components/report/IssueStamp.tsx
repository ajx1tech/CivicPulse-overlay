'use client';

import type { ReportClassification } from '@/lib/reportApi';

const CATEGORY_STYLE: Record<ReportClassification['category'], { label: string; color: string }> = {
  pothole: { label: 'Roads', color: 'text-slate' },
  streetlight: { label: 'Streetlight', color: 'text-hazard' },
  garbage: { label: 'Waste', color: 'text-moss' },
  water: { label: 'Water', color: 'text-utility' },
  other: { label: 'Other', color: 'text-ink' },
};

type IssueStampProps = {
  result: ReportClassification;
  onReset: () => void;
};

export default function IssueStamp({ result, onReset }: IssueStampProps) {
  const style = CATEGORY_STYLE[result.category] ?? CATEGORY_STYLE.other;

  return (
    <div className="animate-stamp-in rounded-sm border-2 border-ink bg-paper p-5" role="status">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink/50">
            Report #{result.id.slice(0, 8)}
          </p>
          <h3 className={`mt-1 font-display text-3xl font-bold uppercase leading-none tracking-wide ${style.color}`}>
            {style.label}
          </h3>
        </div>
        <SeverityGauge severity={result.severity} />
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink/80">{result.summary}</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ink/10 pt-3 font-mono text-xs text-ink/60">
        <span>
          Routed to <span className="text-ink">{result.department}</span>
        </span>
        {typeof result.predictedResolutionDays === 'number' && (
          <span>
            Est. {result.predictedResolutionDays} day{result.predictedResolutionDays === 1 ? '' : 's'} to fix
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="mt-5 font-mono text-xs uppercase tracking-wide text-utility underline-offset-2 hover:underline"
      >
        Report another issue
      </button>
    </div>
  );
}

function SeverityGauge({ severity }: { severity: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`Severity ${severity} of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < severity ? 'bg-ember' : 'bg-ink/10'}`} />
      ))}
    </div>
  );
}
