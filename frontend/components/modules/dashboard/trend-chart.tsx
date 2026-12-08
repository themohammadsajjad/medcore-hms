'use client';
import { useEffect, useState } from 'react';
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { money } from '@/lib/operations-demo';
import type { workspaceInsights } from '@/lib/workspace-insights';
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 min-w-0';
export default function TrendChart({
  data,
  field,
  label,
}: {
  data: ReturnType<typeof workspaceInsights>['trend'];
  field: 'appointments' | 'patients' | 'revenue';
  label: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <section className={panel}>
      <h3 className="font-semibold">{label}</h3>
      <div className="mt-4 h-48 min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis width={42} allowDecimals={field === 'revenue'} />
              <Tooltip />
              <Bar dataKey={field} fill="#b91e2c" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full animate-pulse rounded bg-slate-100" aria-label="Loading chart" />
        )}
      </div>
      <details className="mt-2 text-xs text-slate-600">
        <summary>View chart data</summary>
        <ul>
          {data.map((d) => (
            <li key={d.date}>
              {d.date}: {field === 'revenue' ? money(d.revenue * 100) : d[field]}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
