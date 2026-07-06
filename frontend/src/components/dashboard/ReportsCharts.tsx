'use client';

import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Report, ReportCategory } from '@/lib/useReports';

const CATEGORY_COLOR: Record<ReportCategory, string> = {
  pothole: '#6B7280',
  streetlight: '#F2A900',
  garbage: '#4C7A4C',
  water: '#2E6DA6',
  other: '#1C1E1B',
};

const AXIS_STYLE = { fontSize: 10, fontFamily: 'IBM Plex Mono' };

export function CategoryChart({ reports }: { reports: Report[] }) {
  const data = useMemo(() => {
    const counts: Partial<Record<ReportCategory, number>> = {};
    for (const r of reports) counts[r.category] = (counts[r.category] ?? 0) + 1;
    return Object.entries(counts).map(([category, count]) => ({ category, count }));
  }, [reports]);

  return (
    <div className="rounded-sm border border-ink/10 bg-paper p-4">
      <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-ink/40">By category</p>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1C1E1B" strokeOpacity={0.06} />
          <XAxis dataKey="category" tick={AXIS_STYLE} stroke="#1C1E1B" />
          <YAxis tick={AXIS_STYLE} stroke="#1C1E1B" allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="count" radius={[2, 2, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.category} fill={CATEGORY_COLOR[entry.category as ReportCategory]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendChart({ reports }: { reports: Report[] }) {
  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of reports) {
      const day = r.created_at.toDate().toISOString().slice(0, 10);
      counts[day] = (counts[day] ?? 0) + 1;
    }
    return Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, count]) => ({ day: day.slice(5), count }));
  }, [reports]);

  return (
    <div className="rounded-sm border border-ink/10 bg-paper p-4">
      <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-ink/40">Daily volume</p>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1C1E1B" strokeOpacity={0.06} />
          <XAxis dataKey="day" tick={AXIS_STYLE} stroke="#1C1E1B" />
          <YAxis tick={AXIS_STYLE} stroke="#1C1E1B" allowDecimals={false} />
          <Tooltip />
          <Line type="monotone" dataKey="count" stroke="#F2A900" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
