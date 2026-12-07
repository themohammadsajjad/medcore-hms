import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import {
  availableSlots,
  bookAppointment,
  saveAvailability,
  changeAppointmentStatus,
  allowedTransitions,
  reminderTimes,
} from '@/lib/appointment-demo';
const data = createAdminData('2026-12-07');
const reception: User = {
  id: 'demo-receptionist',
  role: 'RECEPTIONIST',
  name: 'Demo receptionist',
  email: 'receptionist@medcore.example',
  hospitalId: 'demo-hospital-01',
};
const doctor: User = { ...reception, id: 'demo-doctor', role: 'DOCTOR' };
const patient: User = { ...reception, id: 'demo-patient', role: 'PATIENT' };
const booking = {
  doctorId: 'demo-doctor',
  patientId: 'demo-patient',
  date: '2026-12-08',
  startTime: '09:00',
  type: 'ROUTINE',
};
const book = () => bookAppointment(data, reception, booking, 'new', '2026-12-07');
test('booking creates pending appointment and preserves tenant', () => {
  const a = book().appointments.at(-1);
  expect(a).toMatchObject({
    id: 'new',
    status: 'PENDING',
    hospitalId: 'demo-hospital-01',
    durationMinutes: 30,
  });
});
test('doctor overlaps are rejected', () => {
  expect(() =>
    bookAppointment(
      book(),
      reception,
      { ...booking, patientId: 'demo-patient-2' },
      'another',
      '2026-12-07',
    ),
  ).toThrow('SLOT_UNAVAILABLE');
});
test('patient overlaps across doctors are rejected', () => {
  expect(() =>
    bookAppointment(
      book(),
      reception,
      { ...booking, doctorId: 'demo-doctor-2' },
      'another',
      '2026-12-07',
    ),
  ).toThrow('SLOT_UNAVAILABLE');
});
test('cross-tenant and patient ownership checks reject invalid booking', () => {
  expect(() =>
    bookAppointment(data, patient, { ...booking, patientId: 'demo-patient-2' }, 'x', '2026-12-07'),
  ).toThrow('Access denied');
  expect(() =>
    bookAppointment(data, reception, { ...booking, doctorId: 'demo-doctor-5' }, 'x', '2026-12-07'),
  ).toThrow('Invalid doctor');
});
test('availability slot length and closed day constrain booking', () => {
  const next = saveAvailability(data, doctor, {
    weekday: 2,
    enabled: true,
    startTime: '10:00',
    endTime: '11:00',
    durationMinutes: 20,
  });
  expect(availableSlots(next, reception, doctor.id, patient.id, booking.date)).toEqual([
    '10:00',
    '10:20',
    '10:40',
  ]);
  expect(availableSlots(data, reception, doctor.id, patient.id, '2026-12-13')).toEqual([]);
});
test('only permitted status transitions are accepted', () => {
  const pending = book();
  expect(allowedTransitions(patient, pending.appointments.at(-1)!)).toEqual(['CANCELLED']);
  expect(() => changeAppointmentStatus(pending, patient, 'new', 'COMPLETED')).toThrow();
  const confirmed = changeAppointmentStatus(pending, reception, 'new', 'CONFIRMED');
  const progress = changeAppointmentStatus(confirmed, doctor, 'new', 'IN_PROGRESS');
  expect(
    changeAppointmentStatus(progress, doctor, 'new', 'COMPLETED').appointments.at(-1)?.status,
  ).toBe('COMPLETED');
});
test('cancelled booking releases slot and invalid past dates are rejected', () => {
  const next = changeAppointmentStatus(book(), patient, 'new', 'CANCELLED');
  expect(availableSlots(next, reception, doctor.id, patient.id, booking.date)).toContain('09:00');
  expect(() =>
    bookAppointment(data, reception, { ...booking, date: '2026-12-06' }, 'x', '2026-12-07'),
  ).toThrow('future date');
});
test('reminders are exactly 24 hours and one hour before visit', () => {
  const a = book().appointments.at(-1)!;
  const start = new Date(`${a.date}T${a.startTime}:00`).getTime();
  const [day, hour] = reminderTimes(a);
  expect(start - Date.parse(day)).toBe(86400000);
  expect(start - Date.parse(hour)).toBe(3600000);
});
