import { z } from 'zod';
import type { AppointmentStatus, User } from '@medcore/types';
import type { AdminData } from '@/lib/admin-demo';
import type { DemoAppointment } from '@/lib/demo-hms';
import { visibleAppointments, doctorDepartmentIds } from '@/lib/demo-hms';

export interface Availability {
  hospitalId: string;
  doctorId: string;
  weekday: number;
  enabled: boolean;
  startTime: string;
  endTime: string;
  durationMinutes: number;
}
export const APPOINTMENT_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;
export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'Invalid date');
const availabilitySchema = z.object({
  weekday: z.coerce.number().int().min(0).max(6),
  enabled: z.boolean(),
  startTime: time,
  endTime: time,
  durationMinutes: z.coerce.number().int().min(5).max(120),
});
const bookingSchema = z.object({
  departmentId: z.string().min(1).optional(),
  doctorId: z.string().min(1),
  patientId: z.string().min(1),
  date: day,
  startTime: time,
  type: z.enum(['ROUTINE', 'EMERGENCY']),
  followUp: z.boolean().optional(),
});
export function localDay(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function minutes(value: string) {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}
function clock(value: number) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}
export function weeklyAvailability(data: AdminData, doctorId: string): Availability[] {
  const doctor = data.doctors.find((d) => d.id === doctorId);
  if (!doctor) return [];
  return WEEKDAYS.map(
    (_, weekday) =>
      data.availability?.find(
        (a) =>
          a.doctorId === doctorId && a.hospitalId === doctor.hospitalId && a.weekday === weekday,
      ) ?? {
        doctorId,
        hospitalId: doctor.hospitalId,
        weekday,
        enabled: weekday !== 0,
        startTime: '09:00',
        endTime: '17:00',
        durationMinutes: 30,
      },
  );
}
export function saveAvailability(data: AdminData, user: User, raw: unknown): AdminData {
  if (
    user.role !== 'DOCTOR' ||
    !user.hospitalId ||
    !data.doctors.some((d) => d.id === user.id && d.hospitalId === user.hospitalId)
  )
    throw new Error('Access denied.');
  const v = availabilitySchema.parse(raw);
  if (minutes(v.endTime) - minutes(v.startTime) < v.durationMinutes)
    throw new Error('End time must allow at least one complete slot.');
  return {
    ...data,
    availability: [
      ...(data.availability ?? []).filter(
        (a) =>
          a.doctorId !== user.id || a.weekday !== v.weekday || a.hospitalId !== user.hospitalId,
      ),
      { ...v, doctorId: user.id, hospitalId: user.hospitalId },
    ],
  };
}
const active = (a: DemoAppointment) => !['CANCELLED', 'NO_SHOW'].includes(a.status);
const overlaps = (a: DemoAppointment, start: number, duration: number) =>
  minutes(a.startTime) < start + duration && start < minutes(a.startTime) + a.durationMinutes;
export function availableSlots(
  data: AdminData,
  user: User,
  doctorId: string,
  patientId: string,
  date: string,
  emergency = false,
  now?: Date,
) {
  if (
    !user.hospitalId ||
    !['PATIENT', 'RECEPTIONIST'].includes(user.role) ||
    !day.safeParse(date).success ||
    !data.doctors.some((d) => d.id === doctorId && d.hospitalId === user.hospitalId)
  )
    return [];
  if (user.role === 'PATIENT' && patientId !== user.id) return [];
  if (
    user.role === 'RECEPTIONIST' &&
    !data.patients.some((p) => p.id === patientId && p.hospitalId === user.hospitalId)
  )
    return [];
  const row = weeklyAvailability(data, doctorId)[new Date(date + 'T00:00:00Z').getUTCDay()];
  if (!row || (!emergency && !row.enabled)) return [];
  if (now && date < localDay(now)) return [];
  const duration = row.durationMinutes;
  const start = emergency ? 0 : minutes(row.startTime);
  const end = emergency ? 1440 : minutes(row.endTime);
  const earliest =
    now && date === localDay(now)
      ? now.getHours() * 60 +
        now.getMinutes() +
        (now.getSeconds() > 0 || now.getMilliseconds() > 0 ? 1 : 0)
      : 0;
  const busy = data.appointments.filter(
    (a) =>
      a.hospitalId === user.hospitalId &&
      a.date === date &&
      active(a) &&
      (a.doctorId === doctorId || a.patientId === patientId),
  );
  const slots: string[] = [];
  for (let t = start; t + duration <= end; t += duration) {
    if (t >= earliest && !busy.some((a) => overlaps(a, t, duration))) slots.push(clock(t));
  }
  return slots;
}
export function bookAppointment(
  data: AdminData,
  user: User,
  raw: unknown,
  id: string,
  today: string,
  now?: Date,
): AdminData {
  if (!user.hospitalId || !['PATIENT', 'RECEPTIONIST'].includes(user.role))
    throw new Error('Access denied.');
  const v = bookingSchema.parse(raw);
  if (v.date < today) throw new Error('Choose today or a future date.');
  if (user.role === 'PATIENT' && v.patientId !== user.id) throw new Error('Access denied.');
  const doctor = data.doctors.find((d) => d.id === v.doctorId && d.hospitalId === user.hospitalId);
  if (!doctor) throw new Error('Invalid doctor.');
  const departmentId = v.departmentId ?? doctor.departmentId;
  if (
    !doctorDepartmentIds(doctor).includes(departmentId) ||
    !data.departments.some((d) => d.id === departmentId && d.hospitalId === user.hospitalId)
  )
    throw new Error('Doctor is not assigned to this department.');
  const existing = data.patients.find((p) => p.id === v.patientId);
  if (existing && existing.hospitalId !== user.hospitalId) throw new Error('Access denied.');
  if (!existing && (user.role !== 'PATIENT' || !user.email.endsWith('.example')))
    throw new Error('Invalid patient.');
  if (
    !availableSlots(
      data,
      user,
      v.doctorId,
      v.patientId,
      v.date,
      v.type === 'EMERGENCY',
      now,
    ).includes(v.startTime)
  )
    throw new Error(
      'SLOT_UNAVAILABLE: doctor or patient is already booked, or slot is outside availability.',
    );
  const availability = weeklyAvailability(data, v.doctorId)[
    new Date(v.date + 'T00:00:00Z').getUTCDay()
  ];
  const appointment: DemoAppointment = {
    ...v,
    departmentId,
    id,
    hospitalId: user.hospitalId,
    durationMinutes: availability.durationMinutes,
    status: 'PENDING',
    createdAt: (now ?? new Date()).toISOString(),
  };
  return {
    ...data,
    patients: existing
      ? data.patients
      : [
          ...data.patients,
          { id: user.id, hospitalId: user.hospitalId, name: user.name, email: user.email },
        ],
    appointments: [...data.appointments, appointment],
  };
}
export function allowedTransitions(user: User, a: DemoAppointment): AppointmentStatus[] {
  if (visibleAppointments(user, [a]).length !== 1) return [];
  if (user.role === 'PATIENT')
    return ['PENDING', 'CONFIRMED'].includes(a.status) ? ['CANCELLED'] : [];
  if (user.role === 'RECEPTIONIST') {
    if (a.status === 'PENDING') return ['CONFIRMED', 'CANCELLED'];
    if (a.status === 'CONFIRMED') return ['CANCELLED', 'NO_SHOW'];
    return [];
  }
  if (a.status === 'PENDING') return ['CONFIRMED', 'CANCELLED'];
  if (a.status === 'CONFIRMED') return ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'];
  return a.status === 'IN_PROGRESS' ? ['COMPLETED'] : [];
}
export function changeAppointmentStatus(
  data: AdminData,
  user: User,
  id: string,
  status: AppointmentStatus,
  at = new Date().toISOString(),
): AdminData {
  const a = data.appointments.find((r) => r.id === id);
  if (!a || !allowedTransitions(user, a).includes(status))
    throw new Error('Invalid or unauthorized appointment transition.');
  return {
    ...data,
    appointments: data.appointments.map((r) =>
      r.id === id ? { ...r, status, statusUpdatedAt: at } : r,
    ),
  };
}
export function reminderTimes(a: DemoAppointment) {
  const start = new Date(`${a.date}T${a.startTime}:00`);
  return [
    new Date(start.getTime() - 86400000).toISOString(),
    new Date(start.getTime() - 3600000).toISOString(),
  ];
}
