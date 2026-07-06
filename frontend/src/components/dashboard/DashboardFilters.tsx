'use client';

import type { ReportFilters } from '@/lib/useReports';
import { WARDS } from '@/lib/wards';

const CATEGORIES = ['pothole', 'streetlight', 'garbage', 'water', 'other'];
const STATUSES = ['open', 'in_progress', 'resolved'];
const DAY_OPTIONS = [
  { label: '7 days', value: 7 },
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
];

type DashboardFiltersProps = {
  filters: ReportFilters;
  onChange: (filters: ReportFilters) => void;
};

export default function DashboardFilters({ filters, onChange }: DashboardFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-b border-ink/10 bg-paper px-6 py-3">
      <FilterSelect
        label="Ward"
        value={filters.ward ?? ''}
        onChange={(v) => onChange({ ...filters, ward: v || undefined })}
        options={[{ label: 'All wards', value: '' }, ...WARDS.map((w) => ({ label: w.name, value: w.id }))]}
      />
      <FilterSelect
        label="Category"
        value={filters.category ?? ''}
        onChange={(v) => onChange({ ...filters, category: v || undefined })}
        options={[{ label: 'All categories', value: '' }, ...CATEGORIES.map((c) => ({ label: c, value: c }))]}
      />
      <FilterSelect
        label="Status"
        value={filters.status ?? ''}
        onChange={(v) => onChange({ ...filters, status: v || undefined })}
        options={[
          { label: 'All statuses', value: '' },
          ...STATUSES.map((s) => ({ label: s.replace('_', ' '), value: s })),
        ]}
      />
      <FilterSelect
        label="Window"
        value={String(filters.daysBack ?? 30)}
        onChange={(v) => onChange({ ...filters, daysBack: Number(v) })}
        options={DAY_OPTIONS.map((d) => ({ label: d.label, value: String(d.value) }))}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink/40">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-sm border border-ink/20 bg-concrete px-2 py-1 font-mono text-xs uppercase text-ink focus:border-hazard focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
