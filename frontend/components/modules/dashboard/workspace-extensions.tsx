'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { User } from '@medcore/types';
import { useHmsStore } from '@/store/hms-store';
import {
  allocateBed,
  assignDoctorDepartments,
  departmentOccupancy,
  editStaffProfile,
  changeSubscriptionPlan,
} from '@/lib/admin-extensions';
import { clinical, advanceLab } from '@/lib/clinical-demo';
import { localDay } from '@/lib/appointment-demo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { WorkspaceSection } from '@/lib/permissions';
const panel = 'mt-5 rounded-2xl border bg-white p-5 min-w-0';
const select = 'mt-1 block w-full rounded-lg border bg-white p-2 text-sm';
export function AdminExtensions({ user, section }: { user: User; section: WorkspaceSection }) {
  const { data, update } = useHmsStore();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { register, handleSubmit, reset } = useForm<{
    recordId: string;
    name: string;
    departmentId: string;
    plan: string;
  }>();
  const [staffId, setStaffId] = useState('');
  const departments = data.departments.filter((d) => d.hospitalId === user.hospitalId);
  const staff = data.staff.filter((s) => s.hospitalId === user.hospitalId);
  const beds = data.beds.filter((b) => b.hospitalId === user.hospitalId);
  const ward = section === 'wards' && user.role === 'HOSPITAL_ADMIN';
  const edit = section === 'staff' && user.role === 'HOSPITAL_ADMIN';
  const plan = section === 'subscriptions' && user.role === 'SUPER_ADMIN';
  if (!ward && !edit && !plan) return null;
  const options = ward
    ? beds.map((b) => ({
        id: b.id,
        label: `${b.ward} · Bed ${b.number} · ${departments.find((d) => d.id === b.departmentId)?.name ?? 'Unassigned'}`,
      }))
    : data.subscriptions.map((s) => ({
        id: s.id,
        label: `${data.hospitals.find((h) => h.id === s.hospitalId)?.name ?? s.hospitalId} · ${s.plan}`,
      }));
  function save(v: { recordId: string; name: string; departmentId: string; plan: string }) {
    setError('');
    setMessage('');
    try {
      const at = new Date().toISOString();
      update((d) =>
        ward
          ? allocateBed(d, user, v.recordId, v.departmentId, at)
          : edit
            ? editStaffProfile(d, user, staffId, v, at)
            : changeSubscriptionPlan(d, user, v.recordId, v.plan, at),
      );
      setMessage('Demo configuration saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save.');
    }
  }
  return (
    <section className={panel}>
      <h2 className="font-semibold">
        {ward
          ? 'Allocate beds to departments'
          : edit
            ? 'Edit staff profile'
            : 'Change subscription plan'}
      </h2>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit(save)}>
        {edit ? (
          <>
            <label className="text-sm">
              Staff member
              <select
                className={select}
                aria-label="Staff member"
                required
                value={staffId}
                onChange={(e) => {
                  const id = e.target.value;
                  setStaffId(id);
                  const row = staff.find((s) => s.id === id);
                  reset({ name: row?.name ?? '', departmentId: row?.departmentId ?? '' });
                }}
              >
                <option value="">Choose staff</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.role}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Updated name
              <Input className="mt-1" required {...register('name')} />
            </label>
          </>
        ) : (
          <label className="text-sm">
            {ward ? 'Bed to allocate' : 'Subscription to update'}
            <select
              aria-label={ward ? 'Bed to allocate' : 'Subscription to update'}
              className={select}
              required
              {...register('recordId')}
            >
              <option value="">Choose record</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {(ward || edit) && (
          <label className="text-sm">
            Assigned department
            <select
              aria-label="Assigned department"
              className={select}
              required={edit}
              {...register('departmentId')}
            >
              <option value="">{ward ? 'Unassigned' : 'Choose department'}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {plan && (
          <label className="text-sm">
            New plan
            <select aria-label="New plan" className={select} required {...register('plan')}>
              <option value="">Choose plan</option>
              {['BASIC', 'STANDARD', 'PREMIUM'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        )}
        <div className="flex items-end">
          <Button type="submit" disabled={edit && !staffId}>
            Save configuration
          </Button>
        </div>
      </form>
      {edit && <DoctorAssignments user={user} />}
      {message && (
        <p role="status" className="mt-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}
function DoctorAssignments({ user }: { user: User }) {
  const { data, update } = useHmsStore();
  const [doctorId, setDoctorId] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const doctors = data.doctors.filter((d) => d.hospitalId === user.hospitalId);
  const doctor = doctors.find((d) => d.id === doctorId);
  const departments = data.departments.filter((d) => d.hospitalId === user.hospitalId);
  return (
    <section className="mt-6 border-t pt-5">
      <h3 className="font-semibold">Multiple department assignments</h3>
      <p className="mt-1 text-sm text-slate-600">
        The primary department is retained. Additional departments share the doctor&apos;s
        availability and conflict checks.
      </p>
      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setMessage('');
          setError('');
          try {
            update((d) =>
              assignDoctorDepartments(d, user, doctorId, selected, new Date().toISOString()),
            );
            setMessage('Doctor departments saved.');
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Unable to save.');
          }
        }}
      >
        <label className="block text-sm">
          Doctor to assign
          <select
            aria-label="Doctor to assign"
            className={select}
            value={doctorId}
            required
            onChange={(e) => {
              const id = e.target.value;
              setDoctorId(id);
              setSelected(doctors.find((d) => d.id === id)?.additionalDepartmentIds ?? []);
              setMessage('');
              setError('');
            }}
          >
            <option value="">Choose doctor</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        {doctor && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Assigned departments</legend>
            {departments.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={d.id === doctor.departmentId || selected.includes(d.id)}
                  disabled={d.id === doctor.departmentId}
                  onChange={(e) =>
                    setSelected((old) =>
                      e.target.checked ? [...old, d.id] : old.filter((id) => id !== d.id),
                    )
                  }
                />
                {d.name}
                {d.id === doctor.departmentId ? ' (primary)' : ''}
              </label>
            ))}
          </fieldset>
        )}
        <Button disabled={!doctor} type="submit">
          Save doctor departments
        </Button>
      </form>
      {message && (
        <p role="status" className="mt-2 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}
export function DepartmentOccupancy({ user }: { user: User }) {
  const data = useHmsStore((s) => s.data);
  return (
    <section className={panel}>
      <h3 className="font-semibold">Department occupancy heat map</h3>
      <p className="mt-1 text-xs text-slate-600">
        Only explicitly allocated beds count towards departments.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {departmentOccupancy(data, user).map((d) => (
          <div
            key={d.id}
            className={`rounded-lg p-3 text-sm ${!d.total ? 'bg-slate-100 text-slate-700' : d.occupied / d.total >= 0.75 ? 'bg-rose-100 text-rose-900' : d.occupied / d.total >= 0.5 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-900'}`}
          >
            <p className="font-medium">{d.name}</p>
            <p>
              {d.occupied}/{d.total} occupied
            </p>
            {user.role === 'SUPER_ADMIN' && <p className="text-xs">{d.hospital}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
export function FollowUpPanel({ user }: { user: User }) {
  const data = useHmsStore((s) => s.data);
  const today = localDay();
  const [month, setMonth] = useState(today.slice(0, 7));
  const visits = data.appointments
    .filter(
      (a) =>
        a.followUp &&
        a.hospitalId === user.hospitalId &&
        a.doctorId === user.id &&
        a.date >= today &&
        ['PENDING', 'CONFIRMED', 'IN_PROGRESS'].includes(a.status),
    )
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  return (
    <section className={panel}>
      <h3 className="font-semibold">Upcoming follow-ups</h3>
      <label className="mt-3 block text-sm">
        Follow-up calendar month
        <Input
          type="month"
          className="mt-1"
          value={month}
          onChange={(e) => setMonth(e.target.value || today.slice(0, 7))}
        />
      </label>
      <div
        className="mt-3 grid grid-cols-7 gap-1 text-center text-xs"
        aria-label="Monthly follow-up calendar"
      >
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
          <span key={day} className="py-1 font-medium">
            {day}
          </span>
        ))}
        {Array.from({ length: new Date(month + '-01T00:00:00Z').getUTCDay() }, (_, i) => (
          <span key={'blank' + i} />
        ))}
        {Array.from(
          {
            length: new Date(
              Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
            ).getUTCDate(),
          },
          (_, i) => {
            const date = month + '-' + String(i + 1).padStart(2, '0');
            const count = visits.filter((v) => v.date === date).length;
            return (
              <span
                key={date}
                aria-label={date + ': ' + count + ' follow-ups'}
                className={
                  'rounded-md p-1 ' +
                  (count ? 'bg-rose-100 font-semibold text-rose-900' : 'bg-slate-50 text-slate-700')
                }
              >
                {i + 1}
                {count > 0 && <small className="block">{count}</small>}
              </span>
            );
          },
        )}
      </div>
      <p className="mt-3 text-xs text-slate-600">
        Highlighted days show upcoming follow-up visits. All upcoming visits are listed below.
      </p>
      {visits.length ? (
        <ul className="mt-3 divide-y">
          {visits.map((a) => (
            <li key={a.id} className="py-2 text-sm">
              {a.date} · {a.startTime} ·{' '}
              {data.patients.find((p) => p.id === a.patientId)?.name ?? 'Fictional patient'}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-600">No upcoming follow-up visits.</p>
      )}
    </section>
  );
}
export function ReceptionLabQueue({ user }: { user: User }) {
  const { data, update } = useHmsStore();
  const [feedback, setFeedback] = useState('');
  const rows =
    user.role === 'RECEPTIONIST'
      ? clinical(data).labOrders.filter(
          (r) => r.hospitalId === user.hospitalId && r.status === 'ORDERED',
        )
      : [];
  return (
    <section className={panel}>
      <h2 className="font-semibold">Sample collection queue</h2>
      <p className="mt-1 text-sm text-slate-600">
        Reception can receive samples, but cannot enter or approve results.
      </p>
      {rows.map((r) => (
        <article key={r.id} className="mt-3 rounded-lg border p-3">
          <p className="font-medium">
            {data.patients.find((p) => p.id === r.patientId)?.name ?? 'Fictional patient'}
          </p>
          <p className="text-sm">
            {r.kind} · {r.tests.length} test(s)
          </p>
          <Button
            className="mt-2"
            onClick={() => {
              try {
                update((d) => advanceLab(d, user, r.id, 'collect', null));
                setFeedback('Sample collected.');
              } catch (e) {
                setFeedback(e instanceof Error ? e.message : 'Unable to collect sample.');
              }
            }}
          >
            Collect sample
          </Button>
        </article>
      ))}
      {!rows.length && (
        <p className="mt-3 text-sm text-slate-600">No samples awaiting collection.</p>
      )}
      {feedback && (
        <p role="status" className="mt-2 text-sm">
          {feedback}
        </p>
      )}
    </section>
  );
}
