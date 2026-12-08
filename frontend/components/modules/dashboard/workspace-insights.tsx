'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
const TrendChart = dynamic(() => import('./trend-chart'), {
  ssr: false,
  loading: () => (
    <div className="h-64 rounded-2xl border bg-white p-5" role="status">
      Loading chart...
    </div>
  ),
});
import type { User } from '@medcore/types';
import { ROLE_HOME } from '@/constants/roles';
import { useHmsStore } from '@/store/hms-store';
import { useNotificationStore } from '@/store/notification-store';
import { localDay } from '@/lib/appointment-demo';
import { money } from '@/lib/operations-demo';
import {
  workspaceInsights,
  patientVisitGrowth,
  workspaceSearch,
  workflowNotifications,
} from '@/lib/workspace-insights';
import { Input } from '@/components/ui/input';
import { DepartmentOccupancy, FollowUpPanel } from './workspace-extensions';
import { Button } from '@/components/ui/button';
import { sectionsForRole, SECTION_LABELS } from '@/lib/permissions';
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 min-w-0';

export function useWorkspaceNotifications(user: User) {
  const { data, update } = useHmsStore();
  const {
    notifications: local,
    markAsRead: markLocal,
    markAllAsRead: markAllLocal,
  } = useNotificationStore();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const reads = data.notificationReads?.[user.id] ?? [];
  const derived = workflowNotifications(data, user, now).map((n) => ({
    ...n,
    read: reads.includes(n.id),
  }));
  const notifications = [...local, ...derived];
  function remember(ids: string[]) {
    update((d) => ({
      ...d,
      notificationReads: {
        ...d.notificationReads,
        [user.id]: [...new Set([...(d.notificationReads?.[user.id] ?? []), ...ids])],
      },
    }));
  }
  return {
    notifications,
    markAsRead: (id: string) => {
      markLocal(id);
      remember([id]);
    },
    markAllAsRead: () => {
      markAllLocal();
      remember(derived.map((n) => n.id));
    },
  };
}
export function GlobalWorkspaceSearch({ user }: { user: User }) {
  const data = useHmsStore((s) => s.data);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebounced(query);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [query]);
  if (!['DOCTOR', 'RECEPTIONIST', 'HOSPITAL_ADMIN', 'PATIENT', 'PHARMACIST'].includes(user.role))
    return null;
  const results = workspaceSearch(data, user, debounced, localDay()).filter(
    (r) =>
      category === 'all' ||
      (category === 'patients'
        ? r.detail === 'Patient'
        : category === 'doctors'
          ? r.detail.startsWith('Doctor')
          : r.detail === 'Fictional medicine'),
  );
  const pages = Math.max(1, Math.ceil(results.length / 5));
  const current = Math.min(page, pages);
  return (
    <section className={`${panel} mt-6`} aria-label="Global workspace search">
      <label htmlFor="workspace-search" className="text-sm font-semibold">
        Search workspace
      </label>
      <Input
        id="workspace-search"
        className="mt-2"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search available patients, doctors or medicines"
        autoComplete="off"
      />
      <label className="mt-3 block text-sm">
        Search category
        <select
          aria-label="Search category"
          className="mt-1 block w-full rounded-lg border bg-white p-2"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All records</option>
          <option value="patients">Patients</option>
          <option value="doctors">Doctors</option>
          <option value="medicines">Medicines</option>
        </select>
      </label>
      {query.trim() && (
        <div className="mt-3" aria-live="polite">
          {results.length === 0 ? (
            <p className="text-sm text-slate-500">No matching records in your workspace.</p>
          ) : (
            <>
              <ul className="divide-y">
                {results.slice((current - 1) * 5, current * 5).map((r) => (
                  <li key={r.section + r.id} className="py-2">
                    <Link
                      href={`${ROLE_HOME[user.role]}/${r.section}`}
                      className="text-sm font-medium text-editorial-red underline"
                    >
                      {r.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {r.detail} · Open {SECTION_LABELS[r.section]}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                >
                  Previous results
                </Button>
                <span>
                  Page {current} of {pages} · {results.length} results
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={current === pages}
                  onClick={() => setPage(current + 1)}
                >
                  Next results
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
const statusStyle: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-sky-100 text-sky-900',
  IN_PROGRESS: 'bg-violet-100 text-violet-900',
  COMPLETED: 'bg-emerald-100 text-emerald-900',
  CANCELLED: 'bg-rose-100 text-rose-900',
  NO_SHOW: 'bg-slate-100 text-slate-800',
};
export function OperationalOverview({
  user,
  analytics = false,
}: {
  user: User;
  analytics?: boolean;
}) {
  const data = useHmsStore((s) => s.data);
  const today = localDay();
  const v = workspaceInsights(data, user, today);
  const growth = patientVisitGrowth(data, user, today);
  const financial = ['SUPER_ADMIN', 'HOSPITAL_ADMIN', 'ACCOUNTANT'].includes(user.role);
  const admin = ['SUPER_ADMIN', 'HOSPITAL_ADMIN'].includes(user.role);
  const doctor = user.role === 'DOCTOR';
  const [month, setMonth] = useState(today.slice(0, 7));
  const patientName = (id: string) =>
    data.patients.find((p) => p.id === id)?.name ?? 'Fictional patient';
  const monthStart = new Date((month || today.slice(0, 7)) + '-01T00:00:00Z');
  const monthDays = new Date(
    Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const monthOffset = monthStart.getUTCDay();
  const monthVisits = v.visits
    .filter((a) => a.date.startsWith(month) && !['CANCELLED', 'NO_SHOW'].includes(a.status))
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  return (
    <div className="mt-6 min-w-0 space-y-5">
      <h2 className="text-lg font-semibold">
        {analytics ? 'Operational analytics' : 'Operational summary'}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {v.cards.map((c) => (
          <article key={c.label} className={panel}>
            <p className="text-sm text-slate-600">{c.label}</p>
            <p className="mt-3 text-2xl font-semibold break-words tabular-nums">
              {c.currency ? money(c.value) : c.value}
            </p>
          </article>
        ))}
      </div>
      {financial && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart data={v.trend} field="appointments" label="Seven-day appointment volume" />
          <TrendChart data={v.trend} field="revenue" label="Seven-day demo revenue (INR)" />
          <TrendChart data={v.trend} field="patients" label="Patients seen per day" />
        </div>
      )}
      {growth && (
        <section className={panel}>
          <h3 className="font-semibold">30-day patient visit growth</h3>
          <p className="mt-1 text-sm text-slate-600">
            Distinct patients with completed visits, compared with the preceding 30 days.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              Current period<p className="text-2xl font-semibold">{growth.current}</p>
            </div>
            <div>
              Previous period<p className="text-2xl font-semibold">{growth.previous}</p>
            </div>
          </div>
          <p className="mt-3 text-sm">
            {growth.percent === null
              ? 'Growth unavailable: no patients in the previous period.'
              : growth.percent.toFixed(1) + '% change in completed-visit patients'}
          </p>
        </section>
      )}
      {admin && <DepartmentOccupancy user={user} />}
      {doctor && <FollowUpPanel user={user} />}
      {admin && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={panel}>
            <h3 className="font-semibold">Ward occupancy</h3>
            <p className="mt-1 text-xs text-slate-500">
              Occupied beds by ward. Department allocation is shown separately.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {v.wards.map((w) => (
                <div
                  key={w.id}
                  className={`rounded-lg p-3 text-sm ${w.occupied / w.total >= 0.75 ? 'bg-rose-100 text-rose-900' : w.occupied / w.total >= 0.5 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-900'}`}
                >
                  <p className="font-medium">{w.name}</p>
                  <p>
                    {w.occupied}/{w.total} occupied
                  </p>
                  {user.role === 'SUPER_ADMIN' && (
                    <p className="text-xs">
                      {data.hospitals.find((h) => w.id.startsWith(h.id + '|'))?.name}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section className={panel}>
            <h3 className="font-semibold">Department workload today</h3>
            <ul className="mt-3 divide-y">
              {v.departments.map((d) => (
                <li key={d.id} className="flex justify-between gap-3 py-2 text-sm">
                  <span>
                    {d.name}
                    {user.role === 'SUPER_ADMIN' && (
                      <span className="block text-xs text-slate-500">
                        {data.hospitals.find((h) => h.id === d.hospitalId)?.name}
                      </span>
                    )}
                  </span>
                  <span>{d.count} visits</span>
                </li>
              ))}
            </ul>
          </section>
          <section className={panel}>
            <h3 className="font-semibold">Low-stock batches</h3>
            {v.lowStock.length ? (
              v.lowStock.map((b) => (
                <p key={b.id} className="mt-2 text-sm">
                  {b.medicine} · {b.batch} · {b.quantity} left
                </p>
              ))
            ) : (
              <p className="mt-3 text-sm text-slate-500">No low-stock batches.</p>
            )}
          </section>
          <section className={panel}>
            <h3 className="font-semibold">Recent administration activity</h3>
            {v.audit.length ? (
              v.audit.map((a) => (
                <p key={a.id} className="mt-2 text-sm">
                  {a.action} · {a.at.slice(0, 10)}
                </p>
              ))
            ) : (
              <p className="mt-3 text-sm text-slate-500">No administration changes yet.</p>
            )}
          </section>
        </div>
      )}
      {['DOCTOR', 'PATIENT', 'RECEPTIONIST'].includes(user.role) && (
        <section className={panel}>
          <h3 className="font-semibold">Today&apos;s appointments</h3>
          <ul className="mt-3 divide-y">
            {v.visits
              .filter((a) => a.date === today)
              .sort((a, b) => a.startTime.localeCompare(b.startTime))
              .map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span>
                    {a.startTime} ·{' '}
                    {user.role === 'PATIENT'
                      ? data.doctors.find((d) => d.id === a.doctorId)?.name
                      : patientName(a.patientId)}
                  </span>
                  <span className={`rounded-full px-2 py-1 text-xs ${statusStyle[a.status]}`}>
                    {a.status}
                  </span>
                </li>
              ))}
          </ul>
          {!v.visits.some((a) => a.date === today) && (
            <p className="mt-3 text-sm text-slate-500">No appointments scheduled today.</p>
          )}
          <Link
            className="mt-3 inline-block text-sm text-editorial-red underline"
            href={`${ROLE_HOME[user.role]}/appointments`}
          >
            Manage appointments
          </Link>
        </section>
      )}
      {doctor && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={panel}>
            <h3 className="font-semibold">Monthly appointment calendar</h3>
            <label className="mt-3 block text-sm">
              Calendar month
              <Input
                className="mt-1"
                type="month"
                aria-label="Calendar month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </label>
            <div
              className="mt-3 grid grid-cols-7 gap-1 text-center text-xs"
              aria-label="Calendar days"
            >
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                <span key={day} className="font-medium text-slate-500">
                  {day}
                </span>
              ))}
              {Array.from({ length: monthOffset }, (_, i) => (
                <span key={`blank-${i}`} />
              ))}
              {Array.from({ length: monthDays }, (_, i) => {
                const date = (month || today.slice(0, 7)) + '-' + String(i + 1).padStart(2, '0');
                const count = monthVisits.filter((a) => a.date === date).length;
                return (
                  <span
                    key={date}
                    aria-label={`${date}: ${count} visits`}
                    className={`rounded p-1 ${count ? 'bg-red-100 font-semibold text-red-900' : 'bg-slate-50 text-slate-600'}`}
                  >
                    {i + 1}
                    {count > 0 && (
                      <span className="block text-[10px]">
                        {count} visit{count !== 1 ? 's' : ''}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
            <ul className="mt-3 divide-y">
              {monthVisits.slice(0, 12).map((a) => (
                <li key={a.id} className="py-2 text-sm">
                  {a.date} · {a.startTime} · {patientName(a.patientId)}
                </li>
              ))}
            </ul>
            {monthVisits.length === 0 && (
              <p className="mt-3 text-sm text-slate-500">No visits this month.</p>
            )}
            <Link className="text-xs text-editorial-red underline" href="/doctor/appointments">
              Open full appointment history
            </Link>
          </section>
          <section className={panel}>
            <h3 className="font-semibold">Recent prescriptions</h3>
            {[...v.prescriptions]
              .sort((a, b) => b.at.localeCompare(a.at))
              .slice(0, 5)
              .map((r) => (
                <p key={r.id} className="mt-2 text-sm">
                  {patientName(r.patientId)} · {r.status}
                </p>
              ))}
            {!v.prescriptions.length && (
              <p className="mt-3 text-sm text-slate-500">No prescriptions yet.</p>
            )}
            <h3 className="mt-5 font-semibold">Pending laboratory approvals</h3>
            {v.pending.slice(0, 5).map((r) => (
              <p key={r.id} className="mt-2 text-sm">
                {patientName(r.patientId)} · {r.status}
              </p>
            ))}
            {!v.pending.length && <p className="mt-3 text-sm text-slate-500">No pending orders.</p>}
          </section>
        </div>
      )}
      {!analytics && (
        <section className={panel}>
          <h3 className="font-semibold">Open a workspace</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {sectionsForRole(user.role)
              .filter((s) => !['overview', 'notifications', 'profile'].includes(s))
              .map((s) => (
                <Link
                  key={s}
                  className="rounded-lg border px-4 py-3 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2"
                  href={`${ROLE_HOME[user.role]}/${s}`}
                  aria-label={`Open ${SECTION_LABELS[s]} workspace`}
                >
                  {SECTION_LABELS[s]}
                </Link>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
