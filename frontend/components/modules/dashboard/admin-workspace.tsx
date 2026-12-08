'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { User } from '@medcore/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  canManage,
  scoped,
  directory,
  addAdminRecord,
  updateAdminStatus,
  type AdminSection,
} from '@/lib/admin-demo';
import { useHmsStore } from '@/store/hms-store';
import { doctorDepartmentIds } from '@/lib/demo-hms';
import type { WorkspaceSection } from '@/lib/permissions';

const sections: readonly string[] = [
  'hospitals',
  'subscriptions',
  'departments',
  'staff',
  'wards',
  'patients',
];
export function isAdminWorkspace(user: User, section: WorkspaceSection): section is AdminSection {
  return sections.includes(section) || (section === 'billing' && user.role === 'HOSPITAL_ADMIN');
}
type Field = {
  name: string;
  label: string;
  options?: { value: string; label: string }[];
  type?: string;
};
type Row = { id: string; cells: string[]; status?: string };
const control = 'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm';
export function AdminWorkspace({ user, section }: { user: User; section: AdminSection }) {
  const { data, update } = useHmsStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { register, handleSubmit, reset } = useForm<Record<string, string>>();
  const hospitalName = (id: string) => data.hospitals.find((h) => h.id === id)?.name ?? id;
  const deptName = (id: string) => data.departments.find((d) => d.id === id)?.name ?? id;
  const tenantDepartments = scoped(user, data.departments);
  const writable = canManage(user, section);
  let columns: string[] = [];
  let rows: Row[] = [];
  let fields: Field[] = [];
  let statuses: string[] = [];
  switch (section) {
    case 'hospitals':
      columns = ['Hospital', 'Status'];
      rows =
        user.role === 'SUPER_ADMIN'
          ? data.hospitals.map((r) => ({ id: r.id, cells: [r.name, r.status], status: r.status }))
          : [];
      fields = [{ name: 'name', label: 'Hospital name' }];
      statuses = ['PENDING', 'ACTIVE', 'SUSPENDED'];
      break;
    case 'subscriptions':
      columns = ['Hospital', 'Plan', 'Status'];
      rows =
        user.role === 'SUPER_ADMIN'
          ? data.subscriptions.map((r) => ({
              id: r.id,
              cells: [hospitalName(r.hospitalId), r.plan, r.status],
              status: r.status,
            }))
          : [];
      statuses = ['PENDING', 'ACTIVE', 'SUSPENDED'];
      break;
    case 'departments':
      columns = ['Department', 'Doctors'];
      rows = tenantDepartments.map((r) => ({
        id: r.id,
        cells: [
          r.name,
          String(
            data.doctors.filter(
              (d) => d.hospitalId === r.hospitalId && doctorDepartmentIds(d).includes(r.id),
            ).length,
          ),
        ],
      }));
      fields = [{ name: 'name', label: 'Department name' }];
      break;
    case 'staff':
      columns = ['Name', 'Role', 'Department'];
      rows = scoped(user, data.staff).map((r) => ({
        id: r.id,
        cells: [r.name, r.role.replaceAll('_', ' '), deptName(r.departmentId)],
      }));
      fields = [
        { name: 'name', label: 'Staff name' },
        {
          name: 'role',
          label: 'Staff role',
          options: [
            'DOCTOR',
            'NURSE',
            'RECEPTIONIST',
            'LAB_TECHNICIAN',
            'PHARMACIST',
            'ACCOUNTANT',
          ].map((value) => ({ value, label: value.replaceAll('_', ' ') })),
        },
        {
          name: 'departmentId',
          label: 'Department',
          options: tenantDepartments.map((d) => ({ value: d.id, label: d.name })),
        },
      ];
      break;
    case 'wards':
      columns = ['Ward', 'Bed', 'Status'];
      rows = scoped(user, data.beds).map((r) => ({
        id: r.id,
        cells: [r.ward, r.number, r.status],
        status: r.status,
      }));
      fields = [
        { name: 'ward', label: 'Ward name' },
        { name: 'number', label: 'Bed number' },
      ];
      statuses = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'];
      break;
    case 'patients':
      columns = ['Patient', 'Demo email'];
      rows = directory(user, data).map((r) => ({ id: r.id, cells: [r.name, r.email] }));
      fields = [
        { name: 'name', label: 'Patient name' },
        { name: 'email', label: 'Fictional email', type: 'email' },
      ];
      break;
    case 'billing':
      columns = ['Consultation (INR)', 'Room per day (INR)'];
      rows = scoped(user, data.billingConfigs).map((r) => ({
        id: r.id,
        cells: [String(r.consultation), String(r.roomPerDay)],
      }));
      fields = [
        { name: 'consultation', label: 'Consultation charge', type: 'number' },
        { name: 'roomPerDay', label: 'Room charge per day', type: 'number' },
      ];
      break;
  }
  const matching = rows.filter(
    (r) =>
      r.cells.join(' ').toLowerCase().includes(search.toLowerCase()) &&
      (!filter || r.status === filter),
  );
  const totalPages = Math.max(1, Math.ceil(matching.length / 8));
  const current = Math.min(page, totalPages);
  const visible = matching.slice((current - 1) * 8, current * 8);
  function save(raw: Record<string, string>) {
    setError('');
    setMessage('');
    try {
      if (section === 'subscriptions') return;
      update((d) =>
        addAdminRecord(d, user, section, raw, crypto.randomUUID(), new Date().toISOString()),
      );
      reset();
      setMessage('Demo record saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save.');
    }
  }
  function changeStatus(id: string, status: string) {
    setError('');
    setMessage('');
    try {
      if (section !== 'hospitals' && section !== 'subscriptions' && section !== 'wards') return;
      update((d) => updateAdminStatus(d, user, section, id, status, new Date().toISOString()));
      setMessage('Demo status updated.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update.');
    }
  }
  return (
    <div className="mt-6 space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-slate-500">Accessible records</p>
          <p className="mt-2 text-3xl font-semibold">{rows.length}</p>
        </article>
        <article className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-slate-500">Workspace scope</p>
          <p className="mt-2 text-lg font-semibold">
            {user.hospitalId ? hospitalName(user.hospitalId) : 'Platform administration'}
          </p>
        </article>
      </div>
      {writable && fields.length > 0 && (
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-semibold">
            {section === 'billing' ? 'Configure charges' : 'Add demo record'}
          </h2>
          <form
            onSubmit={handleSubmit(save)}
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            {fields.map((f) => (
              <label key={f.name} className="space-y-1 text-sm">
                <span>{f.label}</span>
                {f.options ? (
                  <select className={control} required {...register(f.name)}>
                    <option value="">Select {f.label.toLowerCase()}</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    className="h-10"
                    type={f.type ?? 'text'}
                    required
                    min={f.type === 'number' ? 0 : undefined}
                    step={f.type === 'number' ? '0.01' : undefined}
                    {...register(f.name)}
                  />
                )}
              </label>
            ))}
            <div className="flex items-end">
              <Button type="submit" className="bg-editorial-red text-white hover:bg-red-800">
                Save record
              </Button>
            </div>
          </form>
        </section>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm break-words text-red-800"
        >
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      <section className="min-w-0 rounded-2xl border bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-semibold">Directory</h2>
          <div className="flex flex-wrap gap-2">
            <Input
              aria-label="Search records"
              placeholder="Search records"
              className="w-full sm:w-56"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            {statuses.length > 0 && (
              <select
                aria-label="Filter status"
                className={control + ' sm:w-44'}
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {columns.map((c) => (
                  <th scope="col" key={c} className="px-3 py-3 font-medium">
                    {c}
                  </th>
                ))}
                {writable && statuses.length > 0 && (
                  <th scope="col" className="px-3 py-3">
                    Update status
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y">
              {visible.map((r) => (
                <tr key={r.id}>
                  {r.cells.map((cell, i) => (
                    <td key={i} className="px-3 py-3">
                      {cell}
                    </td>
                  ))}
                  {writable && statuses.length > 0 && (
                    <td className="px-3 py-2">
                      <select
                        aria-label={`Status for ${r.cells[0]} ${r.id}`}
                        className={control}
                        value={r.status}
                        onChange={(e) => changeStatus(r.id, e.target.value)}
                      >
                        {statuses.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500">No matching records.</p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            Page {current} of {totalPages} · {matching.length} records
          </span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={current <= 1} onClick={() => setPage(current - 1)}>
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={current >= totalPages}
              onClick={() => setPage(current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
      {(user.role === 'SUPER_ADMIN' || user.role === 'HOSPITAL_ADMIN') && (
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-semibold">Recent demo audit activity</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {(user.role === 'SUPER_ADMIN' ? data.audit : scoped(user, data.audit))
              .slice(0, 5)
              .map((a) => (
                <li key={a.id}>
                  {a.action} · {new Date(a.at).toLocaleString()}
                </li>
              ))}
          </ul>
          {(user.role === 'SUPER_ADMIN' ? data.audit : scoped(user, data.audit)).length === 0 && (
            <p className="mt-2 text-sm text-slate-500">No changes yet.</p>
          )}
        </section>
      )}
    </div>
  );
}
