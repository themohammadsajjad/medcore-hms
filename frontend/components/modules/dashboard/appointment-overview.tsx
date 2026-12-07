'use client';
import Link from 'next/link';
import type { User } from '@medcore/types';
import { useHmsStore } from '@/store/hms-store';
import { visibleAppointments } from '@/lib/demo-hms';
import { localDay } from '@/lib/appointment-demo';
import { ROLE_HOME } from '@/constants/roles';
export function AppointmentOverview({ user }: { user: User }) {
  const data = useHmsStore((s) => s.data);
  const today = localDay();
  if (!['DOCTOR', 'RECEPTIONIST', 'PATIENT', 'HOSPITAL_ADMIN'].includes(user.role)) return null;
  if (user.role === 'HOSPITAL_ADMIN') {
    const appointments = data.appointments.filter(
      (a) => a.hospitalId === user.hospitalId && a.date === today,
    );
    const beds = data.beds.filter((b) => b.hospitalId === user.hospitalId);
    return (
      <section className="mt-6 grid gap-3 sm:grid-cols-3" aria-label="Hospital operational summary">
        {[
          [
            'Patients today',
            new Set(
              appointments
                .filter((a) => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW')
                .map((a) => a.patientId),
            ).size,
          ],
          ['Occupied beds', `${beds.filter((b) => b.status === 'OCCUPIED').length}/${beds.length}`],
          [
            'Registered doctors',
            data.doctors.filter((d) => d.hospitalId === user.hospitalId).length,
          ],
        ].map(([label, value]) => (
          <article key={label} className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-semibold">{value}</p>
          </article>
        ))}
      </section>
    );
  }
  const rows = visibleAppointments(user, data.appointments)
    .filter((a) => a.date === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  return (
    <section className="mt-6 rounded-2xl border bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Today&apos;s appointments</h2>
        <Link
          className="text-sm font-medium text-editorial-red underline"
          href={`${ROLE_HOME[user.role]}/appointments`}
        >
          Manage appointments
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No appointments scheduled today.</p>
      ) : (
        <ul className="mt-3 divide-y">
          {rows.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <span>
                {a.startTime} ·{' '}
                {user.role === 'PATIENT'
                  ? data.doctors.find((d) => d.id === a.doctorId)?.name
                  : data.patients.find((p) => p.id === a.patientId)?.name}
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{a.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
