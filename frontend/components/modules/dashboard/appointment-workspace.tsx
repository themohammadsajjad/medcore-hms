'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { User, AppointmentStatus } from '@medcore/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useHmsStore } from '@/store/hms-store';
import { useNotificationStore } from '@/store/notification-store';
import { visibleAppointments, doctorDepartmentIds } from '@/lib/demo-hms';
import {
  APPOINTMENT_STATUSES,
  WEEKDAYS,
  weeklyAvailability,
  saveAvailability,
  availableSlots,
  bookAppointment,
  allowedTransitions,
  changeAppointmentStatus,
  localDay,
  reminderTimes,
  type Availability,
} from '@/lib/appointment-demo';
const selectClass =
  'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-editorial-red';
const actionClass = 'bg-editorial-red text-white hover:bg-red-800';
function Feedback({ error, message }: { error: string; message: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm break-words text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
    </>
  );
}
function DayEditor({ user, row }: { user: User; row: Availability }) {
  const update = useHmsStore((s) => s.update);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const { register, handleSubmit } = useForm({
    defaultValues: {
      enabled: row.enabled,
      startTime: row.startTime,
      endTime: row.endTime,
      durationMinutes: row.durationMinutes,
    },
  });
  return (
    <form
      onSubmit={handleSubmit((v) => {
        try {
          update((d) => saveAvailability(d, user, { ...v, weekday: row.weekday }));
          setError('');
          setMessage('Schedule saved.');
        } catch (e) {
          setMessage('');
          setError(e instanceof Error ? e.message : 'Unable to save.');
        }
      })}
      className="space-y-3 rounded-xl border bg-white p-4"
    >
      <h3 className="font-semibold">{WEEKDAYS[row.weekday]}</h3>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...register('enabled')} /> Available
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          Start
          <Input type="time" required {...register('startTime')} />
        </label>
        <label className="text-sm">
          End
          <Input type="time" required {...register('endTime')} />
        </label>
      </div>
      <label className="block text-sm">
        Slot length (minutes)
        <Input
          type="number"
          min={5}
          max={120}
          required
          {...register('durationMinutes', { valueAsNumber: true })}
        />
      </label>
      <Button type="submit" variant="outline">
        Save {WEEKDAYS[row.weekday]}
      </Button>
      <Feedback error={error} message={message} />
    </form>
  );
}
export function AppointmentWorkspace({
  user,
  section,
}: {
  user: User;
  section: 'appointments' | 'availability';
}) {
  const data = useHmsStore((s) => s.data);
  const update = useHmsStore((s) => s.update);
  const addNotification = useNotificationStore((s) => s.addNotification);
  const today = localDay();
  const [date, setDate] = useState(today);
  const [department, setDepartment] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [patientId, setPatientId] = useState(user.role === 'PATIENT' ? user.id : '');
  const [startTime, setStartTime] = useState('');
  const [type, setType] = useState<'ROUTINE' | 'EMERGENCY'>('ROUTINE');
  const [followUp, setFollowUp] = useState(false);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const doctors = data.doctors.filter(
    (d) =>
      d.hospitalId === user.hospitalId &&
      (!department || doctorDepartmentIds(d).includes(department)),
  );
  const patients = data.patients.filter((p) => p.hospitalId === user.hospitalId);
  const slots = availableSlots(
    data,
    user,
    doctorId,
    patientId,
    date,
    type === 'EMERGENCY',
    new Date(),
  );
  const doctorName = (id: string) =>
    data.doctors.find((d) => d.id === id)?.name ?? 'Unknown doctor';
  const patientName = (id: string) =>
    data.patients.find((p) => p.id === id)?.name ?? 'Fictional patient';
  const appointments = visibleAppointments(user, data.appointments).sort((a, b) =>
    (b.date + b.startTime).localeCompare(a.date + a.startTime),
  );
  const matching = appointments.filter(
    (a) =>
      (!filter || a.status === filter) &&
      `${doctorName(a.doctorId)} ${patientName(a.patientId)} ${a.date} ${a.type}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(matching.length / 8));
  const current = Math.min(page, pages);
  const notify = (title: string, message: string) =>
    addNotification({
      id: crypto.randomUUID(),
      title,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    });
  function book() {
    setError('');
    setMessage('');
    try {
      update((d) =>
        bookAppointment(
          d,
          user,
          {
            doctorId,
            patientId,
            date,
            startTime,
            type,
            followUp,
            departmentId: department || undefined,
          },
          crypto.randomUUID(),
          today,
          new Date(),
        ),
      );
      setMessage('Demo appointment booked. Awaiting confirmation.');
      notify('Appointment booked', `${date} at ${startTime} · ${type}`);
      setStartTime('');
      setFollowUp(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to book.');
    }
  }
  function transition(id: string, status: AppointmentStatus) {
    setError('');
    setMessage('');
    try {
      update((d) => changeAppointmentStatus(d, user, id, status));
      setMessage(`Appointment updated to ${status}.`);
      notify('Appointment updated', `Status: ${status}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update.');
    }
  }
  if (section === 'availability')
    return (
      <div className="mt-6 space-y-4">
        <p className="text-sm text-slate-600">
          Configure your weekly recurring consultation hours and slot length. Demo only; existing
          bookings are retained.
        </p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {weeklyAvailability(data, user.id).map((row) => (
            <DayEditor key={row.weekday} user={user} row={row} />
          ))}
        </div>
      </div>
    );
  return (
    <div className="mt-6 space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ['Appointments', appointments.length],
          ['Pending', appointments.filter((a) => a.status === 'PENDING').length],
          ['Completed', appointments.filter((a) => a.status === 'COMPLETED').length],
        ].map(([label, value]) => (
          <article key={label} className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
          </article>
        ))}
      </div>
      {['PATIENT', 'RECEPTIONIST'].includes(user.role) && (
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-semibold">Book an appointment</h2>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault();
              book();
            }}
          >
            {user.role === 'RECEPTIONIST' && (
              <label className="text-sm">
                Patient
                <select
                  aria-label="Patient"
                  required
                  className={selectClass}
                  value={patientId}
                  onChange={(e) => {
                    setPatientId(e.target.value);
                    setStartTime('');
                  }}
                >
                  <option value="">Select patient</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-sm">
              Department
              <select
                aria-label="Department"
                className={selectClass}
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  setDoctorId('');
                  setStartTime('');
                }}
              >
                <option value="">All departments</option>
                {data.departments
                  .filter((d) => d.hospitalId === user.hospitalId)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="text-sm">
              Doctor
              <select
                aria-label="Doctor"
                required
                className={selectClass}
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value);
                  setStartTime('');
                }}
              >
                <option value="">Select doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Appointment date
              <Input
                required
                type="date"
                min={today}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setStartTime('');
                }}
              />
            </label>
            <label className="text-sm">
              Available time
              <select
                aria-label="Available time"
                required
                className={selectClass}
                value={slots.includes(startTime) ? startTime : ''}
                onChange={(e) => setStartTime(e.target.value)}
              >
                <option value="">{slots.length ? 'Select time' : 'No available slots'}</option>
                {slots.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={followUp}
                onChange={(e) => setFollowUp(e.target.checked)}
              />{' '}
              Follow-up visit
            </label>
            <label className="text-sm">
              Booking type
              <select
                aria-label="Booking type"
                className={selectClass}
                value={type}
                onChange={(e) => {
                  setType(e.target.value as typeof type);
                  setStartTime('');
                }}
              >
                <option>ROUTINE</option>
                <option>EMERGENCY</option>
              </select>
            </label>
            <div className="flex items-end">
              <Button type="submit" disabled={!slots.includes(startTime)} className={actionClass}>
                Book appointment
              </Button>
            </div>
          </form>
          <p className="mt-3 text-xs text-slate-500">
            Emergency booking bypasses regular hours but still prevents overlapping visits. This is
            not an emergency response service. Contact local emergency services for real
            emergencies.
          </p>
        </section>
      )}
      <Feedback error={error} message={message} />
      <section className="min-w-0 rounded-2xl border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Appointment history</h2>
          <div className="flex flex-wrap gap-2">
            <Input
              aria-label="Search appointments"
              placeholder="Search appointments"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-52"
            />
            <select
              aria-label="Appointment status"
              className={selectClass + ' sm:w-44'}
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                {['Date / time', 'Doctor', 'Patient', 'Type', 'Status', 'Actions'].map((h) => (
                  <th key={h} scope="col" className="px-3 py-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {matching.slice((current - 1) * 8, current * 8).map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {a.date} · {a.startTime}
                  </td>
                  <td className="px-3 py-3">{doctorName(a.doctorId)}</td>
                  <td className="px-3 py-3">{patientName(a.patientId)}</td>
                  <td className="px-3 py-3">{a.type}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${a.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-800' : a.status === 'CANCELLED' || a.status === 'NO_SHOW' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'}`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {allowedTransitions(user, a).map((s) => (
                        <Button
                          key={s}
                          variant="outline"
                          size="sm"
                          onClick={() => transition(a.id, s)}
                        >
                          {s.replaceAll('_', ' ')}
                        </Button>
                      ))}
                    </div>
                    {a.status === 'CONFIRMED' && a.date >= today && (
                      <details className="mt-2 text-xs text-slate-500">
                        <summary>Planned reminders</summary>
                        {reminderTimes(a).map((t) => (
                          <p key={t}>{new Date(t).toLocaleString()}</p>
                        ))}
                        <p>Delivery requires backend.</p>
                      </details>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {matching.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500">No matching appointments.</p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            Page {current} of {pages} · {matching.length} records
          </span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={current <= 1} onClick={() => setPage(current - 1)}>
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={current >= pages}
              onClick={() => setPage(current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
