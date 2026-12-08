import type { User } from '@medcore/types';
import { createAdminData } from '@/lib/admin-demo';
import { availableSlots, bookAppointment } from '@/lib/appointment-demo';
import { hasFileHeader } from '@/lib/file-content';
const day = '2026-12-13';
const data = createAdminData('2026-12-07');
const user: User = {
  id: 'demo-patient',
  name: 'Demo patient',
  email: 'patient@medcore.example',
  role: 'PATIENT',
  hospitalId: 'demo-hospital-01',
};
const booking = {
  doctorId: 'demo-doctor',
  patientId: user.id,
  date: day,
  startTime: '08:00',
  type: 'EMERGENCY',
};
test('emergency booking bypasses closed weekly hours', () => {
  expect(availableSlots(data, user, booking.doctorId, user.id, day)).toEqual([]);
  expect(availableSlots(data, user, booking.doctorId, user.id, day, true)).toContain('08:00');
  expect(
    bookAppointment(data, user, booking, 'emergency', '2026-12-07').appointments.at(-1),
  ).toMatchObject({ type: 'EMERGENCY', status: 'PENDING' });
});
test('emergency booking still rejects overlap and foreign hospital', () => {
  const next = bookAppointment(data, user, booking, 'emergency', '2026-12-07');
  expect(() => bookAppointment(next, user, booking, 'duplicate', '2026-12-07')).toThrow(
    'SLOT_UNAVAILABLE',
  );
  expect(() =>
    bookAppointment(data, user, { ...booking, doctorId: 'demo-doctor-5' }, 'foreign', '2026-12-07'),
  ).toThrow('Invalid doctor');
});
test('same-day past slots are not available or bookable', () => {
  const now = new Date(2026, 11, 8, 10, 15);
  const date = '2026-12-08';
  expect(availableSlots(data, user, booking.doctorId, user.id, date, false, now)).not.toContain(
    '10:00',
  );
  expect(availableSlots(data, user, booking.doctorId, user.id, date, false, now)).toContain(
    '10:30',
  );
  expect(() =>
    bookAppointment(data, user, { ...booking, date, startTime: '10:00' }, 'past', date, now),
  ).toThrow('SLOT_UNAVAILABLE');
});
test('PDF header rejects disguised plain text', () => {
  expect(hasFileHeader('application/pdf', new Uint8Array([37, 80, 68, 70, 45]))).toBe(true);
  expect(hasFileHeader('application/pdf', new Uint8Array([60, 104, 116, 109, 108]))).toBe(false);
});
test('image headers distinguish PNG, JPEG and unknown types', () => {
  expect(hasFileHeader('image/png', new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
  expect(hasFileHeader('image/jpeg', new Uint8Array([255, 216, 255]))).toBe(true);
  expect(hasFileHeader('image/png', new Uint8Array([255, 216, 255]))).toBe(false);
  expect(hasFileHeader('application/octet-stream', new Uint8Array([255, 216, 255]))).toBe(false);
});
